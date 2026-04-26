import { createServer } from "http";
import { parse } from "url";
import next from "next";
import { Server } from "socket.io";
import { decode } from "@auth/core/jwt";
import { PrismaClient } from "@prisma/client";

const dev = process.env.NODE_ENV !== "production";
const hostname = "localhost";
const port = 3000;

const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

const prisma = new PrismaClient();

// NextAuth v5 beta のデフォルトクッキー名。HTTPS 本番は __Secure- プレフィックスが付く。
const SESSION_COOKIE_DEV = "authjs.session-token";
const SESSION_COOKIE_PROD = "__Secure-authjs.session-token";

function parseCookieHeader(header) {
  if (!header) return {};
  const out = {};
  for (const part of header.split(";")) {
    const [rawKey, ...rest] = part.split("=");
    if (!rawKey) continue;
    const key = rawKey.trim();
    const value = rest.join("=").trim();
    if (key) out[key] = decodeURIComponent(value);
  }
  return out;
}

async function decodeSession(cookies) {
  const secret = process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET;
  if (!secret) return null;

  // dev / prod の両方のクッキー名を順に試す。
  // salt はクッキー名と一致する必要がある（NextAuth v5 仕様）。
  const candidates = [SESSION_COOKIE_DEV, SESSION_COOKIE_PROD];
  for (const name of candidates) {
    const token = cookies[name];
    if (!token) continue;
    try {
      const decoded = await decode({ token, secret, salt: name });
      if (decoded?.id) return decoded;
    } catch {
      // 別候補を試す
    }
  }
  return null;
}

async function resolveBoardRole(boardId, userId) {
  // ownerId は旧スキーマにも存在するので必ず取得できる
  const [board, member] = await Promise.all([
    prisma.board.findUnique({
      where: { id: boardId },
      select: { ownerId: true },
    }),
    prisma.boardMember.findUnique({
      where: { boardId_userId: { boardId, userId } },
    }),
  ]);

  if (!board) return null;
  if (board.ownerId === userId) return "owner";
  if (member) return member.role;

  // 公開ボードのゲストアクセス（isPublic/publicRole はマイグレーション後のフィールド）
  try {
    const pub = await prisma.board.findUnique({
      where: { id: boardId },
      select: { isPublic: true, publicRole: true },
    });
    if (pub?.isPublic) return pub.publicRole ?? "viewer";
  } catch {
    // Prisma クライアント未再生成の場合は無視
  }

  return null;
}

function canEditRole(role) {
  return role === "owner" || role === "editor";
}

/**
 * 各 socket イベントに紐づくオブジェクト操作を DB に永続化するヘルパー群。
 *
 * Why: 旧実装はクライアントの 30 秒 autosave がただ一つの永続化経路で、
 * `deleteMany + create` による destructive overwrite で並行編集を巻き添え破壊していた。
 * 新実装は socket 経由の各 operation をここで逐次永続化し、
 * DB を「最後に受けた操作列」のスナップショットに近づける。
 * 失敗はログに記録するが broadcast 自体は止めない（UX 優先）。
 */
async function persistObjectUpsert(boardId, object, userId) {
  if (!object?.id) return;
  try {
    await prisma.boardObject.upsert({
      where: { boardId_clientId: { boardId, clientId: object.id } },
      create: {
        clientId: object.id,
        type: object.type ?? "unknown",
        data: JSON.stringify(object),
        layer: typeof object.layer === "number" ? object.layer : 0,
        locked: Boolean(object.locked),
        boardId,
        createdBy: userId,
      },
      update: {
        data: JSON.stringify(object),
        layer: typeof object.layer === "number" ? object.layer : 0,
        locked: Boolean(object.locked),
      },
    });
  } catch (err) {
    console.error("persistObjectUpsert failed:", err);
  }
}

async function persistObjectDelete(boardId, objectId) {
  if (!objectId) return;
  try {
    await prisma.boardObject.deleteMany({
      where: { boardId, clientId: objectId },
    });
  } catch (err) {
    console.error("persistObjectDelete failed:", err);
  }
}

app.prepare().then(() => {
  const httpServer = createServer(async (req, res) => {
    try {
      const parsedUrl = parse(req.url, true);
      await handle(req, res, parsedUrl);
    } catch (err) {
      console.error("Error occurred handling", req.url, err);
      res.statusCode = 500;
      res.end("internal server error");
    }
  });

  const io = new Server(httpServer, {
    cors: {
      origin: process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
      methods: ["GET", "POST"],
      credentials: true,
    },
  });

  // ---- 認証ミドルウェア ----
  // Socket.IO ハンドシェイクのクッキーから NextAuth の JWT セッションを復号し、
  // 本物のユーザー ID / 名前を socket.data.user に格納する。
  // 旧実装はクライアントが自己申告した userId をそのまま信用していたため、
  // なりすまし・他人ボードへの書き込みが可能だった。
  io.use(async (socket, next) => {
    try {
      const rawCookie = socket.handshake.headers.cookie ?? "";
      const cookies = parseCookieHeader(rawCookie);
      const cookieKeys = Object.keys(cookies);
      console.log("[socket-auth] cookie keys:", cookieKeys);

      const session = await decodeSession(cookies);
      console.log("[socket-auth] decoded session id:", session?.id ?? null);
      if (!session?.id) return next(new Error("UNAUTHORIZED"));

      const user = await prisma.user.findUnique({
        where: { id: session.id },
        select: { id: true, name: true, email: true },
      });
      console.log("[socket-auth] user found:", !!user);
      if (!user) return next(new Error("UNAUTHORIZED"));

      socket.data.user = { id: user.id, name: user.name ?? user.email ?? "anonymous" };
      next();
    } catch (err) {
      console.error("[socket-auth] failed:", err);
      next(new Error("UNAUTHORIZED"));
    }
  });

  // ボードごとのルーム管理（ユーザー在籍情報のみ。オブジェクト state は保持しない）
  const boardRooms = new Map();

  io.on("connection", (socket) => {
    console.log("Client connected:", socket.id, "user:", socket.data.user?.id);

    // ---- ボード参加 ----
    // boardMember 関係を DB で確認する（なりすまし不能）。
    // 旧実装は userId/userName をクライアント入力で受け取っていたが、
    // 新実装では socket.data.user（JWT 復号済み）のみを採用する。
    socket.on("join-board", async ({ boardId }) => {
      const user = socket.data.user;
      if (!user || !boardId) return;
      try {
        const role = await resolveBoardRole(boardId, user.id);
        if (!role) {
          socket.emit("board-access-denied", { boardId });
          return;
        }
        socket.data.boardId = boardId;
        socket.data.role = role;

        socket.join(boardId);

        if (!boardRooms.has(boardId)) {
          boardRooms.set(boardId, new Map());
        }

        boardRooms.get(boardId).set(socket.id, {
          userId: user.id,
          userName: user.name,
          cursor: null,
        });

        socket.to(boardId).emit("user-joined", {
          userId: user.id,
          userName: user.name,
          socketId: socket.id,
        });

        const users = Array.from(boardRooms.get(boardId).entries()).map(
          ([socketId, u]) => ({ socketId, ...u })
        );
        socket.emit("users-list", users);

        console.log(`User ${user.name} (${user.id}) joined board ${boardId} as ${role}`);
      } catch (err) {
        console.error("join-board failed:", err);
      }
    });

    // カーソル位置の更新（読み取り権限者なら誰でも可）
    socket.on("cursor-move", ({ boardId, x, y }) => {
      const user = socket.data.user;
      if (!user || socket.data.boardId !== boardId) return;
      const room = boardRooms.get(boardId);
      if (!room?.has(socket.id)) return;
      const u = room.get(socket.id);
      u.cursor = { x, y };
      socket.to(boardId).emit("cursor-update", {
        socketId: socket.id,
        userId: user.id,
        userName: user.name,
        x,
        y,
      });
    });

    // ---- オブジェクト作成 ----
    // edit 権限が必要。サーバ側の時計で updatedAt を付与して全クライアントが同じ LWW 基準で比較できるようにする。
    // 追加: broadcast と並行して DB に永続化し、以降の page reload で他クライアントの編集も復元可能にする。
    socket.on("object-create", async ({ boardId, object }) => {
      if (socket.data.boardId !== boardId) return;
      if (!canEditRole(socket.data.role)) return;
      if (!object || typeof object !== "object") return;
      const stamped = { ...object, updatedAt: Date.now() };
      socket.to(boardId).emit("object-created", stamped);
      await persistObjectUpsert(boardId, stamped, socket.data.user.id);
    });

    // ---- オブジェクト更新 ----
    socket.on("object-update", async ({ boardId, object }) => {
      if (socket.data.boardId !== boardId) return;
      if (!canEditRole(socket.data.role)) return;
      if (!object || typeof object !== "object") return;
      const stamped = { ...object, updatedAt: Date.now() };
      socket.to(boardId).emit("object-updated", stamped);
      await persistObjectUpsert(boardId, stamped, socket.data.user.id);
    });

    // ---- オブジェクト削除 ----
    socket.on("object-delete", async ({ boardId, objectId }) => {
      if (socket.data.boardId !== boardId) return;
      if (!canEditRole(socket.data.role)) return;
      if (!objectId) return;
      socket.to(boardId).emit("object-deleted", objectId);
      await persistObjectDelete(boardId, objectId);
    });

    // ---- 描画中ストロークのライブ転送 ----
    socket.on("drawing-stroke", ({ boardId, stroke }) => {
      if (socket.data.boardId !== boardId) return;
      if (!canEditRole(socket.data.role)) return;
      socket.to(boardId).emit("drawing-stroke-update", {
        socketId: socket.id,
        stroke,
      });
    });

    // ---- 離脱 ----
    socket.on("leave-board", ({ boardId }) => {
      if (!boardId) return;
      socket.leave(boardId);
      const room = boardRooms.get(boardId);
      if (room) {
        const u = room.get(socket.id);
        room.delete(socket.id);
        if (room.size === 0) boardRooms.delete(boardId);
        socket.to(boardId).emit("user-left", {
          socketId: socket.id,
          userId: u?.userId,
        });
      }
      socket.data.boardId = undefined;
      socket.data.role = undefined;
    });

    // 切断時：全ルームから掃除
    socket.on("disconnect", () => {
      console.log("Client disconnected:", socket.id);
      boardRooms.forEach((room, boardId) => {
        if (room.has(socket.id)) {
          const u = room.get(socket.id);
          room.delete(socket.id);
          if (room.size === 0) boardRooms.delete(boardId);
          io.to(boardId).emit("user-left", {
            socketId: socket.id,
            userId: u?.userId,
          });
        }
      });
    });
  });

  httpServer
    .once("error", (err) => {
      console.error(err);
      process.exit(1);
    })
    .listen(port, () => {
      console.log(`> Ready on http://${hostname}:${port}`);
    });
});

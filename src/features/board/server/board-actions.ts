"use server";

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logger, logSecurityEvent } from "@/lib/logger";
import { ActionResult } from "@/lib/types/action-result";
import { revalidatePath } from "next/cache";
import {
  CreateBoardSchema,
  UpdateBoardSchema,
  CreateBoardInput,
  UpdateBoardInput,
} from "../schema/board-schema";
import type { WhiteboardObject } from "@/features/whiteboard/types";
import { PLAN_LIMITS } from "@/lib/stripe/plan-limits";

export async function createBoard(
  input: CreateBoardInput
): Promise<ActionResult<{ id: string }>> {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      logSecurityEvent("unauthorized_board_create", { input });
      return { success: false, error: "Unauthorized" };
    }

    const validated = CreateBoardSchema.parse(input);

    // プランに応じたボード枚数チェック
    const userRecord = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { plan: true },
    });
    const limits = PLAN_LIMITS[userRecord?.plan ?? "FREE"];
    if (limits.maxBoards !== Infinity) {
      const boardCount = await prisma.board.count({ where: { ownerId: session.user.id } });
      if (boardCount >= limits.maxBoards) {
        return {
          success: false,
          error: `現在のプランでは最大 ${limits.maxBoards} 枚までボードを作成できます。プランをアップグレードしてください。`,
        };
      }
    }

    const board = await prisma.board.create({
      data: {
        title: validated.title,
        description: validated.description,
        thumbnail: validated.thumbnail,
        ownerId: session.user.id,
        members: {
          create: {
            userId: session.user.id,
            role: "owner",
          },
        },
      },
    });

    logger.info({ boardId: board.id, userId: session.user.id }, "Board created");
    revalidatePath("/boards");
    return { success: true, data: { id: board.id } };
  } catch (error) {
    logger.error({ error }, "Failed to create board");
    return { success: false, error: "Failed to create board" };
  }
}

export async function updateBoard(
  input: UpdateBoardInput
): Promise<ActionResult> {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      logSecurityEvent("unauthorized_board_update", { boardId: input.id });
      return { success: false, error: "Unauthorized" };
    }

    const validated = UpdateBoardSchema.parse(input);

    const board = await prisma.board.findUnique({
      where: { id: validated.id },
      select: { ownerId: true },
    });

    if (!board) {
      return { success: false, error: "Board not found" };
    }

    if (board.ownerId !== session.user.id) {
      logSecurityEvent("idor_board_update", {
        boardId: validated.id,
        userId: session.user.id,
        ownerId: board.ownerId,
      });
      return { success: false, error: "Forbidden" };
    }

    await prisma.board.update({
      where: { id: validated.id },
      data: {
        ...(validated.title && { title: validated.title }),
        ...(validated.description !== undefined && {
          description: validated.description,
        }),
        ...(validated.thumbnail !== undefined && {
          thumbnail: validated.thumbnail,
        }),
        ...(validated.isPublic !== undefined && {
          isPublic: validated.isPublic,
        }),
        ...(validated.publicRole !== undefined && {
          publicRole: validated.publicRole,
        }),
      },
    });

    logger.info({ boardId: validated.id, userId: session.user.id }, "Board updated");
    revalidatePath("/boards");
    revalidatePath(`/boards/${validated.id}`);
    return { success: true, data: undefined };
  } catch (error) {
    logger.error({ error }, "Failed to update board");
    return { success: false, error: "Failed to update board" };
  }
}

export async function saveBoardObjectsAction(
  boardId: string,
  objects: WhiteboardObject[]
): Promise<ActionResult> {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      logSecurityEvent("unauthorized_board_save", { boardId });
      return { success: false, error: "Unauthorized" };
    }

    const [board, member] = await Promise.all([
      prisma.board.findUnique({ where: { id: boardId }, select: { ownerId: true } }),
      prisma.boardMember.findUnique({
        where: { boardId_userId: { boardId, userId: session.user.id } },
      }),
    ]);

    if (!board) return { success: false, error: "Board not found" };

    const isOwner = board.ownerId === session.user.id;
    const hasEditAccess = isOwner || (!!member && member.role !== "viewer");

    if (!hasEditAccess) {
      logSecurityEvent("forbidden_board_save", { boardId, userId: session.user.id });
      return { success: false, error: "Forbidden" };
    }

    // 旧実装: `deleteMany + createMany` で全件 destructive overwrite していた。
    //   → 並行編集中の他ユーザーが追加したオブジェクトを autosave 時に巻き添え削除していた。
    //
    // 新実装: per-object の upsert に変更。
    //   - socket 経由で逐次永続化される経路（server.mjs）と同じ `boardId_clientId` キーで衝突回避
    //   - この autosave は「自分の view にあるオブジェクト」を DB 側の最新版に合わせるだけ
    //   - 他ユーザーが作ったオブジェクト（自分の objects 配列に無いもの）は DB に残り続ける
    //   - ローカル削除の永続化は socket の `object-delete` 経由で行われる（autosave からは削除しない）
    const validObjects = objects.filter((obj) => typeof obj?.id === "string" && obj.id.length > 0);

    await prisma.$transaction(
      validObjects.map((obj) =>
        prisma.boardObject.upsert({
          where: { boardId_clientId: { boardId, clientId: obj.id } },
          create: {
            clientId: obj.id,
            type: obj.type ?? "unknown",
            data: JSON.stringify(obj),
            layer: typeof obj.layer === "number" ? obj.layer : 0,
            locked: Boolean(obj.locked),
            boardId,
            createdBy: session.user.id,
          },
          update: {
            data: JSON.stringify(obj),
            layer: typeof obj.layer === "number" ? obj.layer : 0,
            locked: Boolean(obj.locked),
          },
        })
      )
    );

    logger.info({ boardId, total: objects.length, saved: validObjects.length, userId: session.user.id }, "Board objects saved");
    revalidatePath(`/boards/${boardId}`);
    return { success: true, data: undefined };
  } catch (error) {
    logger.error({ error }, "Failed to save board objects");
    return { success: false, error: "Failed to save board objects" };
  }
}

export async function joinPublicBoardAction(boardId: string): Promise<ActionResult> {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      logSecurityEvent("unauthorized_board_join", { boardId });
      return { success: false, error: "Unauthorized" };
    }

    const board = await prisma.board.findUnique({
      where: { id: boardId },
      select: { isPublic: true, publicRole: true, ownerId: true },
    });

    if (!board) return { success: false, error: "Board not found" };

    if (!board.isPublic || board.publicRole !== "editor") {
      logSecurityEvent("forbidden_board_join", { boardId, userId: session.user.id });
      return { success: false, error: "This board does not allow joining as editor" };
    }

    await prisma.boardMember.upsert({
      where: { boardId_userId: { boardId, userId: session.user.id } },
      create: { boardId, userId: session.user.id, role: "editor" },
      update: {},
    });

    logger.info({ boardId, userId: session.user.id }, "User joined public board as editor");
    revalidatePath(`/boards/${boardId}`);
    return { success: true, data: undefined };
  } catch (error) {
    logger.error({ error }, "Failed to join public board");
    return { success: false, error: "Failed to join board" };
  }
}

export async function deleteBoard(id: string): Promise<ActionResult> {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      logSecurityEvent("unauthorized_board_delete", { boardId: id });
      return { success: false, error: "Unauthorized" };
    }

    const board = await prisma.board.findUnique({
      where: { id },
      select: { ownerId: true },
    });

    if (!board) {
      return { success: false, error: "Board not found" };
    }

    if (board.ownerId !== session.user.id) {
      logSecurityEvent("idor_board_delete", {
        boardId: id,
        userId: session.user.id,
        ownerId: board.ownerId,
      });
      return { success: false, error: "Forbidden" };
    }

    await prisma.board.delete({ where: { id } });

    logger.info({ boardId: id, userId: session.user.id }, "Board deleted");
    revalidatePath("/boards");
    return { success: true, data: undefined };
  } catch (error) {
    logger.error({ error }, "Failed to delete board");
    return { success: false, error: "Failed to delete board" };
  }
}

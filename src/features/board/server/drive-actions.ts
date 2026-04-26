"use server";

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  saveToDrive,
  loadFromDrive,
  listDriveFiles,
  deleteFromDrive,
} from "@/lib/google-drive";
import { ActionResult } from "@/lib/types/action-result";
import { logSecurityEvent } from "@/lib/logger";

/**
 * ボードをGoogle Driveに保存
 */
export async function saveBoardToDrive(
  boardId: string,
  filename?: string
): Promise<ActionResult<{ fileId: string; webViewLink: string }>> {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return {
        success: false,
        error: "認証が必要です",
      };
    }

    // ボードの存在確認とアクセス権限チェック
    const board = await prisma.board.findFirst({
      where: {
        id: boardId,
        OR: [
          { ownerId: session.user.id },
          {
            members: {
              some: {
                userId: session.user.id,
                role: { in: ["owner", "editor"] },
              },
            },
          },
        ],
      },
      include: {
        objects: true,
      },
    });

    if (!board) {
      logSecurityEvent("UNAUTHORIZED_ACCESS", {
        userId: session.user.id,
        resource: "board",
        resourceId: boardId,
        action: "save_to_drive",
      });

      return {
        success: false,
        error: "ボードが見つからないか、アクセス権限がありません",
      };
    }

    // ボードデータを準備
    const boardData = {
      id: board.id,
      title: board.title,
      description: board.description,
      objects: board.objects,
      createdAt: board.createdAt,
      updatedAt: board.updatedAt,
    };

    // Google Driveに保存
    const driveFile = await saveToDrive(
      boardId,
      boardData,
      filename || `${board.title}.json`
    );

    return {
      success: true,
      data: {
        fileId: driveFile.id!,
        webViewLink: driveFile.webViewLink!,
      },
    };
  } catch (error) {
    console.error("Error saving board to Drive:", error);
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Google Driveへの保存に失敗しました",
    };
  }
}

/**
 * Google Driveからボードを読み込み
 */
export async function loadBoardFromDrive(
  fileId: string
): Promise<ActionResult<{ boardId: string }>> {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return {
        success: false,
        error: "認証が必要です",
      };
    }

    // Google Driveからデータを読み込み
    const boardData = await loadFromDrive(fileId) as any;

    // 新しいボードとして作成
    const board = await prisma.board.create({
      data: {
        title: `${boardData.title} (コピー)`,
        description: boardData.description,
        ownerId: session.user.id,
        objects: {
          create: boardData.objects.map((obj: any) => ({
            type: obj.type,
            data: obj.data,
            x: obj.x,
            y: obj.y,
            width: obj.width,
            height: obj.height,
            rotation: obj.rotation,
            zIndex: obj.zIndex,
            locked: obj.locked,
          })),
        },
      },
    });

    return {
      success: true,
      data: {
        boardId: board.id,
      },
    };
  } catch (error) {
    console.error("Error loading board from Drive:", error);
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Google Driveからの読み込みに失敗しました",
    };
  }
}

/**
 * Google Driveのファイル一覧を取得
 */
export async function getDriveFileList(): Promise<
  ActionResult<
    Array<{
      id: string;
      name: string;
      createdTime: string;
      modifiedTime: string;
      webViewLink: string;
    }>
  >
> {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return {
        success: false,
        error: "認証が必要です",
      };
    }

    const files = await listDriveFiles();

    return {
      success: true,
      data: files as any,
    };
  } catch (error) {
    console.error("Error listing Drive files:", error);
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "ファイル一覧の取得に失敗しました",
    };
  }
}

/**
 * Google Driveのファイルを削除
 */
export async function deleteDriveFile(
  fileId: string
): Promise<ActionResult<void>> {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return {
        success: false,
        error: "認証が必要です",
      };
    }

    await deleteFromDrive(fileId);

    return {
      success: true,
      data: undefined,
    };
  } catch (error) {
    console.error("Error deleting Drive file:", error);
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "ファイルの削除に失敗しました",
    };
  }
}

"use server";

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logger, logSecurityEvent } from "@/lib/logger";
import { ActionResult } from "@/lib/types/action-result";
import { revalidatePath } from "next/cache";
import { AddBoardMemberSchema, AddBoardMemberInput } from "../schema/board-schema";

export async function addBoardMember(
  input: AddBoardMemberInput
): Promise<ActionResult> {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      logSecurityEvent("unauthorized_member_add", { boardId: input.boardId });
      return { success: false, error: "Unauthorized" };
    }

    const validated = AddBoardMemberSchema.parse(input);

    const board = await prisma.board.findUnique({
      where: { id: validated.boardId },
      select: { ownerId: true },
    });

    if (!board) {
      return { success: false, error: "Board not found" };
    }

    if (board.ownerId !== session.user.id) {
      logSecurityEvent("forbidden_member_add", {
        boardId: validated.boardId,
        userId: session.user.id,
        ownerId: board.ownerId,
      });
      return { success: false, error: "Forbidden" };
    }

    await prisma.boardMember.create({
      data: {
        boardId: validated.boardId,
        userId: validated.userId,
        role: validated.role,
      },
    });

    logger.info(
      {
        boardId: validated.boardId,
        newMemberId: validated.userId,
        role: validated.role,
        userId: session.user.id,
      },
      "Board member added"
    );
    revalidatePath(`/boards/${validated.boardId}`);
    return { success: true, data: undefined };
  } catch (error) {
    logger.error({ error }, "Failed to add board member");
    return { success: false, error: "Failed to add board member" };
  }
}

export async function removeBoardMember(
  boardId: string,
  userId: string
): Promise<ActionResult> {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      logSecurityEvent("unauthorized_member_remove", { boardId });
      return { success: false, error: "Unauthorized" };
    }

    const board = await prisma.board.findUnique({
      where: { id: boardId },
      select: { ownerId: true },
    });

    if (!board) {
      return { success: false, error: "Board not found" };
    }

    if (board.ownerId !== session.user.id) {
      logSecurityEvent("forbidden_member_remove", {
        boardId,
        userId: session.user.id,
        ownerId: board.ownerId,
      });
      return { success: false, error: "Forbidden" };
    }

    await prisma.boardMember.delete({
      where: {
        boardId_userId: {
          boardId,
          userId,
        },
      },
    });

    logger.info(
      { boardId, removedMemberId: userId, userId: session.user.id },
      "Board member removed"
    );
    revalidatePath(`/boards/${boardId}`);
    return { success: true, data: undefined };
  } catch (error) {
    logger.error({ error }, "Failed to remove board member");
    return { success: false, error: "Failed to remove board member" };
  }
}

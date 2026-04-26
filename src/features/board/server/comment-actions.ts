"use server";

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logger, logSecurityEvent } from "@/lib/logger";
import { ActionResult } from "@/lib/types/action-result";
import { revalidatePath } from "next/cache";
import {
  CreateCommentSchema,
  UpdateCommentSchema,
  CreateCommentInput,
  UpdateCommentInput,
} from "../schema/board-schema";

export async function createComment(
  input: CreateCommentInput
): Promise<ActionResult<{ id: string }>> {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      logSecurityEvent("unauthorized_comment_create", { boardId: input.boardId });
      return { success: false, error: "Unauthorized" };
    }

    const validated = CreateCommentSchema.parse(input);

    const member = await prisma.boardMember.findUnique({
      where: {
        boardId_userId: {
          boardId: validated.boardId,
          userId: session.user.id,
        },
      },
    });

    if (!member) {
      logSecurityEvent("forbidden_comment_create", {
        boardId: validated.boardId,
        userId: session.user.id,
      });
      return { success: false, error: "Forbidden" };
    }

    const comment = await prisma.comment.create({
      data: {
        content: validated.content,
        x: validated.x,
        y: validated.y,
        boardId: validated.boardId,
        authorId: session.user.id,
      },
    });

    logger.info(
      { commentId: comment.id, boardId: validated.boardId, userId: session.user.id },
      "Comment created"
    );
    revalidatePath(`/boards/${validated.boardId}`);
    return { success: true, data: { id: comment.id } };
  } catch (error) {
    logger.error({ error }, "Failed to create comment");
    return { success: false, error: "Failed to create comment" };
  }
}

export async function updateComment(
  input: UpdateCommentInput
): Promise<ActionResult> {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      logSecurityEvent("unauthorized_comment_update", { commentId: input.id });
      return { success: false, error: "Unauthorized" };
    }

    const validated = UpdateCommentSchema.parse(input);

    const comment = await prisma.comment.findUnique({
      where: { id: validated.id },
      select: { authorId: true, boardId: true },
    });

    if (!comment) {
      return { success: false, error: "Comment not found" };
    }

    if (comment.authorId !== session.user.id) {
      logSecurityEvent("idor_comment_update", {
        commentId: validated.id,
        userId: session.user.id,
        authorId: comment.authorId,
      });
      return { success: false, error: "Forbidden" };
    }

    await prisma.comment.update({
      where: { id: validated.id },
      data: { content: validated.content },
    });

    logger.info(
      { commentId: validated.id, userId: session.user.id },
      "Comment updated"
    );
    revalidatePath(`/boards/${comment.boardId}`);
    return { success: true, data: undefined };
  } catch (error) {
    logger.error({ error }, "Failed to update comment");
    return { success: false, error: "Failed to update comment" };
  }
}

export async function deleteComment(id: string): Promise<ActionResult> {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      logSecurityEvent("unauthorized_comment_delete", { commentId: id });
      return { success: false, error: "Unauthorized" };
    }

    const comment = await prisma.comment.findUnique({
      where: { id },
      select: { authorId: true, boardId: true },
    });

    if (!comment) {
      return { success: false, error: "Comment not found" };
    }

    if (comment.authorId !== session.user.id) {
      logSecurityEvent("idor_comment_delete", {
        commentId: id,
        userId: session.user.id,
        authorId: comment.authorId,
      });
      return { success: false, error: "Forbidden" };
    }

    await prisma.comment.delete({ where: { id } });

    logger.info({ commentId: id, userId: session.user.id }, "Comment deleted");
    revalidatePath(`/boards/${comment.boardId}`);
    return { success: true, data: undefined };
  } catch (error) {
    logger.error({ error }, "Failed to delete comment");
    return { success: false, error: "Failed to delete comment" };
  }
}

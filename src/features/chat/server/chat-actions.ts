"use server";

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  createChatMessageSchema,
  addReactionSchema,
  removeReactionSchema,
  createPollSchema,
  voteSchema,
  type CreateChatMessageInput,
  type AddReactionInput,
  type RemoveReactionInput,
  type CreatePollInput,
  type VoteInput,
} from "../schema/chat-schema";
import { ActionResult } from "@/lib/types/action-result";
import { logSecurityEvent, logger } from "@/lib/logger";
import { ErrorCodes, createError } from "@/lib/types/error-codes";
import { checkRateLimit } from "@/lib/rate-limit";

/**
 * チャットメッセージを作成
 */
export async function createChatMessage(
  input: CreateChatMessageInput
): Promise<ActionResult<{ id: string; content: string; createdAt: Date; userId: string; user: { name: string | null; email: string } }>> {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return {
        success: false,
        error: createError(ErrorCodes.UNAUTHORIZED, "認証が必要です"),
      };
    }

    // Rate Limit チェック（1分間に10メッセージまで）
    const rateLimitKey = `chat:${session.user.id}`;
    if (!checkRateLimit(rateLimitKey, { interval: 60000, limit: 10 })) {
      logger.warn({
        userId: session.user.id,
        action: "create_chat_message",
        reason: "rate_limit_exceeded",
      }, "Rate limit exceeded for chat message");
      
      return {
        success: false,
        error: createError(
          ErrorCodes.RATE_LIMIT_EXCEEDED,
          "メッセージの送信回数が制限を超えました。しばらく待ってから再度お試しください。"
        ),
      };
    }

    // バリデーション
    const validated = createChatMessageSchema.parse(input);

    // ボードへのアクセス権限チェック
    const board = await prisma.board.findFirst({
      where: {
        id: validated.boardId,
        OR: [
          { ownerId: session.user.id },
          {
            members: {
              some: {
                userId: session.user.id,
              },
            },
          },
        ],
      },
    });

    if (!board) {
      logSecurityEvent("UNAUTHORIZED_ACCESS", {
        userId: session.user.id,
        resource: "board",
        resourceId: validated.boardId,
        action: "create_chat_message",
      });

      return {
        success: false,
        error: createError(
          ErrorCodes.FORBIDDEN,
          "ボードが見つからないか、アクセス権限がありません"
        ),
      };
    }

    // チャットメッセージを作成
    const message = await prisma.chatMessage.create({
      data: {
        content: validated.content,
        boardId: validated.boardId,
        userId: session.user.id,
      },
      include: {
        user: {
          select: {
            name: true,
            email: true,
          },
        },
      },
    });

    logger.info({
      messageId: message.id,
      userId: session.user.id,
      boardId: validated.boardId,
    }, "Chat message created");

    return {
      success: true,
      data: message,
    };
  } catch (error) {
    logger.error({
      error: error instanceof Error ? error.message : String(error),
      userId: (await auth())?.user?.id,
      input,
    }, "Error creating chat message");
    
    return {
      success: false,
      error: createError(
        ErrorCodes.INTERNAL_ERROR,
        error instanceof Error ? error.message : "チャットメッセージの作成に失敗しました"
      ),
    };
  }
}

/**
 * チャットメッセージ一覧を取得
 */
export async function getChatMessages(
  boardId: string,
  limit: number = 50
): Promise<ActionResult<Array<{ id: string; content: string; createdAt: Date; userId: string; user: { name: string | null; email: string } }>>> {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return {
        success: false,
        error: createError(ErrorCodes.UNAUTHORIZED, "認証が必要です"),
      };
    }

    // ボードへのアクセス権限チェック
    const board = await prisma.board.findFirst({
      where: {
        id: boardId,
        OR: [
          { ownerId: session.user.id },
          {
            members: {
              some: {
                userId: session.user.id,
              },
            },
          },
        ],
      },
    });

    if (!board) {
      logSecurityEvent("UNAUTHORIZED_ACCESS", {
        userId: session.user.id,
        resource: "board",
        resourceId: boardId,
        action: "get_chat_messages",
      });

      return {
        success: false,
        error: createError(
          ErrorCodes.FORBIDDEN,
          "ボードが見つからないか、アクセス権限がありません"
        ),
      };
    }

    // チャットメッセージを取得
    const messages = await prisma.chatMessage.findMany({
      where: {
        boardId,
      },
      orderBy: {
        createdAt: "asc",
      },
      take: limit,
      include: {
        user: {
          select: {
            name: true,
            email: true,
          },
        },
      },
    });

    logger.info({
      userId: session.user.id,
      boardId,
      messageCount: messages.length,
    }, "Chat messages retrieved");

    return {
      success: true,
      data: messages,
    };
  } catch (error) {
    logger.error({
      error: error instanceof Error ? error.message : String(error),
      userId: (await auth())?.user?.id,
      boardId,
    }, "Error getting chat messages");
    
    return {
      success: false,
      error: createError(
        ErrorCodes.INTERNAL_ERROR,
        "チャットメッセージの取得に失敗しました"
      ),
    };
  }
}

/**
 * リアクションを追加
 */
export async function addReaction(
  input: AddReactionInput
): Promise<ActionResult<{ id: string }>> {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return {
        success: false,
        error: createError(ErrorCodes.UNAUTHORIZED, "認証が必要です"),
      };
    }

    // Rate Limit チェック（1分間に30リアクションまで）
    const rateLimitKey = `reaction:${session.user.id}`;
    if (!checkRateLimit(rateLimitKey, { interval: 60000, limit: 30 })) {
      logger.warn({
        userId: session.user.id,
        action: "add_reaction",
        reason: "rate_limit_exceeded",
      }, "Rate limit exceeded for reaction");
      
      return {
        success: false,
        error: createError(
          ErrorCodes.RATE_LIMIT_EXCEEDED,
          "リアクションの追加回数が制限を超えました。しばらく待ってから再度お試しください。"
        ),
      };
    }

    // バリデーション
    const validated = addReactionSchema.parse(input);

    // オブジェクトの存在確認とアクセス権限チェック
    const object = await prisma.boardObject.findFirst({
      where: {
        id: validated.objectId,
      },
      include: {
        board: {
          include: {
            members: true,
          },
        },
      },
    });

    if (!object) {
      return {
        success: false,
        error: createError(ErrorCodes.NOT_FOUND, "オブジェクトが見つかりません"),
      };
    }

    // ボードへのアクセス権限チェック
    const hasAccess =
      object.board.ownerId === session.user.id ||
      object.board.members.some((m: { userId: string }) => m.userId === session.user.id);

    if (!hasAccess) {
      logSecurityEvent("UNAUTHORIZED_ACCESS", {
        userId: session.user.id,
        resource: "board_object",
        resourceId: validated.objectId,
        action: "add_reaction",
      });

      return {
        success: false,
        error: createError(ErrorCodes.FORBIDDEN, "アクセス権限がありません"),
      };
    }

    // リアクションを追加（既に存在する場合は何もしない）
    const reaction = await prisma.reaction.upsert({
      where: {
        objectId_userId_emoji: {
          objectId: validated.objectId,
          userId: session.user.id,
          emoji: validated.emoji,
        },
      },
      create: {
        boardId: object.boardId,
        objectId: validated.objectId,
        userId: session.user.id,
        emoji: validated.emoji,
      },
      update: {},
    });

    logger.info({
      reactionId: reaction.id,
      userId: session.user.id,
      objectId: validated.objectId,
      emoji: validated.emoji,
    }, "Reaction added");

    return {
      success: true,
      data: { id: reaction.id },
    };
  } catch (error) {
    logger.error({
      error: error instanceof Error ? error.message : String(error),
      userId: (await auth())?.user?.id,
      input,
    }, "Error adding reaction");
    
    return {
      success: false,
      error: createError(
        ErrorCodes.INTERNAL_ERROR,
        error instanceof Error ? error.message : "リアクションの追加に失敗しました"
      ),
    };
  }
}

/**
 * リアクションを削除
 */
export async function removeReaction(
  input: RemoveReactionInput
): Promise<ActionResult<void>> {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return {
        success: false,
        error: createError(ErrorCodes.UNAUTHORIZED, "認証が必要です"),
      };
    }

    // バリデーション
    const validated = removeReactionSchema.parse(input);

    // リアクションを削除
    await prisma.reaction.deleteMany({
      where: {
        objectId: validated.objectId,
        userId: session.user.id,
        emoji: validated.emoji,
      },
    });

    logger.info({
      userId: session.user.id,
      objectId: validated.objectId,
      emoji: validated.emoji,
    }, "Reaction removed");

    return {
      success: true,
      data: undefined,
    };
  } catch (error) {
    logger.error({
      error: error instanceof Error ? error.message : String(error),
      userId: (await auth())?.user?.id,
      input,
    }, "Error removing reaction");
    
    return {
      success: false,
      error: createError(
        ErrorCodes.INTERNAL_ERROR,
        "リアクションの削除に失敗しました"
      ),
    };
  }
}

/**
 * オブジェクトのリアクション一覧を取得
 */
export async function getReactions(
  objectId: string
): Promise<ActionResult<Array<{ emoji: string; count: number; users: Array<{ id: string; name: string | null; username: string | null; email: string }> }>>> {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return {
        success: false,
        error: createError(ErrorCodes.UNAUTHORIZED, "認証が必要です"),
      };
    }

    // リアクションを取得
    const reactions = await prisma.reaction.findMany({
      where: {
        objectId,
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            username: true,
            email: true,
          },
        },
      },
    });

    // 絵文字ごとにグループ化
    type ReactionUser = { id: string; name: string | null; username: string | null; email: string };
    type GroupedReaction = { emoji: string; count: number; users: ReactionUser[] };
    type ReactionWithUser = { emoji: string; user: ReactionUser };
    const grouped = reactions.reduce((acc: Record<string, GroupedReaction>, reaction: ReactionWithUser) => {
      if (!acc[reaction.emoji]) {
        acc[reaction.emoji] = {
          emoji: reaction.emoji,
          count: 0,
          users: [],
        };
      }
      acc[reaction.emoji].count++;
      acc[reaction.emoji].users.push(reaction.user);
      return acc;
    }, {});

    logger.info({
      userId: session.user.id,
      objectId,
      reactionCount: reactions.length,
    }, "Reactions retrieved");

    return {
      success: true,
      data: Object.values(grouped),
    };
  } catch (error) {
    logger.error({
      error: error instanceof Error ? error.message : String(error),
      userId: (await auth())?.user?.id,
      objectId,
    }, "Error getting reactions");
    
    return {
      success: false,
      error: createError(
        ErrorCodes.INTERNAL_ERROR,
        "リアクションの取得に失敗しました"
      ),
    };
  }
}

/**
 * 投票を作成
 */
export async function createPoll(
  input: CreatePollInput
): Promise<ActionResult<{ id: string }>> {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return {
        success: false,
        error: createError(ErrorCodes.UNAUTHORIZED, "認証が必要です"),
      };
    }

    // Rate Limit チェック（1分間に5投票まで）
    const rateLimitKey = `poll:${session.user.id}`;
    if (!checkRateLimit(rateLimitKey, { interval: 60000, limit: 5 })) {
      logger.warn({
        userId: session.user.id,
        action: "create_poll",
        reason: "rate_limit_exceeded",
      }, "Rate limit exceeded for poll creation");
      
      return {
        success: false,
        error: createError(
          ErrorCodes.RATE_LIMIT_EXCEEDED,
          "投票の作成回数が制限を超えました。しばらく待ってから再度お試しください。"
        ),
      };
    }

    // バリデーション
    const validated = createPollSchema.parse(input);

    // ボードへのアクセス権限チェック
    const board = await prisma.board.findFirst({
      where: {
        id: validated.boardId,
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
    });

    if (!board) {
      logSecurityEvent("UNAUTHORIZED_ACCESS", {
        userId: session.user.id,
        resource: "board",
        resourceId: validated.boardId,
        action: "create_poll",
      });

      return {
        success: false,
        error: createError(
          ErrorCodes.FORBIDDEN,
          "ボードが見つからないか、アクセス権限がありません"
        ),
      };
    }

    // 投票を作成
    const poll = await prisma.poll.create({
      data: {
        question: validated.question,
        options: JSON.stringify(validated.options),
        endTime: validated.endTime ? new Date(validated.endTime) : null,
        boardId: validated.boardId,
      },
    });

    logger.info({
      pollId: poll.id,
      userId: session.user.id,
      boardId: validated.boardId,
      question: validated.question,
    }, "Poll created");

    return {
      success: true,
      data: { id: poll.id },
    };
  } catch (error) {
    logger.error({
      error: error instanceof Error ? error.message : String(error),
      userId: (await auth())?.user?.id,
      input,
    }, "Error creating poll");
    
    return {
      success: false,
      error: createError(
        ErrorCodes.INTERNAL_ERROR,
        error instanceof Error ? error.message : "投票の作成に失敗しました"
      ),
    };
  }
}

/**
 * 投票する
 */
export async function vote(input: VoteInput): Promise<ActionResult<void>> {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return {
        success: false,
        error: createError(ErrorCodes.UNAUTHORIZED, "認証が必要です"),
      };
    }

    // Rate Limit チェック（1分間に20投票まで）
    const rateLimitKey = `vote:${session.user.id}`;
    if (!checkRateLimit(rateLimitKey, { interval: 60000, limit: 20 })) {
      logger.warn({
        userId: session.user.id,
        action: "vote",
        reason: "rate_limit_exceeded",
      }, "Rate limit exceeded for voting");
      
      return {
        success: false,
        error: createError(
          ErrorCodes.RATE_LIMIT_EXCEEDED,
          "投票の回数が制限を超えました。しばらく待ってから再度お試しください。"
        ),
      };
    }

    // バリデーション
    const validated = voteSchema.parse(input);

    // 投票の存在確認
    const poll = await prisma.poll.findUnique({
      where: {
        id: validated.pollId,
      },
    });

    if (!poll) {
      return {
        success: false,
        error: createError(ErrorCodes.NOT_FOUND, "投票が見つかりません"),
      };
    }

    // 投票期限チェック
    if (poll.endTime && poll.endTime < new Date()) {
      return {
        success: false,
        error: createError(ErrorCodes.POLL_EXPIRED, "投票期限が過ぎています"),
      };
    }

    // 投票を記録（既に投票している場合は更新）
    await prisma.vote.upsert({
      where: {
        pollId_userId: {
          pollId: validated.pollId,
          userId: session.user.id,
        },
      },
      create: {
        pollId: validated.pollId,
        userId: session.user.id,
        option: validated.option,
      },
      update: {
        option: validated.option,
      },
    });

    logger.info({
      userId: session.user.id,
      pollId: validated.pollId,
      option: validated.option,
    }, "Vote recorded");

    return {
      success: true,
      data: undefined,
    };
  } catch (error) {
    logger.error({
      error: error instanceof Error ? error.message : String(error),
      userId: (await auth())?.user?.id,
      input,
    }, "Error voting");
    
    return {
      success: false,
      error: createError(
        ErrorCodes.INTERNAL_ERROR,
        error instanceof Error ? error.message : "投票に失敗しました"
      ),
    };
  }
}

/**
 * 投票結果を取得
 */
export async function getPollResults(
  pollId: string
): Promise<ActionResult<{ question: string; options: string[]; votes: Record<string, number>; totalVotes: number; endTime: Date | null }>> {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return {
        success: false,
        error: createError(ErrorCodes.UNAUTHORIZED, "認証が必要です"),
      };
    }

    // 投票を取得
    const poll = await prisma.poll.findUnique({
      where: {
        id: pollId,
      },
      include: {
        votes: true,
      },
    });

    if (!poll) {
      return {
        success: false,
        error: createError(ErrorCodes.NOT_FOUND, "投票が見つかりません"),
      };
    }

    const options = JSON.parse(poll.options) as string[];

    // 投票結果を集計
    const votes = poll.votes.reduce((acc: Record<string, number>, vote: { option: string }) => {
      acc[vote.option] = (acc[vote.option] || 0) + 1;
      return acc;
    }, {});

    logger.info({
      userId: session.user.id,
      pollId,
      totalVotes: poll.votes.length,
    }, "Poll results retrieved");

    return {
      success: true,
      data: {
        question: poll.question,
        options,
        votes,
        totalVotes: poll.votes.length,
        endTime: poll.endTime,
      },
    };
  } catch (error) {
    logger.error({
      error: error instanceof Error ? error.message : String(error),
      userId: (await auth())?.user?.id,
      pollId,
    }, "Error getting poll results");
    
    return {
      success: false,
      error: createError(
        ErrorCodes.INTERNAL_ERROR,
        "投票結果の取得に失敗しました"
      ),
    };
  }
}

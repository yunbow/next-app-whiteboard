"use server";

import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { recordLoginHistory, getLoginHistory } from "../services/login-history-service";
import { ActionResult } from "@/lib/types/action-result";
import { ErrorCodes, createError } from "@/lib/types/error-codes";

/**
 * ログイン履歴を記録（ログイン成功後に呼び出す）
 */
export async function recordLoginAction(): Promise<ActionResult> {
  const session = await auth();
  if (!session?.user?.id) {
    return { success: false, error: "Unauthorized" };
  }

  try {
    const headersList = await headers();
    const userAgent = headersList.get("user-agent");
    // X-Forwarded-For または X-Real-IP からIPアドレスを取得
    const forwardedFor = headersList.get("x-forwarded-for");
    const realIp = headersList.get("x-real-ip");
    const ipAddress = forwardedFor?.split(",")[0]?.trim() || realIp || null;

    await recordLoginHistory({
      userId: session.user.id,
      ipAddress,
      userAgent,
      success: true,
    });

    return { success: true, data: undefined };
  } catch {
    return { success: false, error: createError(ErrorCodes.INTERNAL_ERROR, "ログイン履歴の記録に失敗しました") };
  }
}

export type LoginHistoryItem = {
  id: string;
  ipAddress: string | null;
  device: string | null;
  browser: string | null;
  os: string | null;
  success: boolean;
  createdAt: Date;
};

/**
 * ログイン履歴を取得
 */
export async function getLoginHistoryAction(
  limit = 20
): Promise<ActionResult<{ history: LoginHistoryItem[] }>> {
  const session = await auth();
  if (!session?.user?.id) {
    return { success: false, error: "Unauthorized" };
  }

  try {
    const history = await getLoginHistory(session.user.id, limit);
    return { success: true, data: { history } };
  } catch {
    return { success: false, error: createError(ErrorCodes.INTERNAL_ERROR, "ログイン履歴の取得に失敗しました") };
  }
}

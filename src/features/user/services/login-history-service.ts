import { prisma } from "@/lib/prisma";

type CreateLoginHistoryInput = {
  userId: string;
  ipAddress?: string | null;
  userAgent?: string | null;
  success?: boolean;
};

// User-Agentからデバイス情報を解析
function parseUserAgent(userAgent?: string | null) {
  if (!userAgent) {
    return { device: null, browser: null, os: null };
  }

  // デバイス判定
  let device = "desktop";
  if (/Mobile|Android|iPhone|iPad|iPod/i.test(userAgent)) {
    if (/iPad|Tablet/i.test(userAgent)) {
      device = "tablet";
    } else {
      device = "mobile";
    }
  }

  // ブラウザ判定
  let browser = "Unknown";
  if (/Edg\//i.test(userAgent)) {
    browser = "Edge";
  } else if (/Chrome\//i.test(userAgent)) {
    browser = "Chrome";
  } else if (/Safari\//i.test(userAgent) && !/Chrome/i.test(userAgent)) {
    browser = "Safari";
  } else if (/Firefox\//i.test(userAgent)) {
    browser = "Firefox";
  } else if (/MSIE|Trident/i.test(userAgent)) {
    browser = "Internet Explorer";
  }

  // OS判定
  let os = "Unknown";
  if (/Windows NT/i.test(userAgent)) {
    os = "Windows";
  } else if (/Mac OS X/i.test(userAgent)) {
    os = "macOS";
  } else if (/Linux/i.test(userAgent)) {
    os = "Linux";
  } else if (/Android/i.test(userAgent)) {
    os = "Android";
  } else if (/iOS|iPhone|iPad|iPod/i.test(userAgent)) {
    os = "iOS";
  }

  return { device, browser, os };
}

/**
 * ログイン履歴を記録
 */
export async function recordLoginHistory({
  userId,
  ipAddress,
  userAgent,
  success = true,
}: CreateLoginHistoryInput) {
  const { device, browser, os } = parseUserAgent(userAgent);

  return prisma.loginHistory.create({
    data: {
      userId,
      ipAddress,
      userAgent,
      device,
      browser,
      os,
      success,
    },
  });
}

/**
 * ログイン履歴を取得
 */
export async function getLoginHistory(userId: string, limit = 20) {
  return prisma.loginHistory.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take: limit,
    select: {
      id: true,
      ipAddress: true,
      device: true,
      browser: true,
      os: true,
      success: true,
      createdAt: true,
    },
  });
}

/**
 * 古いログイン履歴を削除（90日以上前）
 */
export async function cleanupOldLoginHistory() {
  const ninetyDaysAgo = new Date();
  ninetyDaysAgo.setDate(ninetyDaysAgo.getDate() - 90);

  return prisma.loginHistory.deleteMany({
    where: {
      createdAt: {
        lt: ninetyDaysAgo,
      },
    },
  });
}

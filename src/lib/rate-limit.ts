/**
 * シンプルなインメモリRate Limiter
 * 本番環境ではRedisなどの外部ストレージを使用することを推奨
 */

interface RateLimitRecord {
  count: number;
  resetTime: number;
}

const store = new Map<string, RateLimitRecord>();

// 定期的に古いレコードをクリーンアップ
setInterval(() => {
  const now = Date.now();
  for (const [key, record] of store.entries()) {
    if (record.resetTime < now) {
      store.delete(key);
    }
  }
}, 60000); // 1分ごと

export interface RateLimitOptions {
  /**
   * 制限期間（ミリ秒）
   */
  interval: number;
  /**
   * 期間内の最大リクエスト数
   */
  limit: number;
}

/**
 * Rate Limitをチェック
 * @param key ユニークなキー（例: userId, userId:action）
 * @param options Rate Limitオプション
 * @returns 制限内の場合true、制限超過の場合false
 */
export function checkRateLimit(
  key: string,
  options: RateLimitOptions
): boolean {
  const now = Date.now();
  const record = store.get(key);

  if (!record || record.resetTime < now) {
    // 新しいレコードを作成
    store.set(key, {
      count: 1,
      resetTime: now + options.interval,
    });
    return true;
  }

  if (record.count >= options.limit) {
    // 制限超過
    return false;
  }

  // カウントを増やす
  record.count++;
  return true;
}

/**
 * Rate Limitをリセット（テスト用）
 */
export function resetRateLimit(key: string): void {
  store.delete(key);
}

/**
 * すべてのRate Limitをクリア（テスト用）
 */
export function clearAllRateLimits(): void {
  store.clear();
}

/**
 * 残りのリクエスト数を取得
 */
export function getRemainingRequests(
  key: string,
  options: RateLimitOptions
): number {
  const now = Date.now();
  const record = store.get(key);

  if (!record || record.resetTime < now) {
    return options.limit;
  }

  return Math.max(0, options.limit - record.count);
}

/**
 * リセット時刻を取得
 */
export function getResetTime(key: string): number | null {
  const record = store.get(key);
  return record ? record.resetTime : null;
}

/**
 * アプリケーション全体で使用するエラーコード
 */
export const ErrorCodes = {
  // 認証エラー
  UNAUTHORIZED: "UNAUTHORIZED",
  FORBIDDEN: "FORBIDDEN",
  SESSION_EXPIRED: "SESSION_EXPIRED",
  
  // バリデーションエラー
  INVALID_INPUT: "INVALID_INPUT",
  VALIDATION_ERROR: "VALIDATION_ERROR",
  
  // リソースエラー
  NOT_FOUND: "NOT_FOUND",
  ALREADY_EXISTS: "ALREADY_EXISTS",
  RESOURCE_CONFLICT: "RESOURCE_CONFLICT",
  
  // ビジネスロジックエラー
  POLL_EXPIRED: "POLL_EXPIRED",
  RATE_LIMIT_EXCEEDED: "RATE_LIMIT_EXCEEDED",
  INSUFFICIENT_PERMISSIONS: "INSUFFICIENT_PERMISSIONS",
  
  // システムエラー
  INTERNAL_ERROR: "INTERNAL_ERROR",
  DATABASE_ERROR: "DATABASE_ERROR",
  EXTERNAL_SERVICE_ERROR: "EXTERNAL_SERVICE_ERROR",
} as const;

export type ErrorCode = typeof ErrorCodes[keyof typeof ErrorCodes];

/**
 * API エラーの構造
 */
export interface ApiError {
  code: ErrorCode;
  message: string;
  details?: Record<string, any>;
}

/**
 * エラーコードに対応するHTTPステータスコード
 */
export const ErrorCodeToHttpStatus: Record<ErrorCode, number> = {
  // 認証エラー
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  SESSION_EXPIRED: 401,
  
  // バリデーションエラー
  INVALID_INPUT: 400,
  VALIDATION_ERROR: 422,
  
  // リソースエラー
  NOT_FOUND: 404,
  ALREADY_EXISTS: 409,
  RESOURCE_CONFLICT: 409,
  
  // ビジネスロジックエラー
  POLL_EXPIRED: 400,
  RATE_LIMIT_EXCEEDED: 429,
  INSUFFICIENT_PERMISSIONS: 403,
  
  // システムエラー
  INTERNAL_ERROR: 500,
  DATABASE_ERROR: 500,
  EXTERNAL_SERVICE_ERROR: 502,
};

/**
 * エラーを作成するヘルパー関数
 */
export function createError(
  code: ErrorCode,
  message: string,
  details?: Record<string, any>
): ApiError {
  return {
    code,
    message,
    details,
  };
}

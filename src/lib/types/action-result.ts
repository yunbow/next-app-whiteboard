import { ApiError } from "./error-codes";

export type ActionResult<T = void> =
  | { success: true; data: T }
  | { success: false; error: ApiError | string }; // 後方互換性のためstringも許可

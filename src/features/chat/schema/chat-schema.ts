import { z } from "zod";

// チャットメッセージ作成
export const createChatMessageSchema = z.object({
  boardId: z.string().min(1, "ボードIDは必須です"),
  content: z.string().min(1, "メッセージは必須です").max(1000, "メッセージは1000文字以内で入力してください"),
});

export type CreateChatMessageInput = z.infer<typeof createChatMessageSchema>;

// リアクション追加
export const addReactionSchema = z.object({
  objectId: z.string().min(1, "オブジェクトIDは必須です"),
  emoji: z.string().min(1, "絵文字は必須です").max(10, "絵文字は10文字以内で入力してください"),
});

export type AddReactionInput = z.infer<typeof addReactionSchema>;

// リアクション削除
export const removeReactionSchema = z.object({
  objectId: z.string().min(1, "オブジェクトIDは必須です"),
  emoji: z.string().min(1, "絵文字は必須です"),
});

export type RemoveReactionInput = z.infer<typeof removeReactionSchema>;

// 投票作成
export const createPollSchema = z.object({
  boardId: z.string().min(1, "ボードIDは必須です"),
  question: z.string().min(1, "質問は必須です").max(500, "質問は500文字以内で入力してください"),
  options: z.array(z.string().min(1).max(200)).min(2, "選択肢は2つ以上必要です").max(10, "選択肢は10個まで設定できます"),
  endTime: z.string().datetime().optional(),
});

export type CreatePollInput = z.infer<typeof createPollSchema>;

// 投票
export const voteSchema = z.object({
  pollId: z.string().min(1, "投票IDは必須です"),
  option: z.string().min(1, "選択肢は必須です"),
});

export type VoteInput = z.infer<typeof voteSchema>;

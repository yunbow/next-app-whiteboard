import { z } from "zod";

export const createBoardSchema = z.object({
  title: z.string().min(1, "タイトルを入力してください").max(100),
  description: z.string().max(500).optional(),
});

export type CreateBoardInput = z.infer<typeof createBoardSchema>;

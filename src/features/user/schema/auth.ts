import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().email("有効なメールアドレスを入力してください"),
  password: z.string().min(8, "パスワードは8文字以上である必要があります"),
});

export const registerSchema = z.object({
  email: z.string().email("有効なメールアドレスを入力してください"),
});

export const completeRegistrationSchema = z.object({
  name: z.string().min(1, "名前を入力してください"),
  password: z.string().min(8, "パスワードは8文字以上である必要があります"),
  confirmPassword: z.string(),
}).refine((data) => data.password === data.confirmPassword, {
  message: "パスワードが一致しません",
  path: ["confirmPassword"],
});

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type CompleteRegistrationInput = z.infer<typeof completeRegistrationSchema>;

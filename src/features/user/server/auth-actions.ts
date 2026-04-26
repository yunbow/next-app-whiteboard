"use server";

import { hash } from "bcryptjs";
import { headers } from "next/headers";
import { signIn } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { loginSchema, registerSchema } from "../schema/auth-schema";
import { completeRegistrationSchema } from "../schema/auth";
import type { ActionResult } from "@/lib/types/action-result";
import { logger } from "@/lib/logger";
import { checkRateLimit } from "@/lib/rate-limit";

export async function loginAction(
  email: string,
  password: string
): Promise<ActionResult> {
  const ip = (await headers()).get("x-forwarded-for") ?? "unknown";
  if (!checkRateLimit(`auth:login:${ip}`, { limit: 10, interval: 60_000 })) {
    return { success: false, error: "Too many attempts. Please try again later." };
  }

  try {
    const validated = loginSchema.parse({ email, password });

    await signIn("credentials", {
      email: validated.email,
      password: validated.password,
      redirect: false,
    });

    return { success: true, data: undefined };
  } catch (error) {
    logger.error({ error }, "Login failed");
    return { success: false, error: "ログインに失敗しました" };
  }
}

function generateUsername(): string {
  const chars = "abcdefghijklmnopqrstuvwxyz0123456789";
  let suffix = "";
  for (let i = 0; i < 10; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `user_${suffix}`;
}

async function generateUniqueUsername(): Promise<string> {
  for (let i = 0; i < 5; i++) {
    const username = generateUsername();
    const existing = await prisma.user.findUnique({ where: { username } });
    if (!existing) return username;
  }
  return `user_${Date.now()}`;
}

export async function registerAction(
  name: string,
  email: string,
  password: string,
  confirmPassword: string
): Promise<ActionResult> {
  const ip = (await headers()).get("x-forwarded-for") ?? "unknown";
  if (!checkRateLimit(`auth:register:${ip}`, { limit: 5, interval: 60_000 })) {
    return { success: false, error: "Too many attempts. Please try again later." };
  }

  try {
    const validated = registerSchema.parse({ name, email, password, confirmPassword });

    // 既存メールチェック
    const existingEmail = await prisma.user.findUnique({
      where: { email: validated.email },
    });

    if (existingEmail) {
      return { success: false, error: "このメールアドレスは既に登録されています" };
    }

    // パスワードハッシュ化
    const hashedPassword = await hash(validated.password, 10);
    const username = await generateUniqueUsername();

    // ユーザー作成
    await prisma.user.create({
      data: {
        username,
        email: validated.email,
        name: validated.name,
        password: hashedPassword,
        emailVerified: new Date(),
      },
    });

    return { success: true, data: undefined };
  } catch (error) {
    logger.error({ error }, "Registration failed");
    return { success: false, error: "登録に失敗しました" };
  }
}

export async function completeRegistrationAction(
  token: string,
  name: string,
  password: string,
  confirmPassword: string,
): Promise<ActionResult> {
  const ip = (await headers()).get("x-forwarded-for") ?? "unknown";
  if (!checkRateLimit(`auth:complete-registration:${ip}`, { limit: 10, interval: 60_000 })) {
    return { success: false, error: "Too many attempts. Please try again later." };
  }

  try {
    const validated = completeRegistrationSchema.parse({ name, password, confirmPassword });

    const verification = await prisma.verificationToken.findUnique({
      where: { token },
    });
    if (!verification) {
      return { success: false, error: "無効なトークンです" };
    }
    if (verification.expires < new Date()) {
      // 期限切れトークンは即時破棄して再利用を防ぐ
      await prisma.verificationToken.deleteMany({ where: { token } });
      return { success: false, error: "トークンの有効期限が切れています" };
    }

    const email = verification.identifier;
    const hashedPassword = await hash(validated.password, 10);
    const username = await generateUniqueUsername();

    // upsert: 事前に email-only レジスタで User が作られている場合と、
    // 完全に新規ユーザーの場合の双方を一回のクエリで扱う
    await prisma.user.upsert({
      where: { email },
      create: {
        username,
        email,
        name: validated.name,
        password: hashedPassword,
        emailVerified: new Date(),
      },
      update: {
        name: validated.name,
        password: hashedPassword,
        emailVerified: new Date(),
      },
    });

    // トークンは一度きり: 成功時に必ず削除
    await prisma.verificationToken.deleteMany({ where: { token } });

    return { success: true, data: undefined };
  } catch (error) {
    logger.error({ error }, "Complete registration failed");
    return { success: false, error: "登録の完了に失敗しました" };
  }
}

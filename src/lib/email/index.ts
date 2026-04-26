import "server-only";
import nodemailer from "nodemailer";
import { env } from "@/lib/config/env";
import { logger } from "@/lib/logger";

const transporter = nodemailer.createTransport({
  host: env.SMTP_HOST,
  port: Number(env.SMTP_PORT),
  secure: false,
  auth: {
    user: env.SMTP_USER,
    pass: env.SMTP_PASSWORD,
  },
});

export async function sendEmail({
  to,
  subject,
  html,
}: {
  to: string;
  subject: string;
  html: string;
}) {
  try {
    await transporter.sendMail({
      from: `"${env.SMTP_FROM_NAME}" <${env.SMTP_FROM_EMAIL}>`,
      to,
      subject,
      html,
    });
    logger.info({ to, subject }, "Email sent successfully");
  } catch (error) {
    logger.error({ error, to, subject }, "Failed to send email");
    throw error;
  }
}

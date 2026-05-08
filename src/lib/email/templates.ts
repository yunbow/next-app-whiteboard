import "server-only";

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

export function getVerificationEmailTemplate(
  name: string,
  verificationUrl: string
): string {
  return `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <title>メールアドレスの確認</title>
      </head>
      <body style="font-family: sans-serif; line-height: 1.6; color: #333;">
        <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
          <h1 style="color: #2563eb;">メールアドレスの確認</h1>
          <p>こんにちは、${escapeHtml(name)}さん</p>
          <p>以下のリンクをクリックして、メールアドレスの確認を完了してください。</p>
          <p style="margin: 30px 0;">
            <a href="${escapeHtml(verificationUrl)}"
               style="background-color: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 4px; display: inline-block;">
              メールアドレスを確認する
            </a>
          </p>
          <p style="color: #666; font-size: 14px;">
            このリンクは24時間有効です。<br>
            もしこのメールに心当たりがない場合は、無視してください。
          </p>
        </div>
      </body>
    </html>
  `;
}

export function getPasswordResetEmailTemplate(
  name: string,
  resetUrl: string
): string {
  return `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <title>パスワードのリセット</title>
      </head>
      <body style="font-family: sans-serif; line-height: 1.6; color: #333;">
        <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
          <h1 style="color: #2563eb;">パスワードのリセット</h1>
          <p>こんにちは、${escapeHtml(name)}さん</p>
          <p>以下のリンクをクリックして、パスワードをリセットしてください。</p>
          <p style="margin: 30px 0;">
            <a href="${escapeHtml(resetUrl)}"
               style="background-color: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 4px; display: inline-block;">
              パスワードをリセットする
            </a>
          </p>
          <p style="color: #666; font-size: 14px;">
            このリンクは24時間有効です。<br>
            もしこのメールに心当たりがない場合は、無視してください。
          </p>
        </div>
      </body>
    </html>
  `;
}

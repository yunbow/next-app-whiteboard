import { google } from "googleapis";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

/**
 * Google Drive APIクライアントを取得
 */
export async function getDriveClient() {
  const session = await auth();
  
  if (!session?.user?.id) {
    throw new Error("認証が必要です");
  }

  // OAuth2クライアントの設定
  const oauth2Client = new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    process.env.AUTH_URL
  );

  // アクセストークンを設定（NextAuthから取得）
  const account = await prisma.account.findFirst({
    where: {
      userId: session.user.id,
      provider: "google",
    },
  });

  if (!account?.access_token) {
    throw new Error("Google アカウントが連携されていません");
  }

  oauth2Client.setCredentials({
    access_token: account.access_token,
    refresh_token: account.refresh_token,
  });

  return google.drive({ version: "v3", auth: oauth2Client });
}

/**
 * ボードデータをGoogle Driveに保存
 */
export async function saveToDrive(
  boardId: string,
  boardData: any,
  filename: string
) {
  const drive = await getDriveClient();

  const fileMetadata = {
    name: filename,
    mimeType: "application/json",
  };

  const media = {
    mimeType: "application/json",
    body: JSON.stringify(boardData),
  };

  const response = await drive.files.create({
    requestBody: fileMetadata,
    media: media,
    fields: "id, name, webViewLink",
  });

  return response.data;
}

/**
 * Google Driveからボードデータを読み込み
 */
export async function loadFromDrive(fileId: string) {
  const drive = await getDriveClient();

  const response = await drive.files.get({
    fileId: fileId,
    alt: "media",
  });

  return response.data;
}

/**
 * Google Driveのファイル一覧を取得
 */
export async function listDriveFiles() {
  const drive = await getDriveClient();

  const response = await drive.files.list({
    pageSize: 10,
    fields: "files(id, name, createdTime, modifiedTime, webViewLink)",
    q: "mimeType='application/json' and trashed=false",
    orderBy: "modifiedTime desc",
  });

  return response.data.files || [];
}

/**
 * Google Driveのファイルを削除
 */
export async function deleteFromDrive(fileId: string) {
  const drive = await getDriveClient();

  await drive.files.delete({
    fileId: fileId,
  });
}

# ローカル環境構築手順

Next.js + Socket.IO + Prisma 構成のホワイトボードアプリを、ローカルマシンで動かすための手順です。

## 1. 前提環境

| ツール   | 推奨バージョン | 備考                                       |
| -------- | -------------- | ------------------------------------------ |
| Node.js  | 22.x           | Dockerfile が `node:22-alpine` を使用      |
| npm      | 10.x 以上      | `package-lock.json` でロック済み           |
| Git      | 任意           | サブモジュール (`docs/ai-dev-os` 等) 取得用 |

`.npmrc` で `prefer-offline=true` 等を設定済みのため、追加設定は不要です。

## 2. リポジトリ取得

```bash
git clone <このリポジトリの URL>
cd next-app-whiteboard
git submodule update --init --recursive
```

`.gitmodules` にサブモジュール (`docs/ai-dev-os`, `.claude/plugins/ai-dev-os`) が定義されているため、必ず `--recursive` で取得してください。

## 3. 依存パッケージのインストール

```bash
npm ci
```

`postinstall` で `prisma generate` が自動実行され、Prisma Client が生成されます。

## 4. 環境変数の設定

`.env.example` をコピーして `.env` を作成します。

```bash
cp .env.example .env
```

最低限ローカル起動に必要なのは以下です。

| キー              | 値の例                              | 用途                            |
| ----------------- | ----------------------------------- | ------------------------------- |
| `NODE_ENV`        | `development`                       | 開発モード                      |
| `DATABASE_URL`    | `file:./dev.db`                     | SQLite ファイル DB              |
| `NEXTAUTH_SECRET` | `openssl rand -base64 32` で生成    | セッション JWT 署名鍵 (必須)    |
| `NEXTAUTH_URL`    | `http://localhost:3000`             | コールバック URL                |
| `NEXT_PUBLIC_APP_URL` | `http://localhost:3000`         | Socket.IO の CORS origin に使用 |

OAuth (Google / GitHub) や SMTP は使用する機能に応じて任意で設定してください。空のままでもアプリは起動します。

`NEXTAUTH_SECRET` 未設定だと `server.mjs` の Socket.IO 認証ミドルウェアがセッションを復号できず、ボードに参加できません。必ず設定してください。

## 5. データベースのセットアップ

SQLite を使用するため追加のサーバ起動は不要です。マイグレーションを適用します。

```bash
npm run db:migrate:dev
```

`prisma/dev.db` が生成され、既存マイグレーション (`20260223032237_init` など) が適用されます。

状態確認:

```bash
npm run db:migrate:status
```

## 6. 開発サーバの起動

```bash
npm run dev
```

`server.mjs` が起動し、Next.js (App Router) と Socket.IO が同一プロセス・同一ポート (`http://localhost:3000`) で待受けます。`next dev` ではなくカスタムサーバを使う点に注意してください。

ブラウザで `http://localhost:3000` を開けば動作確認できます。

## 7. 動作確認用コマンド

| 目的              | コマンド                  |
| ----------------- | ------------------------- |
| Lint              | `npm run lint`            |
| 単体テスト (Vitest) | `npm run test:run`        |
| E2E (Playwright)  | `npm run test:e2e`        |
| 本番ビルド検証    | `npm run build`           |
| バンドル解析      | `npm run analyze`         |

Playwright を初回実行する場合は、別途 `npx playwright install` でブラウザバイナリの取得が必要です。

## 8. よくあるトラブル

- **`PrismaClientInitializationError`**: `.env` の `DATABASE_URL` 未設定、または `npm run db:migrate:dev` 未実行が原因。手順 4 と 5 を確認してください。
- **Socket.IO 接続後すぐ切断される (`UNAUTHORIZED`)**: `NEXTAUTH_SECRET` が未設定、またはログイン前にボードへ接続している可能性があります。サインイン後に再試行してください。
- **ポート 3000 が使用中**: `server.mjs` 冒頭の `port = 3000` を変更するか、競合プロセスを停止してください。`NEXTAUTH_URL` / `NEXT_PUBLIC_APP_URL` も合わせて変更が必要です。

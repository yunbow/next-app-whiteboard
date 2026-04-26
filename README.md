# next-app-whiteboard

Next.js (App Router) + Socket.IO + Prisma で構築された、リアルタイム共同編集ホワイトボードアプリです。

## 主な機能

- **リアルタイム共同編集**: Socket.IO によるオブジェクト作成 / 更新 / 削除のライブ同期
- **マルチカーソル**: 同一ボード内の他ユーザーのカーソル位置を表示
- **描画ツール**: ペン、図形、テキスト、画像のホワイトボードオブジェクト
- **権限管理**: ボードごとに `owner` / `editor` / `viewer` のロールを付与
- **チャット / リアクション / 投票**: ボード内コミュニケーション機能
- **コメント**: ボード上の任意座標にピン留めコメント
- **認証**: NextAuth v5 (Email + Password / Google / GitHub OAuth)

## 技術スタック

| レイヤ          | 採用技術                                              |
| --------------- | ----------------------------------------------------- |
| フレームワーク  | Next.js 16 (App Router) / React 19                    |
| サーバ          | カスタム Node サーバ (`server.mjs`) + Socket.IO       |
| 認証            | NextAuth v5 (`@auth/prisma-adapter`)                  |
| DB / ORM        | Prisma 6 + SQLite (開発) / PostgreSQL (本番想定)      |
| UI              | Tailwind CSS v4 / Radix UI / shadcn 系コンポーネント  |
| フォーム / 検証 | React Hook Form + Zod                                 |
| 状態管理        | TanStack Query                                        |
| ロギング        | Pino                                                  |
| テスト          | Vitest (単体) / Playwright (E2E) / MSW (API モック)   |

## ディレクトリ構成

```
.
├── server.mjs              # Next.js + Socket.IO カスタムサーバ
├── prisma/                 # schema.prisma, migrations, dev.db
├── src/
│   ├── app/
│   │   ├── (public)/       # 未認証アクセス可ルート (login, register, about, etc.)
│   │   ├── (protected)/    # 認証必須ルート (boards, settings, users, etc.)
│   │   └── api/            # Route Handlers
│   ├── features/           # 機能単位のドメインロジック (board, chat, whiteboard, etc.)
│   ├── components/         # 共通 UI コンポーネント
│   ├── lib/                # ユーティリティ・Prisma クライアント等
│   ├── middleware.ts       # 認証ミドルウェア
│   └── types/              # 共通型定義
├── tests/                  # Playwright E2E テスト
└── docs/
    ├── usages/             # セットアップ手順などの利用ドキュメント
    └── ai-dev-os/          # AI DEV OS ガイドライン (サブモジュール)
```

## セットアップ

ローカル環境構築の詳細手順は [docs/usages/local-setup.md](docs/usages/local-setup.md) を参照してください。
最短ルートは以下の通りです。

```bash
git clone <repo-url>
cd next-app-whiteboard
git submodule update --init --recursive
npm ci
cp .env.example .env       # NEXTAUTH_SECRET 等を設定
npm run db:migrate:dev
npm run dev
```

`http://localhost:3000` でアプリが起動します。

## よく使うコマンド

| 目的             | コマンド                       |
| ---------------- | ------------------------------ |
| 開発サーバ起動   | `npm run dev`                  |
| 本番ビルド       | `npm run build`                |
| 本番起動         | `npm start`                    |
| Lint             | `npm run lint`                 |
| 単体テスト       | `npm run test:run`             |
| 単体テスト監視   | `npm run test:watch`           |
| E2E テスト       | `npm run test:e2e`             |
| マイグレーション | `npm run db:migrate:dev`       |
| マイグレーション状態 | `npm run db:migrate:status` |
| バンドル解析     | `npm run analyze`              |

## 環境変数

`.env.example` に設定可能な全キーを記載しています。ローカル動作の必須キーは以下です。

- `DATABASE_URL` — SQLite ファイルパス (`file:./dev.db`)
- `NEXTAUTH_SECRET` — `openssl rand -base64 32` で生成
- `NEXTAUTH_URL` — `http://localhost:3000`
- `NEXT_PUBLIC_APP_URL` — `http://localhost:3000` (Socket.IO の CORS origin)

OAuth (Google / GitHub) と SMTP は使用する機能に応じて任意で設定します。

## デプロイ

`Dockerfile` (multi-stage build) を同梱しています。Node.js 22 ベースで `prisma generate` → `next build` → minimal runner stage の構成です。`/api/health` への HEALTHCHECK が設定済みです。

## ライセンス

[MIT License](LICENSE)

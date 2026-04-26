# next-app-whiteboard

Next.js (App Router) + Socket.IO + Prisma で構築された、リアルタイム共同編集ホワイトボードアプリです。

## 主な機能

### ホワイトボード
- **描画ツール**: ペン・図形 (矩形・円・直線)・テキスト・画像
- **画像アップロード**: ファイル選択 → MinIO/R2 にアップロードしてボード上に配置
- **レイヤーパネル**: オブジェクトの重なり順・表示/非表示・ロックを管理
- **テンプレート**: 事前定義レイアウトをワンクリックで適用 (Basic+)
- **ミニマップ**: ボード全体の俯瞰ビュー (Premium)
- **エクスポート**: PNG / JPG / PDF / SVG 形式でダウンロード (Premium)

### リアルタイムコラボレーション
- **Socket.IO 同期**: オブジェクト作成・更新・削除をリアルタイムに全参加者へ broadcast
- **マルチカーソル**: 同一ボード内の他ユーザーのカーソル位置を表示
- **LWW 競合解決**: サーバータイムスタンプを基準に Last-Write-Wins でオブジェクトの状態を収束
- **オートセーブ**: 30 秒ごとに DB へ自動保存

### アクセス制御
- **ロール**: `owner` / `editor` / `viewer` をボード単位で付与
- **公開ボード**: `isPublic` + `publicRole` による URL 共有。閲覧 or 編集参加を選択
- **JWT 認証**: Socket.IO ハンドシェイク時にサーバー側でセッション Cookie を復号して認証

### コミュニケーション
- **コメント**: ボード上の任意座標にピン留め・解決済みマーク (Basic+)
- **チャット**: ボード内リアルタイムメッセージ (Premium)
- **投票**: アンケート作成・リアルタイム集計 (Premium)

### ボード管理
- **フィルタ**: すべて / 自分が作成 / 共有済み / 公開中 / 非公開
- **ソート**: 更新日・作成日・タイトルの昇降順
- **ページネーション**: 12件/ページ (ボード一覧・公開探索)
- **公開ボード探索**: `/explore` でキーワード検索・参加

### 認証・アカウント
- **認証**: Auth.js v5 — Email + Password / Google OAuth / GitHub OAuth
- **ログイン履歴**: デバイス・ブラウザ・IP アドレスを記録 (20件/ページ)
- **プロフィール編集**: 表示名・ユーザー名・アバター変更

### 課金 (Stripe)
| プラン | ボード上限 | コラボ | コメント | テンプレ | チャット・投票・エクスポート・Drive・ミニマップ |
|--------|-----------|--------|---------|---------|------|
| FREE   | 5 枚      | ○      | ×       | ×       | ×    |
| BASIC  | 20 枚     | ○      | ○       | ○       | ×    |
| PREMIUM| 無制限    | ○      | ○       | ○       | ○    |

---

## 技術スタック

| レイヤ          | 採用技術                                              |
| --------------- | ----------------------------------------------------- |
| フレームワーク  | Next.js 16 (App Router) / React 19                    |
| サーバ          | カスタム Node サーバ (`server.mjs`) + Socket.IO 4     |
| 認証            | Auth.js v5 (`next-auth@5.0.0-beta` / `@auth/prisma-adapter`) |
| DB / ORM        | PostgreSQL + Prisma 6                                 |
| オブジェクトストレージ | Cloudflare R2 / MinIO (S3 互換)                |
| 課金            | Stripe (ローカルは stripe-mock)                       |
| UI              | Tailwind CSS v4 / Radix UI / shadcn 系コンポーネント  |
| フォーム / 検証 | React Hook Form + Zod                                 |
| ロギング        | Pino                                                  |
| テスト          | Vitest (単体) / Playwright (E2E) / MSW (API モック)   |

---

## ディレクトリ構成

```
.
├── server.mjs              # Next.js + Socket.IO カスタムサーバ
├── prisma/                 # schema.prisma, migrations, seed.ts
├── scripts/                # 静的画像アップロード等のユーティリティスクリプト
├── src/
│   ├── app/
│   │   ├── (public)/       # 未認証アクセス可ルート (login, register, about, ...)
│   │   ├── (protected)/    # 認証必須ルート
│   │   │   ├── boards/     # ボード一覧・新規作成・ホワイトボード
│   │   │   ├── explore/    # 公開ボード探索
│   │   │   ├── dashboard/  # ダッシュボード
│   │   │   ├── settings/   # アカウント・課金・ログイン履歴
│   │   │   └── users/      # ユーザープロフィール
│   │   └── api/            # Route Handlers (upload, health, auth, webhooks)
│   ├── features/           # 機能単位のドメインロジック
│   │   ├── board/          # ボード Server Actions・スキーマ・コンポーネント
│   │   ├── billing/        # Stripe 課金
│   │   ├── chat/           # チャット・投票
│   │   ├── whiteboard/     # キャンバス・ツール・Socket フック・エクスポート
│   │   └── user/           # 認証・プロフィール・ログイン履歴
│   ├── components/         # 共通 UI コンポーネント
│   ├── lib/                # Prisma クライアント・auth 設定・ロガー・ストレージ等
│   └── middleware.ts        # 認証ミドルウェア
├── tests/                  # Playwright E2E テスト
└── docs/
    ├── usages/             # セットアップ手順などの利用ドキュメント
    └── ai-dev-os/          # AI DEV OS ガイドライン (サブモジュール)
```

---

## セットアップ

ローカル環境構築の詳細手順は [docs/usages/local-setup.md](docs/usages/local-setup.md) を参照してください。

**前提**: Node.js 22.x / Docker Desktop

```bash
git clone <repo-url>
cd next-app-whiteboard
git submodule update --init --recursive
npm ci
cp .env.example .env          # AUTH_SECRET を生成・設定 (下記参照)
docker compose up -d          # PostgreSQL / MinIO / stripe-mock を起動
npm run db:migrate:dev        # マイグレーション適用
npm run db:seed:dev           # テストデータ投入
npm run dev                   # 開発サーバ起動
```

`AUTH_SECRET` は以下で生成します:

```bash
openssl rand -base64 48
```

`http://localhost:3000` でアプリが起動します。

---

## よく使うコマンド

| 目的                   | コマンド                        |
| ---------------------- | ------------------------------- |
| 開発サーバ起動         | `npm run dev`                   |
| 本番ビルド             | `npm run build`                 |
| 本番起動               | `npm start`                     |
| Lint                   | `npm run lint`                  |
| 型チェック             | `npm run type-check`            |
| 単体テスト             | `npm run test:run`              |
| 単体テスト監視         | `npm run test:watch`            |
| E2E テスト             | `npm run test:e2e`              |
| マイグレーション (dev) | `npm run db:migrate:dev`        |
| マイグレーション (本番)| `npm run db:migrate:deploy`     |
| マイグレーション状態   | `npm run db:migrate:status`     |
| テストデータ投入       | `npm run db:seed:dev`           |
| 静的画像アップロード   | `npm run upload:static`         |
| バンドル解析           | `npm run analyze`               |

---

## 環境変数

`.env.example` に設定可能な全キーを記載しています。**必須キーは `AUTH_SECRET` のみ**で、それ以外はデフォルト値のまま動作します。

| キー                   | 説明                                            |
| ---------------------- | ----------------------------------------------- |
| `AUTH_SECRET`          | セッション暗号化キー。`openssl rand -base64 48` で生成 (必須) |
| `AUTH_URL`             | Auth.js コールバック URL。デフォルト `http://localhost:3000` |
| `DATABASE_URL`         | PostgreSQL 接続文字列。Docker デフォルト値あり  |
| `R2_*`                 | MinIO / Cloudflare R2 設定。Docker デフォルト値あり |
| `STRIPE_*`             | Stripe 設定。stripe-mock のデフォルト値あり     |
| `GOOGLE_CLIENT_ID/SECRET` | Google OAuth (任意)                          |
| `GITHUB_CLIENT_ID/SECRET` | GitHub OAuth (任意)                          |
| `SMTP_*`               | メール送信 (任意)                               |

---

## デプロイ

`Dockerfile` (multi-stage build) を同梱しています。Node.js 22 ベースで `prisma generate` → `next build` → minimal runner stage の構成です。`/api/health` への HEALTHCHECK が設定済みです。

本番環境では `R2_*` に Cloudflare R2 の実認証情報を設定し、`STRIPE_MOCK_URL` を unset にしてください。

---

## ライセンス

[MIT License](LICENSE)

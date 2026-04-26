# ローカル環境構築手順

Next.js + Socket.IO + Prisma 構成のホワイトボードアプリをローカルで動かすための手順です。

---

## 1. 前提環境

| ツール         | 推奨バージョン | 備考                                  |
| -------------- | -------------- | ------------------------------------- |
| Node.js        | 22.x           | Dockerfile が `node:22-alpine` を使用 |
| npm            | 10.x 以上      | `package-lock.json` でロック済み      |
| Docker Desktop | 最新安定版     | PostgreSQL・MinIO・stripe-mock の起動に使用 |

---

## 2. リポジトリ取得

```bash
git clone <このリポジトリの URL>
cd next-app-whiteboard
git submodule update --init --recursive
```

`.gitmodules` にサブモジュール (`docs/ai-dev-os`, `.claude/plugins/ai-dev-os`) が定義されているため、必ず `--recursive` で取得してください。

---

## 3. 依存パッケージのインストール

```bash
npm ci
```

`postinstall` で `prisma generate` が自動実行され、Prisma Client が生成されます。

---

## 4. インフラ起動 (Docker)

PostgreSQL・MinIO・stripe-mock を Docker Compose で起動します。

```bash
docker compose up -d
```

起動状態の確認:

```bash
docker compose ps
```

`STATUS` 列が `Up (healthy)` になっていれば OK です。`(starting)` の間は DB / MinIO への接続が失敗するため、healthy になるまで数秒待ってください。

| サービス      | 用途                            | ホスト側ポート              |
| ------------- | ------------------------------- | --------------------------- |
| `db`          | PostgreSQL                      | 54342                       |
| `minio`       | オブジェクトストレージ (S3 互換) | 9000 (API) / 9001 (管理コンソール) |
| `stripe-mock` | Stripe API モック               | 12111                       |

> **MinIO 管理コンソール**: `http://localhost:9001` (minioadmin / minioadmin)
> `minio-init` コンテナが初回起動時にバケット `whiteboard` を自動作成し、パブリック読み取りポリシーを設定します。
>
> **stripe-mock**: Stripe API をローカルでシミュレートします。実際の課金は発生しません。

---

## 5. 環境変数の設定

`.env.example` をコピーして `.env` を作成します。

```bash
cp .env.example .env
```

**必須の設定は `AUTH_SECRET` のみ**です。それ以外のキーは `.env.example` のデフォルト値のまま動作します。

```bash
# AUTH_SECRET を生成して .env に貼り付ける
openssl rand -base64 48
```

| キー                   | 例 / デフォルト                                          | 用途                                    |
| ---------------------- | -------------------------------------------------------- | --------------------------------------- |
| `AUTH_SECRET`          | `openssl rand -base64 48` で生成                         | セッション暗号化キー (32 文字以上・必須) |
| `AUTH_URL`             | `http://localhost:3000`                                  | Auth.js コールバック URL (デフォルト値あり) |
| `DATABASE_URL`         | `postgresql://app:app@localhost:54342/app?schema=public` | PostgreSQL 接続文字列 (デフォルト値あり) |
| `R2_ACCESS_KEY_ID`     | `minioadmin`                                             | MinIO 認証情報 (デフォルト値あり)       |
| `R2_SECRET_ACCESS_KEY` | `minioadmin`                                             | MinIO 認証情報 (デフォルト値あり)       |
| `R2_BUCKET_NAME`       | `whiteboard`                                             | バケット名 (デフォルト値あり)           |
| `R2_ENDPOINT`          | `http://localhost:9000`                                  | MinIO エンドポイント (デフォルト値あり) |
| `R2_PUBLIC_URL`        | `http://localhost:9000/whiteboard`                       | 画像の公開ベース URL (デフォルト値あり) |
| `STRIPE_SECRET_KEY`    | `sk_test_123`                                            | Stripe API キー (stripe-mock 用デフォルト値あり) |
| `STRIPE_MOCK_URL`      | `http://localhost:12111`                                 | stripe-mock エンドポイント (デフォルト値あり) |
| `STRIPE_PRICE_BASIC`   | `price_mock_basic`                                       | Basic プラン Price ID (デフォルト値あり) |
| `STRIPE_PRICE_PREMIUM` | `price_mock_premium`                                     | Premium プラン Price ID (デフォルト値あり) |

OAuth (Google / GitHub) や SMTP は使用する機能に応じて任意で設定してください。空のままでもアプリは起動します。

---

## 6. データベースのセットアップ

### マイグレーション適用

```bash
npm run db:migrate:dev
```

既存のマイグレーションが PostgreSQL に適用されます。新しいマイグレーションを作成する場合:

```bash
npm run db:migrate:dev -- --name <name>
```

状態確認:

```bash
npm run db:migrate:status
```

### テストデータの投入 (SEED)

```bash
npm run db:seed:dev
```

| コマンド               | 動作                                                |
| ---------------------- | --------------------------------------------------- |
| `npm run db:seed`      | `NODE_ENV` で自動判定 (`development` → dev データ)  |
| `npm run db:seed:dev`  | 開発用データを強制投入                              |
| `npm run db:seed:prod` | 本番用データのみ投入 (マスタデータ等)               |

全操作は冪等 (upsert) なので何度実行しても重複しません。`NODE_ENV=production` + dev モードの組み合わせはエラーで拒否されます。

**投入されるテストデータ:**

| 種別               | 内容                                                           |
| ------------------ | -------------------------------------------------------------- |
| ユーザー           | 2 名 (Alice / Bob)                                             |
| ボード             | 各ユーザー 3 枚 = 計 6 枚                                      |
| ボードオブジェクト | 各ボード 3 件 = 計 18 件                                       |
| ボードメンバー     | Bob → Alice のボードに editor 参加、Alice → Bob に viewer 参加 |
| コメント           | 計 6 件                                                        |

**開発用ログイン情報 (ローカル専用):**

| ユーザー | メールアドレス      | パスワード    |
| -------- | ------------------- | ------------- |
| Alice    | `alice@example.com` | `password123` |
| Bob      | `bob@example.com`   | `password123` |

---

## 7. 開発サーバの起動

```bash
npm run dev
```

`server.mjs` が起動し、Next.js (App Router) と Socket.IO が同一プロセス・同一ポート (`http://localhost:3000`) で待受けます。

ブラウザで `http://localhost:3000` を開き、上記の開発用アカウントでログインして動作確認してください。

---

## 8. 動作確認コマンド

| 目的                | コマンド                  |
| ------------------- | ------------------------- |
| Lint                | `npm run lint`            |
| 型チェック          | `npm run type-check`      |
| 単体テスト (Vitest) | `npm run test:run`        |
| E2E (Playwright)    | `npm run test:e2e`        |
| 本番ビルド検証      | `npm run build`           |
| バンドル解析        | `npm run analyze`         |
| DB GUI              | `npx prisma studio`       |
| 静的画像アップロード| `npm run upload:static`   |

Playwright を初回実行する場合は、別途ブラウザバイナリの取得が必要です:

```bash
npx playwright install
```

---

## 9. Docker コンテナのライフサイクル

| 操作                        | コマンド                         | 備考                    |
| --------------------------- | -------------------------------- | ----------------------- |
| 停止 (データ保持)           | `docker compose stop`            | 次回 `start` で即復帰   |
| 再開                        | `docker compose start`           |                         |
| 完全停止                    | `docker compose down`            | ボリュームは残る        |
| DB・MinIO を完全リセット    | `docker compose down -v`         | ⚠ 全データ消失         |
| ログ追跡 (DB)               | `docker compose logs -f db`      |                         |
| ログ追跡 (MinIO)            | `docker compose logs -f minio`   |                         |
| ログ追跡 (stripe-mock)      | `docker compose logs -f stripe-mock` |                     |

**ハマったときのリセット手順:**

```bash
docker compose down -v
docker compose up -d
npm run db:migrate:dev
npm run db:seed:dev
```

---

## 10. よくあるトラブル

| 症状 | 原因 | 対処 |
| ---- | ---- | ---- |
| `PrismaClientInitializationError` | `DATABASE_URL` 未設定 or `db:migrate:dev` 未実行 | 手順 5・6 を確認 |
| Socket.IO 接続後すぐ切断 (`UNAUTHORIZED`) | `AUTH_SECRET` 未設定、またはログイン前に接続 | サインイン後に再試行 |
| 画像アップロードで 503 | MinIO コンテナ未起動 または `R2_*` 環境変数が未設定 | `docker compose ps` で MinIO の状態を確認 |
| Stripe Checkout でエラー | `stripe-mock` コンテナ未起動、または `STRIPE_MOCK_URL` 未設定 | `docker compose ps` で stripe-mock の状態を確認 |
| Webhook 署名検証エラー | `STRIPE_WEBHOOK_SECRET` 未設定 | `stripe listen` で取得した `whsec_...` を `.env` に設定 |
| `port is already allocated` | 該当ポートが他サービスで使用中 | `docker compose down` 後に再起動、または競合プロセスを停止 |
| `P1001: Can't reach database server` | コンテナがまだ healthy でない、またはポート不一致 | `docker compose ps` で healthy を確認 / `.env` の `DATABASE_URL` を確認 |
| ポート 3000 が使用中 | 別プロセスが占有中 | 競合プロセスを停止するか、`server.mjs` の `port` と `AUTH_URL` / `NEXT_PUBLIC_APP_URL` を変更 |

### 複数の next-app プロジェクトを並走させる場合

各プロジェクトは `docker-compose.yml` の `name:` フィールドとホスト側ポートが固有のため、コンテナは独立して並走できます。メモリ消費が積み上がるため、使わないプロジェクトは `docker compose stop` しておくことを推奨します。

起動中の DB コンテナ一覧:

```bash
docker ps --filter "name=next-app-" --format "table {{.Names}}\t{{.Ports}}\t{{.Status}}"
```

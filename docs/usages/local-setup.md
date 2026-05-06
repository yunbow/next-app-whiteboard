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

## 6. テストデータの投入 (SEED)

マイグレーション完了後、開発用のテストデータを投入できます。

```bash
npm run db:seed
```

`NODE_ENV=development` の場合は自動的に dev モードで実行されます。明示的に指定したい場合:

| コマンド | 動作 |
| --- | --- |
| `npm run db:seed` | `NODE_ENV` で自動判定 (`development` → dev, それ以外 → prod) |
| `npm run db:seed:dev` | 開発用データを強制投入 |
| `npm run db:seed:prod` | 本番用データのみ投入 (マスタデータ等) |

> **安全装置**: `NODE_ENV=production` + dev モードの組み合わせはエラーで拒否されます。
> 全操作は冪等 (upsert または「存在チェック → 作成」) なので、何度実行しても重複しません。

### 投入されるテストデータ

| 種別 | 内容 |
| --- | --- |
| ユーザー | 2 名 (Alice / Bob) |
| ボード | 各ユーザー 3 枚 = 計 6 枚 |
| ボードオブジェクト | 各ボード 3 件 = 計 18 件 |
| ボードメンバー | Bob → Alice のボードに editor 参加、Alice → Bob のボードに viewer 参加 |
| コメント | 計 6 件 (ボード上のコメントピン) |

### 開発用ログイン情報

| ユーザー | メールアドレス | パスワード |
| --- | --- | --- |
| Alice | `alice@example.com` | `password123` |
| Bob | `bob@example.com` | `password123` |

> これらのアカウントは開発環境専用です。本番環境には絶対に投入しないでください。

## 7. 開発サーバの起動

```bash
npm run dev
```

`server.mjs` が起動し、Next.js (App Router) と Socket.IO が同一プロセス・同一ポート (`http://localhost:3000`) で待受けます。`next dev` ではなくカスタムサーバを使う点に注意してください。

ブラウザで `http://localhost:3000` を開けば動作確認できます。

## 8. 動作確認用コマンド

| 目的              | コマンド                  |
| ----------------- | ------------------------- |
| Lint              | `npm run lint`            |
| 単体テスト (Vitest) | `npm run test:run`        |
| E2E (Playwright)  | `npm run test:e2e`        |
| 本番ビルド検証    | `npm run build`           |
| バンドル解析      | `npm run analyze`         |

Playwright を初回実行する場合は、別途 `npx playwright install` でブラウザバイナリの取得が必要です。

## 9. よくあるトラブル

- **`PrismaClientInitializationError`**: `.env` の `DATABASE_URL` 未設定、または `npm run db:migrate:dev` 未実行が原因。手順 4 と 5 を確認してください。
- **Socket.IO 接続後すぐ切断される (`UNAUTHORIZED`)**: `NEXTAUTH_SECRET` が未設定、またはログイン前にボードへ接続している可能性があります。サインイン後に再試行してください。
- **ポート 3000 が使用中**: `server.mjs` 冒頭の `port = 3000` を変更するか、競合プロセスを停止してください。`NEXTAUTH_URL` / `NEXT_PUBLIC_APP_URL` も合わせて変更が必要です。

---

## PostgreSQL 構築・運用手順

このプロジェクトは独立した PostgreSQL コンテナを `docker-compose.yml` で持つ設計です。本プロジェクトの DB は **ホスト側ポート `54342`** で公開されます (他の `next-app-*` プロジェクトとは衝突しないよう個別に割り当て済み)。

### 前提

- **Docker Desktop** が起動していること (`docker version` が通る)
- `.env` に `DATABASE_URL` が入っていること
- `npm install` 完了

### 1. PostgreSQL コンテナを起動

プロジェクトのルートで:

```powershell
docker compose up -d
```

- `-d` でバックグラウンド起動
- 初回はイメージ pull で 1〜2 分かかる
- 2 回目以降は数秒で立ち上がる

起動確認:

```powershell
docker compose ps
```

`STATUS` 列が `Up (healthy)` になっていれば OK (compose の healthcheck で `pg_isready` を見ている)。`(starting)` の間は接続失敗するので、healthy になるまで数秒待つ。

### 2. マイグレーション適用

スキーマを DB に反映 (初回 = テーブル作成、2 回目以降 = 差分適用):

```powershell
npm run db:migrate:dev
```

新しい migration を生成したいときは `--name` を渡す:

```powershell
npm run db:migrate:dev -- --name <name>
```

CI / 本番系では対話処理を伴わない deploy 系を使う:

```powershell
npm run db:migrate:deploy
```

### 3. SEED 投入 (任意)

開発用テストデータを投入:

```powershell
npm run db:seed:dev
```

冪等なので何度実行しても重複しません。

投入後は下記アカウントでログインできます。

| ユーザー | メールアドレス | パスワード |
| --- | --- | --- |
| Alice | `alice@example.com` | `password123` |
| Bob | `bob@example.com` | `password123` |

### 4. アプリ起動

```powershell
npm run dev
```

`http://localhost:3000` にアクセスして動作確認。

### 5. データ確認・操作

GUI で中身を見たい場合:

```powershell
npm run prisma:studio
```

`http://localhost:5555` で Prisma Studio が開きます。

CLI で直接 psql に入りたい場合:

```powershell
docker compose exec db psql -U app -d app
```

### ライフサイクル運用

| 操作 | コマンド | 備考 |
| --- | --- | --- |
| 停止 (データ保持) | `docker compose stop` | 次回 `start` で即復帰 |
| 再開 | `docker compose start` | |
| 完全停止＋コンテナ削除 | `docker compose down` | ボリュームは残る |
| **DB を完全リセット** | `docker compose down -v` | ⚠ 全データ消失 |
| ログ追跡 | `docker compose logs -f db` | エラー調査時 |

ハマったときの定番リセット手順:

```powershell
docker compose down -v
docker compose up -d
npm run db:migrate:dev
npm run db:seed:dev
```

### 複数プロジェクトを同時に起動する場合

`docker-compose.yml` の `name:` フィールドが各プロジェクトで異なるため、コンテナは独立して並走できます。ホスト側ポートも 54321〜54342 で固有割当なので衝突しません。

すべて起動するとメモリ消費が積み上がるので、使わないものは `docker compose stop` しておくのが無難です。

全プロジェクトの DB を一覧:

```powershell
docker ps --filter "name=next-app-" --format "table {{.Names}}\t{{.Ports}}\t{{.Status}}"
```

### トラブルシューティング

| 症状 | 原因 | 対処 |
| --- | --- | --- |
| `port is already allocated` | 該当ポートが他のサービスで使用中 | `docker compose down`、または `netstat -ano \| Select-String "54342"` で犯人を特定 |
| `P1001: Can't reach database server` | コンテナがまだ healthy でない、もしくは `.env` の `DATABASE_URL` のポートと `docker-compose.yml` の publish ポートが不一致 | healthcheck 完了を待つ / `.env` を確認 |
| マイグレーションが破綻 | dev 環境で発生する典型 | `docker compose down -v` で DB をリセットしてから `npm run db:migrate:dev` |

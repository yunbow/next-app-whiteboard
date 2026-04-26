# テストカバレッジレポート

**計測日時**: 2026-05-12 08:05 JST  
**コマンド**: `vitest run --coverage`  
**カバレッジプロバイダ**: v8 (`@vitest/coverage-v8@2.1.9`)  
**Vitest バージョン**: 2.1.9

---

## サマリー

| 指標         | 結果   |
| ------------ | ------ |
| テストファイル | 1 件   |
| テスト件数   | 43 件  |
| 成功         | 43 件  |
| 失敗         | 0 件   |
| 実行時間     | 20.45s |

### カバレッジ全体 (All files)

| 指標       | カバレッジ |
| ---------- | ---------- |
| Statements | **0.32%**  |
| Branches   | **12.29%** |
| Functions  | **12.29%** |
| Lines      | **0.32%**  |

---

## テストファイル

| ファイル | テスト数 | 結果 | 実行時間 |
| -------- | -------- | ---- | -------- |
| `src/tests/features/board/board-schema.test.ts` | 43 | ✅ 全件通過 | 91ms |

---

## カバレッジ詳細（ファイル別）

### ✅ カバレッジあり (対象テストで実行済み)

| ファイル | Stmts | Branch | Funcs | Lines |
| -------- | ----- | ------ | ----- | ----- |
| `src/features/board/schema/board-schema.ts` | **100%** | **100%** | **100%** | **100%** |

### ⚠️ 部分カバレッジ (インポートのみ・分岐未到達)

| ファイル | Stmts | Branch | Funcs | Lines | 備考 |
| -------- | ----- | ------ | ----- | ----- | ---- |
| `src/features/board/schema/board.ts` (re-export) | 0% | 0% | 0% | 0% | schema のみ import 経由 |
| `src/lib/stripe/plan-limits.ts` | 0% | 100% | 100% | 0% | 定数定義のみ |
| `src/lib/stripe/plans.ts` | 0% | 100% | 100% | 0% | 定数定義のみ |
| `src/lib/utils/cookie-manager.ts` | 0% | 100% | 100% | 0% | 定数定義のみ |
| `src/lib/utils/image-url.ts` | 0% | 100% | 100% | 0% | 純関数 |
| `src/lib/constants/cookies.ts` | 0% | 100% | 100% | 0% | 定数定義のみ |
| `src/lib/types/error-codes.ts` | 0% | 100% | 100% | 0% | 定数定義のみ |
| `src/lib/rate-limit.ts` | 0% | 100% | 100% | 0% | 純関数 |
| `src/lib/seo.ts` | 0% | 100% | 100% | 0% | 純関数 |
| `src/features/whiteboard/templates/index.ts` | 0% | 100% | 100% | 0% | 定数定義のみ |
| `src/features/whiteboard/utils/drawing.ts` | 0% | 100% | 100% | 0% | 純関数 |
| `src/features/whiteboard/utils/grid.ts` | 0% | 100% | 100% | 0% | 純関数 |
| `src/features/whiteboard/utils/selection.ts` | 0% | 100% | 100% | 0% | 純関数 |
| `src/lib/auth/edge-config.ts` | 0% | 100% | 100% | 0% | 純関数 |
| `src/lib/i18n/types.ts` (型定義) | 0% | 100% | 100% | 0% | 型定義のみ |
| `src/lib/i18n/locales/en.ts` | 0% | 100% | 100% | 0% | 定数定義のみ |
| `src/lib/i18n/locales/ja.ts` | 0% | 100% | 100% | 0% | 定数定義のみ |

### ❌ 未カバレッジ (0%)

以下のカテゴリは現行テストで一切実行されていません。

| カテゴリ | 主なファイル |
| -------- | ------------ |
| Server Actions | `board-actions.ts`, `auth-actions.ts`, `billing-actions.ts`, `chat-actions.ts`, `drive-actions.ts`, `member-actions.ts`, `comment-actions.ts`, `profile-actions.ts` |
| API Route Handlers | `api/upload/route.ts`, `api/health/route.ts`, `api/webhooks/stripe/route.ts` |
| React コンポーネント | `WhiteboardCanvas.tsx`, `WhiteboardClient.tsx`, `Toolbar.tsx`, `LayersPanel.tsx`, `ChatPanel.tsx`, `LoginForm.tsx`, `RegisterForm.tsx` など全コンポーネント |
| Socket.IO サーバ | `server.mjs` |
| フック | `useSocket.ts`, `useAutoSave.ts` |
| Prisma / DB 層 | `src/lib/prisma/index.ts` |
| 認証設定 | `src/lib/auth/config.ts`, `src/lib/auth/index.ts` |
| ストレージ | `src/lib/storage/r2.ts` |
| ミドルウェア | `middleware.ts` |
| ページ | 全 `page.tsx` / `layout.tsx` |

---

## 分析・考察

### 現状

テストスイートはボードスキーマのバリデーション (`board-schema.ts`) のみを対象とした **43 件の単体テスト**に限定されており、プロジェクト全体の Statement カバレッジは **0.32%** です。

Branch / Function カバレッジが 12.29% になっているのは、Zod スキーマ定義など「インポートされただけで分岐を持たない」ファイルが Branch 100% として計上されているためで、実質的なビジネスロジックのカバレッジは 0% に近い状態です。

### 優先度の高いテスト追加候補

| 優先度 | 対象 | 理由 |
| ------ | ---- | ---- |
| 🔴 高 | Server Actions (`board-actions.ts`, `auth-actions.ts`) | 認証・権限チェック・DB 書き込みを含む最重要ロジック |
| 🔴 高 | `src/lib/storage/r2.ts` + `/api/upload` | ファイルアップロードの副作用が大きく、回帰リスクが高い |
| 🟠 中 | `useSocket.ts` / `useAutoSave.ts` | リアルタイム同期の中核。副作用フックのモックテスト |
| 🟠 中 | `WhiteboardCanvas.tsx` | 描画・ヒットテスト・ドラッグロジックの純関数部分 |
| 🟡 低 | UI コンポーネント | スナップショットテストまたは @testing-library/react による基本レンダリング確認 |

### 推奨アクション

1. **Prisma モック整備** — `src/tests/helpers/prisma-mock.ts` が既に存在するため、Server Actions の統合テストを追加しやすい状態にある
2. **vitest.config.ts の `coverage.include` 設定** — `src/features/**` と `src/lib/**` に絞り込み、設定ファイルや型定義ファイルをカバレッジ対象から除外することでノイズを減らす
3. **CI へのカバレッジしきい値設定** — `coverage.thresholds` で最低ライン (例: Statements 30%) を設定し、退行を検出する

---

## 実行環境

| 項目 | 値 |
| ---- | -- |
| OS | Windows 11 Pro |
| Node.js | 22.x |
| vitest | 2.1.9 |
| @vitest/coverage-v8 | 2.1.9 |
| テスト環境 | jsdom |

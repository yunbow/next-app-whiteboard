import type { PrismaClient } from '@prisma/client'
import { log } from './common'

/** 本番用シード: 現在マスタテーブルなし。将来カテゴリ等が増えたらここに追加。 */
export async function seedProd(_prisma: PrismaClient) {
  log('prod master records', 0)
}

import type { PrismaClient } from '@prisma/client'

export function log(label: string, count: number) {
  console.log(`  [seed] ${label}: ${count} records upserted`)
}

/** Board に unique 制約がないため「なければ作る」方式 */
export async function getOrCreateBoard(
  prisma: PrismaClient,
  ownerId: string,
  title: string,
  description: string,
) {
  const existing = await prisma.board.findFirst({ where: { ownerId, title } })
  if (existing) return existing
  return prisma.board.create({ data: { ownerId, title, description } })
}

/** Comment に unique 制約がないため「なければ作る」方式 */
export async function getOrCreateComment(
  prisma: PrismaClient,
  boardId: string,
  authorId: string,
  content: string,
  x: number,
  y: number,
) {
  const existing = await prisma.comment.findFirst({ where: { boardId, authorId, content } })
  if (!existing) {
    await prisma.comment.create({ data: { boardId, authorId, content, x, y } })
  }
}

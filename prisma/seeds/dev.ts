import type { PrismaClient } from '@prisma/client'
import bcryptjs from 'bcryptjs'
import { getOrCreateBoard, getOrCreateComment, log } from './common'

const PASS_HASH = bcryptjs.hashSync('password123', 10)

type BoardRow = Awaited<ReturnType<PrismaClient['board']['create']>>

export async function seedDev(prisma: PrismaClient) {
  // ── Users ──────────────────────────────────────────────────────────────
  const alice = await prisma.user.upsert({
    where: { email: 'alice@example.com' },
    update: { plan: 'PREMIUM' },
    create: {
      email: 'alice@example.com',
      name: 'Alice',
      username: 'alice',
      password: PASS_HASH,
      emailVerified: new Date(),
      plan: 'PREMIUM',
    },
  })

  const bob = await prisma.user.upsert({
    where: { email: 'bob@example.com' },
    update: {},
    create: {
      email: 'bob@example.com',
      name: 'Bob',
      username: 'bob',
      password: PASS_HASH,
      emailVerified: new Date(),
    },
  })

  const charlie = await prisma.user.upsert({
    where: { email: 'charlie@example.com' },
    update: { plan: 'BASIC' },
    create: {
      email: 'charlie@example.com',
      name: 'Charlie',
      username: 'charlie',
      password: PASS_HASH,
      emailVerified: new Date(),
      plan: 'BASIC',
    },
  })

  log('users', 3)

  // ── Boards (3 each) ────────────────────────────────────────────────────
  const [ab1, ab2, ab3] = await Promise.all([
    getOrCreateBoard(prisma, alice.id, 'アイデア整理', 'ブレインストーミング用のボード'),
    getOrCreateBoard(prisma, alice.id, 'プロジェクト計画', '開発ロードマップの整理'),
    getOrCreateBoard(prisma, alice.id, '学習メモ', '技術学習の記録'),
  ])

  const [bb1, bb2, bb3] = await Promise.all([
    getOrCreateBoard(prisma, bob.id, 'デザインレビュー', 'UI/UXレビュー用ボード'),
    getOrCreateBoard(prisma, bob.id, 'チームミーティング', '週次ミーティングのアジェンダ'),
    getOrCreateBoard(prisma, bob.id, 'バックログ整理', 'タスク管理と優先順位'),
  ])

  const [cb1, cb2, cb3] = await Promise.all([
    getOrCreateBoard(prisma, charlie.id, 'リサーチノート', 'ユーザーリサーチのまとめ'),
    getOrCreateBoard(prisma, charlie.id, 'スプリント振り返り', 'KPT形式の振り返り'),
    getOrCreateBoard(prisma, charlie.id, '読書メモ', '技術書から得た学びの整理'),
  ])

  log('boards', 9)

  // ── Cross membership ───────────────────────────────────────────────────
  // Bob is editor on Alice's first board; Alice is viewer on Bob's first board
  // Charlie is editor on Alice's first board; Alice is viewer on Charlie's first board
  await Promise.all([
    prisma.boardMember.upsert({
      where: { boardId_userId: { boardId: ab1.id, userId: bob.id } },
      update: {},
      create: { boardId: ab1.id, userId: bob.id, role: 'editor' },
    }),
    prisma.boardMember.upsert({
      where: { boardId_userId: { boardId: bb1.id, userId: alice.id } },
      update: {},
      create: { boardId: bb1.id, userId: alice.id, role: 'viewer' },
    }),
    prisma.boardMember.upsert({
      where: { boardId_userId: { boardId: ab1.id, userId: charlie.id } },
      update: {},
      create: { boardId: ab1.id, userId: charlie.id, role: 'editor' },
    }),
    prisma.boardMember.upsert({
      where: { boardId_userId: { boardId: cb1.id, userId: alice.id } },
      update: {},
      create: { boardId: cb1.id, userId: alice.id, role: 'viewer' },
    }),
  ])

  log('board members', 4)

  // ── Board objects (3 per board) ────────────────────────────────────────
  await Promise.all([
    seedObjects(prisma, ab1, alice.id, 'アイデア整理'),
    seedObjects(prisma, ab2, alice.id, 'プロジェクト計画'),
    seedObjects(prisma, ab3, alice.id, '学習メモ'),
    seedObjects(prisma, bb1, bob.id, 'デザインレビュー'),
    seedObjects(prisma, bb2, bob.id, 'チームミーティング'),
    seedObjects(prisma, bb3, bob.id, 'バックログ整理'),
    seedObjects(prisma, cb1, charlie.id, 'リサーチノート'),
    seedObjects(prisma, cb2, charlie.id, 'スプリント振り返り'),
    seedObjects(prisma, cb3, charlie.id, '読書メモ'),
  ])

  log('board objects', 27)

  // ── Comments ──────────────────────────────────────────────────────────
  await Promise.all([
    getOrCreateComment(prisma, ab1.id, alice.id, 'ここに追加のアイデアを書いていこう', 100, 420),
    getOrCreateComment(prisma, ab1.id, bob.id, 'いいアイデアですね！賛成します', 300, 460),
    getOrCreateComment(prisma, ab2.id, alice.id, 'マイルストーンを明確にしよう', 150, 350),
    getOrCreateComment(prisma, bb1.id, bob.id, 'デザインの方向性を統一しよう', 200, 300),
    getOrCreateComment(prisma, bb1.id, alice.id, 'このデザインのコントラストが気になります', 400, 340),
    getOrCreateComment(prisma, bb2.id, bob.id, '次回は月曜 10:00 からで', 120, 280),
    getOrCreateComment(prisma, cb1.id, charlie.id, 'インタビュー結果をここに集約します', 100, 420),
    getOrCreateComment(prisma, cb1.id, alice.id, 'ペルソナ別に分類すると見やすそう', 300, 460),
    getOrCreateComment(prisma, cb2.id, charlie.id, 'Try は次スプリントで実行する', 150, 350),
  ])

  log('comments', 9)
}

async function seedObjects(
  prisma: PrismaClient,
  board: BoardRow,
  createdBy: string,
  boardTitle: string,
) {
  const objects = buildObjects(boardTitle)
  await Promise.all(
    objects.map((obj) =>
      prisma.boardObject.upsert({
        where: { boardId_clientId: { boardId: board.id, clientId: obj.clientId } },
        update: {},
        create: {
          boardId: board.id,
          clientId: obj.clientId,
          createdBy,
          type: obj.type,
          data: JSON.stringify(obj.data),
          layer: obj.layer,
        },
      }),
    ),
  )
}

function buildObjects(boardTitle: string) {
  return [
    {
      clientId: `seed-${boardTitle}-shape-1`,
      type: 'shape',
      layer: 0,
      data: {
        shape: 'rect',
        x: 60,
        y: 80,
        width: 220,
        height: 140,
        fill: '#dbeafe',
        stroke: '#3b82f6',
        strokeWidth: 2,
      },
    },
    {
      clientId: `seed-${boardTitle}-text-1`,
      type: 'text',
      layer: 1,
      data: {
        content: boardTitle,
        x: 80,
        y: 100,
        fontSize: 20,
        color: '#1e3a5f',
        fontWeight: 'bold',
      },
    },
    {
      clientId: `seed-${boardTitle}-text-2`,
      type: 'text',
      layer: 1,
      data: {
        content: 'ここにメモを追加できます。ダブルクリックで編集。',
        x: 80,
        y: 160,
        fontSize: 14,
        color: '#374151',
      },
    },
  ]
}

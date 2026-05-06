import { PrismaClient } from '@prisma/client'
import { seedDev } from './seeds/dev'
import { seedProd } from './seeds/prod'

const prisma = new PrismaClient()

async function main() {
  const rawMode = process.env.SEED_MODE
  const mode = rawMode ?? (process.env.NODE_ENV === 'development' ? 'dev' : 'prod')

  if (mode !== 'dev' && mode !== 'prod') {
    throw new Error(`Invalid SEED_MODE: "${mode}". Allowed values: "dev" | "prod"`)
  }

  if (process.env.NODE_ENV === 'production' && mode === 'dev') {
    throw new Error(
      'Refusing to run dev seed in production (NODE_ENV=production + SEED_MODE=dev).',
    )
  }

  console.log(`[seed] mode=${mode}`)

  if (mode === 'prod') {
    await seedProd(prisma)
  } else {
    await seedDev(prisma)
  }

  console.log('[seed] done')
}

main()
  .catch((e) => {
    console.error('[seed] failed:', e)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())

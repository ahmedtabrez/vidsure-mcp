import 'dotenv/config'
import process from 'node:process'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '@prisma/client'

const url = process.env.DATABASE_URL
if (!url) {
  throw new Error('DATABASE_URL is required')
}

const adapter = new PrismaPg(url)
export const prisma = new PrismaClient({ adapter })

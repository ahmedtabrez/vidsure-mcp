import type { FastMCP } from 'fastmcp'
import { z } from 'zod'
import { prisma } from '../lib/prisma.js'
import { checkConnection } from '../lib/s3.js'

export function registerServerTools(server: FastMCP) {
  server.addTool({
    name: 'get_server_status',
    description: 'Check server health: database, S3, and environment',
    parameters: z.object({}),
    execute: async () => {
      let db: { ok: boolean, error?: string }
      try {
        await prisma.$queryRaw`SELECT 1`
        db = { ok: true }
      }
      catch (err) {
        db = { ok: false, error: (err as Error).message }
      }

      const s3 = await checkConnection()

      return JSON.stringify({
        db,
        s3,
        env: { ok: true },
        timestamp: new Date().toISOString(),
      })
    },
  })
}

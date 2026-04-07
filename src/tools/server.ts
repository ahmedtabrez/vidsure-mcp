import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { prisma } from '../lib/prisma.js'
import { checkConnection } from '../lib/s3.js'

export function registerServerTools(server: McpServer) {
  server.tool(
    'get_server_status',
    'Check server health: database, S3, and environment',
    {},
    async () => {
      let db: { ok: boolean, error?: string }
      try {
        await prisma.$queryRaw`SELECT 1`
        db = { ok: true }
      }
      catch (err) {
        db = { ok: false, error: (err as Error).message }
      }

      const s3 = await checkConnection()

      return {
        content: [{
          type: 'text',
          text: JSON.stringify({
            db,
            s3,
            env: { ok: true },
            timestamp: new Date().toISOString(),
          }),
        }],
      }
    },
  )
}

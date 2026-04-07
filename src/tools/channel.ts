import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { z } from 'zod'
import { channelService } from '../services/channel.service.js'

export function registerChannelTools(server: McpServer) {
  server.tool(
    'get_channel_config',
    'Get channel configuration by slug',
    {
      channel_slug: z.string(),
    },
    async (params) => ({
      content: [{ type: 'text', text: JSON.stringify(await channelService.getConfig(params.channel_slug)) }],
    }),
  )

  server.tool(
    'list_channels',
    'List all available channels',
    {},
    async () => ({
      content: [{ type: 'text', text: JSON.stringify(await channelService.list()) }],
    }),
  )
}

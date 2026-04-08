import type { FastMCP } from 'fastmcp'
import { z } from 'zod'
import { channelService } from '../services/channel.service.js'

export function registerChannelTools(server: FastMCP) {
  server.addTool({
    name: 'get_channel_config',
    description: 'Get channel configuration by slug',
    parameters: z.object({
      channel_slug: z.string(),
    }),
    execute: async params => JSON.stringify(await channelService.getConfig(params.channel_slug)),
  })

  server.addTool({
    name: 'list_channels',
    description: 'List all available channels',
    parameters: z.object({}),
    execute: async () => JSON.stringify(await channelService.list()),
  })
}

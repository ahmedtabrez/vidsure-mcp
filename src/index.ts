import 'dotenv/config'
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js'
import { registerChannelTools } from './tools/channel.js'
import { registerServerTools } from './tools/server.js'
import { registerSessionTools } from './tools/session.js'

const server = new McpServer({
  name: 'vidsure',
  version: '0.1.0',
})

registerSessionTools(server)
registerChannelTools(server)
registerServerTools(server)

const transport = new StdioServerTransport()
await server.connect(transport)

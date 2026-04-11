import { FastMCP } from 'fastmcp'

import { registerGetStarted } from './prompts/get-started.js'
import { registerChannelTools } from './tools/channel.js'
import { registerServerTools } from './tools/server.js'
import { registerSessionTools } from './tools/session.js'

const server = new FastMCP({
  name: 'vidsure',
  version: '0.1.0',
})

registerSessionTools(server)
registerChannelTools(server)
registerServerTools(server)
registerGetStarted(server)

const port = Number(process.env.PORT) || 3001

server.start({
  transportType: 'httpStream',
  httpStream: { port },
})

console.log(`Vidsure MCP running on http://localhost:${port}`)

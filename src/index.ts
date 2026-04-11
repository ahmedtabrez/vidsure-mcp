import { FastMCP } from 'fastmcp'

import { registerGetStarted } from './prompts/get-started.js'
import { registerAdversarialReviewTools } from './tools/adversarial-review.js'
import { registerChannelTools } from './tools/channel.js'
import { registerServerTools } from './tools/server.js'
import { registerSessionTools } from './tools/session.js'

const server = new FastMCP({
  name: 'vidsure',
  version: '0.1.0',
})

registerSessionTools(server)
registerChannelTools(server)
registerAdversarialReviewTools(server)
registerServerTools(server)
registerGetStarted(server)

server.start({ transportType: 'stdio' })

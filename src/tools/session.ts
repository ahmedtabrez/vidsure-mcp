import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { z } from 'zod'
import { sessionService } from '../services/session.service.js'

export function registerSessionTools(server: McpServer) {
  server.tool(
    'create_session',
    'Create a new video production session',
    {
      channel_slug: z.string(),
      topic: z.string(),
      mode: z.enum(['FULL_AI', 'SCRIPT_IN', 'VOICEOVER_IN']),
    },
    async params => ({
      content: [{ type: 'text', text: JSON.stringify(await sessionService.create({
        channelSlug: params.channel_slug,
        topic: params.topic,
        mode: params.mode,
      })) }],
    }),
  )

  server.tool(
    'get_session',
    'Get session details by ID',
    {
      session_id: z.string().uuid(),
    },
    async params => ({
      content: [{ type: 'text', text: JSON.stringify(await sessionService.get(params.session_id)) }],
    }),
  )

  server.tool(
    'get_session_status',
    'Get current status of all stages in a session',
    {
      session_id: z.string().uuid(),
    },
    async params => ({
      content: [{ type: 'text', text: JSON.stringify(await sessionService.getSessionStatus(params.session_id)) }],
    }),
  )

  server.tool(
    'list_sessions',
    'List sessions with optional filters',
    {
      channel_slug: z.string().optional(),
      status: z.enum(['ACTIVE', 'COMPLETED', 'FAILED', 'ARCHIVED']).optional(),
    },
    async params => ({
      content: [{ type: 'text', text: JSON.stringify(await sessionService.list({
        channelSlug: params.channel_slug,
        status: params.status,
      })) }],
    }),
  )

  server.tool(
    'submit_stage_output',
    'Submit the output of a stage. MCP validates stage order — rejects if out of sequence.',
    {
      session_id: z.string().uuid(),
      stage: z.string(),
      payload: z.any(),
    },
    async params => ({
      content: [{ type: 'text', text: JSON.stringify(await sessionService.saveStageOutput(params.session_id, params.stage, params.payload)) }],
    }),
  )

  server.tool(
    'get_stage_output',
    'Retrieve the saved output of a previously completed stage',
    {
      session_id: z.string().uuid(),
      stage: z.string(),
    },
    async params => ({
      content: [{ type: 'text', text: JSON.stringify(await sessionService.getStageOutput(params.session_id, params.stage)) }],
    }),
  )

  server.tool(
    'repeat_from',
    'Go back to a stage and redo from there. Resets target and all subsequent stages.',
    {
      session_id: z.string().uuid(),
      stage: z.string(),
      reason: z.string().optional(),
    },
    async params => ({
      content: [{ type: 'text', text: JSON.stringify(await sessionService.repeatFrom(params.session_id, params.stage, params.reason)) }],
    }),
  )

  server.tool(
    'archive_session',
    'Archive a session',
    {
      session_id: z.string().uuid(),
    },
    async params => ({
      content: [{ type: 'text', text: JSON.stringify(await sessionService.archive(params.session_id)) }],
    }),
  )
}

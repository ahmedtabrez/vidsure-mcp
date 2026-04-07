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
    'get_current_stage',
    'Get the current stage of a session',
    {
      session_id: z.string().uuid(),
    },
    async params => ({
      content: [{ type: 'text', text: JSON.stringify(await sessionService.getCurrentStage(params.session_id)) }],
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
    'start_next_stage',
    'Start the next stage in a session',
    {
      session_id: z.string().uuid(),
    },
    async params => ({
      content: [{ type: 'text', text: JSON.stringify(await sessionService.startNextStage(params.session_id)) }],
    }),
  )

  server.tool(
    'abort_current_stage',
    'Abort the current stage with a reason',
    {
      session_id: z.string().uuid(),
      reason: z.string(),
    },
    async params => ({
      content: [{ type: 'text', text: JSON.stringify(await sessionService.abortCurrentStage(params.session_id, params.reason)) }],
    }),
  )

  server.tool(
    'retry_current_stage',
    'Retry the current stage',
    {
      session_id: z.string().uuid(),
      reason: z.string().optional(),
    },
    async params => ({
      content: [{ type: 'text', text: JSON.stringify(await sessionService.retryCurrentStage(params.session_id, params.reason)) }],
    }),
  )

  server.tool(
    'restart_from_stage',
    'Restart session from a specific stage',
    {
      session_id: z.string().uuid(),
      stage_name: z.string(),
      reason: z.string().optional(),
    },
    async params => ({
      content: [{ type: 'text', text: JSON.stringify(await sessionService.restartFromStage(params.session_id, params.stage_name, params.reason)) }],
    }),
  )

  server.tool(
    'validate_stage',
    'Validate a stage has required artifacts',
    {
      session_id: z.string().uuid(),
      stage: z.string(),
    },
    async params => ({
      content: [{ type: 'text', text: JSON.stringify(await sessionService.validateStage(params.session_id, params.stage)) }],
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

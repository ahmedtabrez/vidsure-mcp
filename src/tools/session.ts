import type { FastMCP } from 'fastmcp'
import { ScriptStyle, SessionMode, SessionStatus, VideoFormat } from '@prisma/client'
import { z } from 'zod'
import { getStageInstructions } from '../config/stage-instructions.js'
import { getStageSchema } from '../config/stage-output-schemas.js'
import { sessionService } from '../services/session.service.js'

export function registerSessionTools(server: FastMCP) {
  server.addTool({
    name: 'create_session',
    description: 'Create a new video production session. You must call the get_started prompt and follow its instructions 100% before invoking this tool. The get_started prompt will guide you to gather all the data required.',
    parameters: z.object({
      channel_slug: z.string(),
      topic: z.string(),
      format: z.enum(VideoFormat).default(VideoFormat.LONG).describe('SHORT = up to 3 min, LONG = no limit'),
      script_style: z.enum(ScriptStyle).default(ScriptStyle.CONTINUOUS).describe('CHAPTERS = multiple sections with titles, CONTINUOUS = single flow'),
      mode: z.enum(SessionMode),
      additional_instructions: z.string().optional().describe('Additional instructions for this video — e.g. "screen language is always English", "include timestamps"'),
      perspective: z.object({
        stance: z.string().describe('User\'s position on the topic'),
        reasoning: z.string().describe('Why the user holds this stance — their logic or experience'),
        evidence: z.array(z.string()).default([]).describe('Optional — any specific examples, sources, or data points the user mentioned'),
        tonePreference: z.string().describe('How the video should feel'),
        keyPoints: z.array(z.string()).min(1).max(10).describe('Points to emphasize'),
        avoidTopics: z.array(z.string()).max(10).default([]).describe('Topics to stay away from'),
      }).optional().describe('User\'s perspective and bias for content direction'),
    }),
    execute: async params => JSON.stringify(await sessionService.create({
      channelSlug: params.channel_slug,
      topic: params.topic,
      perspective: params.perspective,
      format: params.format,
      scriptStyle: params.script_style,
      additionalInstructions: params.additional_instructions,
      mode: params.mode,
    })),
  })

  server.addTool({
    name: 'get_session',
    description: 'Get session details by ID',
    parameters: z.object({
      session_id: z.string().uuid(),
    }),
    execute: async params => JSON.stringify(await sessionService.get(params.session_id)),
  })

  server.addTool({
    name: 'get_session_status',
    description: 'Get current status of all stages in a session',
    parameters: z.object({
      session_id: z.string().uuid(),
    }),
    execute: async params => JSON.stringify(await sessionService.getSessionStatus(params.session_id)),
  })

  server.addTool({
    name: 'list_sessions',
    description: 'List sessions with optional filters',
    parameters: z.object({
      channel_slug: z.string().optional(),
      status: z.enum(SessionStatus).optional(),
    }),
    execute: async params => JSON.stringify(await sessionService.list({
      channelSlug: params.channel_slug,
      status: params.status,
    })),
  })

  server.addTool({
    name: 'submit_stage_output',
    description: 'Submit the output of a stage. MCP validates stage order — rejects if out of sequence.',
    parameters: z.object({
      session_id: z.string().uuid(),
      stage: z.string(),
      payload: z.any(),
    }),
    execute: async params => JSON.stringify(await sessionService.saveStageOutput(params.session_id, params.stage, params.payload)),
  })

  server.addTool({
    name: 'get_stage_output',
    description: 'Retrieve the saved output of a previously completed stage',
    parameters: z.object({
      session_id: z.string().uuid(),
      stage: z.string(),
    }),
    execute: async params => JSON.stringify(await sessionService.getStageOutput(params.session_id, params.stage)),
  })

  server.addTool({
    name: 'repeat_from',
    description: 'Go back to a stage and redo from there. Resets target and all subsequent stages.',
    parameters: z.object({
      session_id: z.string().uuid(),
      stage: z.string(),
      reason: z.string().optional(),
    }),
    execute: async params => JSON.stringify(await sessionService.repeatFrom(params.session_id, params.stage, params.reason)),
  })

  server.addTool({
    name: 'get_stage_instructions',
    description: 'Get the detailed workflow instructions for a stage. Call this when you reach a new stage to know exactly what to do.',
    parameters: z.object({
      stage: z.string().describe('Stage name, e.g. RESEARCH, SCRIPT'),
    }),
    execute: async (params) => {
      const instructions = getStageInstructions(params.stage)
      if (!instructions) {
        return JSON.stringify({
          stage: params.stage,
          instructions: null,
          message: `No instructions available for stage ${params.stage}`,
        })
      }
      return JSON.stringify({
        stage: params.stage,
        instructions,
      })
    },
  })

  server.addTool({
    name: 'get_stage_output_schema',
    description: 'Get the expected output schema for a stage. Call this before submit_stage_output to know the required format.',
    parameters: z.object({
      stage: z.string().describe('Stage name, e.g. RESEARCH, SCRIPT'),
    }),
    execute: async (params) => {
      const schema = getStageSchema(params.stage)
      if (!schema) {
        return JSON.stringify({
          stage: params.stage,
          schema: null,
          message: `No schema registered for stage ${params.stage}`,
        })
      }
      return JSON.stringify({
        stage: params.stage,
        schema: z.toJSONSchema(schema),
      })
    },
  })

  server.addTool({
    name: 'archive_session',
    description: 'Archive a session',
    parameters: z.object({
      session_id: z.string().uuid(),
    }),
    execute: async params => JSON.stringify(await sessionService.archive(params.session_id)),
  })
}

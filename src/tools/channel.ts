import type { FastMCP } from 'fastmcp'
import { z } from 'zod'
import { channelService } from '../services/channel.service.js'

export function registerChannelTools(server: FastMCP) {
  server.addTool({
    name: 'create_channel',
    description: 'Create a new channel with persona, strategy, and voice config',
    parameters: z.object({
      slug: z.string(),
      name: z.string(),
      description: z.string().optional(),
      handle: z.string().optional(),
      persona: z.object({
        tone: z.string(),
        targetAudience: z.string(),
        contentNiche: z.string(),
        vocabularyStyle: z.string(),
        cognitiveLoad: z.enum(['LOW', 'MEDIUM', 'HIGH']).optional().describe('LOW = fewer stats, more stories. MEDIUM = balanced. HIGH = data-heavy.'),
        forbiddenTopics: z.array(z.string()).default([]),
        examplePhrases: z.array(z.string()).default([]),
      }).optional(),
      strategy: z.object({
        inspirationChannels: z.array(z.string()).default([]),
        competitorChannels: z.array(z.string()).default([]),
        opposingChannels: z.array(z.string()).default([]),
        differentiator: z.string().optional(),
      }).optional(),
      voiceover_config: z.object({
        provider: z.string(),
        voiceId: z.string(),
        voiceName: z.string(),
        gender: z.enum(['male', 'female', 'neutral']),
        primaryLanguage: z.string(),
        addonLanguage: z.string().nullable().default(null),
        speed: z.number().default(1.0),
        pitch: z.number().default(0),
      }).optional(),
      style_config: z.object({
        defaultTheme: z.string(),
        accentColor: z.string(),
        introPreset: z.string().optional(),
        outroPreset: z.string().optional(),
        watermarkUrl: z.string().nullable().default(null),
      }).optional(),
      style_profile: z.string().optional().describe('Natural-language narration style profile for the channel'),
      additional_instructions: z.string().optional().describe('Additional channel-level instructions — e.g. "screen language is always English"'),
    }),
    execute: async params => JSON.stringify(await channelService.create({
      slug: params.slug,
      name: params.name,
      description: params.description,
      handle: params.handle,
      persona: params.persona,
      strategy: params.strategy,
      styleProfile: params.style_profile,
      additionalInstructions: params.additional_instructions,
      voiceoverConfig: params.voiceover_config,
      styleConfig: params.style_config,
    })),
  })

  server.addTool({
    name: 'update_channel_config',
    description: 'Update channel configuration — persona, strategy, voice, style, or API keys',
    parameters: z.object({
      channel_slug: z.string(),
      name: z.string().optional(),
      description: z.string().optional(),
      handle: z.string().optional(),
      persona: z.object({
        tone: z.string(),
        targetAudience: z.string(),
        contentNiche: z.string(),
        vocabularyStyle: z.string(),
        cognitiveLoad: z.enum(['LOW', 'MEDIUM', 'HIGH']).optional().describe('LOW = fewer stats, more stories. MEDIUM = balanced. HIGH = data-heavy.'),
        forbiddenTopics: z.array(z.string()).default([]),
        examplePhrases: z.array(z.string()).default([]),
      }).optional(),
      strategy: z.object({
        inspirationChannels: z.array(z.string()).default([]),
        competitorChannels: z.array(z.string()).default([]),
        opposingChannels: z.array(z.string()).default([]),
        differentiator: z.string().optional(),
      }).optional(),
      voiceover_config: z.object({
        provider: z.string(),
        voiceId: z.string(),
        voiceName: z.string(),
        gender: z.enum(['male', 'female', 'neutral']),
        primaryLanguage: z.string(),
        addonLanguage: z.string().nullable().default(null),
        speed: z.number().default(1.0),
        pitch: z.number().default(0),
      }).optional(),
      style_config: z.object({
        defaultTheme: z.string(),
        accentColor: z.string(),
        introPreset: z.string().optional(),
        outroPreset: z.string().optional(),
        watermarkUrl: z.string().nullable().default(null),
      }).optional(),
    }),
    execute: async params => JSON.stringify(await channelService.updateConfig(params.channel_slug, {
      name: params.name,
      description: params.description,
      handle: params.handle,
      persona: params.persona,
      strategy: params.strategy,
      voiceoverConfig: params.voiceover_config,
      styleConfig: params.style_config,
    })),
  })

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

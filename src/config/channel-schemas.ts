import { z } from 'zod'

export const CognitiveLoad = {
  LOW: 'LOW',
  MEDIUM: 'MEDIUM',
  HIGH: 'HIGH',
} as const

export const personaSchema = z.object({
  tone: z.string(),
  targetAudience: z.string(),
  contentNiche: z.string(),
  vocabularyStyle: z.string(),
  cognitiveLoad: z.enum(CognitiveLoad).optional().describe('LOW = fewer stats, more stories/visuals. MEDIUM = balanced. HIGH = data-heavy, technical terms ok.'),
  forbiddenTopics: z.array(z.string()).default([]),
  examplePhrases: z.array(z.string()).default([]),
})

export const strategySchema = z.object({
  inspirationChannels: z.array(z.string()).default([]),
  competitorChannels: z.array(z.string()).default([]),
  opposingChannels: z.array(z.string()).default([]),
  differentiator: z.string().optional(),
})

export const voiceoverConfigSchema = z.object({
  provider: z.string(),
  voiceId: z.string(),
  voiceName: z.string(),
  gender: z.enum(['male', 'female', 'neutral']),
  primaryLanguage: z.string(),
  addonLanguage: z.string().nullable().default(null),
  speed: z.number().default(1.0),
  pitch: z.number().default(0),
})

export const styleConfigSchema = z.object({
  defaultTheme: z.string(),
  accentColor: z.string(),
  introPreset: z.string().optional(),
  outroPreset: z.string().optional(),
  watermarkUrl: z.string().nullable().default(null),
})

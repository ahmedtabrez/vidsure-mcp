import { z } from 'zod'

const evidenceSchema = z.object({
  url: z.string().describe('URL of the source'),
  title: z.string().describe('Title of the source'),
  description: z.string().describe('Brief description of what this source is'),
  type: z.enum([
    'NEWS',
    'VIDEO',
    'RESEARCH_PAPER',
    'TWEET',
    'BLOG',
    'OFFICIAL_DOCUMENT',
    'OTHER',
  ]).describe('Type of source'),
  keyTakeaways: z.array(z.string()).min(1).describe('Key findings and what they prove'),
  evidenceType: z.enum([
    'SUPPORTING',
    'OPPOSING',
    'NEUTRAL',
  ]).describe('Whether this evidence supports, opposes, or is neutral to the case'),
  review: z.string().default('').describe('Adversarial review of this evidence'),
  verdict: z.enum([
    'ACCEPTED',
    'REJECTED',
  ]).default('ACCEPTED').describe('Adversarial review verdict'),
})

export const researchOutputSchema = z.object({
  evidence: z.array(evidenceSchema).min(1).describe('Research evidence gathered from various sources'),
  caseStatement: z.string().describe('The initial argument built from the evidence'),
  counterPoints: z.array(z.string()).describe('Anticipated counter-arguments the video should address'),
  restingCase: z.string().describe('The strengthened argument after addressing counter-points and adversarial review'),
})

export type ResearchOutput = z.infer<typeof researchOutputSchema>

// Stage schema registry — add new stage schemas here
export const stageOutputSchemas: Partial<Record<string, z.ZodType>> = {
  RESEARCH: researchOutputSchema,
}

export function getStageSchema(stageName: string): z.ZodType | null {
  return stageOutputSchemas[stageName] ?? null
}

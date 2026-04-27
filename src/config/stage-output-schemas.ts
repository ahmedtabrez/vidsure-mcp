import { z } from 'zod'

export const SourceType = {
  NEWS: 'NEWS',
  VIDEO: 'VIDEO',
  RESEARCH_PAPER: 'RESEARCH_PAPER',
  TWEET: 'TWEET',
  BLOG: 'BLOG',
  OFFICIAL_DOCUMENT: 'OFFICIAL_DOCUMENT',
  OTHER: 'OTHER',
} as const

export const EvidenceType = {
  SUPPORTING: 'SUPPORTING',
  OPPOSING: 'OPPOSING',
  NEUTRAL: 'NEUTRAL',
} as const

export const Verdict = {
  ACCEPTED: 'ACCEPTED',
  REJECTED: 'REJECTED',
} as const

const evidenceSchema = z.object({
  url: z.string().describe('URL of the source'),
  title: z.string().describe('Title of the source'),
  description: z.string().describe('Brief description of what this source is'),
  type: z.enum(SourceType).describe('Type of source'),
  keyTakeaways: z.array(z.string()).min(1).describe('Key findings and what they prove'),
  evidenceType: z.enum(EvidenceType).describe('Whether this evidence supports, opposes, or is neutral to the case'),
  review: z.string().default('').describe('Adversarial review of this evidence'),
  verdict: z.enum(Verdict).default(Verdict.ACCEPTED).describe('Adversarial review verdict'),
})

export const researchOutputSchema = z.object({
  evidence: z.array(evidenceSchema).min(1).describe('Research evidence gathered from various sources'),
  caseStatement: z.string().describe('The initial argument built from the evidence'),
  counterPoints: z.array(z.string()).describe('Anticipated counter-arguments the video should address'),
  restingCase: z.string().describe('The strengthened argument after addressing counter-points and adversarial review'),
})

export type ResearchOutput = z.infer<typeof researchOutputSchema>

const outlineSectionSchema = z.object({
  title: z.string().describe('Section or chapter title'),
  brief: z.string().describe('Precise scope — what to cover in this section'),
  mustInclude: z.string().describe('Specific points, data, or evidence this section must use'),
  mustNotInclude: z.string().describe('Topics reserved for other sections — do not cover here'),
})

export const outlineOutputSchema = z.object({
  sections: z.array(outlineSectionSchema).min(2).describe('Ordered list of sections with clear boundaries to avoid overlap'),
})

export type OutlineOutput = z.infer<typeof outlineOutputSchema>

const sectionSchema = z.object({
  title: z.string().describe('Section or chapter title'),
  content: z.string().describe('The narration text for this section'),
})

export const scriptOutputSchema = z.object({
  hook: z.string().describe('Opening line that grabs the viewer'),
  sections: z.array(sectionSchema).min(1).describe('Script body — one section for continuous, multiple for chapters'),
  cta: z.string().describe('Call to action — closing line'),
})

export type ScriptOutput = z.infer<typeof scriptOutputSchema>

export const styleOutputSchema = z.object({
  styleProfile: z.string().describe('Natural-language description of the narration style — dimensions, preferences, examples'),
  mergedToChannel: z.boolean().describe('Whether this was merged into the channel config'),
})

export type StyleOutput = z.infer<typeof styleOutputSchema>

// Stage schema registry — add new stage schemas here
export const stageOutputSchemas: Partial<Record<string, z.ZodType>> = {
  RESEARCH: researchOutputSchema,
  STYLE: styleOutputSchema,
  OUTLINE: outlineOutputSchema,
  SCRIPT: scriptOutputSchema,
  SCRIPT_REVIEW: scriptOutputSchema,
}

export function getStageSchema(stageName: string): z.ZodType | null {
  return stageOutputSchemas[stageName] ?? null
}

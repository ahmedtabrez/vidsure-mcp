import { ScriptStyle, VideoFormat } from '@prisma/client'

export enum StageName {
  RESEARCH = 'RESEARCH',
  STYLE = 'STYLE',
  OUTLINE = 'OUTLINE',
  SCRIPT = 'SCRIPT',
  SCRIPT_REVIEW = 'SCRIPT_REVIEW',
  VOICEOVER = 'VOICEOVER',
  TRANSCRIPTION = 'TRANSCRIPTION',
  CHOREOGRAPHY = 'CHOREOGRAPHY',
  BROLL = 'BROLL',
  RENDER = 'RENDER',
}

export const OPTIONAL_STAGES: Set<string> = new Set([
  StageName.SCRIPT_REVIEW,
])

// Stages that are conditionally required based on session config
// Returns true if the stage is required for the given session
export function isStageRequired(stageName: string, session: { format: string, scriptStyle: string }): boolean {
  if (stageName === StageName.OUTLINE)
    return session.format === VideoFormat.LONG && session.scriptStyle === ScriptStyle.CHAPTERS
  if (OPTIONAL_STAGES.has(stageName))
    return false
  return true
}

export const STAGE_SEQUENCES = {
  FULL_AI: [
    StageName.RESEARCH,
    StageName.STYLE,
    StageName.OUTLINE,
    StageName.SCRIPT,
    StageName.SCRIPT_REVIEW,
    StageName.VOICEOVER,
    StageName.TRANSCRIPTION,
    StageName.CHOREOGRAPHY,
    StageName.BROLL,
    StageName.RENDER,
  ],
  SCRIPT_IN: [
    StageName.VOICEOVER,
    StageName.TRANSCRIPTION,
    StageName.CHOREOGRAPHY,
    StageName.BROLL,
    StageName.RENDER,
  ],
  VOICEOVER_IN: [
    StageName.TRANSCRIPTION,
    StageName.CHOREOGRAPHY,
    StageName.BROLL,
    StageName.RENDER,
  ],
} as const

export type SessionMode = keyof typeof STAGE_SEQUENCES

export function getStagesForMode(mode: SessionMode): readonly string[] {
  return STAGE_SEQUENCES[mode]
}

export function getNextStage(mode: SessionMode, currentStage: string): string | null {
  const stages = STAGE_SEQUENCES[mode] as readonly string[]
  const index = stages.indexOf(currentStage)
  if (index === -1 || index === stages.length - 1) {
    return null
  }
  return stages[index + 1]
}

export function getStageIndex(mode: SessionMode, stageName: string): number {
  const stages = STAGE_SEQUENCES[mode] as readonly string[]
  return stages.indexOf(stageName)
}

export function isOptionalStage(stageName: string): boolean {
  return OPTIONAL_STAGES.has(stageName)
}

export const STAGE_SEQUENCES = {
  FULL_AI: [
    'IDEATION',
    'RESEARCH',
    'DEBATE',
    'SCRIPT',
    'RED_TEAM',
    'VOICEOVER',
    'TRANSCRIPTION',
    'CHOREOGRAPHY',
    'BROLL',
    'RENDER',
  ],
  SCRIPT_IN: [
    'VOICEOVER',
    'TRANSCRIPTION',
    'CHOREOGRAPHY',
    'BROLL',
    'RENDER',
  ],
  VOICEOVER_IN: [
    'TRANSCRIPTION',
    'CHOREOGRAPHY',
    'BROLL',
    'RENDER',
  ],
} as const

export type SessionMode = keyof typeof STAGE_SEQUENCES

export type StageName = typeof STAGE_SEQUENCES[SessionMode][number]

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

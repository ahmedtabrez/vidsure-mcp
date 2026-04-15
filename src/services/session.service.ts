import type { SessionMode } from '@prisma/client'
import { Prisma, ScriptStyle, SessionStatus, StageStatus, VideoFormat } from '@prisma/client'
import { getStageSchema } from '../config/stage-output-schemas.js'
import { getStageIndex, getStagesForMode, isStageRequired, OPTIONAL_STAGES } from '../config/stages.js'
import { prisma } from '../lib/prisma.js'
import { ensureSessionDirectory } from '../lib/s3.js'
import { normalizeSlug } from './channel.service.js'

export const sessionService = {
  async create({ channelSlug, topic, perspective, format, scriptStyle, additionalInstructions, mode }: {
    channelSlug: string
    topic: string
    perspective?: Record<string, unknown>
    format?: VideoFormat
    scriptStyle?: ScriptStyle
    additionalInstructions?: string
    mode: SessionMode
  }) {
    const slug = normalizeSlug(channelSlug)
    const channel = await prisma.channel.findUnique({
      where: { slug },
    })

    if (!channel) {
      throw new Error(`Channel not found: ${channelSlug}`)
    }

    const stages = getStagesForMode(mode)

    const session = await prisma.$transaction(async (tx) => {
      const created = await tx.session.create({
        data: {
          channelId: channel.id,
          topic,
          perspective: perspective as Prisma.InputJsonValue ?? Prisma.DbNull,
          format: format ?? VideoFormat.LONG,
          scriptStyle: scriptStyle ?? ScriptStyle.CONTINUOUS,
          additionalInstructions: additionalInstructions ?? null,
          mode,
          status: SessionStatus.ACTIVE,
          stages: {
            create: stages.map(stageName => ({
              stageName,
              status: StageStatus.PENDING,
            })),
          },
        },
        include: {
          stages: { orderBy: { stageName: 'asc' } },
        },
      })

      const firstStage = created.stages.find(s => s.stageName === stages[0])!
      await tx.session.update({
        where: { id: created.id },
        data: { currentStageId: firstStage.id },
      })

      await tx.sessionHistory.create({
        data: {
          sessionId: created.id,
          event: 'session_created',
          detail: JSON.stringify({ channelSlug, topic, mode }),
        },
      })

      return { ...created, currentStageId: firstStage.id }
    })

    await ensureSessionDirectory(session.id)

    return {
      sessionId: session.id,
      status: SessionStatus.ACTIVE,
      stages: session.stages.map(s => ({
        stageName: s.stageName,
        status: s.status,
      })),
      currentStage: stages[0],
      createdAt: session.createdAt,
    }
  },

  async get(sessionId: string) {
    const session = await prisma.session.findUnique({
      where: { id: sessionId },
      include: {
        channel: { select: { slug: true, name: true } },
        stages: { orderBy: { stageName: 'asc' } },
        currentStage: true,
      },
    })

    if (!session) {
      throw new Error(`Session not found: ${sessionId}`)
    }

    return {
      sessionId: session.id,
      channel: session.channel,
      topic: session.topic,
      mode: session.mode,
      status: session.status,
      currentStage: session.currentStage?.stageName ?? null,
      stages: session.stages.map(s => ({
        stageName: s.stageName,
        status: s.status,
        completedAt: s.completedAt,
        hasOutput: s.output !== null,
      })),
      createdAt: session.createdAt,
      updatedAt: session.updatedAt,
    }
  },

  async getSessionStatus(sessionId: string) {
    const session = await prisma.session.findUnique({
      where: { id: sessionId },
      include: {
        stages: { orderBy: { stageName: 'asc' } },
        currentStage: true,
      },
    })

    if (!session) {
      throw new Error(`Session not found: ${sessionId}`)
    }

    const stageSequence = getStagesForMode(session.mode)

    return {
      sessionId: session.id,
      status: session.status,
      currentStage: session.currentStage?.stageName ?? null,
      stages: stageSequence.map((name) => {
        const row = session.stages.find(s => s.stageName === name)
        return {
          stageName: name,
          status: row?.status ?? StageStatus.PENDING,
          completedAt: row?.completedAt ?? null,
          hasOutput: row?.output !== null,
        }
      }),
    }
  },

  async list(filters?: { channelSlug?: string, status?: SessionStatus }) {
    const where: Record<string, unknown> = {}

    if (filters?.channelSlug) {
      const channel = await prisma.channel.findUnique({
        where: { slug: normalizeSlug(filters.channelSlug) },
      })
      if (channel) {
        where.channelId = channel.id
      }
      else {
        return { sessions: [] }
      }
    }

    if (filters?.status) {
      where.status = filters.status
    }

    const sessions = await prisma.session.findMany({
      where,
      include: {
        channel: { select: { slug: true, name: true } },
        currentStage: true,
      },
      orderBy: { createdAt: 'desc' },
    })

    return {
      sessions: sessions.map(s => ({
        sessionId: s.id,
        channel: s.channel,
        topic: s.topic,
        mode: s.mode,
        status: s.status,
        currentStage: s.currentStage?.stageName ?? null,
        createdAt: s.createdAt,
      })),
    }
  },

  async archive(sessionId: string) {
    const session = await prisma.session.findUnique({
      where: { id: sessionId },
    })

    if (!session) {
      throw new Error(`Session not found: ${sessionId}`)
    }

    await prisma.$transaction(async (tx) => {
      await tx.session.update({
        where: { id: sessionId },
        data: { status: SessionStatus.ARCHIVED },
      })

      await tx.sessionHistory.create({
        data: {
          sessionId,
          event: 'session_archived',
        },
      })
    })

    return { sessionId, status: SessionStatus.ARCHIVED }
  },

  async saveStageOutput(sessionId: string, stageName: string, payload: unknown) {
    // Validate payload against stage schema (before opening DB transaction)
    const schema = getStageSchema(stageName)
    if (schema) {
      const result = schema.safeParse(payload)
      if (!result.success) {
        const issues = result.error.issues.map(
          i => `${i.path.map(String).join('.')}: ${i.message}`,
        )
        throw new Error(`Validation failed for ${stageName}:\n${issues.join('\n')}`)
      }
    }

    return prisma.$transaction(async (tx) => {
      const session = await tx.session.findUnique({
        where: { id: sessionId },
        include: { currentStage: true, stages: true },
      })

      if (!session) {
        throw new Error(`Session not found: ${sessionId}`)
      }

      if (session.status !== SessionStatus.ACTIVE) {
        throw new Error(`Session is ${session.status}, cannot save stage output`)
      }

      // Check if this is a conditional stage that doesn't apply to this session
      if (!isStageRequired(stageName, session) && OPTIONAL_STAGES.has(stageName)) {
        // Optional stages can still be submitted if the user chooses to
      }
      else if (!isStageRequired(stageName, session)) {
        throw new Error(
          `Stage "${stageName}" is not applicable for this session (format=${session.format}, scriptStyle=${session.scriptStyle})`,
        )
      }

      // Check all prior required stages are completed
      const stageSeq = getStagesForMode(session.mode)
      const targetIndex = stageSeq.indexOf(stageName)
      for (let i = 0; i < targetIndex; i++) {
        const priorStageName = stageSeq[i]
        if (!isStageRequired(priorStageName, session))
          continue // skip non-required stages
        const priorStage = session.stages.find(s => s.stageName === priorStageName)
        if (!priorStage || priorStage.status !== StageStatus.COMPLETED) {
          throw new Error(
            `Cannot submit ${stageName} — required stage ${priorStageName} has not been completed yet.`,
          )
        }
      }

      if (!session.currentStage || session.currentStage.stageName !== stageName) {
        throw new Error(
          `Cannot save output for "${stageName}" — current stage is "${session.currentStage?.stageName ?? 'none'}"`,
        )
      }

      if (session.currentStage.status === StageStatus.COMPLETED) {
        throw new Error(
          `Stage "${stageName}" is already COMPLETED — use repeat_from to reset it first`,
        )
      }

      const now = new Date()

      await tx.sessionStage.update({
        where: { id: session.currentStage.id },
        data: {
          status: StageStatus.COMPLETED,
          output: payload as any,
          completedAt: now,
        },
      })

      // Find the next applicable stage
      // Skip conditional stages that don't apply to this session (e.g., OUTLINE for non-chaptered)
      const stageSequence = getStagesForMode(session.mode)
      const currentIndex = stageSequence.indexOf(stageName)
      let nextStageName: string | null = null

      for (let i = currentIndex + 1; i < stageSequence.length; i++) {
        const candidate = stageSequence[i]
        // Skip stages that are conditional AND not required for this session
        if (!isStageRequired(candidate, session) && !OPTIONAL_STAGES.has(candidate))
          continue
        nextStageName = candidate
        break
      }

      if (nextStageName) {
        const nextStage = session.stages.find(s => s.stageName === nextStageName)!
        await tx.session.update({
          where: { id: sessionId },
          data: { currentStageId: nextStage.id },
        })
      }
      else {
        await tx.session.update({
          where: { id: sessionId },
          data: { status: SessionStatus.COMPLETED, currentStageId: null },
        })
      }

      await tx.sessionHistory.create({
        data: {
          sessionId,
          event: 'stage_output_saved',
          stageName,
        },
      })

      return {
        stageName,
        status: StageStatus.COMPLETED,
        nextStage: nextStageName,
        sessionCompleted: !nextStageName,
      }
    })
  },

  async getStageOutput(sessionId: string, stageName: string) {
    const stage = await prisma.sessionStage.findUnique({
      where: { sessionId_stageName: { sessionId, stageName } },
    })

    if (!stage) {
      throw new Error(`Stage not found: ${stageName}`)
    }

    if (stage.status !== StageStatus.COMPLETED || stage.output === null) {
      return { stageName, hasOutput: false, output: null }
    }

    return { stageName, hasOutput: true, output: stage.output }
  },

  async repeatFrom(sessionId: string, stageName: string, reason?: string) {
    return prisma.$transaction(async (tx) => {
      const session = await tx.session.findUnique({
        where: { id: sessionId },
        include: { stages: true },
      })

      if (!session) {
        throw new Error(`Session not found: ${sessionId}`)
      }

      const stageSequence = getStagesForMode(session.mode)
      const targetIndex = getStageIndex(session.mode, stageName)

      if (targetIndex === -1) {
        throw new Error(`Stage "${stageName}" not found for mode "${session.mode}"`)
      }

      const targetStage = session.stages.find(s => s.stageName === stageName)
      if (!targetStage) {
        throw new Error(`Stage row not found: ${stageName}`)
      }

      await tx.sessionStage.update({
        where: { id: targetStage.id },
        data: { status: StageStatus.PENDING, output: Prisma.DbNull, completedAt: null, message: null },
      })

      for (let i = targetIndex + 1; i < stageSequence.length; i++) {
        const subsequentStage = session.stages.find(s => s.stageName === stageSequence[i])
        if (subsequentStage) {
          await tx.sessionStage.update({
            where: { id: subsequentStage.id },
            data: { status: StageStatus.PENDING, output: Prisma.DbNull, completedAt: null, message: null },
          })
        }
      }

      await tx.session.update({
        where: { id: sessionId },
        data: { currentStageId: targetStage.id, status: SessionStatus.ACTIVE },
      })

      await tx.sessionHistory.create({
        data: {
          sessionId,
          event: 'repeat_from',
          stageName,
          detail: reason ?? null,
        },
      })

      return { stageName, status: StageStatus.PENDING, reason: reason ?? null }
    })
  },
}

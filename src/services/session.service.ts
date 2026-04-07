import type { SessionMode, SessionStatus } from '@prisma/client'
import { getNextStage, getStageIndex, getStagesForMode } from '../config/stages.js'
import { prisma } from '../lib/prisma.js'
import { ensureSessionDirectory } from '../lib/s3.js'
import { normalizeSlug } from './channel.service.js'

export const sessionService = {
  async create({ channelSlug, topic, mode }: {
    channelSlug: string
    topic: string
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
          mode,
          status: 'ACTIVE',
          stages: {
            create: stages.map(stageName => ({
              stageName,
              status: 'PENDING',
            })),
          },
        },
        include: {
          stages: true,
        },
      })

      await tx.sessionHistory.create({
        data: {
          sessionId: created.id,
          event: 'session_created',
          detail: JSON.stringify({ channelSlug, topic, mode }),
        },
      })

      return created
    })

    await ensureSessionDirectory(session.id)

    return {
      sessionId: session.id,
      stages: session.stages.map(s => ({
        stageName: s.stageName,
        status: s.status,
      })),
      createdAt: session.createdAt,
    }
  },

  async get(sessionId: string) {
    const session = await prisma.session.findUnique({
      where: { id: sessionId },
      include: {
        channel: {
          select: { slug: true, name: true },
        },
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
      currentStage: session.currentStage
        ? { stageName: session.currentStage.stageName, status: session.currentStage.status }
        : null,
      stages: session.stages.map(s => ({
        stageName: s.stageName,
        status: s.status,
        startedAt: s.startedAt,
        completedAt: s.completedAt,
        message: s.message,
      })),
      createdAt: session.createdAt,
      updatedAt: session.updatedAt,
    }
  },

  async getCurrentStage(sessionId: string) {
    const session = await prisma.session.findUnique({
      where: { id: sessionId },
      include: { currentStage: true },
    })

    if (!session) {
      throw new Error(`Session not found: ${sessionId}`)
    }

    if (!session.currentStage) {
      return { stageName: null, status: null }
    }

    return {
      stageName: session.currentStage.stageName,
      status: session.currentStage.status,
      startedAt: session.currentStage.startedAt,
      completedAt: session.currentStage.completedAt,
      message: session.currentStage.message,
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
        currentStage: s.currentStage
          ? { stageName: s.currentStage.stageName, status: s.currentStage.status }
          : null,
        createdAt: s.createdAt,
      })),
    }
  },

  // --- Stage management (Task 10) ---

  async startNextStage(sessionId: string) {
    return prisma.$transaction(async (tx) => {
      const session = await tx.session.findUnique({
        where: { id: sessionId },
        include: { currentStage: true, stages: true },
      })

      if (!session) {
        throw new Error(`Session not found: ${sessionId}`)
      }

      if (session.status === 'COMPLETED') {
        throw new Error('Session is already completed')
      }

      const stages = getStagesForMode(session.mode)

      // No current stage — start the first one
      if (!session.currentStage) {
        const firstStageName = stages[0]
        const firstStage = session.stages.find(s => s.stageName === firstStageName)

        if (!firstStage) {
          throw new Error(`First stage not found: ${firstStageName}`)
        }

        const now = new Date()
        await tx.sessionStage.update({
          where: { id: firstStage.id },
          data: { status: 'IN_PROGRESS', startedAt: now },
        })

        await tx.session.update({
          where: { id: sessionId },
          data: { currentStageId: firstStage.id },
        })

        await tx.sessionHistory.create({
          data: {
            sessionId,
            event: 'stage_started',
            stageName: firstStageName,
          },
        })

        return { stageName: firstStageName, status: 'IN_PROGRESS' }
      }

      // Current stage must be completed to advance
      if (session.currentStage.status !== 'COMPLETED') {
        throw new Error(`Current stage "${session.currentStage.stageName}" is ${session.currentStage.status}, must be completed to advance`)
      }

      const nextStageName = getNextStage(session.mode, session.currentStage.stageName)

      // No next stage — session is done
      if (!nextStageName) {
        await tx.session.update({
          where: { id: sessionId },
          data: { status: 'COMPLETED' },
        })

        await tx.sessionHistory.create({
          data: {
            sessionId,
            event: 'session_completed',
          },
        })

        return { sessionCompleted: true }
      }

      const nextStage = session.stages.find(s => s.stageName === nextStageName)
      if (!nextStage) {
        throw new Error(`Next stage not found: ${nextStageName}`)
      }

      const now = new Date()
      await tx.sessionStage.update({
        where: { id: nextStage.id },
        data: { status: 'IN_PROGRESS', startedAt: now },
      })

      await tx.session.update({
        where: { id: sessionId },
        data: { currentStageId: nextStage.id },
      })

      await tx.sessionHistory.create({
        data: {
          sessionId,
          event: 'stage_started',
          stageName: nextStageName,
        },
      })

      return { stageName: nextStageName, status: 'IN_PROGRESS' }
    })
  },

  async abortCurrentStage(sessionId: string, reason: string) {
    return prisma.$transaction(async (tx) => {
      const session = await tx.session.findUnique({
        where: { id: sessionId },
        include: { currentStage: true },
      })

      if (!session) {
        throw new Error(`Session not found: ${sessionId}`)
      }

      if (!session.currentStage) {
        throw new Error('No current stage to abort')
      }

      const now = new Date()
      await tx.sessionStage.update({
        where: { id: session.currentStage.id },
        data: { status: 'FAILED', completedAt: now, message: reason },
      })

      await tx.sessionHistory.create({
        data: {
          sessionId,
          event: 'stage_aborted',
          stageName: session.currentStage.stageName,
          detail: reason,
        },
      })

      return { stageName: session.currentStage.stageName, status: 'FAILED', reason }
    })
  },

  async retryCurrentStage(sessionId: string, reason?: string) {
    return prisma.$transaction(async (tx) => {
      const session = await tx.session.findUnique({
        where: { id: sessionId },
        include: { currentStage: true },
      })

      if (!session) {
        throw new Error(`Session not found: ${sessionId}`)
      }

      if (!session.currentStage) {
        throw new Error('No current stage to retry')
      }

      // Idempotent: already in_progress, return silently
      if (session.currentStage.status === 'IN_PROGRESS') {
        return { stageName: session.currentStage.stageName, status: 'IN_PROGRESS' }
      }

      if (session.currentStage.status === 'PENDING') {
        throw new Error('Cannot retry a pending stage — use start_next_stage instead')
      }

      const now = new Date()
      await tx.sessionStage.update({
        where: { id: session.currentStage.id },
        data: {
          status: 'IN_PROGRESS',
          startedAt: now,
          completedAt: null,
          message: null,
        },
      })

      await tx.sessionHistory.create({
        data: {
          sessionId,
          event: 'stage_retried',
          stageName: session.currentStage.stageName,
          detail: reason ?? null,
        },
      })

      return { stageName: session.currentStage.stageName, status: 'IN_PROGRESS' }
    })
  },

  async restartFromStage(sessionId: string, stageName: string, reason?: string) {
    return prisma.$transaction(async (tx) => {
      const session = await tx.session.findUnique({
        where: { id: sessionId },
        include: { stages: true, currentStage: true },
      })

      if (!session) {
        throw new Error(`Session not found: ${sessionId}`)
      }

      const targetIndex = getStageIndex(session.mode, stageName)
      if (targetIndex === -1) {
        throw new Error(`Stage "${stageName}" not found for mode "${session.mode}"`)
      }

      const targetStage = session.stages.find(s => s.stageName === stageName)
      if (!targetStage) {
        throw new Error(`Stage row not found: ${stageName}`)
      }

      // Idempotent: already at target in in_progress
      if (
        session.currentStage?.stageName === stageName
        && session.currentStage?.status === 'IN_PROGRESS'
      ) {
        return { stageName, status: 'IN_PROGRESS' }
      }

      const stages = getStagesForMode(session.mode)
      const now = new Date()

      // Reset target to in_progress
      await tx.sessionStage.update({
        where: { id: targetStage.id },
        data: { status: 'IN_PROGRESS', startedAt: now, completedAt: null, message: null },
      })

      // Reset all subsequent stages to pending
      for (let i = targetIndex + 1; i < stages.length; i++) {
        const subsequentStage = session.stages.find(s => s.stageName === stages[i])
        if (subsequentStage) {
          await tx.sessionStage.update({
            where: { id: subsequentStage.id },
            data: { status: 'PENDING', startedAt: null, completedAt: null, message: null },
          })
        }
      }

      // Update current stage and session status
      await tx.session.update({
        where: { id: sessionId },
        data: {
          currentStageId: targetStage.id,
          status: 'ACTIVE',
        },
      })

      await tx.sessionHistory.create({
        data: {
          sessionId,
          event: 'restarted_from',
          stageName,
          detail: reason ?? null,
        },
      })

      return { stageName, status: 'IN_PROGRESS' }
    })
  },

  async markStageInProgress(sessionId: string, stageName: string) {
    return prisma.$transaction(async (tx) => {
      const stage = await tx.sessionStage.findUnique({
        where: { sessionId_stageName: { sessionId, stageName } },
      })

      if (!stage) {
        throw new Error(`Stage not found: ${stageName}`)
      }

      const now = new Date()
      await tx.sessionStage.update({
        where: { id: stage.id },
        data: { status: 'IN_PROGRESS', startedAt: now },
      })

      await tx.session.update({
        where: { id: sessionId },
        data: { currentStageId: stage.id },
      })

      await tx.sessionHistory.create({
        data: {
          sessionId,
          event: 'stage_started',
          stageName,
        },
      })

      return { stageName, status: 'IN_PROGRESS' }
    })
  },

  async markStageCompleted(sessionId: string, stageName: string, message?: string) {
    return prisma.$transaction(async (tx) => {
      const stage = await tx.sessionStage.findUnique({
        where: { sessionId_stageName: { sessionId, stageName } },
      })

      if (!stage) {
        throw new Error(`Stage not found: ${stageName}`)
      }

      const now = new Date()
      await tx.sessionStage.update({
        where: { id: stage.id },
        data: { status: 'COMPLETED', completedAt: now, message: message ?? null },
      })

      await tx.sessionHistory.create({
        data: {
          sessionId,
          event: 'stage_completed',
          stageName,
          detail: message ?? null,
        },
      })

      return { stageName, status: 'COMPLETED' }
    })
  },

  // --- Validate + Archive (Task 11) ---

  async validateStage(sessionId: string, stage: string) {
    const stageRow = await prisma.sessionStage.findUnique({
      where: { sessionId_stageName: { sessionId, stageName: stage } },
    })

    if (!stageRow) {
      throw new Error(`Stage not found: ${stage}`)
    }

    const warnings: string[] = []
    const missing: string[] = []

    if (stageRow.status === 'PENDING') {
      missing.push('Stage has not been started')
    }
    else if (stageRow.status === 'FAILED') {
      warnings.push('Stage failed — may need retry')
    }

    return {
      passed: missing.length === 0,
      missing,
      warnings,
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
        data: { status: 'ARCHIVED' },
      })

      await tx.sessionHistory.create({
        data: {
          sessionId,
          event: 'session_archived',
        },
      })
    })

    return { sessionId, status: 'ARCHIVED' }
  },
}

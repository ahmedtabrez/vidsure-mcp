import { Prisma } from '@prisma/client'
import { prisma } from '../lib/prisma.js'

const SLUG_PREFIX = /^@/

export function normalizeSlug(slug: string): string {
  return slug.replace(SLUG_PREFIX, '').toLowerCase()
}

export const channelService = {
  async create(data: {
    slug: string
    name: string
    description?: string
    handle?: string
    persona?: Record<string, unknown>
    strategy?: Record<string, unknown>
    voiceoverConfig?: Record<string, unknown>
    styleConfig?: Record<string, unknown>
    styleProfile?: string
    additionalInstructions?: string
  }) {
    const slug = normalizeSlug(data.slug)

    const existing = await prisma.channel.findUnique({ where: { slug } })
    if (existing) {
      throw new Error(`Channel already exists: ${slug}`)
    }

    const channel = await prisma.channel.create({
      data: {
        slug,
        name: data.name,
        description: data.description ?? null,
        handle: data.handle ?? null,
        persona: (data.persona as Prisma.InputJsonValue) ?? Prisma.DbNull,
        strategy: (data.strategy as Prisma.InputJsonValue) ?? Prisma.DbNull,
        voiceoverConfig: (data.voiceoverConfig as Prisma.InputJsonValue) ?? Prisma.DbNull,
        styleConfig: (data.styleConfig as Prisma.InputJsonValue) ?? Prisma.DbNull,
        styleProfile: data.styleProfile ?? null,
        additionalInstructions: data.additionalInstructions ?? null,
      },
    })

    return {
      slug: channel.slug,
      name: channel.name,
      createdAt: channel.createdAt,
    }
  },

  async updateConfig(slug: string, config: {
    name?: string
    description?: string
    handle?: string
    persona?: Record<string, unknown>
    strategy?: Record<string, unknown>
    voiceoverConfig?: Record<string, unknown>
    styleConfig?: Record<string, unknown>
    apiKeys?: Record<string, unknown>
    styleProfile?: string
    additionalInstructions?: string
  }) {
    const normalized = normalizeSlug(slug)

    const channel = await prisma.channel.findUnique({ where: { slug: normalized } })
    if (!channel) {
      throw new Error(`Channel not found: ${slug}`)
    }

    const data: Record<string, unknown> = {}
    if (config.name !== undefined)
      data.name = config.name
    if (config.description !== undefined)
      data.description = config.description
    if (config.handle !== undefined)
      data.handle = config.handle
    if (config.persona !== undefined)
      data.persona = config.persona
    if (config.strategy !== undefined)
      data.strategy = config.strategy
    if (config.voiceoverConfig !== undefined)
      data.voiceoverConfig = config.voiceoverConfig
    if (config.styleConfig !== undefined)
      data.styleConfig = config.styleConfig
    if (config.apiKeys !== undefined)
      data.apiKeys = config.apiKeys
    if (config.styleProfile !== undefined)
      data.styleProfile = config.styleProfile
    if (config.additionalInstructions !== undefined)
      data.additionalInstructions = config.additionalInstructions

    const updated = await prisma.channel.update({
      where: { slug: normalized },
      data,
    })

    return {
      slug: updated.slug,
      name: updated.name,
      updatedAt: updated.updatedAt,
    }
  },

  async getConfig(slug: string) {
    const channel = await prisma.channel.findUnique({
      where: { slug: normalizeSlug(slug) },
    })

    if (!channel) {
      throw new Error(`Channel not found: ${slug}`)
    }

    const apiKeys = (channel.apiKeys ?? {}) as Record<string, unknown>
    const services: Record<string, { configured: boolean }> = {}

    for (const key of Object.keys(apiKeys)) {
      services[key] = { configured: true }
    }

    return {
      slug: channel.slug,
      name: channel.name,
      description: channel.description,
      handle: channel.handle,
      voiceoverConfig: channel.voiceoverConfig,
      styleConfig: channel.styleConfig,
      persona: channel.persona,
      strategy: channel.strategy,
      styleProfile: channel.styleProfile,
      additionalInstructions: channel.additionalInstructions,
      apiKeys: services,
    }
  },

  async list() {
    const channels = await prisma.channel.findMany({
      select: {
        slug: true,
        name: true,
        handle: true,
      },
    })

    return { channels }
  },
}

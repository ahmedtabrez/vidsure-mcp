import { prisma } from '../lib/prisma.js'

export function normalizeSlug(slug: string): string {
  return slug.replace(/^@/, '').toLowerCase()
}

export const channelService = {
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
      youtubeHandle: channel.youtubeHandle,
      voiceoverConfig: channel.voiceoverConfig,
      styleConfig: channel.styleConfig,
      persona: channel.persona,
      apiKeys: services,
    }
  },

  async list() {
    const channels = await prisma.channel.findMany({
      select: {
        slug: true,
        name: true,
        youtubeHandle: true,
      },
    })

    return { channels }
  },
}

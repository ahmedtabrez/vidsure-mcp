import process from 'node:process'
import 'dotenv/config'
import { prisma } from '../src/lib/prisma.js'

async function main() {
  const channel = await prisma.channel.upsert({
    where: { slug: 'acrossminds' },
    update: {
      voiceoverConfig: {
        provider: 'elevenlabs',
        voiceId: 'pNInz6obpgDQGcFmaJgB',
        language: 'en-US',
        speed: 1.0,
        pitch: 0,
      },
      styleConfig: {
        defaultTheme: 'midnight',
        accentColor: '#4A9EFF',
        introPreset: 'cinematic-fade',
        outroPreset: 'subscribe-cta',
        watermarkUrl: null,
      },
      apiKeys: {
        pexels: { configured: true, ref: 'PEXELS_API_KEY' },
        gemini: { configured: true, ref: 'GEMINI_API_KEY' },
        elevenlabs: { configured: true, ref: 'ELEVENLABS_API_KEY' },
      },
      persona: {
        tone: 'analytical, provocative, balanced',
        targetAudience: 'curious adults, 25-45',
        contentNiche: 'tech commentary, geopolitics',
        vocabularyStyle: 'accessible but not dumbed down',
        forbiddenTopics: [],
        examplePhrases: [
          "Let's think about this differently...",
          "Here's what nobody's telling you...",
        ],
      },
    },
    create: {
      slug: 'acrossminds',
      name: 'AcrossMinds',
      description: 'Tech commentary, geopolitics, and cultural analysis for curious adults',
      youtubeChannelId: null,
      youtubeHandle: '@AcrossMinds',
      voiceoverConfig: {
        provider: 'elevenlabs',
        voiceId: 'pNInz6obpgDQGcFmaJgB',
        language: 'en-US',
        speed: 1.0,
        pitch: 0,
      },
      styleConfig: {
        defaultTheme: 'midnight',
        accentColor: '#4A9EFF',
        introPreset: 'cinematic-fade',
        outroPreset: 'subscribe-cta',
        watermarkUrl: null,
      },
      apiKeys: {
        pexels: { configured: true, ref: 'PEXELS_API_KEY' },
        gemini: { configured: true, ref: 'GEMINI_API_KEY' },
        elevenlabs: { configured: true, ref: 'ELEVENLABS_API_KEY' },
      },
      persona: {
        tone: 'analytical, provocative, balanced',
        targetAudience: 'curious adults, 25-45',
        contentNiche: 'tech commentary, geopolitics',
        vocabularyStyle: 'accessible but not dumbed down',
        forbiddenTopics: [],
        examplePhrases: [
          "Let's think about this differently...",
          "Here's what nobody's telling you...",
        ],
      },
    },
  })

  console.log(`Seeded channel: ${channel.name} (${channel.slug})`)
}

main()
  .then(async () => {
    await prisma.$disconnect()
  })
  .catch(async (e) => {
    console.error(e)
    await prisma.$disconnect()
    process.exit(1)
  })

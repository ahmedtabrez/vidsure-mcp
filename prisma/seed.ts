import process from 'node:process'
import { prisma } from '../src/lib/prisma.js'
import 'dotenv/config'

async function main() {
  const channel = await prisma.channel.upsert({
    where: { slug: 'acrossminds' },
    update: {
      voiceoverConfig: {
        provider: 'elevenlabs',
        voiceId: 'pNInz6obpgDQGcFmaJgB',
        voiceName: 'Adam',
        gender: 'male',
        primaryLanguage: 'hi',
        addonLanguage: 'en',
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
        cognitiveLoad: 'MEDIUM',
        vocabularyStyle: '70% Hindi, 30% English. Use English for technical terms and internet culture references. Hindi for emotional moments and conversational flow.',
        forbiddenTopics: [],
        examplePhrases: [
          'Chaliye isko thoda differently sochte hain...',
          'Yeh baat koi nahi bata raha aapko...',
        ],
      },
      strategy: {
        inspirationChannels: ['@dhaboriya', '@johnnyharris'],
        competitorChannels: [],
        opposingChannels: [],
        differentiator: 'Indian perspective on global tech trends with Hinglish delivery',
      },
      additionalInstructions: 'Screen language is always English. On-screen text, titles, lower thirds, and any visual text elements must be in English regardless of the narration language.',
    },
    create: {
      slug: 'acrossminds',
      name: 'AcrossMinds',
      description: 'Tech commentary, geopolitics, and cultural analysis for curious adults',
      handle: '@AcrossMinds',
      voiceoverConfig: {
        provider: 'elevenlabs',
        voiceId: 'pNInz6obpgDQGcFmaJgB',
        voiceName: 'Adam',
        gender: 'male',
        primaryLanguage: 'hi',
        addonLanguage: 'en',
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
        cognitiveLoad: 'MEDIUM',
        vocabularyStyle: '70% Hindi, 30% English. Use English for technical terms and internet culture references. Hindi for emotional moments and conversational flow.',
        forbiddenTopics: [],
        examplePhrases: [
          'Chaliye isko thoda differently sochte hain...',
          'Yeh baat koi nahi bata raha aapko...',
        ],
      },
      strategy: {
        inspirationChannels: ['@dhaboriya', '@johnnyharris'],
        competitorChannels: [],
        opposingChannels: [],
        differentiator: 'Indian perspective on global tech trends with Hinglish delivery',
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

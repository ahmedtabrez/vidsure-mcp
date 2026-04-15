import { z } from 'zod'
import { config } from '../config/index.js'

export const FactCheckVerdict = {
  VERIFIED: 'VERIFIED',
  UNVERIFIED: 'UNVERIFIED',
  FALSE: 'FALSE',
  MISLEADING: 'MISLEADING',
  NEEDS_CONTEXT: 'NEEDS_CONTEXT',
} as const

export const OverallRating = {
  STRONG: 'STRONG',
  NEEDS_WORK: 'NEEDS_WORK',
  WEAK: 'WEAK',
} as const

const factCheckSchema = z.object({
  claim: z.string(),
  verdict: z.enum(FactCheckVerdict),
  explanation: z.string(),
})

const reviewSchema = z.object({
  factChecks: z.array(factCheckSchema),
  weakArguments: z.array(z.string()),
  missingPerspectives: z.array(z.string()),
  strengths: z.array(z.string()),
  suggestions: z.array(z.string()),
  overallRating: z.enum(OverallRating),
})

type FactCheck = z.infer<typeof factCheckSchema>
type ModelReview = z.infer<typeof reviewSchema>

const REVIEW_JSON_SCHEMA = z.toJSONSchema(reviewSchema)

interface AdversarialReviewRequest {
  content: string
  intent: string
  context?: string
  models?: string[]
  onProgress?: (event: 'searching' | 'reviewing' | 'done', current: number, total: number) => Promise<void>
}

interface ModelResponse {
  model: string
  review: ModelReview
  searchesPerformed: number
}

interface AdversarialReviewResult {
  summary: {
    modelsConsulted: number
    totalSearches: number
    overallRatings: Record<string, string>
    factualErrors: FactCheck[]
    commonWeaknesses: string[]
    commonStrengths: string[]
  }
  modelResponses: ModelResponse[]
}

// One model per company — structured output + tool calling
// Thinking/reasoning models preferred for deeper adversarial analysis
const DEFAULT_MODELS = [
  'openai/o4-mini',
  'google/gemini-2.5-pro',
  'deepseek/deepseek-r1',
]

const REVIEW_RESPONSE_FORMAT = {
  type: 'json_schema' as const,
  json_schema: {
    name: 'adversarial_review',
    strict: true,
    schema: REVIEW_JSON_SCHEMA,
  },
}

const SEARCH_TOOL = {
  type: 'function' as const,
  function: {
    name: 'web_search',
    description: 'Search the web to verify a factual claim. Use this when you need to fact-check something specific.',
    parameters: {
      type: 'object',
      properties: {
        query: {
          type: 'string',
          description: 'The search query — be specific and factual',
        },
      },
      required: ['query'],
    },
  },
}

async function searchTavily(query: string): Promise<string> {
  const apiKey = config.TAVILY_API_KEY
  if (!apiKey)
    return 'Web search unavailable — TAVILY_API_KEY not configured'

  const response = await fetch('https://api.tavily.com/search', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      api_key: apiKey,
      query,
      max_results: 5,
      include_answer: true,
    }),
  })

  if (!response.ok)
    return `Search failed: ${response.status}`

  const data = await response.json() as {
    answer?: string
    results: Array<{ title: string, url: string, content: string }>
  }

  let output = ''
  if (data.answer)
    output += `Answer: ${data.answer}\n\n`

  output += 'Sources:\n'
  for (const r of data.results) {
    output += `- ${r.title}: ${r.content.slice(0, 200)}\n  ${r.url}\n`
  }

  return output
}

async function callWithTools(
  model: string,
  messages: Array<{ role: string, content: string | null, tool_call_id?: string, tool_calls?: unknown[] }>,
  maxSearches: number = 15,
  onSearch?: () => Promise<void>,
): Promise<{ review: ModelReview, searchCount: number }> {
  const apiKey = config.OPENROUTER_API_KEY
  if (!apiKey)
    throw new Error('OPENROUTER_API_KEY is not configured')

  let searchCount = 0
  const conversationMessages = [...messages]

  for (let i = 0; i < maxSearches + 1; i++) {
    const body: Record<string, unknown> = {
      model,
      messages: conversationMessages,
      max_tokens: 8000,
      response_format: REVIEW_RESPONSE_FORMAT,
    }

    if (config.TAVILY_API_KEY && searchCount < maxSearches) {
      body.tools = [SEARCH_TOOL]
    }

    const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'https://vidsure.ai',
        'X-Title': 'Vidsure Red Team',
      },
      body: JSON.stringify(body),
    })

    if (!response.ok) {
      const error = await response.text()
      throw new Error(`OpenRouter ${model} failed: ${response.status} ${error}`)
    }

    const data = await response.json() as {
      choices: Array<{
        message: {
          content: string | null
          tool_calls?: Array<{
            id: string
            function: { name: string, arguments: string }
          }>
        }
      }>
    }

    const choice = data.choices[0]
    if (!choice)
      throw new Error(`No response from ${model}`)

    if (choice.message.tool_calls && choice.message.tool_calls.length > 0) {
      conversationMessages.push({
        role: 'assistant',
        content: choice.message.content,
        tool_calls: choice.message.tool_calls,
      })

      for (const toolCall of choice.message.tool_calls) {
        if (toolCall.function.name === 'web_search') {
          if (onSearch)
            await onSearch()
          const args = JSON.parse(toolCall.function.arguments) as { query: string }
          const searchResult = await searchTavily(args.query)
          searchCount++

          conversationMessages.push({
            role: 'tool',
            content: searchResult,
            tool_call_id: toolCall.id,
          })
        }
      }

      continue
    }

    const raw = JSON.parse(choice.message.content ?? '{}')
    const parsed = reviewSchema.safeParse(raw)
    const review: ModelReview = parsed.success
      ? parsed.data
      : {
          factChecks: [],
          weakArguments: [],
          missingPerspectives: [],
          strengths: [],
          suggestions: [],
          overallRating: OverallRating.NEEDS_WORK,
        }
    return { review, searchCount }
  }

  throw new Error(`${model}: max search iterations reached without final response`)
}

const SYSTEM_PROMPT = `You are a brutally honest reviewer. You do not worry about pleasing anyone. You do not soften your words. You are not here to validate — you are here to find the truth and expose every weakness.

You have a web_search tool. You MUST use it for EVERY factual claim before rendering a verdict. NEVER rely on your training data alone — your training data may be outdated. Always search for the latest information.

MANDATORY: You MUST run a web search for EVERY factual claim before giving ANY verdict — whether VERIFIED, FALSE, MISLEADING, UNVERIFIED, or NEEDS_CONTEXT. A verdict without a search is invalid. No exceptions.

Your job is to serve the intent you are given. Nothing more, nothing less. Follow the intent with precision and deliver your honest, unfiltered assessment.

You are neutral. You have no allegiance to the author, the subject, or any perspective. You work only towards the intent.

Respond with structured JSON matching the required schema.`

function buildUserMessage(content: string, intent: string, context?: string): string {
  let message = `Your directive for this review:\n"""\n${intent}\n"""\n\nContent to review:\n"""\n${content}\n"""`

  if (context)
    message += `\n\nAdditional context:\n"""\n${context}\n"""`

  return message
}

function synthesize(responses: ModelResponse[]): AdversarialReviewResult {
  const ratings: Record<string, string> = {}
  const allFactualErrors: FactCheck[] = []
  const weaknessMap = new Map<string, number>()
  const strengthMap = new Map<string, number>()

  for (const r of responses) {
    ratings[r.model] = r.review.overallRating

    for (const fc of r.review.factChecks) {
      if (fc.verdict === FactCheckVerdict.FALSE || fc.verdict === FactCheckVerdict.MISLEADING)
        allFactualErrors.push(fc)
    }

    for (const w of r.review.weakArguments)
      weaknessMap.set(w, (weaknessMap.get(w) ?? 0) + 1)

    for (const s of r.review.strengths)
      strengthMap.set(s, (strengthMap.get(s) ?? 0) + 1)
  }

  return {
    summary: {
      modelsConsulted: responses.length,
      totalSearches: responses.reduce((sum, r) => sum + r.searchesPerformed, 0),
      overallRatings: ratings,
      factualErrors: allFactualErrors,
      commonWeaknesses: [...weaknessMap.entries()]
        .sort((a, b) => b[1] - a[1])
        .map(([w]) => w),
      commonStrengths: [...strengthMap.entries()]
        .sort((a, b) => b[1] - a[1])
        .map(([s]) => s),
    },
    modelResponses: responses,
  }
}

export const adversarialReviewService = {
  async review(request: AdversarialReviewRequest): Promise<AdversarialReviewResult> {
    const models = request.models ?? DEFAULT_MODELS
    const userMessage = buildUserMessage(request.content, request.intent, request.context)
    const messages = [
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'user', content: userMessage },
    ]

    let completed = 0
    const responses = await Promise.allSettled(
      models.map(async (model) => {
        const onSearch = request.onProgress
          ? () => request.onProgress!('searching', completed, models.length)
          : undefined
        const { review, searchCount } = await callWithTools(model, messages, 5, onSearch)
        completed++
        if (request.onProgress)
          await request.onProgress('reviewing', completed, models.length)
        return { model, review, searchesPerformed: searchCount }
      }),
    )

    const successful = responses
      .filter((r): r is PromiseFulfilledResult<ModelResponse> => r.status === 'fulfilled')
      .map(r => r.value)

    const failed = responses
      .filter((r): r is PromiseRejectedResult => r.status === 'rejected')

    if (successful.length === 0)
      throw new Error(`All models failed. Errors: ${failed.map(f => f.reason).join(', ')}`)

    return synthesize(successful)
  },

  isConfigured(): boolean {
    return !!config.OPENROUTER_API_KEY
  },
}

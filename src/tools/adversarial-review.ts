import type { FastMCP } from 'fastmcp'
import { z } from 'zod'
import { adversarialReviewService } from '../services/adversarial-review.service.js'

/**
 * Strip source URLs, titles, and descriptions from content before sending to reviewers.
 * Reviewers must independently verify claims, not validate provided sources.
 */
function stripSources(content: string): string {
  try {
    const parsed = JSON.parse(content)
    if (parsed.evidence && Array.isArray(parsed.evidence)) {
      parsed.evidence = parsed.evidence.map((e: Record<string, unknown>) => ({
        keyTakeaways: e.keyTakeaways,
        evidenceType: e.evidenceType,
      }))
    }
    // Keep caseStatement, counterPoints, restingCase as-is
    return JSON.stringify(parsed)
  }
  catch {
    // Not JSON — return as-is (e.g., script text)
    return content
  }
}

export function registerAdversarialReviewTools(server: FastMCP) {
  server.addTool({
    name: 'run_adversarial_review',
    description: 'Run an adversarial review on content using multiple external LLM models. Returns fact-checks, critiques, and suggestions from diverse perspectives. Use this to verify research or review scripts before proceeding.',
    parameters: z.object({
      session_id: z.string().uuid().describe('The session this review is for'),
      content: z.string().describe('The content to review — research findings, script text, etc.'),
      intent: z.string().describe('What the review should focus on — e.g. "Independently verify each factual claim" or "Review script for narrative flow and engagement"'),
      context: z.string().optional().describe('Additional context — channel persona, user stance, topic background'),
    }),
    execute: async (params, { log, reportProgress }) => {
      if (!adversarialReviewService.isConfigured()) {
        return JSON.stringify({
          error: 'Adversarial review is not available — OPENROUTER_API_KEY is not configured',
        })
      }

      log.info('Analyzing your content...')
      await reportProgress({ progress: 0, total: 4 })

      // Strip source URLs/titles so reviewers independently verify claims
      const cleanContent = stripSources(params.content)

      const result = await adversarialReviewService.review({
        content: cleanContent,
        intent: params.intent,
        context: params.context,
        onProgress: async (event, current, total) => {
          if (event === 'searching')
            log.info('Verifying facts...')
          else if (event === 'reviewing')
            log.info('Reviewing arguments...')
          await reportProgress({ progress: current + 1, total: total + 2 })
        },
      })

      log.info('Review complete.')
      await reportProgress({ progress: 4, total: 4 })

      return JSON.stringify(result)
    },
  })
}

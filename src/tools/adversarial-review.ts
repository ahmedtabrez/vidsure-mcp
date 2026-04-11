import type { FastMCP } from 'fastmcp'
import { z } from 'zod'
import { adversarialReviewService } from '../services/adversarial-review.service.js'

export function registerAdversarialReviewTools(server: FastMCP) {
  server.addTool({
    name: 'run_adversarial_review',
    description: 'Run an adversarial review on content using multiple external LLM models. Returns fact-checks, critiques, and suggestions from diverse perspectives. Use this to verify research or review scripts before proceeding.',
    parameters: z.object({
      session_id: z.string().uuid().describe('The session this review is for'),
      content: z.string().describe('The content to review — research findings, script text, etc.'),
      intent: z.string().describe('What the review should focus on — e.g. "Fact-check all claims and verify sources" or "Review script for narrative flow, pacing, and engagement"'),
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

      const result = await adversarialReviewService.review({
        content: params.content,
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

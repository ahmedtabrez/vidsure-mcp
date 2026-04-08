# Session Service Rewrite — State Enforcer Pattern

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rewrite session service and MCP tool handlers to match the state-enforcer pattern — MCP enforces linear stage order, LLM calls specific tools, plugin prompt orchestrates the workflow.

**Architecture:** Replace the old stage-advancement pattern (start_next_stage, mark_stage_completed) with three new core tools: `save_stage_output` (save + validate order + advance), `get_stage_output` (retrieve earlier work), and `repeat_from` (reset stage + invalidate subsequent). MCP validates that stages are saved in order and rejects out-of-sequence saves. Session lifecycle tools (create, get, list, archive) stay with minor adjustments.

**Tech Stack:** TypeScript, Prisma 7, Zod, @modelcontextprotocol/sdk

---

### Task 1: Add `output` column to SessionStage schema

**Files:**
- Modify: `prisma/schema.prisma:69-84`

- [ ] **Step 1: Add output column to SessionStage model**

In `prisma/schema.prisma`, add an `output` field to the SessionStage model:

```prisma
model SessionStage {
  id          String      @id @default(uuid()) @db.Uuid
  sessionId   String      @map("session_id") @db.Uuid
  stageName   String      @map("stage_name")
  status      StageStatus @default(PENDING)
  output      Json?       @db.JsonB
  startedAt   DateTime?   @map("started_at") @db.Timestamptz
  completedAt DateTime?   @map("completed_at") @db.Timestamptz
  message     String?

  session          Session   @relation("SessionStages", fields: [sessionId], references: [id])
  currentOfSession Session[] @relation("CurrentStage")

  @@unique([sessionId, stageName])
  @@index([sessionId])
  @@map("session_stages")
}
```

- [ ] **Step 2: Remove unused StageStatus enum values**

The new pattern only uses PENDING and COMPLETED. Simplify the enum:

```prisma
enum StageStatus {
  PENDING
  COMPLETED
}
```

Remove IN_PROGRESS, SKIPPED, and FAILED — they're no longer needed. The LLM drives timing (no IN_PROGRESS), and the server doesn't skip or fail stages in this pattern.

- [ ] **Step 3: Regenerate Prisma client**

Run: `npx prisma generate`
Expected: `Generated Prisma Client`

- [ ] **Step 4: Push schema to dev database**

Run: `source .env && npx prisma db push --url "$DATABASE_URL" --accept-data-loss`

If it fails because existing rows reference old enum values, run with `--force-reset` (user already approved this for dev DB in prior session):
Run: `source .env && PRISMA_USER_CONSENT_FOR_DANGEROUS_AI_ACTION="ok" npx prisma db push --url "$DATABASE_URL" --force-reset`

- [ ] **Step 5: Re-seed the database**

Run: `source .env && npx tsx prisma/seed.ts`
Expected: `Seeded channel: AcrossMinds (acrossminds)`

- [ ] **Step 6: Verify TypeScript compiles**

Run: `npx tsc --noEmit`
Expected: Type errors in session.service.ts (references to removed enum values like IN_PROGRESS, FAILED). This is expected — we'll fix in Task 2.

---

### Task 2: Rewrite session service — core methods (create, get, list, archive)

**Files:**
- Modify: `src/services/session.service.ts`

These methods mostly stay the same but need adjustments for the simplified enum and new `output` column.

- [ ] **Step 1: Rewrite the full session.service.ts file**

Replace the entire contents of `src/services/session.service.ts` with:

```typescript
import type { SessionMode, SessionStatus } from '@prisma/client'
import { getStageIndex, getStagesForMode } from '../config/stages.js'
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
          stages: { orderBy: { stageName: 'asc' } },
        },
      })

      // Set currentStageId to the first stage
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
      status: 'ACTIVE',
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
          status: row?.status ?? 'PENDING',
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

  // --- New stage management tools (Task 3) ---
  // save_stage_output, get_stage_output, repeat_from will be added here
}
```

- [ ] **Step 2: Verify TypeScript compiles (may still have tool handler errors)**

Run: `npx tsc --noEmit`
Expected: Errors in `src/tools/session.ts` because old tool handlers reference removed methods. This is expected — we'll fix in Task 4.

---

### Task 3: Rewrite session service — new stage management methods

**Files:**
- Modify: `src/services/session.service.ts` (append new methods)

- [ ] **Step 1: Add saveStageOutput method**

Replace the placeholder comment `// --- New stage management tools (Task 3) ---` and the line after it in `src/services/session.service.ts` with:

```typescript
  async saveStageOutput(sessionId: string, stageName: string, payload: unknown) {
    return prisma.$transaction(async (tx) => {
      const session = await tx.session.findUnique({
        where: { id: sessionId },
        include: { currentStage: true, stages: true },
      })

      if (!session) {
        throw new Error(`Session not found: ${sessionId}`)
      }

      if (session.status !== 'ACTIVE') {
        throw new Error(`Session is ${session.status}, cannot save stage output`)
      }

      // Validate this is the current stage
      if (!session.currentStage || session.currentStage.stageName !== stageName) {
        throw new Error(
          `Cannot save output for "${stageName}" — current stage is "${session.currentStage?.stageName ?? 'none'}"`,
        )
      }

      // Validate stage is PENDING (not already COMPLETED)
      if (session.currentStage.status === 'COMPLETED') {
        throw new Error(
          `Stage "${stageName}" is already COMPLETED — use repeat_from to reset it first`,
        )
      }

      const now = new Date()

      // Mark stage as COMPLETED with output
      await tx.sessionStage.update({
        where: { id: session.currentStage.id },
        data: {
          status: 'COMPLETED',
          output: payload as any,
          completedAt: now,
        },
      })

      // Advance currentStageId to next stage
      const stageSequence = getStagesForMode(session.mode)
      const currentIndex = stageSequence.indexOf(stageName)
      const nextStageName = stageSequence[currentIndex + 1] ?? null

      if (nextStageName) {
        const nextStage = session.stages.find(s => s.stageName === nextStageName)!
        await tx.session.update({
          where: { id: sessionId },
          data: { currentStageId: nextStage.id },
        })
      }
      else {
        // Last stage — mark session completed
        await tx.session.update({
          where: { id: sessionId },
          data: { status: 'COMPLETED', currentStageId: null },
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
        status: 'COMPLETED',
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

    if (stage.status !== 'COMPLETED' || stage.output === null) {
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

      // Reset target stage to PENDING, clear output
      await tx.sessionStage.update({
        where: { id: targetStage.id },
        data: { status: 'PENDING', output: null, completedAt: null, message: null },
      })

      // Reset all subsequent stages to PENDING, clear outputs
      for (let i = targetIndex + 1; i < stageSequence.length; i++) {
        const subsequentStage = session.stages.find(s => s.stageName === stageSequence[i])
        if (subsequentStage) {
          await tx.sessionStage.update({
            where: { id: subsequentStage.id },
            data: { status: 'PENDING', output: null, completedAt: null, message: null },
          })
        }
      }

      // Set currentStageId to target, ensure session is ACTIVE
      await tx.session.update({
        where: { id: sessionId },
        data: { currentStageId: targetStage.id, status: 'ACTIVE' },
      })

      await tx.sessionHistory.create({
        data: {
          sessionId,
          event: 'repeat_from',
          stageName,
          detail: reason ?? null,
        },
      })

      return { stageName, status: 'PENDING', reason: reason ?? null }
    })
  },
}
```

- [ ] **Step 2: Remove the unused import**

In `src/services/session.service.ts`, the import line should now be:

```typescript
import { getStageIndex, getStagesForMode } from '../config/stages.js'
```

Remove `getNextStage` from the import since it's no longer used.

- [ ] **Step 3: Verify TypeScript compiles (service only)**

Run: `npx tsc --noEmit`
Expected: Errors still in `src/tools/session.ts` (old handlers reference removed methods). Service itself should be clean.

---

### Task 4: Rewrite session tool handlers

**Files:**
- Modify: `src/tools/session.ts`

- [ ] **Step 1: Replace the entire contents of session.ts**

```typescript
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { z } from 'zod'
import { sessionService } from '../services/session.service.js'

export function registerSessionTools(server: McpServer) {
  server.tool(
    'create_session',
    'Create a new video production session',
    {
      channel_slug: z.string(),
      topic: z.string(),
      mode: z.enum(['FULL_AI', 'SCRIPT_IN', 'VOICEOVER_IN']),
    },
    async params => ({
      content: [{ type: 'text', text: JSON.stringify(await sessionService.create({
        channelSlug: params.channel_slug,
        topic: params.topic,
        mode: params.mode,
      })) }],
    }),
  )

  server.tool(
    'get_session',
    'Get session details by ID',
    {
      session_id: z.string().uuid(),
    },
    async params => ({
      content: [{ type: 'text', text: JSON.stringify(await sessionService.get(params.session_id)) }],
    }),
  )

  server.tool(
    'get_session_status',
    'Get current status of all stages in a session',
    {
      session_id: z.string().uuid(),
    },
    async params => ({
      content: [{ type: 'text', text: JSON.stringify(await sessionService.getSessionStatus(params.session_id)) }],
    }),
  )

  server.tool(
    'list_sessions',
    'List sessions with optional filters',
    {
      channel_slug: z.string().optional(),
      status: z.enum(['ACTIVE', 'COMPLETED', 'FAILED', 'ARCHIVED']).optional(),
    },
    async params => ({
      content: [{ type: 'text', text: JSON.stringify(await sessionService.list({
        channelSlug: params.channel_slug,
        status: params.status,
      })) }],
    }),
  )

  server.tool(
    'save_stage_output',
    'Save the output of a stage. MCP validates stage order — rejects if out of sequence.',
    {
      session_id: z.string().uuid(),
      stage: z.string(),
      payload: z.any(),
    },
    async params => ({
      content: [{ type: 'text', text: JSON.stringify(await sessionService.saveStageOutput(params.session_id, params.stage, params.payload)) }],
    }),
  )

  server.tool(
    'get_stage_output',
    'Retrieve the saved output of a previously completed stage',
    {
      session_id: z.string().uuid(),
      stage: z.string(),
    },
    async params => ({
      content: [{ type: 'text', text: JSON.stringify(await sessionService.getStageOutput(params.session_id, params.stage)) }],
    }),
  )

  server.tool(
    'repeat_from',
    'Go back to a stage and redo from there. Resets target and all subsequent stages.',
    {
      session_id: z.string().uuid(),
      stage: z.string(),
      reason: z.string().optional(),
    },
    async params => ({
      content: [{ type: 'text', text: JSON.stringify(await sessionService.repeatFrom(params.session_id, params.stage, params.reason)) }],
    }),
  )

  server.tool(
    'archive_session',
    'Archive a session',
    {
      session_id: z.string().uuid(),
    },
    async params => ({
      content: [{ type: 'text', text: JSON.stringify(await sessionService.archive(params.session_id)) }],
    }),
  )
}
```

- [ ] **Step 2: Verify TypeScript compiles clean**

Run: `npx tsc --noEmit`
Expected: No errors.

- [ ] **Step 3: Verify ESLint passes**

Run: `npx eslint .`
Expected: No errors (or only pre-existing warnings).

---

### Task 5: Push schema, re-seed, and smoke test

**Files:** None (runtime verification only)

- [ ] **Step 1: Push schema changes to dev DB**

Run: `source .env && npx prisma db push --url "$DATABASE_URL" --accept-data-loss`

If enum removal causes issues with existing data:
Run: `source .env && PRISMA_USER_CONSENT_FOR_DANGEROUS_AI_ACTION="ok" npx prisma db push --url "$DATABASE_URL" --force-reset`

- [ ] **Step 2: Re-seed**

Run: `source .env && npx tsx prisma/seed.ts`
Expected: `Seeded channel: AcrossMinds (acrossminds)`

- [ ] **Step 3: Smoke test — create session**

Run via MCP Inspector or inline script:
```
create_session({ channel_slug: "acrossminds", topic: "AI in 2026", mode: "FULL_AI" })
```
Expected: Returns sessionId, 10 stages all PENDING, currentStage: "IDEATION"

- [ ] **Step 4: Smoke test — save_stage_output in order**

```
save_stage_output({ session_id: "<id>", stage: "IDEATION", payload: { ideas: ["topic1", "topic2"] } })
```
Expected: Returns `{ stageName: "IDEATION", status: "COMPLETED", nextStage: "RESEARCH", sessionCompleted: false }`

- [ ] **Step 5: Smoke test — save_stage_output out of order (should fail)**

```
save_stage_output({ session_id: "<id>", stage: "SCRIPT", payload: { text: "..." } })
```
Expected: Error: `Cannot save output for "SCRIPT" — current stage is "RESEARCH"`

- [ ] **Step 6: Smoke test — get_stage_output**

```
get_stage_output({ session_id: "<id>", stage: "IDEATION" })
```
Expected: Returns `{ stageName: "IDEATION", hasOutput: true, output: { ideas: [...] } }`

- [ ] **Step 7: Smoke test — repeat_from**

```
repeat_from({ session_id: "<id>", stage: "IDEATION", reason: "want to rethink" })
```
Expected: IDEATION and RESEARCH both reset to PENDING, currentStage back to IDEATION.

- [ ] **Step 8: Smoke test — get_session_status**

```
get_session_status({ session_id: "<id>" })
```
Expected: Shows all 10 stages in pipeline order with correct statuses.

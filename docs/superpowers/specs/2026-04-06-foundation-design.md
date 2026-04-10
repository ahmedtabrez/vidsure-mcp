# Phase 1: Foundation — Design Spec

## Overview

Session management working end-to-end via MCP tool calls. `create_session` creates a row in Postgres and a directory structure in MinIO. This is the skeleton everything else builds on.

## Success Criteria

1. Call `create_session` through an MCP client — session row in Postgres, media directory in MinIO
2. Call `get_session` — returns full session state including current stage
3. Call `update_stage` — advances the session, logs to session_history
4. Call `get_channel_config` — returns AcrossMinds channel config with persona
5. All env vars validated at startup via Zod — missing vars fail fast

## Database Schema (4 tables)

### channels

| Column | Type | Constraints |
|--------|------|-------------|
| id | UUID | PK |
| slug | TEXT | UNIQUE |
| name | TEXT | |
| description | TEXT | NULL |
| youtube_channel_id | TEXT | NULL |
| youtube_handle | TEXT | NULL |
| voiceover_config | JSONB | Zod-validated |
| style_config | JSONB | Zod-validated |
| api_keys | JSONB | Zod-validated |
| persona | JSONB | Zod-validated |
| created_at | TIMESTAMPTZ | DEFAULT now() |
| updated_at | TIMESTAMPTZ | DEFAULT now() |

JSONB shapes:
- **voiceover_config:** `{ provider, voice_id, language, speed, pitch }` — varies by TTS provider
- **style_config:** `{ default_theme, accent_color, intro_preset, outro_preset, watermark_url }` — expands over time
- **api_keys:** `{ pexels: { configured, ref }, gemini: { ... } }` — never stores actual secrets, only env var references
- **persona:** `{ tone, target_audience, content_niche, vocabulary_style, forbidden_topics, example_phrases }` — shapes all creative stages

### sessions

| Column | Type | Constraints |
|--------|------|-------------|
| id | UUID | PK |
| channel_id | UUID | FK channels |
| topic | TEXT | |
| mode | SessionMode | enum |
| status | SessionStatus | DEFAULT active |
| current_stage_id | UUID | FK session_stages, NULL |
| created_at | TIMESTAMPTZ | DEFAULT now() |
| updated_at | TIMESTAMPTZ | DEFAULT now() |

### session_stages

| Column | Type | Constraints |
|--------|------|-------------|
| id | UUID | PK |
| session_id | UUID | FK sessions |
| stage_name | TEXT | |
| status | StageStatus | DEFAULT pending |
| started_at | TIMESTAMPTZ | NULL |
| completed_at | TIMESTAMPTZ | NULL |
| message | TEXT | NULL |

UNIQUE(session_id, stage_name). One row per stage per session. Reset on re-run — session_history logs the event.

### session_history

| Column | Type | Constraints |
|--------|------|-------------|
| id | UUID | PK |
| session_id | UUID | FK sessions |
| event | TEXT | |
| stage_name | TEXT | NULL |
| detail | TEXT | NULL |
| created_at | TIMESTAMPTZ | DEFAULT now() |

Append-only audit trail. Index on (session_id, created_at).

### Enums

- **SessionMode:** full_ai, script_in, voiceover_in
- **SessionStatus:** active, completed, failed, archived
- **StageStatus:** pending, in_progress, completed, skipped, failed

## Stage Sequences (code constants)

Defined in `src/config/stages.ts`, not a database table. Adding a stage requires new service code — the constant keeps transitions and definitions in one place.

```typescript
export const STAGE_SEQUENCES = {
  full_ai: [
    'ideating',
    'researching',
    'debating',
    'scripting',
    'red_teaming',
    'voiceover',
    'transcribing',
    'choreographing',
    'broll',
    'rendering'
  ],
  script_in: [
    'voiceover',
    'transcribing',
    'choreographing',
    'broll',
    'rendering'
  ],
  voiceover_in: [
    'transcribing',
    'choreographing',
    'broll',
    'rendering'
  ],
} as const
```

## Session Lifecycle

1. `create_session({ channel_slug, topic, mode })` — creates session row, creates session_stages rows (one per stage for the mode, all `pending`), creates MinIO directory `vidsure-sessions/{session-id}/`, logs `session_created` to history
2. LLM does creative work for the current stage. Service tools (in later phases) internally mark stages `in_progress` on first call and `completed` on success.
3. `start_next_stage({ session_id })` — advances to the next stage in the sequence. Validates current stage is completed. Looks up `STAGE_SEQUENCES`, sets next stage to `in_progress`, updates `current_stage_id`, logs to history.
4. `abort_current_stage({ session_id, reason })` — marks the current stage as `failed`, logs the reason to history.
5. `retry_current_stage({ session_id, reason? })` — resets current stage to `in_progress` (from `completed`, `failed`, or `skipped`), logs `stage_retried` with reason to history. Idempotent: if stage is already `in_progress`, returns success without re-logging. Throws only if stage is `pending`. Use cases: user feedback is negative, critic requests revision, LLM wants another pass.
6. `restart_from_stage({ session_id, stage_name, reason? })` — resets the target stage to `in_progress` and all subsequent stages to `pending`, updates `current_stage_id`, logs `restarted_from` to history. Idempotent: if already at the target stage and it's `in_progress`, returns success. Use case: "redo everything from scripting."
7. `validate_stage({ session_id, stage })` — checks required data exists for the stage (Postgres rows, S3 media)
6. `get_session({ session_id })` — returns full state: session fields + all stage statuses + current stage name (joined through FK)

## MCP Tool Handlers (13 tools)

### Session tools (`src/tools/session.ts`)

| Tool | Input | Output |
|------|-------|--------|
| create_session | `{ channel_slug, topic, mode }` | `{ session_id, stages, created_at }` |
| get_session | `{ session_id }` | Full session state with stage statuses |
| get_current_stage | `{ session_id }` | `{ stage_name, status, started_at, completed_at, message }` |
| list_sessions | `{ channel_slug?, status? }` | `{ sessions: [{ id, topic, mode, status, current_stage }] }` |
| start_next_stage | `{ session_id }` | `{ stage_name, status }` |
| abort_current_stage | `{ session_id, reason }` | `{ aborted_stage, status }` |
| retry_current_stage | `{ session_id, reason? }` | `{ stage_name, status }` |
| restart_from_stage | `{ session_id, stage_name, reason? }` | `{ stage_name, stages_reset: number }` |
| validate_stage | `{ session_id, stage }` | `{ passed, missing, warnings }` |
| archive_session | `{ session_id }` | `{ success }` |

### Channel tools (`src/tools/channel.ts`)

| Tool | Input | Output |
|------|-------|--------|
| get_channel_config | `{ channel_slug }` | Channel config (persona, style, voice — no secret values) |
| list_channels | `{}` | `{ channels: [{ slug, name, youtube_handle }] }` |

### Server tools (`src/tools/server.ts`)

| Tool | Input | Output |
|------|-------|--------|
| get_server_status | `{}` | `{ db: ok/error, s3: ok/error, env: valid }` |

## Services

### session.service.ts

- `create(params)` — validates channel exists, creates session + stages in a transaction, creates MinIO directory, logs history
- `get(sessionId)` — fetches session with stages and current stage name
- `getCurrentStage(sessionId)` — returns just the active stage row (single join through current_stage_id FK)
- `list(filters?)` — lists sessions, optionally filtered by channel_slug and/or status
- `startNextStage(sessionId)` — validates current stage is completed, looks up next in `STAGE_SEQUENCES`, sets it to `in_progress`, updates `current_stage_id`, logs history. Throws if current stage is still `in_progress` or `pending`.
- `abortCurrentStage(sessionId, reason)` — marks current stage as `failed`, logs reason to history. Does not advance — LLM decides whether to retry or skip.
- `retryCurrentStage(sessionId, reason?)` — resets current stage to `in_progress` (from `completed`, `failed`, or `skipped`), logs `stage_retried` with reason. Idempotent: if already `in_progress`, returns success silently. Throws only if `pending`.
- `restartFromStage(sessionId, stageName, reason?)` — resets target stage to `in_progress`, all subsequent stages to `pending`, updates `current_stage_id`, logs `restarted_from`. Idempotent: if already at target stage in `in_progress`, returns success. Uses `STAGE_SEQUENCES` to determine which stages come after.
- `archive(sessionId)` — sets session status to `archived`, logs to history
- `markStageInProgress(sessionId, stageName)` — called internally by service tools when a stage's first operation begins. Not exposed as MCP tool.
- `markStageCompleted(sessionId, stageName)` — called internally by service tools on success. Not exposed as MCP tool.
- `validateStage(sessionId, stage)` — checks required artifacts exist for the given stage

### channel.service.ts

- `getConfig(slug)` — fetches channel with all JSONB configs. Never returns actual API key values — only which services are configured
- `list()` — returns all channels (slug, name, youtube_handle)

## Config Loader (`src/config/index.ts`)

Zod schema validates all env vars at startup. Missing or invalid vars throw immediately with clear error messages.

```typescript
const envSchema = z.object({
  DATABASE_URL: z.string().url(),
  S3_ENDPOINT: z.string().url(),
  S3_ACCESS_KEY: z.string().min(1),
  S3_SECRET_KEY: z.string().min(1),
  S3_BUCKET: z.string().default('vidsure-sessions'),
  S3_REGION: z.string().default('us-east-1'),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
})
```

## S3 Client (`src/lib/s3.ts`)

Thin wrapper around `@aws-sdk/client-s3`. Works with MinIO (local) and B2 (prod) — same S3 API, different endpoint.

Operations needed for Phase 1:
- `ensureSessionDirectory(sessionId)` — creates the `vidsure-sessions/{session-id}/` prefix
- `putObject(key, data)` — write any file
- `getObject(key)` — read any file
- `listObjects(prefix)` — list files under a prefix

## Infrastructure

### Docker Compose

Full from day one: MinIO + Postgres + RabbitMQ. RabbitMQ is unused until Phase 7 but available for integration testing.

```yaml
services:
  minio:
    image: minio/minio
    ports: ['9000:9000', '9001:9001']
    command: server /data --console-address ":9001"
  postgres:
    image: postgres:16
    ports: ['5432:5432']
  rabbitmq:
    image: rabbitmq:3-management
    ports: ['5672:5672', '15672:15672']
```

Local dev uses PGlite (in-process, zero Docker dependency for Postgres). Docker Compose is for integration testing and when you want the full stack.

### Prisma Seed

Seeds AcrossMinds channel with persona, voiceover config, style config, and api_keys structure.

## File List

```
package.json
tsconfig.json
docker-compose.yml
prisma/schema.prisma
prisma/seed.ts
src/index.ts                    — MCP server entry point
src/config/index.ts             — Zod-validated env vars
src/config/stages.ts            — STAGE_SEQUENCES constants
src/lib/s3.ts                   — S3 client wrapper
src/services/session.service.ts — Session business logic
src/services/channel.service.ts — Channel business logic
src/tools/session.ts            — 10 MCP tool handlers
src/tools/channel.ts            — 2 MCP tool handlers
src/tools/server.ts             — 1 MCP tool handler (health check)
```

## What This Does NOT Include

- No `save_stage_output` / `get_stage_output` for S3 JSON blobs — structured data goes in Postgres tables added in later phases
- No jobs table — arrives with RabbitMQ in Phase 7
- No stage_definitions table — stage sequences are code constants
- No LangSmith integration — deferred to later discussion

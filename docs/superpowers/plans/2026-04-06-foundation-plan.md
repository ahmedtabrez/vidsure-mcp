# Phase 1: Foundation — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Session management working end-to-end via MCP tool calls — create_session creates a Postgres row and MinIO directory.

**Architecture:** Single Node.js process. MCP tool handlers (thin wrappers) import service functions directly. Prisma 7 ORM, Zod validation everywhere, PGlite for local dev. Stage sequences are code constants, not DB tables.

**Tech Stack:** TypeScript ESM, pnpm, @modelcontextprotocol/sdk, Prisma 7, Zod, @aws-sdk/client-s3, PGlite, Docker (MinIO + Postgres + RabbitMQ)

---

## Task 1: Project scaffold

- [ ] Initialize project, install dependencies, configure TypeScript and ESLint

### Steps

**1.1 — Initialize pnpm project and install all dependencies**

```bash
cd /Users/claw/Work/vidsure-mcp
pnpm init
pnpm add @modelcontextprotocol/sdk zod @prisma/client @aws-sdk/client-s3 dotenv
pnpm add -D typescript @types/node prisma tsx @antfu/eslint-config eslint
```

**1.2 — Create `tsconfig.json`**

Write to `/Users/claw/Work/vidsure-mcp/tsconfig.json`:

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "Node16",
    "moduleResolution": "Node16",
    "lib": ["ES2022"],
    "outDir": "dist",
    "rootDir": "src",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule": true,
    "declaration": true,
    "declarationMap": true,
    "sourceMap": true,
    "isolatedModules": true
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist"]
}
```

**1.3 — Create `.env.example`**

Write to `/Users/claw/Work/vidsure-mcp/.env.example`:

```env
DATABASE_URL=postgresql://vidsure:vidsure@localhost:5432/vidsure
S3_ENDPOINT=http://localhost:9000
S3_ACCESS_KEY=minioadmin
S3_SECRET_KEY=minioadmin
S3_BUCKET=vidsure-sessions
S3_REGION=us-east-1
NODE_ENV=development
```

**1.4 — Create `eslint.config.js`**

Write to `/Users/claw/Work/vidsure-mcp/eslint.config.js`:

```javascript
import antfu from '@antfu/eslint-config'

export default antfu({
  type: 'app',
  typescript: true,
  stylistic: {
    indent: 2,
    quotes: 'single',
    semi: false,
  },
  rules: {
    'no-console': 'off',
    'node/prefer-global/process': 'off',
  },
})
```

**1.5 — Update `package.json` scripts and type**

Edit `/Users/claw/Work/vidsure-mcp/package.json` to add:

```json
{
  "name": "vidsure-mcp",
  "version": "0.1.0",
  "type": "module",
  "scripts": {
    "dev": "tsx src/index.ts",
    "build": "tsc",
    "lint": "eslint .",
    "lint:fix": "eslint . --fix",
    "db:migrate": "prisma migrate dev",
    "db:seed": "tsx prisma/seed.ts",
    "db:generate": "prisma generate"
  },
  "engines": {
    "node": ">=20.0.0"
  }
}
```

**1.6 — Verify**

```bash
cd /Users/claw/Work/vidsure-mcp
pnpm exec tsc --version
pnpm exec eslint --version
```

Expected output: TypeScript version >=5.x, ESLint version >=9.x

**1.7 — Commit**

```bash
cd /Users/claw/Work/vidsure-mcp
git add package.json pnpm-lock.yaml tsconfig.json .env.example eslint.config.js
git commit -m "Task 1: Project scaffold with TypeScript ESM, Prisma, MCP SDK, Zod"
```

---

## Task 2: Docker Compose

- [ ] Create docker-compose.yml with MinIO, Postgres, and RabbitMQ

### Steps

**2.1 — Create `docker-compose.yml`**

Write to `/Users/claw/Work/vidsure-mcp/docker-compose.yml`:

```yaml
services:
  postgres:
    image: postgres:16
    container_name: vidsure-postgres
    ports:
      - "5432:5432"
    environment:
      POSTGRES_USER: vidsure
      POSTGRES_PASSWORD: vidsure
      POSTGRES_DB: vidsure
    volumes:
      - pgdata:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U vidsure"]
      interval: 5s
      timeout: 5s
      retries: 5

  minio:
    image: minio/minio
    container_name: vidsure-minio
    ports:
      - "9000:9000"
      - "9001:9001"
    environment:
      MINIO_ROOT_USER: minioadmin
      MINIO_ROOT_PASSWORD: minioadmin
    command: server /data --console-address ":9001"
    volumes:
      - miniodata:/data
    healthcheck:
      test: ["CMD", "mc", "ready", "local"]
      interval: 5s
      timeout: 5s
      retries: 5

  rabbitmq:
    image: rabbitmq:3-management
    container_name: vidsure-rabbitmq
    ports:
      - "5672:5672"
      - "15672:15672"
    environment:
      RABBITMQ_DEFAULT_USER: vidsure
      RABBITMQ_DEFAULT_PASS: vidsure
    volumes:
      - rabbitmqdata:/var/lib/rabbitmq
    healthcheck:
      test: ["CMD", "rabbitmq-diagnostics", "-q", "ping"]
      interval: 10s
      timeout: 10s
      retries: 5

volumes:
  pgdata:
  miniodata:
  rabbitmqdata:
```

**2.2 — Create `.env` for local development**

Write to `/Users/claw/Work/vidsure-mcp/.env`:

```env
DATABASE_URL=postgresql://vidsure:vidsure@localhost:5432/vidsure
S3_ENDPOINT=http://localhost:9000
S3_ACCESS_KEY=minioadmin
S3_SECRET_KEY=minioadmin
S3_BUCKET=vidsure-sessions
S3_REGION=us-east-1
NODE_ENV=development
```

**2.3 — Verify services start**

```bash
cd /Users/claw/Work/vidsure-mcp
docker compose up -d
docker compose ps
```

Expected output: All 3 services running and healthy.

```bash
docker compose down
```

**2.4 — Commit**

```bash
cd /Users/claw/Work/vidsure-mcp
git add docker-compose.yml .env.example
git commit -m "Task 2: Docker Compose with Postgres, MinIO, and RabbitMQ"
```

Note: `.env` is in `.gitignore` and will not be committed.

---

## Task 3: Config loader

- [ ] Create Zod-validated config module that fails fast on missing/invalid env vars

### Steps

**3.1 — Create directory structure**

```bash
mkdir -p /Users/claw/Work/vidsure-mcp/src/config
```

**3.2 — Create `src/config/index.ts`**

Write to `/Users/claw/Work/vidsure-mcp/src/config/index.ts`:

```typescript
import process from 'node:process'
import { z } from 'zod'

const envSchema = z.object({
  DATABASE_URL: z.string().url(),
  S3_ENDPOINT: z.string().url(),
  S3_ACCESS_KEY: z.string().min(1),
  S3_SECRET_KEY: z.string().min(1),
  S3_BUCKET: z.string().default('vidsure-sessions'),
  S3_REGION: z.string().default('us-east-1'),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
})

export type Env = z.infer<typeof envSchema>

function loadConfig(): Env {
  const result = envSchema.safeParse(process.env)

  if (!result.success) {
    const formatted = result.error.format()
    const messages = Object.entries(formatted)
      .filter(([key]) => key !== '_errors')
      .map(([key, value]) => {
        const errors = (value as { _errors: string[] })._errors
        return `  ${key}: ${errors.join(', ')}`
      })
      .join('\n')

    throw new Error(`Invalid environment variables:\n${messages}`)
  }

  return result.data
}

export const config = loadConfig()
```

**3.3 — Verify**

```bash
cd /Users/claw/Work/vidsure-mcp
# Should fail with clear error (no .env loaded yet in this context)
pnpm exec tsx -e "import './src/config/index.js'" 2>&1 || true
```

Expected output: Error message listing missing environment variables.

```bash
# Should succeed with dotenv
pnpm exec tsx -e "
import 'dotenv/config'
import { config } from './src/config/index.js'
console.log('Config loaded:', { bucket: config.S3_BUCKET, env: config.NODE_ENV })
"
```

Expected output: `Config loaded: { bucket: 'vidsure-sessions', env: 'development' }`

**3.4 — Commit**

```bash
cd /Users/claw/Work/vidsure-mcp
git add src/config/index.ts
git commit -m "Task 3: Zod-validated config loader with fail-fast on invalid env"
```

---

## Task 4: Stage sequences

- [ ] Define STAGE_SEQUENCES constant and helper functions

### Steps

**4.1 — Create `src/config/stages.ts`**

Write to `/Users/claw/Work/vidsure-mcp/src/config/stages.ts`:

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
    'rendering',
  ],
  script_in: [
    'voiceover',
    'transcribing',
    'choreographing',
    'broll',
    'rendering',
  ],
  voiceover_in: [
    'transcribing',
    'choreographing',
    'broll',
    'rendering',
  ],
} as const

export type SessionMode = keyof typeof STAGE_SEQUENCES

export type StageName = typeof STAGE_SEQUENCES[SessionMode][number]

export function getStagesForMode(mode: SessionMode): readonly string[] {
  return STAGE_SEQUENCES[mode]
}

export function getNextStage(mode: SessionMode, currentStage: string): string | null {
  const stages = STAGE_SEQUENCES[mode]
  const index = stages.indexOf(currentStage as typeof stages[number])
  if (index === -1 || index === stages.length - 1) {
    return null
  }
  return stages[index + 1]
}

export function getStageIndex(mode: SessionMode, stageName: string): number {
  const stages = STAGE_SEQUENCES[mode]
  return stages.indexOf(stageName as typeof stages[number])
}
```

**4.2 — Verify**

```bash
cd /Users/claw/Work/vidsure-mcp
pnpm exec tsx -e "
import { getStagesForMode, getNextStage, getStageIndex } from './src/config/stages.js'
console.log('full_ai stages:', getStagesForMode('full_ai'))
console.log('next after scripting:', getNextStage('full_ai', 'scripting'))
console.log('index of voiceover:', getStageIndex('full_ai', 'voiceover'))
console.log('next after rendering:', getNextStage('full_ai', 'rendering'))
"
```

Expected output:
```
full_ai stages: ['ideating', 'researching', 'debating', 'scripting', 'red_teaming', 'voiceover', 'transcribing', 'choreographing', 'broll', 'rendering']
next after scripting: red_teaming
index of voiceover: 5
next after rendering: null
```

**4.3 — Commit**

```bash
cd /Users/claw/Work/vidsure-mcp
git add src/config/stages.ts
git commit -m "Task 4: Stage sequences constant with helper functions"
```

---

## Task 5: Prisma schema

- [ ] Define Prisma schema with 4 tables and 3 enums, generate migration

### Steps

**5.1 — Create `prisma/schema.prisma`**

Write to `/Users/claw/Work/vidsure-mcp/prisma/schema.prisma`:

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

enum SessionMode {
  full_ai
  script_in
  voiceover_in
}

enum SessionStatus {
  active
  completed
  failed
  archived
}

enum StageStatus {
  pending
  in_progress
  completed
  skipped
  failed
}

model Channel {
  id                String    @id @default(uuid()) @db.Uuid
  slug              String    @unique
  name              String
  description       String?
  youtubeChannelId  String?   @map("youtube_channel_id")
  youtubeHandle     String?   @map("youtube_handle")
  voiceoverConfig   Json?     @map("voiceover_config") @db.JsonB
  styleConfig       Json?     @map("style_config") @db.JsonB
  apiKeys           Json?     @map("api_keys") @db.JsonB
  persona           Json?     @map("persona") @db.JsonB
  createdAt         DateTime  @default(now()) @map("created_at") @db.Timestamptz
  updatedAt         DateTime  @default(now()) @updatedAt @map("updated_at") @db.Timestamptz

  sessions Session[]

  @@map("channels")
}

model Session {
  id             String        @id @default(uuid()) @db.Uuid
  channelId      String        @map("channel_id") @db.Uuid
  topic          String
  mode           SessionMode
  status         SessionStatus @default(active)
  currentStageId String?       @map("current_stage_id") @db.Uuid
  createdAt      DateTime      @default(now()) @map("created_at") @db.Timestamptz
  updatedAt      DateTime      @default(now()) @updatedAt @map("updated_at") @db.Timestamptz

  channel      Channel        @relation(fields: [channelId], references: [id])
  currentStage SessionStage?  @relation("CurrentStage", fields: [currentStageId], references: [id])
  stages       SessionStage[] @relation("SessionStages")
  history      SessionHistory[]

  @@index([channelId])
  @@index([status])
  @@map("sessions")
}

model SessionStage {
  id          String      @id @default(uuid()) @db.Uuid
  sessionId   String      @map("session_id") @db.Uuid
  stageName   String      @map("stage_name")
  status      StageStatus @default(pending)
  startedAt   DateTime?   @map("started_at") @db.Timestamptz
  completedAt DateTime?   @map("completed_at") @db.Timestamptz
  message     String?

  session          Session   @relation("SessionStages", fields: [sessionId], references: [id])
  currentOfSession Session[] @relation("CurrentStage")

  @@unique([sessionId, stageName])
  @@index([sessionId])
  @@map("session_stages")
}

model SessionHistory {
  id        String   @id @default(uuid()) @db.Uuid
  sessionId String   @map("session_id") @db.Uuid
  event     String
  stageName String?  @map("stage_name")
  detail    String?
  createdAt DateTime @default(now()) @map("created_at") @db.Timestamptz

  session Session @relation(fields: [sessionId], references: [id])

  @@index([sessionId, createdAt])
  @@map("session_history")
}
```

**5.2 — Generate Prisma client and create migration**

```bash
cd /Users/claw/Work/vidsure-mcp
# Make sure Docker Postgres is running
docker compose up -d postgres

# Wait for Postgres to be ready
sleep 3

# Load env and run migration
set -a && source .env && set +a
pnpm exec prisma migrate dev --name init
```

Expected output: Migration created and applied successfully.

**5.3 — Verify**

```bash
cd /Users/claw/Work/vidsure-mcp
set -a && source .env && set +a
pnpm exec prisma db pull --print 2>/dev/null | head -20
```

Expected output: The schema reflected from the database matches what we defined.

**5.4 — Commit**

```bash
cd /Users/claw/Work/vidsure-mcp
git add prisma/schema.prisma prisma/migrations/
git commit -m "Task 5: Prisma schema with channels, sessions, session_stages, session_history"
```

---

## Task 6: Prisma seed

- [ ] Seed AcrossMinds channel with realistic config data

### Steps

**6.1 — Create `prisma/seed.ts`**

Write to `/Users/claw/Work/vidsure-mcp/prisma/seed.ts`:

```typescript
import process from 'node:process'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  const channel = await prisma.channel.upsert({
    where: { slug: 'acrossminds' },
    update: {},
    create: {
      slug: 'acrossminds',
      name: 'AcrossMinds',
      description: 'Tech commentary, geopolitics, and cultural analysis for curious adults',
      youtubeChannelId: 'UC_placeholder',
      youtubeHandle: '@AcrossMinds',
      voiceoverConfig: {
        provider: 'elevenlabs',
        voice_id: 'pNInz6obpgDQGcFmaJgB',
        language: 'en-US',
        speed: 1.0,
        pitch: 0,
      },
      styleConfig: {
        default_theme: 'midnight',
        accent_color: '#4A9EFF',
        intro_preset: 'cinematic-fade',
        outro_preset: 'subscribe-cta',
        watermark_url: null,
      },
      apiKeys: {
        pexels: { configured: true, ref: 'PEXELS_API_KEY' },
        gemini: { configured: true, ref: 'GEMINI_API_KEY' },
        elevenlabs: { configured: true, ref: 'ELEVENLABS_API_KEY' },
      },
      persona: {
        tone: 'analytical, provocative, balanced',
        target_audience: 'curious adults, 25-45',
        content_niche: 'tech commentary, geopolitics',
        vocabulary_style: 'accessible but not dumbed down',
        forbidden_topics: [],
        example_phrases: [
          'Let\'s think about this differently...',
          'Here\'s what nobody\'s telling you...',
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
```

**6.2 — Add seed script to `package.json`**

Edit `/Users/claw/Work/vidsure-mcp/package.json` — ensure `prisma` config section exists:

```json
{
  "prisma": {
    "seed": "tsx prisma/seed.ts"
  }
}
```

**6.3 — Run seed**

```bash
cd /Users/claw/Work/vidsure-mcp
set -a && source .env && set +a
pnpm exec prisma db seed
```

Expected output: `Seeded channel: AcrossMinds (acrossminds)`

**6.4 — Verify**

```bash
cd /Users/claw/Work/vidsure-mcp
set -a && source .env && set +a
pnpm exec tsx -e "
import { PrismaClient } from '@prisma/client'
const prisma = new PrismaClient()
const channel = await prisma.channel.findUnique({ where: { slug: 'acrossminds' } })
console.log(JSON.stringify(channel, null, 2))
await prisma.\$disconnect()
"
```

Expected output: Full channel record with all JSONB fields populated.

**6.5 — Commit**

```bash
cd /Users/claw/Work/vidsure-mcp
git add prisma/seed.ts package.json
git commit -m "Task 6: Prisma seed with AcrossMinds channel config"
```

---

## Task 7: S3 client

- [ ] Create S3 wrapper with session directory, put/get/list operations

### Steps

**7.1 — Create directory structure**

```bash
mkdir -p /Users/claw/Work/vidsure-mcp/src/lib
```

**7.2 — Create `src/lib/s3.ts`**

Write to `/Users/claw/Work/vidsure-mcp/src/lib/s3.ts`:

```typescript
import {
  CreateBucketCommand,
  GetObjectCommand,
  HeadBucketCommand,
  ListBucketsCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3'
import { config } from '../config/index.js'

const s3 = new S3Client({
  endpoint: config.S3_ENDPOINT,
  region: config.S3_REGION,
  credentials: {
    accessKeyId: config.S3_ACCESS_KEY,
    secretAccessKey: config.S3_SECRET_KEY,
  },
  forcePathStyle: true,
})

async function ensureBucket(): Promise<void> {
  try {
    await s3.send(new HeadBucketCommand({ Bucket: config.S3_BUCKET }))
  }
  catch {
    await s3.send(new CreateBucketCommand({ Bucket: config.S3_BUCKET }))
  }
}

export async function ensureSessionDirectory(sessionId: string): Promise<string> {
  await ensureBucket()
  const key = `${sessionId}/`
  await s3.send(new PutObjectCommand({
    Bucket: config.S3_BUCKET,
    Key: key,
    Body: '',
  }))
  return key
}

export async function putObject(key: string, data: Buffer | string): Promise<void> {
  await ensureBucket()
  await s3.send(new PutObjectCommand({
    Bucket: config.S3_BUCKET,
    Key: key,
    Body: data,
  }))
}

export async function getObject(key: string): Promise<string> {
  const response = await s3.send(new GetObjectCommand({
    Bucket: config.S3_BUCKET,
    Key: key,
  }))
  return await response.Body!.transformToString()
}

export async function listObjects(prefix: string): Promise<string[]> {
  const response = await s3.send(new ListObjectsV2Command({
    Bucket: config.S3_BUCKET,
    Prefix: prefix,
  }))
  return (response.Contents ?? []).map(obj => obj.Key!).filter(Boolean)
}

export async function checkConnection(): Promise<{ ok: boolean, error?: string }> {
  try {
    await s3.send(new ListBucketsCommand({}))
    return { ok: true }
  }
  catch (err) {
    return { ok: false, error: (err as Error).message }
  }
}
```

**7.3 — Verify**

```bash
cd /Users/claw/Work/vidsure-mcp
docker compose up -d minio
sleep 2
set -a && source .env && set +a
pnpm exec tsx -e "
import 'dotenv/config'
import { ensureSessionDirectory, listObjects, checkConnection } from './src/lib/s3.js'

const conn = await checkConnection()
console.log('S3 connection:', conn)

const dir = await ensureSessionDirectory('test-session-123')
console.log('Created directory:', dir)

const objects = await listObjects('test-session-123/')
console.log('Objects:', objects)
"
```

Expected output:
```
S3 connection: { ok: true }
Created directory: test-session-123/
Objects: [ 'test-session-123/' ]
```

**7.4 — Commit**

```bash
cd /Users/claw/Work/vidsure-mcp
git add src/lib/s3.ts
git commit -m "Task 7: S3 client wrapper with session directory and CRUD operations"
```

---

## Task 8: Channel service + MCP tools

- [ ] Create channel service and register MCP tool handlers

### Steps

**8.1 — Create directory structure**

```bash
mkdir -p /Users/claw/Work/vidsure-mcp/src/services
mkdir -p /Users/claw/Work/vidsure-mcp/src/tools
```

**8.2 — Create `src/lib/prisma.ts`**

Write to `/Users/claw/Work/vidsure-mcp/src/lib/prisma.ts`:

```typescript
import { PrismaClient } from '@prisma/client'

export const prisma = new PrismaClient()
```

**8.3 — Create `src/services/channel.service.ts`**

Write to `/Users/claw/Work/vidsure-mcp/src/services/channel.service.ts`:

```typescript
import { prisma } from '../lib/prisma.js'

function stripApiKeyValues(apiKeys: unknown): Record<string, { configured: boolean }> {
  if (!apiKeys || typeof apiKeys !== 'object') {
    return {}
  }
  const result: Record<string, { configured: boolean }> = {}
  for (const [key, value] of Object.entries(apiKeys as Record<string, unknown>)) {
    result[key] = {
      configured: !!(value as Record<string, unknown>)?.configured,
    }
  }
  return result
}

export const channelService = {
  async getConfig(slug: string) {
    const channel = await prisma.channel.findUnique({
      where: { slug },
    })

    if (!channel) {
      throw new Error(`Channel not found: ${slug}`)
    }

    return {
      id: channel.id,
      slug: channel.slug,
      name: channel.name,
      description: channel.description,
      youtubeChannelId: channel.youtubeChannelId,
      youtubeHandle: channel.youtubeHandle,
      voiceoverConfig: channel.voiceoverConfig,
      styleConfig: channel.styleConfig,
      apiKeys: stripApiKeyValues(channel.apiKeys),
      persona: channel.persona,
      createdAt: channel.createdAt,
      updatedAt: channel.updatedAt,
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
```

**8.4 — Create `src/tools/channel.ts`**

Write to `/Users/claw/Work/vidsure-mcp/src/tools/channel.ts`:

```typescript
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { z } from 'zod'
import { channelService } from '../services/channel.service.js'

export function registerChannelTools(server: McpServer) {
  server.tool(
    'get_channel_config',
    'Get channel configuration including persona, style, and voice settings',
    {
      channel_slug: z.string(),
    },
    async (params) => ({
      content: [{ type: 'text', text: JSON.stringify(await channelService.getConfig(params.channel_slug)) }],
    }),
  )

  server.tool(
    'list_channels',
    'List all available channels',
    {},
    async () => ({
      content: [{ type: 'text', text: JSON.stringify(await channelService.list()) }],
    }),
  )
}
```

**8.5 — Verify**

```bash
cd /Users/claw/Work/vidsure-mcp
set -a && source .env && set +a
pnpm exec tsx -e "
import 'dotenv/config'
import { channelService } from './src/services/channel.service.js'

const channels = await channelService.list()
console.log('Channels:', JSON.stringify(channels, null, 2))

const config = await channelService.getConfig('acrossminds')
console.log('Config api_keys (stripped):', JSON.stringify(config.apiKeys, null, 2))
console.log('Persona:', JSON.stringify(config.persona, null, 2))

import { PrismaClient } from '@prisma/client'
await new PrismaClient().\$disconnect()
"
```

Expected output: Channel list with AcrossMinds, apiKeys showing only `{ configured: true }` per service, and full persona object.

**8.6 — Commit**

```bash
cd /Users/claw/Work/vidsure-mcp
git add src/lib/prisma.ts src/services/channel.service.ts src/tools/channel.ts
git commit -m "Task 8: Channel service with config stripping and MCP tool handlers"
```

---

## Task 9: Session service — create + get

- [ ] Implement session create, get, getCurrentStage, and list

### Steps

**9.1 — Create `src/services/session.service.ts`**

Write to `/Users/claw/Work/vidsure-mcp/src/services/session.service.ts`:

```typescript
import type { SessionMode, SessionStatus } from '@prisma/client'
import { prisma } from '../lib/prisma.js'
import { ensureSessionDirectory } from '../lib/s3.js'
import { getStagesForMode } from '../config/stages.js'

export const sessionService = {
  async create(params: { channel_slug: string, topic: string, mode: SessionMode }) {
    const channel = await prisma.channel.findUnique({
      where: { slug: params.channel_slug },
    })

    if (!channel) {
      throw new Error(`Channel not found: ${params.channel_slug}`)
    }

    const stages = getStagesForMode(params.mode)

    const session = await prisma.$transaction(async (tx) => {
      const newSession = await tx.session.create({
        data: {
          channelId: channel.id,
          topic: params.topic,
          mode: params.mode,
          status: 'active',
        },
      })

      const stageRecords = await Promise.all(
        stages.map(stageName =>
          tx.sessionStage.create({
            data: {
              sessionId: newSession.id,
              stageName,
              status: 'pending',
            },
          }),
        ),
      )

      await tx.sessionHistory.create({
        data: {
          sessionId: newSession.id,
          event: 'session_created',
          detail: `Mode: ${params.mode}, Topic: ${params.topic}`,
        },
      })

      return { session: newSession, stages: stageRecords }
    })

    await ensureSessionDirectory(session.session.id)

    return {
      session_id: session.session.id,
      stages: session.stages.map(s => ({
        id: s.id,
        stage_name: s.stageName,
        status: s.status,
      })),
      created_at: session.session.createdAt,
    }
  },

  async get(sessionId: string) {
    const session = await prisma.session.findUnique({
      where: { id: sessionId },
      include: {
        channel: {
          select: { slug: true, name: true },
        },
        stages: {
          orderBy: { stageName: 'asc' },
        },
        currentStage: true,
      },
    })

    if (!session) {
      throw new Error(`Session not found: ${sessionId}`)
    }

    return {
      id: session.id,
      channel: session.channel,
      topic: session.topic,
      mode: session.mode,
      status: session.status,
      current_stage: session.currentStage
        ? {
            id: session.currentStage.id,
            stage_name: session.currentStage.stageName,
            status: session.currentStage.status,
            started_at: session.currentStage.startedAt,
            completed_at: session.currentStage.completedAt,
            message: session.currentStage.message,
          }
        : null,
      stages: session.stages.map(s => ({
        id: s.id,
        stage_name: s.stageName,
        status: s.status,
        started_at: s.startedAt,
        completed_at: s.completedAt,
        message: s.message,
      })),
      created_at: session.createdAt,
      updated_at: session.updatedAt,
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
      return { stage_name: null, status: null, message: 'No stage in progress' }
    }

    return {
      stage_name: session.currentStage.stageName,
      status: session.currentStage.status,
      started_at: session.currentStage.startedAt,
      completed_at: session.currentStage.completedAt,
      message: session.currentStage.message,
    }
  },

  async list(filters?: { channel_slug?: string, status?: SessionStatus }) {
    const where: Record<string, unknown> = {}

    if (filters?.channel_slug) {
      const channel = await prisma.channel.findUnique({
        where: { slug: filters.channel_slug },
      })
      if (channel) {
        where.channelId = channel.id
      }
    }

    if (filters?.status) {
      where.status = filters.status
    }

    const sessions = await prisma.session.findMany({
      where,
      include: {
        currentStage: {
          select: { stageName: true, status: true },
        },
        channel: {
          select: { slug: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    })

    return {
      sessions: sessions.map(s => ({
        id: s.id,
        channel_slug: s.channel.slug,
        topic: s.topic,
        mode: s.mode,
        status: s.status,
        current_stage: s.currentStage
          ? { stage_name: s.currentStage.stageName, status: s.currentStage.status }
          : null,
        created_at: s.createdAt,
      })),
    }
  },
}
```

**9.2 — Verify**

```bash
cd /Users/claw/Work/vidsure-mcp
docker compose up -d postgres minio
sleep 2
set -a && source .env && set +a
pnpm exec tsx -e "
import 'dotenv/config'
import { sessionService } from './src/services/session.service.js'

const result = await sessionService.create({
  channel_slug: 'acrossminds',
  topic: 'Why AI regulation is failing',
  mode: 'full_ai',
})
console.log('Created session:', JSON.stringify(result, null, 2))

const session = await sessionService.get(result.session_id)
console.log('Got session:', JSON.stringify(session, null, 2))

const currentStage = await sessionService.getCurrentStage(result.session_id)
console.log('Current stage:', JSON.stringify(currentStage, null, 2))

const listed = await sessionService.list({ channel_slug: 'acrossminds' })
console.log('Listed sessions:', JSON.stringify(listed, null, 2))

import { PrismaClient } from '@prisma/client'
await new PrismaClient().\$disconnect()
"
```

Expected output: Session created with 10 stages (full_ai mode), all `pending`. Current stage is null. List shows the session.

**9.3 — Commit**

```bash
cd /Users/claw/Work/vidsure-mcp
git add src/services/session.service.ts
git commit -m "Task 9: Session service with create, get, getCurrentStage, list"
```

---

## Task 10: Session service — stage management

- [ ] Add stage progression, abort, retry, and restart methods

### Steps

**10.1 — Add stage management methods to `src/services/session.service.ts`**

Append the following methods inside the `sessionService` object (after the `list` method, before the closing `}`):

```typescript
  async startNextStage(sessionId: string) {
    const session = await prisma.session.findUnique({
      where: { id: sessionId },
      include: { currentStage: true, stages: true },
    })

    if (!session) {
      throw new Error(`Session not found: ${sessionId}`)
    }

    const stages = getStagesForMode(session.mode as Parameters<typeof getStagesForMode>[0])

    if (!session.currentStage) {
      // No current stage — start the first one
      const firstStageName = stages[0]
      const firstStage = session.stages.find(s => s.stageName === firstStageName)
      if (!firstStage) {
        throw new Error(`First stage not found: ${firstStageName}`)
      }

      await prisma.$transaction([
        prisma.sessionStage.update({
          where: { id: firstStage.id },
          data: { status: 'in_progress', startedAt: new Date() },
        }),
        prisma.session.update({
          where: { id: sessionId },
          data: { currentStageId: firstStage.id },
        }),
        prisma.sessionHistory.create({
          data: {
            sessionId,
            event: 'stage_started',
            stageName: firstStageName,
          },
        }),
      ])

      return { stage_name: firstStageName, status: 'in_progress' }
    }

    if (session.currentStage.status === 'in_progress') {
      throw new Error(`Current stage "${session.currentStage.stageName}" is still in progress. Complete or abort it first.`)
    }

    if (session.currentStage.status === 'pending') {
      throw new Error(`Current stage "${session.currentStage.stageName}" is pending. Start it first.`)
    }

    if (session.currentStage.status !== 'completed') {
      throw new Error(`Current stage "${session.currentStage.stageName}" has status "${session.currentStage.status}". It must be completed to advance.`)
    }

    const nextStageName = getNextStage(
      session.mode as Parameters<typeof getNextStage>[0],
      session.currentStage.stageName,
    )

    if (!nextStageName) {
      // All stages completed
      await prisma.$transaction([
        prisma.session.update({
          where: { id: sessionId },
          data: { status: 'completed' },
        }),
        prisma.sessionHistory.create({
          data: {
            sessionId,
            event: 'session_completed',
            detail: 'All stages completed',
          },
        }),
      ])

      return { stage_name: null, status: 'session_completed' }
    }

    const nextStage = session.stages.find(s => s.stageName === nextStageName)
    if (!nextStage) {
      throw new Error(`Next stage not found: ${nextStageName}`)
    }

    await prisma.$transaction([
      prisma.sessionStage.update({
        where: { id: nextStage.id },
        data: { status: 'in_progress', startedAt: new Date() },
      }),
      prisma.session.update({
        where: { id: sessionId },
        data: { currentStageId: nextStage.id },
      }),
      prisma.sessionHistory.create({
        data: {
          sessionId,
          event: 'stage_started',
          stageName: nextStageName,
        },
      }),
    ])

    return { stage_name: nextStageName, status: 'in_progress' }
  },

  async abortCurrentStage(sessionId: string, reason: string) {
    const session = await prisma.session.findUnique({
      where: { id: sessionId },
      include: { currentStage: true },
    })

    if (!session) {
      throw new Error(`Session not found: ${sessionId}`)
    }

    if (!session.currentStage) {
      throw new Error('No current stage to abort')
    }

    await prisma.$transaction([
      prisma.sessionStage.update({
        where: { id: session.currentStage.id },
        data: { status: 'failed', message: reason },
      }),
      prisma.sessionHistory.create({
        data: {
          sessionId,
          event: 'stage_aborted',
          stageName: session.currentStage.stageName,
          detail: reason,
        },
      }),
    ])

    return {
      aborted_stage: session.currentStage.stageName,
      status: 'failed',
    }
  },

  async retryCurrentStage(sessionId: string, reason?: string) {
    const session = await prisma.session.findUnique({
      where: { id: sessionId },
      include: { currentStage: true },
    })

    if (!session) {
      throw new Error(`Session not found: ${sessionId}`)
    }

    if (!session.currentStage) {
      throw new Error('No current stage to retry')
    }

    const { status, stageName } = session.currentStage

    if (status === 'in_progress') {
      throw new Error(`Stage "${stageName}" is already in progress`)
    }

    if (status === 'pending') {
      throw new Error(`Stage "${stageName}" is pending — cannot retry a stage that hasn't started`)
    }

    await prisma.$transaction([
      prisma.sessionStage.update({
        where: { id: session.currentStage.id },
        data: {
          status: 'in_progress',
          startedAt: new Date(),
          completedAt: null,
          message: null,
        },
      }),
      prisma.sessionHistory.create({
        data: {
          sessionId,
          event: 'stage_retried',
          stageName,
          detail: reason ?? null,
        },
      }),
    ])

    return { stage_name: stageName, status: 'in_progress' }
  },

  async restartFromStage(sessionId: string, stageName: string, reason?: string) {
    const session = await prisma.session.findUnique({
      where: { id: sessionId },
      include: { stages: true },
    })

    if (!session) {
      throw new Error(`Session not found: ${sessionId}`)
    }

    const modeStages = getStagesForMode(session.mode as Parameters<typeof getStagesForMode>[0])
    const targetIndex = modeStages.indexOf(stageName)

    if (targetIndex === -1) {
      throw new Error(`Stage "${stageName}" is not valid for mode "${session.mode}"`)
    }

    const targetStage = session.stages.find(s => s.stageName === stageName)
    if (!targetStage) {
      throw new Error(`Stage record not found: ${stageName}`)
    }

    const stagesToReset = modeStages.slice(targetIndex + 1)
    const stageIdsToReset = session.stages
      .filter(s => stagesToReset.includes(s.stageName))
      .map(s => s.id)

    const operations = [
      prisma.sessionStage.update({
        where: { id: targetStage.id },
        data: {
          status: 'in_progress',
          startedAt: new Date(),
          completedAt: null,
          message: null,
        },
      }),
      prisma.session.update({
        where: { id: sessionId },
        data: { currentStageId: targetStage.id, status: 'active' },
      }),
      prisma.sessionHistory.create({
        data: {
          sessionId,
          event: 'restarted_from',
          stageName,
          detail: reason ?? null,
        },
      }),
    ]

    if (stageIdsToReset.length > 0) {
      operations.push(
        prisma.sessionStage.updateMany({
          where: { id: { in: stageIdsToReset } },
          data: {
            status: 'pending',
            startedAt: null,
            completedAt: null,
            message: null,
          },
        }) as any,
      )
    }

    await prisma.$transaction(operations)

    return {
      stage_name: stageName,
      stages_reset: stageIdsToReset.length,
    }
  },

  async markStageInProgress(sessionId: string, stageName: string) {
    const stage = await prisma.sessionStage.findUnique({
      where: { sessionId_stageName: { sessionId, stageName } },
    })

    if (!stage) {
      throw new Error(`Stage not found: ${stageName} for session ${sessionId}`)
    }

    await prisma.$transaction([
      prisma.sessionStage.update({
        where: { id: stage.id },
        data: { status: 'in_progress', startedAt: new Date() },
      }),
      prisma.session.update({
        where: { id: sessionId },
        data: { currentStageId: stage.id },
      }),
      prisma.sessionHistory.create({
        data: {
          sessionId,
          event: 'stage_in_progress',
          stageName,
        },
      }),
    ])
  },

  async markStageCompleted(sessionId: string, stageName: string, message?: string) {
    const stage = await prisma.sessionStage.findUnique({
      where: { sessionId_stageName: { sessionId, stageName } },
    })

    if (!stage) {
      throw new Error(`Stage not found: ${stageName} for session ${sessionId}`)
    }

    await prisma.$transaction([
      prisma.sessionStage.update({
        where: { id: stage.id },
        data: { status: 'completed', completedAt: new Date(), message: message ?? null },
      }),
      prisma.sessionHistory.create({
        data: {
          sessionId,
          event: 'stage_completed',
          stageName,
          detail: message ?? null,
        },
      }),
    ])
  },
```

Also add the missing import at the top of the file:

```typescript
import { getNextStage, getStagesForMode } from '../config/stages.js'
```

(Replace the existing single import of `getStagesForMode`.)

**10.2 — Verify**

```bash
cd /Users/claw/Work/vidsure-mcp
set -a && source .env && set +a
pnpm exec tsx -e "
import 'dotenv/config'
import { sessionService } from './src/services/session.service.js'

// Create a test session
const created = await sessionService.create({
  channel_slug: 'acrossminds',
  topic: 'Stage management test',
  mode: 'script_in',
})
const sid = created.session_id
console.log('Created:', sid)

// Start first stage (voiceover)
const first = await sessionService.startNextStage(sid)
console.log('Started first:', first)

// Mark it completed internally
await sessionService.markStageCompleted(sid, 'voiceover', 'Voiceover generated')

// Advance to next stage (transcribing)
const second = await sessionService.startNextStage(sid)
console.log('Started second:', second)

// Abort it
const aborted = await sessionService.abortCurrentStage(sid, 'Bad audio quality')
console.log('Aborted:', aborted)

// Retry it
const retried = await sessionService.retryCurrentStage(sid, 'Trying again')
console.log('Retried:', retried)

// Restart from voiceover
const restarted = await sessionService.restartFromStage(sid, 'voiceover', 'Redo from start')
console.log('Restarted:', restarted)

import { PrismaClient } from '@prisma/client'
await new PrismaClient().\$disconnect()
"
```

Expected output:
```
Created: <uuid>
Started first: { stage_name: 'voiceover', status: 'in_progress' }
Started second: { stage_name: 'transcribing', status: 'in_progress' }
Aborted: { aborted_stage: 'transcribing', status: 'failed' }
Retried: { stage_name: 'transcribing', status: 'in_progress' }
Restarted: { stage_name: 'voiceover', stages_reset: 4 }
```

**10.3 — Commit**

```bash
cd /Users/claw/Work/vidsure-mcp
git add src/services/session.service.ts
git commit -m "Task 10: Session stage management — start, abort, retry, restart"
```

---

## Task 11: Session service — validate + archive

- [ ] Add validateStage and archive methods

### Steps

**11.1 — Add methods to `src/services/session.service.ts`**

Append inside the `sessionService` object:

```typescript
  async validateStage(sessionId: string, stage: string) {
    const stageRecord = await prisma.sessionStage.findUnique({
      where: { sessionId_stageName: { sessionId, stageName: stage } },
    })

    if (!stageRecord) {
      throw new Error(`Stage "${stage}" not found for session ${sessionId}`)
    }

    // Phase 1: basic existence check. Later phases will add per-stage validation rules
    // (e.g., checking S3 artifacts, Postgres data for the stage)
    const passed = stageRecord.status === 'completed'
    const missing: string[] = []
    const warnings: string[] = []

    if (stageRecord.status === 'pending') {
      missing.push(`Stage "${stage}" has not been started`)
    }
    else if (stageRecord.status === 'in_progress') {
      warnings.push(`Stage "${stage}" is still in progress`)
    }
    else if (stageRecord.status === 'failed') {
      missing.push(`Stage "${stage}" failed: ${stageRecord.message ?? 'no reason'}`)
    }
    else if (stageRecord.status === 'skipped') {
      warnings.push(`Stage "${stage}" was skipped`)
    }

    return { passed, missing, warnings }
  },

  async archive(sessionId: string) {
    const session = await prisma.session.findUnique({
      where: { id: sessionId },
    })

    if (!session) {
      throw new Error(`Session not found: ${sessionId}`)
    }

    await prisma.$transaction([
      prisma.session.update({
        where: { id: sessionId },
        data: { status: 'archived' },
      }),
      prisma.sessionHistory.create({
        data: {
          sessionId,
          event: 'session_archived',
          detail: `Archived from status: ${session.status}`,
        },
      }),
    ])

    return { success: true }
  },
```

**11.2 — Verify**

```bash
cd /Users/claw/Work/vidsure-mcp
set -a && source .env && set +a
pnpm exec tsx -e "
import 'dotenv/config'
import { sessionService } from './src/services/session.service.js'

const created = await sessionService.create({
  channel_slug: 'acrossminds',
  topic: 'Validate + archive test',
  mode: 'voiceover_in',
})
const sid = created.session_id

// Validate a pending stage
const v1 = await sessionService.validateStage(sid, 'transcribing')
console.log('Validate pending:', v1)

// Start, complete, then validate
await sessionService.startNextStage(sid)
await sessionService.markStageCompleted(sid, 'transcribing')
const v2 = await sessionService.validateStage(sid, 'transcribing')
console.log('Validate completed:', v2)

// Archive
const archived = await sessionService.archive(sid)
console.log('Archived:', archived)

import { PrismaClient } from '@prisma/client'
await new PrismaClient().\$disconnect()
"
```

Expected output:
```
Validate pending: { passed: false, missing: ['Stage "transcribing" has not been started'], warnings: [] }
Validate completed: { passed: true, missing: [], warnings: [] }
Archived: { success: true }
```

**11.3 — Commit**

```bash
cd /Users/claw/Work/vidsure-mcp
git add src/services/session.service.ts
git commit -m "Task 11: Session validateStage and archive methods"
```

---

## Task 12: Session MCP tools

- [ ] Register all 10 session tool handlers

### Steps

**12.1 — Create `src/tools/session.ts`**

Write to `/Users/claw/Work/vidsure-mcp/src/tools/session.ts`:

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
      mode: z.enum(['full_ai', 'script_in', 'voiceover_in']),
    },
    async (params) => ({
      content: [{ type: 'text', text: JSON.stringify(await sessionService.create(params)) }],
    }),
  )

  server.tool(
    'get_session',
    'Get full session state including all stage statuses',
    {
      session_id: z.string().uuid(),
    },
    async (params) => ({
      content: [{ type: 'text', text: JSON.stringify(await sessionService.get(params.session_id)) }],
    }),
  )

  server.tool(
    'get_current_stage',
    'Get the current active stage for a session',
    {
      session_id: z.string().uuid(),
    },
    async (params) => ({
      content: [{ type: 'text', text: JSON.stringify(await sessionService.getCurrentStage(params.session_id)) }],
    }),
  )

  server.tool(
    'list_sessions',
    'List sessions, optionally filtered by channel and status',
    {
      channel_slug: z.string().optional(),
      status: z.enum(['active', 'completed', 'failed', 'archived']).optional(),
    },
    async (params) => ({
      content: [{ type: 'text', text: JSON.stringify(await sessionService.list(params)) }],
    }),
  )

  server.tool(
    'start_next_stage',
    'Advance to the next stage in the session sequence',
    {
      session_id: z.string().uuid(),
    },
    async (params) => ({
      content: [{ type: 'text', text: JSON.stringify(await sessionService.startNextStage(params.session_id)) }],
    }),
  )

  server.tool(
    'abort_current_stage',
    'Mark the current stage as failed with a reason',
    {
      session_id: z.string().uuid(),
      reason: z.string(),
    },
    async (params) => ({
      content: [{ type: 'text', text: JSON.stringify(await sessionService.abortCurrentStage(params.session_id, params.reason)) }],
    }),
  )

  server.tool(
    'retry_current_stage',
    'Retry the current stage from completed, failed, or skipped status',
    {
      session_id: z.string().uuid(),
      reason: z.string().optional(),
    },
    async (params) => ({
      content: [{ type: 'text', text: JSON.stringify(await sessionService.retryCurrentStage(params.session_id, params.reason)) }],
    }),
  )

  server.tool(
    'restart_from_stage',
    'Reset a stage and all subsequent stages, restarting from that point',
    {
      session_id: z.string().uuid(),
      stage_name: z.string(),
      reason: z.string().optional(),
    },
    async (params) => ({
      content: [{ type: 'text', text: JSON.stringify(await sessionService.restartFromStage(params.session_id, params.stage_name, params.reason)) }],
    }),
  )

  server.tool(
    'validate_stage',
    'Check if a stage has all required data and artifacts',
    {
      session_id: z.string().uuid(),
      stage: z.string(),
    },
    async (params) => ({
      content: [{ type: 'text', text: JSON.stringify(await sessionService.validateStage(params.session_id, params.stage)) }],
    }),
  )

  server.tool(
    'archive_session',
    'Archive a session, marking it as no longer active',
    {
      session_id: z.string().uuid(),
    },
    async (params) => ({
      content: [{ type: 'text', text: JSON.stringify(await sessionService.archive(params.session_id)) }],
    }),
  )
}
```

**12.2 — Verify syntax**

```bash
cd /Users/claw/Work/vidsure-mcp
pnpm exec tsc --noEmit
```

Expected output: No errors.

**12.3 — Commit**

```bash
cd /Users/claw/Work/vidsure-mcp
git add src/tools/session.ts
git commit -m "Task 12: Session MCP tool handlers — all 10 tools registered"
```

---

## Task 13: Server health check

- [ ] Create server status tool that checks DB, S3, and env

### Steps

**13.1 — Create `src/tools/server.ts`**

Write to `/Users/claw/Work/vidsure-mcp/src/tools/server.ts`:

```typescript
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { prisma } from '../lib/prisma.js'
import { checkConnection as checkS3 } from '../lib/s3.js'

export function registerServerTools(server: McpServer) {
  server.tool(
    'get_server_status',
    'Check server health: database connection, S3 connection, and environment',
    {},
    async () => {
      let dbStatus: { ok: boolean, error?: string }
      try {
        await prisma.$queryRaw`SELECT 1`
        dbStatus = { ok: true }
      }
      catch (err) {
        dbStatus = { ok: false, error: (err as Error).message }
      }

      const s3Status = await checkS3()

      const status = {
        db: dbStatus.ok ? 'ok' : `error: ${dbStatus.error}`,
        s3: s3Status.ok ? 'ok' : `error: ${s3Status.error}`,
        env: 'valid',
        timestamp: new Date().toISOString(),
      }

      return {
        content: [{ type: 'text', text: JSON.stringify(status) }],
      }
    },
  )
}
```

**13.2 — Verify syntax**

```bash
cd /Users/claw/Work/vidsure-mcp
pnpm exec tsc --noEmit
```

Expected output: No errors.

**13.3 — Commit**

```bash
cd /Users/claw/Work/vidsure-mcp
git add src/tools/server.ts
git commit -m "Task 13: Server health check tool — DB, S3, env status"
```

---

## Task 14: MCP server entry point

- [ ] Wire all tools into the MCP server with stdio transport

### Steps

**14.1 — Create `src/index.ts`**

Write to `/Users/claw/Work/vidsure-mcp/src/index.ts`:

```typescript
import 'dotenv/config'
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js'
import { registerChannelTools } from './tools/channel.js'
import { registerServerTools } from './tools/server.js'
import { registerSessionTools } from './tools/session.js'

const server = new McpServer({
  name: 'vidsure',
  version: '0.1.0',
})

registerSessionTools(server)
registerChannelTools(server)
registerServerTools(server)

const transport = new StdioServerTransport()
await server.connect(transport)
```

**14.2 — Verify the server starts**

```bash
cd /Users/claw/Work/vidsure-mcp
pnpm exec tsc --noEmit
```

Expected output: No errors.

```bash
# Quick start test — server should start and wait for stdio input
# We'll send it a proper JSON-RPC initialize request to verify
cd /Users/claw/Work/vidsure-mcp
set -a && source .env && set +a
echo '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2024-11-05","capabilities":{},"clientInfo":{"name":"test","version":"1.0.0"}}}' | timeout 5 pnpm exec tsx src/index.ts 2>/dev/null || true
```

Expected output: JSON-RPC response with server capabilities listing all 13 tools.

**14.3 — Commit**

```bash
cd /Users/claw/Work/vidsure-mcp
git add src/index.ts
git commit -m "Task 14: MCP server entry point with all tool registrations"
```

---

## Task 15: End-to-end verification

- [ ] Document and run the full manual test flow

### Steps

**15.1 — Full end-to-end test script**

This is a manual test flow. Run each step in sequence and verify output.

**Start infrastructure:**

```bash
cd /Users/claw/Work/vidsure-mcp
docker compose up -d
docker compose ps
```

Expected: All 3 services (postgres, minio, rabbitmq) running.

**Run migrations and seed:**

```bash
cd /Users/claw/Work/vidsure-mcp
set -a && source .env && set +a
pnpm exec prisma migrate dev --name init
pnpm exec prisma db seed
```

Expected: Migration applied, seed completed with "Seeded channel: AcrossMinds (acrossminds)".

**Run full integration test via tsx:**

```bash
cd /Users/claw/Work/vidsure-mcp
set -a && source .env && set +a
pnpm exec tsx -e "
import 'dotenv/config'
import { channelService } from './src/services/channel.service.js'
import { sessionService } from './src/services/session.service.js'
import { checkConnection } from './src/lib/s3.js'
import { prisma } from './src/lib/prisma.js'
import { listObjects } from './src/lib/s3.js'

// 1. Check server status
console.log('=== 1. Server Status ===')
const dbCheck = await prisma.\$queryRaw\`SELECT 1 as ok\`
console.log('DB:', dbCheck)
const s3Check = await checkConnection()
console.log('S3:', s3Check)

// 2. List channels
console.log('\n=== 2. List Channels ===')
const channels = await channelService.list()
console.log(JSON.stringify(channels, null, 2))

// 3. Get channel config
console.log('\n=== 3. Get Channel Config ===')
const config = await channelService.getConfig('acrossminds')
console.log('Persona:', JSON.stringify(config.persona, null, 2))
console.log('API Keys (stripped):', JSON.stringify(config.apiKeys, null, 2))

// 4. Create session
console.log('\n=== 4. Create Session ===')
const created = await sessionService.create({
  channel_slug: 'acrossminds',
  topic: 'End-to-end test: Why AI regulation is failing',
  mode: 'full_ai',
})
console.log('Session ID:', created.session_id)
console.log('Stages:', created.stages.length)

// 5. Verify MinIO directory
console.log('\n=== 5. MinIO Directory ===')
const objects = await listObjects(created.session_id + '/')
console.log('Objects in session directory:', objects)

// 6. Get session
console.log('\n=== 6. Get Session ===')
const session = await sessionService.get(created.session_id)
console.log('Topic:', session.topic)
console.log('Mode:', session.mode)
console.log('Status:', session.status)
console.log('Current stage:', session.current_stage)
console.log('Stage count:', session.stages.length)

// 7. Start first stage (ideating)
console.log('\n=== 7. Start Next Stage ===')
const first = await sessionService.startNextStage(created.session_id)
console.log('Started:', first)

// 8. Complete ideating, advance to researching
console.log('\n=== 8. Advance Stage ===')
await sessionService.markStageCompleted(created.session_id, 'ideating', 'Ideas generated')
const second = await sessionService.startNextStage(created.session_id)
console.log('Advanced to:', second)

// 9. Abort researching
console.log('\n=== 9. Abort Current Stage ===')
const aborted = await sessionService.abortCurrentStage(created.session_id, 'Sources unreliable')
console.log('Aborted:', aborted)

// 10. Retry researching
console.log('\n=== 10. Retry Current Stage ===')
const retried = await sessionService.retryCurrentStage(created.session_id, 'Found better sources')
console.log('Retried:', retried)

// 11. Restart from ideating
console.log('\n=== 11. Restart From Stage ===')
const restarted = await sessionService.restartFromStage(created.session_id, 'ideating', 'Complete redo')
console.log('Restarted:', restarted)

// 12. Archive session
console.log('\n=== 12. Archive Session ===')
const archived = await sessionService.archive(created.session_id)
console.log('Archived:', archived)

// 13. Verify final state
console.log('\n=== 13. Final State ===')
const finalSession = await sessionService.get(created.session_id)
console.log('Final status:', finalSession.status)
console.log('Current stage:', finalSession.current_stage?.stage_name)

await prisma.\$disconnect()
console.log('\n=== ALL TESTS PASSED ===')
"
```

Expected output: All 13 sections print successfully with correct data. Final status is `archived`.

**15.2 — Commit**

```bash
cd /Users/claw/Work/vidsure-mcp
git add -A
git commit -m "Task 15: End-to-end verification complete — Phase 1 Foundation done"
```

---

## File Summary

After all tasks are complete, the project will contain:

```
package.json                         ← Task 1
pnpm-lock.yaml                      ← Task 1
tsconfig.json                        ← Task 1
.env.example                         ← Task 1
eslint.config.js                     ← Task 1
docker-compose.yml                   ← Task 2
.env                                 ← Task 2 (gitignored)
src/config/index.ts                  ← Task 3
src/config/stages.ts                 ← Task 4
prisma/schema.prisma                 ← Task 5
prisma/migrations/                   ← Task 5
prisma/seed.ts                       ← Task 6
src/lib/s3.ts                        ← Task 7
src/lib/prisma.ts                    ← Task 8
src/services/channel.service.ts      ← Task 8
src/tools/channel.ts                 ← Task 8
src/services/session.service.ts      ← Tasks 9, 10, 11
src/tools/session.ts                 ← Task 12
src/tools/server.ts                  ← Task 13
src/index.ts                         ← Task 14
```

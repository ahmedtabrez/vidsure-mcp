# Vidsure MCP Server — Development Guide

You are building the Vidsure MCP server: a stateful backend that handles all deterministic video production operations. The LLM is the creative director; this server is the production floor.

## References

Read these before making any design decisions:

**[Vidsure MCP Architecture — Notion](https://www.notion.so/339333ce89aa812dac68e5da8a7bce1d)**
Single source of truth for: system design, architecture layers, job queue, storage strategy, LLM responsibilities, all MCP tool definitions, token economics, technology stack, project structure, build order, component system (JSON DSL), UI migration notes, and product strategy.

**[Vidsure PRD v1.0 — Notion](https://www.notion.so/339333ce89aa8135b676cf3d2d957317)**
Product vision, two product lines (MCP Plugin + Studio), subscription tiers ($20/$45/$99), per-minute economics, 8-milestone build plan (10 weeks), IP protection strategy, and success metrics.

## Three-Layer Model

```
Plugin (skills — prompts, not code)  ← NOT in this repo
    ↓ MCP stdio
MCP Server (tool handlers — thin wrappers, ~10 lines each)  ← src/tools/
    ↓ direct import
Service Layer (all business logic)  ← src/services/, src/engine/, src/lib/
```

The MCP server and service layer live in the same process, same codebase. Tool handlers import service functions directly — no network protocol, no serialization.

## MCP Tool Handler Pattern

Every tool handler follows this exact pattern. No exceptions:

```typescript
// src/tools/session.ts
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { sessionService } from '../services/session.service.js';

export function registerSessionTools(server: McpServer) {
  server.tool(
    "create_session",
    "Create a new video production session",
    {
      channel_slug: z.string(),
      topic: z.string(),
      mode: z.enum(["full-ai", "script-in", "voiceover-in"])
    },
    async (params) => ({
      content: [{ type: "text", text: JSON.stringify(await sessionService.create(params)) }]
    })
  );
}
```

And `src/index.ts` wires them:

```typescript
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { registerSessionTools } from './tools/session.js';
import { registerChannelTools } from './tools/channel.js';
// ... all tool registrations

const server = new McpServer({ name: "vidsure", version: "1.0.0" });

registerSessionTools(server);
registerChannelTools(server);
// ... register all

const transport = new StdioServerTransport();
await server.connect(transport);
```

## Existing Component Reference Files

These are the EXISTING JSX components, GSAP timelines, and registry from the current Vidsure plugin. They live in `.reference/legacy/` and are the source of truth when converting to JSON presets.

### Component Registry (constraints, props, usage rules)
```
.reference/legacy/component-registry.md
```

### JSX Components (12 files)
```
.reference/legacy/components/
  ArticleQuote.jsx       ← 6.3KB  Citation card with publication, date, serif quote
  ArticleScreenshot.jsx  ← 3.8KB  Website screenshot with highlight regions
  BulletList.jsx         ← 6.5KB  Progressive pointer reveal, adaptive columns
  CalloutBox.jsx         ← 4.5KB  Single-line overlay, 9 style variants
  ChapterTitle.jsx       ← 4.5KB  Full-screen chapter intro, multi-theme
  ComparisonPoints.jsx   ← 5.0KB  Structured comparison grid
  ComparisonRow.jsx      ← 4.2KB  Side-by-side comparison row
  MapAnimation.jsx       ← 23.6KB D3.js geographic visualization
  QuoteCard.jsx          ← 9.0KB  Attributed quote, 4 animation styles
  StatNumber.jsx         ← 2.9KB  Numeric stat with slam animation
  TwitterCollage.jsx     ← 11.6KB Multi-tweet social layout
  VersusCard.jsx         ← 5.1KB  Face-off card, max 2/video, 75s apart
```

### GSAP Timeline Factories (11 files)
```
.reference/legacy/timelines/
  articleQuote.js        ← fade+slide, masthead, rule sweep, exit
  articleScreenshot.js   ← frame scale-in, label fade, exit
  bulletList.js          ← pointer-based reveal, snap-in, smooth exit
  calloutBox.js          ← position variants, gradient scrim
  chapterTitle.js        ← overlay/glow/texture transitions
  comparisonPoints.js    ← point-by-point reveal
  comparisonRow.js       ← left-then-right side reveal
  quoteCard.js           ← 4 variants: fade, typewriter, cinematic, dramatic
  statNumber.js          ← value slam, word-by-word label
  twitterCollage.js      ← multi-tweet build-up/breakdown
  versusCard.js          ← left slam, vs divider, right slam
```

### Theme System
```
.reference/legacy/lib/themes.js
```
6 themes: dark, midnight, crimson, ember, arctic, parchment. Each has titleColor, subtitleColor, overlayBg (gradients), vignetteColor, texture generators.

### Rendering Orchestrator
```
.reference/legacy/buildHTML.js     ← React + GSAP HTML generator with window.setTime()
.reference/legacy/render_v3.js     ← Word-level progressive reveal renderer
```

## Converting Components to JSON Presets

Each JSX component + its GSAP timeline must be converted to a single JSON preset file. The preset uses the json-render DSL with primitives (container, text, image, shape, divider, grid) and animate directives.

Example conversion — QuoteCard.jsx + quoteCard.js → `catalogs/default/quote-card.json`:

```json
{
  "name": "quote-card",
  "description": "Full-screen attributed quote with optional portrait",
  "constraints": {
    "minDuration": 5000,
    "charLimits": { "quote": 300, "attribution": 50 }
  },
  "variants": ["fade", "typewriter", "cinematic", "dramatic"],
  "props": {
    "quote": { "type": "string", "required": true },
    "attribution": { "type": "string", "required": true },
    "portrait": { "type": "image", "required": false }
  },
  "tree": {
    "type": "container",
    "layout": "row",
    "style": { "width": "100%", "height": "100%", "padding": "60px" },
    "children": [
      {
        "type": "image",
        "prop": "portrait",
        "style": { "width": "200px", "borderRadius": "50%" },
        "animate": { "effect": "fade", "delay": 0.3 }
      },
      {
        "type": "container",
        "layout": "column",
        "style": { "flex": 1, "justifyContent": "center", "paddingLeft": "40px" },
        "children": [
          {
            "type": "text",
            "prop": "quote",
            "style": { "fontSize": "28px", "fontFamily": "serif", "lineHeight": 1.4 },
            "animate": { "effect": "typewriter", "speed": 0.03 }
          },
          {
            "type": "text",
            "prop": "attribution",
            "style": { "fontSize": "14px", "color": "#888", "marginTop": "16px" },
            "animate": { "effect": "fade", "delay": 2.0 }
          }
        ]
      }
    ]
  }
}
```

Preserve ALL constraints from component-registry.md when converting. The registry's hard limits (char caps, spacing rules, max-per-video) must be encoded in the preset's `constraints` field.

## Guardrails

These are hard rules. No exceptions without explicit user permission.

### Off-limits without asking
- **Git commits/pushes** — never commit or push without explicit go-ahead
- **Destructive git ops** — no reset --hard, force push, branch -D
- **File deletions** — always confirm before deleting any file
- **Database wipes** — always use migrations, never drop/reset. `prisma migrate dev`, not `prisma db push --force-reset`
- **Modify CLAUDE.md or PLAN.md** — these are source-of-truth docs, ask first
- **Modify Notion pages** — read-only reference, never write to them
- **Modify plugins** — never modify Forge or any plugin config without explicit permission
- **Files outside project directory** — never create, edit, or delete files outside `/Users/claw/Work/vidsure-mcp/` without explicit permission
- **Challenges ≠ change requests** — when the user questions a design decision, explain the reasoning first. Only make changes after explicit confirmation. A question is a discussion, not an instruction.

### Code Conventions
- **ESLint:** `@antfu/eslint-config`
- **Validation:** Zod is the single validation library across all layers (MCP inputs, service layer, DTOs, future tRPC). No class-validator.
- **ORM:** Prisma 7. Write schemas properly — correct types, relations, indexes, constraints.
- **DTOs:** Derive from Prisma types where possible. Use `prisma-zod-generator` to auto-generate Zod schemas from Prisma schema. For non-DB types, define Zod schemas and infer TS types via `z.infer<>`.

## Testing Strategy

Test each service through MCP tool calls via Claude Code or Cowork:
1. Build service function
2. Wire MCP tool handler
3. Call the tool through an MCP client
4. Verify Postgres state and S3 artifacts

No separate test framework needed initially. The MCP client IS the test harness.
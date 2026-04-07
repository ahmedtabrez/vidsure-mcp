# Vidsure MCP — Development Plan

> Generated 2026-04-05 from Architecture + PRD Notion docs.
> Legacy reference files: `.reference/legacy/`
> Schedule: 1h/weekday + 8h/Saturday = 13h/week

---

## Current State

- Empty repo: CLAUDE.md, .gitignore, `.reference/legacy/`
- 12 legacy JSX components + 11 GSAP timelines ready for JSON preset conversion
- Architecture and PRD fully defined in Notion
- All structured data in Postgres (18 tables across 9 phases). S3 is media-only. JSONB for variable-shape configs only (Zod-validated)
- Stage sequences as code constants (`src/config/stages.ts`), not a DB table. Stage re-runs reset the row; session_history logs the event
- Full schema: `docs/schema-design.html`

---

## Phase 1: Foundation (Weeks 1–2, ~18h)

**Goal:** Project scaffold + session management working end-to-end via MCP tool calls.

**Success criteria:** `create_session` via MCP creates a row in Postgres and directory in MinIO.

**Tables:** channels, sessions, session_stages, session_history (4 tables)

### Deliverables

- [ ] Project scaffold: pnpm, TypeScript (ESM), MCP SDK, Prisma 7, Zod
- [ ] Prisma schema: channels (with JSONB configs + persona), sessions, session_stages, session_history
- [ ] Config loader (Zod-validated env vars, fail fast on startup)
- [ ] S3 client wrapper (MinIO local, B2 prod)
- [ ] Session service: create, get, getCurrentStage, list, startNextStage, abortCurrentStage, retryCurrentStage (idempotent), restartFromStage (idempotent), validateStage, archive, markStageInProgress (internal), markStageCompleted (internal)
- [ ] Channel service: getConfig, list
- [ ] MCP tools (13): create_session, get_session, get_current_stage, list_sessions, start_next_stage, abort_current_stage, retry_current_stage, restart_from_stage, validate_stage, archive_session, get_channel_config, list_channels, get_server_status
- [ ] MCP server entry point
- [ ] Docker Compose: MinIO + Postgres + RabbitMQ (full from day one)
- [ ] Prisma seed: AcrossMinds test channel
- [ ] Stage sequences as code constants (STAGE_SEQUENCES)
- [ ] End-to-end test through Claude Code

### Files

```
package.json, tsconfig.json, docker-compose.yml
prisma/schema.prisma, prisma/seed.ts
src/index.ts
src/config/index.ts, src/config/stages.ts
src/lib/s3.ts
src/services/session.service.ts
src/services/channel.service.ts
src/tools/session.ts
src/tools/channel.ts
src/tools/server.ts
```

---

## Phase 2: Research & Debate (Week 3, ~9h)

**Goal:** Research merging and debate system working.

**Success criteria:** Multi-source research merged with confidence scores, debate turns stored.

**Tables:** research_sources, research_claims, debate_turns, red_team_responses (4 tables)

### Deliverables

- [ ] merge_research service: 6 raw sources → deduplicated, confidence-scored claims
- [ ] get_research: full and summary formats
- [ ] merge_red_team service: consensus matrix from external LLM responses
- [ ] MCP tools: merge_research, get_research, merge_red_team

### Files

```
src/services/research.service.ts
src/services/redteam.service.ts
src/tools/research.ts
```

---

## Phase 3: Scripting (Weeks 3–4, ~9h)

**Goal:** Script management with versioning and chapter structure.

**Success criteria:** Draft → review → final script pipeline working, validated structure.

**Tables:** scripts, script_chapters (2 tables)

### Deliverables

- [ ] Script service: create_draft, update, finalize (validate structure, chapter count, word count, estimated duration)
- [ ] MCP tools: finalize_script, save_stage_output (for script drafts), get_stage_output

### Files

```
src/services/script.service.ts
src/tools/script.ts
```

---

## Phase 4: Component Engine (Weeks 4–5, ~24h)

**Goal:** JSON render engine working, all 12 presets converted from legacy JSX, Playwright capturing transparent PNG frames.

**Success criteria:** Choreograph a component, call `render_preview`, verify transparent PNG frames in MinIO.

**Tables:** component_presets (1 table)

**This is the hardest and most important phase — the core IP.**

### Deliverables

- [ ] Primitive type definitions + Zod schemas (container, text, image, shape, divider, grid)
- [ ] Animate directive types + GSAP effect registry (fade, typewriter, slide-in, scale, slam, sweep, glow)
- [ ] JSON tree → React element renderer
- [ ] Catalog loader: read JSON presets from `src/catalogs/default/` and `src/catalogs/user/`
- [ ] Playwright harness: mount React tree, inject GSAP, `setTime(t)` frame stepping, capture transparent PNGs
- [ ] Convert all 12 legacy components to JSON presets (see conversion table)
- [ ] Component service: list, get, save, validate tree against primitive schema
- [ ] Render service: render_component_frames, render_preview
- [ ] Playwright wrapper (browser pool management)
- [ ] MCP tools: list_components, get_component, save_component, list_themes, render_component_frames, render_preview

### Legacy → JSON Preset Conversion Table

Each row is a JSX component + its GSAP timeline → single JSON preset. Constraints from `.reference/legacy/component-registry.md` must be preserved.

| Legacy JSX | Legacy Timeline | → JSON Preset | Key Constraints |
|------------|-----------------|---------------|-----------------|
| `ArticleQuote.jsx` | `articleQuote.js` | `article-quote.json` | Citation card, serif quote |
| `ArticleScreenshot.jsx` | `articleScreenshot.js` | `article-screenshot.json` | Screenshot with highlight regions |
| `BulletList.jsx` | `bulletList.js` | `bullet-list.json` | Progressive pointer reveal, adaptive columns |
| `CalloutBox.jsx` | `calloutBox.js` | `callout-box.json` | 9 style variants, single-line overlay |
| `ChapterTitle.jsx` | `chapterTitle.js` | `chapter-title.json` | Full-screen intro, multi-theme |
| `ComparisonPoints.jsx` | `comparisonPoints.js` | `comparison-points.json` | Structured comparison grid |
| `ComparisonRow.jsx` | `comparisonRow.js` | `comparison-row.json` | Side-by-side comparison |
| `MapAnimation.jsx` | — | `map-animation.json` | D3.js geo viz (complex) |
| `QuoteCard.jsx` | `quoteCard.js` | `quote-card.json` | 4 animation variants |
| `StatNumber.jsx` | `statNumber.js` | `stat-number.json` | Slam animation |
| `TwitterCollage.jsx` | `twitterCollage.js` | `twitter-collage.json` | Multi-tweet social layout |
| `VersusCard.jsx` | `versusCard.js` | `versus-card.json` | Max 2/video, 75s apart |

### Files

```
src/engine/primitives.ts
src/engine/animate.ts
src/engine/renderer.ts
src/engine/catalog.ts
src/engine/harness.ts
src/lib/playwright.ts
src/services/component.service.ts
src/services/render.service.ts
src/tools/component.ts
src/tools/render.ts
src/catalogs/default/*.json  (12 files)
```

---

## Phase 5: Audio Pipeline (Week 6, ~9h)

**Goal:** Script → voiceover → transcription with word-level timings.

**Success criteria:** Generate voiceover, transcribe, verify word_timings has accurate timestamps.

**Tables:** voiceover_records, transcripts, word_timings (3 tables)

### Deliverables

- [ ] TTS client wrapper (Gemini TTS primary, Google Cloud fallback)
- [ ] STT client wrapper (Google Cloud Speech-to-Text, word-level timings)
- [ ] FFmpeg wrapper (child_process — PCM→MP3, composite, concat, loudnorm)
- [ ] generate_voiceover service: read script.json + channel voice config, TTS per chapter, upload MP3s to S3
- [ ] transcribe_audio service: STT per chapter → per-chapter transcripts + word_timings.json
- [ ] MCP tools: generate_voiceover, transcribe_audio

### Files

```
src/lib/tts-client.ts
src/lib/stt-client.ts
src/lib/ffmpeg.ts
src/services/tts.service.ts
src/services/stt.service.ts
src/tools/audio.ts
```

---

## Phase 6: Choreography & B-Roll (Weeks 6–7, ~13h)

**Goal:** Visual overlay choreography and b-roll sourcing working.

**Success criteria:** Validate choreography constraints, search Pexels, download clips, extract YouTube segments.

**Tables:** choreography_cues, broll_clips (2 tables)

### Deliverables

- [ ] Choreography service: validate_choreography (text lengths, VersusCard spacing, BulletList cues, duration mins), save_choreography
- [ ] Pexels + Pixabay API wrappers
- [ ] yt-dlp wrapper
- [ ] B-roll service: search, download + trim, YouTube extraction, upload_media
- [ ] MCP tools: validate_choreography, save_choreography, search_stock_broll, download_stock_broll, extract_youtube_clip, upload_media

### Files

```
src/services/choreography.service.ts
src/services/broll.service.ts
src/lib/stock-api.ts
src/lib/ytdlp.ts
src/tools/choreography.ts
src/tools/broll.ts
```

---

## Phase 7: Full Render Pipeline (Weeks 7–8, ~18h)

**Goal:** End-to-end rendering: choreography → frame render → B-roll composite → chapter concat → final MP4.

**Success criteria:** Produce a complete video MP4 from a finalized session.

**Tables:** jobs, render_outputs (2 tables)

### Deliverables

- [ ] RabbitMQ client wrapper
- [ ] FFmpeg composite: overlay transparent PNGs onto B-roll at exact timestamps
- [ ] Job service: enqueue to RabbitMQ, status tracking + progress updates in Postgres
- [ ] Full render pipeline: per-chapter frame render → composite → concat → loudnorm → final MP4
- [ ] Worker entry point: RabbitMQ consumer for render/tts/broll/transcode queues
- [ ] MCP tools: render_video, get_render_status
- [ ] MCP notifications for progress updates during long-running jobs (rendering, TTS, b-roll) — push "Chapter 2/5 complete, 40%" to client without polling

### Files

```
src/lib/rabbitmq.ts
src/lib/ffmpeg.ts (extend)
src/services/job.service.ts
src/services/render.service.ts (extend)
src/worker.ts
src/tools/render.ts (extend)
```

---

## Phase 8: Plugin Release (Weeks 9–10, ~10h)

**Goal:** Packaged, installable MCP plugin with documentation. Beta launch.

**Success criteria:** New user installs plugin, configures a channel, produces a video.

### Deliverables

- [ ] Plugin manifest (`manifest.json`) + installation script
- [ ] Channel setup wizard (interactive channel config via MCP)
- [ ] Environment validation tool (check FFmpeg, yt-dlp, Docker, API keys)
- [ ] Error handling polish across all 25+ tools
- [ ] User documentation: setup guide, tool reference, example workflows
- [ ] Beta release

---

## Phase 9: Vidsure Studio (Post-launch, TBD)

**Goal:** Full web application with visual dashboard and Chrome extension.

**Prerequisite:** Validated product-market fit from MCP plugin.

**Tables added:** channel_learnings (1 table)

### Deliverables

- [ ] tRPC router wrapping same service functions
- [ ] React UI with tRPC client
- [ ] WebSocket/SSE for real-time render progress
- [ ] Chrome extension for YouTube B-roll extraction
- [ ] Tavily-powered red team agents as backend workers

---

## Timeline Summary

| Phase | Duration | Hours | Cumulative |
|-------|----------|-------|------------|
| Phase 1: Foundation | Weeks 1–2 | ~18h | Week 2 |
| Phase 2: Research & Debate | Week 3 | ~9h | Week 3 |
| Phase 3: Scripting | Weeks 3–4 | ~9h | Week 4 |
| Phase 4: Component Engine | Weeks 4–5 | ~24h | Week 5 |
| Phase 5: Audio Pipeline | Week 6 | ~9h | Week 6 |
| Phase 6: Choreography & B-Roll | Weeks 6–7 | ~13h | Week 7 |
| Phase 7: Full Render | Weeks 7–8 | ~18h | Week 8 |
| Phase 8: Plugin Release | Weeks 9–10 | ~10h | Week 10 |
| **Total (MCP Plugin)** | **10 weeks** | **~110h** | **~2.5 months** |
| Phase 9: Studio | Post-launch | TBD | Revenue-driven |

---

## Project Structure

```
vidsure-mcp/
  package.json
  tsconfig.json
  docker-compose.yml
  prisma/
    schema.prisma
    seed.ts
    migrations/
  src/
    index.ts                ← MCP server entry point
    worker.ts               ← RabbitMQ consumer entry point
    config/
      index.ts              ← env vars, S3 config, API keys
      stages.ts             ← STAGE_SEQUENCES constants
    tools/                  ← MCP tool handlers (~10 lines each)
      session.ts
      channel.ts
      component.ts
      render.ts
      audio.ts
      broll.ts
      choreography.ts
      research.ts
      script.ts
    services/               ← All business logic
      session.service.ts
      channel.service.ts
      component.service.ts
      render.service.ts
      tts.service.ts
      stt.service.ts
      broll.service.ts
      choreography.service.ts
      research.service.ts
      redteam.service.ts
      script.service.ts
      job.service.ts
    engine/                 ← json-render + GSAP rendering engine
      renderer.ts
      primitives.ts
      animate.ts
      catalog.ts
      harness.ts
    catalogs/
      default/              ← 12 JSON preset files (design IP)
      user/                 ← User-created presets
    lib/                    ← Infrastructure wrappers
      s3.ts
      playwright.ts
      ffmpeg.ts
      tts-client.ts
      stt-client.ts
      ytdlp.ts
      rabbitmq.ts
      stock-api.ts
  .reference/
    legacy/                 ← Existing JSX, GSAP timelines, themes (read-only)
```

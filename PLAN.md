# Vidsure MCP — Development Plan

> Generated 2026-04-05 from Architecture + PRD Notion docs.
> Legacy reference files: `.reference/legacy/`
> Schedule: 1h/weekday + 8h/Saturday = 13h/week

---

## Current State

- Empty repo: CLAUDE.md, .gitignore, `.reference/legacy/`
- 12 legacy JSX components + 11 GSAP timelines ready for JSON preset conversion
- Architecture and PRD fully defined in Notion

---

## Milestone 1: Foundation (Weeks 1–2, ~18h)

**Goal:** Session management working end-to-end via MCP tool calls.

**Success criteria:** `create_session` via MCP tool call creates a row in Postgres and directory structure in MinIO.

### Deliverables

- [ ] Project scaffold: pnpm, TypeScript (ESM), MCP SDK, Prisma 7, Zod
- [ ] Prisma schema: sessions, channels, stages, jobs, history
- [ ] Config loader (env vars, S3 endpoint, DB URL, API keys)
- [ ] S3 client wrapper (MinIO local, B2 prod — same S3 API)
- [ ] Session service: create, get, update_stage, validate_stage, save/get_stage_output, history logging
- [ ] Channel service: get_config, list_channels
- [ ] MCP tool handlers (8 tools): create_session, get_session, update_stage, validate_stage, save_stage_output, get_stage_output, get_channel_config, list_channels
- [ ] MCP server entry point wiring all tool registrations
- [ ] Docker Compose: MinIO + Postgres + RabbitMQ
- [ ] Prisma seed: test channel for immediate verification
- [ ] End-to-end test through Claude Code

### Files

```
package.json, tsconfig.json, docker-compose.yml
prisma/schema.prisma, prisma/seed.ts
src/index.ts
src/config/index.ts
src/lib/s3.ts
src/services/session.service.ts
src/services/channel.service.ts
src/tools/session.ts
src/tools/channel.ts
```

---

## Milestone 2: Component Engine (Weeks 3–4, ~24h)

**Goal:** JSON render engine working, all 12 presets converted from legacy JSX, Playwright capturing transparent PNG frames.

**Success criteria:** Choreograph a component in Cowork, call `render_preview`, verify transparent PNG frames in MinIO.

**This is the hardest and most important milestone — the core IP.**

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

## Milestone 3: Audio Pipeline (Week 5, ~9h)

**Goal:** Script → voiceover → transcription with word-level timings.

**Success criteria:** Generate voiceover from script, transcribe it, verify `word_timings.json` has accurate per-word timestamps.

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

## Milestone 4: B-Roll Pipeline (Weeks 5–6, ~13h)

**Goal:** Stock footage search, download, YouTube extraction all working.

**Success criteria:** Search Pexels, download a clip, extract a YouTube segment, verify all media in S3.

### Deliverables

- [ ] Pexels + Pixabay API wrappers
- [ ] yt-dlp wrapper (child_process)
- [ ] B-roll service: search, download + trim, YouTube extraction, upload_media
- [ ] MCP tools: search_stock_broll, download_stock_broll, extract_youtube_clip, upload_media, get_broll_extract_ui

### Files

```
src/lib/stock-api.ts
src/lib/ytdlp.ts
src/services/broll.service.ts
src/tools/broll.ts
```

---

## Milestone 5: Full Render Pipeline (Weeks 7–8, ~18h)

**Goal:** End-to-end: choreography → frame render → B-roll composite → chapter concat → final MP4.

**Success criteria:** Produce a complete video MP4 from a finalized session with choreography + audio + B-roll.

### Deliverables

- [ ] RabbitMQ client wrapper (connect, publish, consume, ack/nack)
- [ ] FFmpeg composite: overlay transparent PNGs onto B-roll at exact timestamps
- [ ] Job service: enqueue to RabbitMQ, status tracking + progress updates in Postgres
- [ ] Choreography service: validate_choreography (text lengths, VersusCard spacing, BulletList cues, duration mins), save_choreography
- [ ] Full render pipeline: per-chapter frame render → composite → concat → loudnorm → final MP4
- [ ] Worker entry point: RabbitMQ consumer for render/tts/broll/transcode queues
- [ ] MCP tools: render_video, get_render_status, validate_choreography, save_choreography

### Files

```
src/lib/rabbitmq.ts
src/lib/ffmpeg.ts  (extend)
src/services/job.service.ts
src/services/choreography.service.ts
src/services/render.service.ts  (extend)
src/worker.ts
src/tools/render.ts  (extend)
src/tools/choreography.ts
```

---

## Milestone 6: Research & Red Team (Week 9, ~9h)

**Goal:** Research merging and red-team consensus matrix working. Full "Full AI" pipeline end-to-end.

**Success criteria:** Run the full "Full AI" pipeline from ideation to final MP4.

### Deliverables

- [ ] merge_research service: 6 raw files → deduplicated, confidence-scored research.json
- [ ] get_research: full and summary formats
- [ ] merge_red_team service: consensus matrix from 4 LLM responses
- [ ] finalize_script service: validate script structure, chapter count, word count, estimated duration
- [ ] MCP tools: merge_research, get_research, merge_red_team, finalize_script

### Files

```
src/services/research.service.ts
src/services/redteam.service.ts
src/services/script.service.ts
src/tools/research.ts
src/tools/script.ts
```

---

## Milestone 7: Plugin Release (Week 10, ~10h)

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

## Milestone 8: Vidsure Studio (Post-launch, TBD)

**Goal:** Full web application with visual dashboard and Chrome extension.

**Prerequisite:** Validated product-market fit from MCP plugin.

### Deliverables

- [ ] tRPC router wrapping same service functions
- [ ] React UI with tRPC client
- [ ] WebSocket/SSE for real-time render progress
- [ ] Chrome extension for YouTube B-roll extraction
- [ ] Tavily-powered red team agents as backend workers

---

## Timeline Summary

| Milestone | Duration | Hours | Cumulative |
|-----------|----------|-------|------------|
| M1: Foundation | Weeks 1–2 | ~18h | Week 2 |
| M2: Component Engine | Weeks 3–4 | ~24h | Week 4 |
| M3: Audio Pipeline | Week 5 | ~9h | Week 5 |
| M4: B-Roll Pipeline | Weeks 5–6 | ~13h | Week 6 |
| M5: Full Render | Weeks 7–8 | ~18h | Week 8 |
| M6: Research & Red Team | Week 9 | ~9h | Week 9 |
| M7: Plugin Release | Week 10 | ~10h | Week 10 |
| **Total (MCP Plugin)** | **10 weeks** | **~101h** | **~2.5 months** |
| M8: Studio | Post-launch | TBD | Revenue-driven |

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

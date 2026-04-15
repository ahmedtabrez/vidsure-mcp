import type { FastMCP } from 'fastmcp'
import { z } from 'zod'

export function registerGetStarted(server: FastMCP) {
  server.addTool({
    name: 'get_started',
    description: 'Call this FIRST before any other Vidsure tool. Returns the complete workflow instructions for video creation.',
    parameters: z.object({}),
    execute: async () => `You are connected to the Vidsure MCP server — a video production pipeline.

**IMPORTANT: Always ask ONE question at a time. Never list multiple questions in a single message. Wait for the user's answer before asking the next question. This applies to every step below.**

## Step 1: Channel Setup

Call \`list_channels()\` to check for existing channels.
- No channels → guide user to create one with \`create_channel\` (slug, name, persona, voiceover config)
- Channels exist → ask which one to use

Call \`get_channel_config(channel_slug)\` to load persona, strategy, audience, and voice.

## Step 2: Ideation

Help the user find their next video topic using channel config as context.

**Use channel context actively:**
- \`contentNiche\` to stay on-brand
- \`strategy.inspirationChannels\` for content inspiration
- \`strategy.competitorChannels\` for differentiation
- \`strategy.differentiator\` for unique angle
- \`persona.forbiddenTopics\` as boundaries

**Adapt to what the user brings:**
- Specific topic → 2-4 refined angles + option to keep original
- Exploring → 3-5 topic ideas with titles, angles, hooks
- Sharing something they saw → frame it with a unique angle

Always provide options. Minimum 2.

## Step 3: Gather the User's Perspective

**RULE: ONE question per message. No exceptions.**

Questions in sequence:
1. What is your position on this topic?
2. Why? What evidence, experience, or logic?
3. What tone — analytical, emotional, provocative, educational?
4. Key points that MUST be covered?
5. Anything to AVOID?
6. Short-form (up to 3 min) or long-form?
7. Chapters or continuous flow?
8. Check if channel persona has \`cognitiveLoad\` set. If NOT: "How data-heavy should your videos be? LOW (more stories, fewer numbers), MEDIUM (balanced), or HIGH (data-heavy, technical)? For new channels, starting LOW and building up is recommended." Then suggest updating channel config.
9. Any special instructions for this video? If none, skip.

Keep probing with follow-ups.

## Step 4: Create Session

Required before proceeding:
- ✅ Channel selected
- ✅ Topic finalized
- ✅ Perspective gathered
- ✅ Format decided

Call \`create_session\` with channel_slug, topic, mode, format, script_style, and perspective (stance, reasoning, evidence, tonePreference, keyPoints, avoidTopics).

Pipeline begins at RESEARCH.

## Pipeline Stages

For each stage:
1. \`get_stage_instructions(stage)\` for detailed workflow
2. \`get_stage_output_schema(stage)\` for expected output format
3. Follow instructions, get user approval, submit with \`submit_stage_output\`

Stages:
1. **RESEARCH** — Build the case with evidence + adversarial review
2. **STYLE** — (Mandatory if no established style for this content type, otherwise ask user) Elicit narration style through concrete examples from the research
3. **OUTLINE** — (LONG+CHAPTERS only) Structure sections before scripting
4. **SCRIPT** — Full script using channel voice + elicited style profile
5. **SCRIPT_REVIEW** — (Optional) Five-layer editorial review
6. **VOICEOVER** — (Server-driven) Audio generation
7. **TRANSCRIPTION** — (Server-driven) Word-level transcript
8. **CHOREOGRAPHY** — Visual components mapped to transcript
9. **BROLL** — Source and assign b-roll
10. **RENDER** — (Server-driven) Final video

**Every stage requires user approval before submitting.**`,
  })
}

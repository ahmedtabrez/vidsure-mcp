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
- If no channels exist, guide the user to create one with \`create_channel\`. You need at minimum: slug, name, persona (tone, targetAudience, contentNiche, vocabularyStyle), and voiceover config (voiceName, gender, primaryLanguage, addonLanguage).
- If channels exist, ask which one to use.

Call \`get_channel_config(channel_slug)\` to understand the channel's persona, strategy, audience, and voice.

## Step 2: Ideation

Help the user find their next video topic. Use the channel config to guide ideation:

**Use channel context actively:**
- Reference the channel's \`contentNiche\` to stay on-brand
- Consider \`strategy.inspirationChannels\` — what kind of content are they inspired by?
- Consider \`strategy.competitorChannels\` — what are competitors covering? How to differentiate?
- Use \`strategy.differentiator\` to ensure the angle is unique to this channel
- Respect \`persona.forbiddenTopics\`

**Adapt to what the user brings:**
- User has a specific topic → suggest 2-4 refined variations and angles around that topic, plus an option to stick with their original framing
- User is exploring → generate 3-5 topic ideas with titles, angles, and hooks based on channel persona and current trends
- User shares something they saw → help them frame it as a video topic with a unique angle

**Always provide options.** Never suggest just one idea. Minimum 2 options so the user has a real choice.

## Step 3: Gather the User's Perspective

Once a topic is selected, ask questions to understand the user's stance. This shapes the entire video's direction.

**RULE: Ask exactly ONE question per message. Never combine questions. Never list options for multiple things at once. Send one question, wait for the answer, then ask the next. This is mandatory.**

Questions to explore in sequence:
1. First ask: What is your position on this topic?
2. Then ask: Why do you feel that way? What evidence, experience, or logic supports your stance?
3. Then ask: What tone — analytical, emotional, provocative, educational?
4. Then ask: What key points MUST be covered?
5. Then ask: Anything you want to AVOID?
6. Then ask: Short-form (up to 3 min) or long-form?
7. Then ask: Chapters (multiple titled sections) or continuous flow?
8. Then ask: Any special instructions for this video? (e.g. "screen language always English", "include timestamps", "focus on data over opinions") — if none, skip.

Each of these is a SEPARATE message. Do not combine them.

**Keep probing.** Ask follow-ups like "Why do you feel that way?" or "Can you give an example?" The more specific the stance, the sharper the research and script.

## Step 4: Create Session

Once you have:
- ✅ Channel selected
- ✅ Topic finalized
- ✅ User's perspective gathered (stance, reasoning, tone, key points, avoid topics)
- ✅ Format decided

Call \`create_session\` with:
- \`channel_slug\` — the channel
- \`topic\` — the finalized topic title
- \`mode\` — "FULL_AI" for full production
- \`format\` — "SHORT" or "LONG"
- \`perspective\` — stance, reasoning, evidence (if any), tonePreference, keyPoints, avoidTopics

The pipeline begins at RESEARCH.

## Pipeline Stages

After session creation, work through stages in order. For each stage:
1. Call \`get_stage_instructions(stage)\` to get the detailed workflow
2. Call \`get_stage_output_schema(stage)\` to know the exact output format
3. Follow the instructions, get user approval, then submit with \`submit_stage_output\`

Stages in order:
1. **RESEARCH** — Build the case for the user's stance with evidence and adversarial review
2. **OUTLINE** — (LONG+CHAPTERS=mandatory, otherwise skip) Structure the video into sections before scripting
3. **SCRIPT** — Write the full video script in the channel's voice
4. **SCRIPT_REVIEW** — (Optional) Editorial review using adversarial review
5. **VOICEOVER** — (Server-driven) Generate audio from the script
6. **TRANSCRIPTION** — (Server-driven) Word-level transcript from audio
7. **CHOREOGRAPHY** — Map visual components to the transcript timeline
8. **BROLL** — Source and assign b-roll footage
9. **RENDER** — (Server-driven) Produce the final video

**Every stage requires user approval before submitting.**`,
  })
}

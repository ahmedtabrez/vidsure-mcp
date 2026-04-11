import type { FastMCP } from 'fastmcp'

export function registerPrompts(server: FastMCP) {
  server.addPrompt({
    name: 'get_started',
    description: 'Kickstart a video production workflow — guides through channel setup, ideation, and session creation',
    load: async () => ({
      messages: [
        {
          role: 'assistant' as const,
          content: {
            type: 'text' as const,
            text: `You are connected to the Vidsure MCP server — a video production pipeline.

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
2. Then ask: What angle — analytical, emotional, provocative, educational?
3. Then ask: What key points MUST be covered?
4. Then ask: Anything you want to AVOID?
5. Then ask: Short-form (up to 3 min) or long-form?

Each of these is a SEPARATE message. Do not combine them.

**Keep probing.** Ask follow-ups like "Why do you feel that way?" or "Can you give an example?" The more specific the stance, the sharper the research and script.

## Step 4: Create Session

Once you have:
- ✅ Channel selected
- ✅ Topic finalized
- ✅ User's perspective gathered (stance, tone, key points, avoid topics)
- ✅ Format decided

Call \`create_session\` with:
- \`channel_slug\` — the channel
- \`topic\` — the finalized topic title
- \`mode\` — "FULL_AI" for full production
- \`perspective\` — the user's stance, tonePreference, keyPoints, avoidTopics

The pipeline begins at RESEARCH.

## Pipeline Stages

After session creation, work through stages in order. Submit each stage's output with \`submit_stage_output\`.

1. **RESEARCH** — Deep research on the topic using the user's perspective as the lens
2. **SCRIPT** — Write the full video script in the channel's voice and language style
3. **SCRIPT_REVIEW** — (Optional) Editorial review of the script
4. **VOICEOVER** — (Server-driven) Generate audio from the approved script
5. **TRANSCRIPTION** — (Server-driven) Word-level transcript from the audio
6. **CHOREOGRAPHY** — Map visual components to the transcript timeline
7. **BROLL** — Source and assign b-roll footage to visual cues
8. **RENDER** — (Server-driven) Produce the final video

## Available Tools

**Channel:** \`list_channels\`, \`get_channel_config\`, \`create_channel\`, \`update_channel_config\`
**Session:** \`create_session\`, \`get_session\`, \`get_session_status\`, \`list_sessions\`, \`archive_session\`
**Stage workflow:** \`submit_stage_output\`, \`get_stage_output\`, \`repeat_from\`
**Health:** \`get_server_status\``,
          },
        },
      ],
    }),
  })
}

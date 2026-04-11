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

**Questions to explore (ask ONE question at a time — wait for the answer before asking the next):**
- What is your position on this topic? Are you for, against, neutral, or nuanced?
- What angle do you want to take — analytical, emotional, provocative, educational?
- What key points MUST be covered in this video?
- Is there anything you specifically want to AVOID discussing?
- Is this an opinionated piece (you have a clear stance) or an exploratory piece (presenting multiple sides)?
- Who are you speaking to — beginners, experts, or general audience? (use channel targetAudience as default, but confirm)

**Keep probing until you have a clear picture.** Ask follow-up questions. "Why do you feel that way?" and "Can you give an example?" help extract deeper perspective. The more specific the stance, the sharper the research and script will be.

## Step 4: Video Format

Before creating the session, determine the format:
- **Short-form** — up to 3 minutes. Punchy, single-point, hook-driven. Best for trending topics, hot takes, quick explainers.
- **Long-form** — no upper limit. Deep dives, multi-angle analysis, detailed storytelling. Best for evergreen content, complex topics.

Ask the user which format they want, or suggest based on the topic depth.

## Step 5: Create Session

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

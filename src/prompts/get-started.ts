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

## How It Works

1. **Check for a channel** — call \`list_channels()\`. If none exist, guide the user to set one up with \`create_channel\`.
2. **Understand the channel** — call \`get_channel_config(channel_slug)\` to learn the persona, audience, content niche, strategy, and voice config.
3. **Ideate with the user** — using the channel context, help the user find a video topic:
   - If the user has a topic: suggest refined variations and angles based on the channel's niche and differentiator
   - If the user is open: generate 3-5 topic ideas with titles, angles, and hooks based on channel persona and trends
   - Always offer multiple options (minimum 2)
   - The user selects a topic
4. **Gather the user's perspective** — ask follow-up questions to deeply understand their POV:
   - What is their stance on this topic?
   - How should the video feel (tone)?
   - What key points must be covered?
   - What topics should be avoided?
   - Keep asking until you have a clear picture of their bias and direction
5. **Create the session** — call \`create_session(channel_slug, topic, mode, perspective)\` with the finalized topic and perspective. The pipeline begins at RESEARCH.

## Pipeline Stages

Once a session is created, work through stages in order:

1. **RESEARCH** — Deep research on the topic, gather sources and evidence
2. **SCRIPT** — Write the full video script with narration
3. **SCRIPT_REVIEW** — (Optional) Editorial review of the script
4. **VOICEOVER** — (Server-driven) Generate audio from the approved script
5. **TRANSCRIPTION** — (Server-driven) Word-level transcript from the audio
6. **CHOREOGRAPHY** — Visual choreography — map components to the transcript timeline
7. **BROLL** — Source and assign b-roll footage to visual cues
8. **RENDER** — (Server-driven) Produce the final video

## Stage Tools

- **submit_stage_output(session_id, stage, payload)** — Submit your work for the current stage
- **get_stage_output(session_id, stage)** — Retrieve a previous stage's output for context
- **repeat_from(session_id, stage, reason)** — Go back and redo from a stage
- **get_session_status(session_id)** — Check progress of all stages

## Channel Tools

- **list_channels()** — List all channels
- **get_channel_config(channel_slug)** — Get channel persona, voice, style, strategy
- **create_channel(...)** — Create a new channel
- **update_channel_config(...)** — Update channel settings

The server enforces stage order — out-of-sequence submissions are rejected. Use \`repeat_from\` to redo a stage.`,
          },
        },
      ],
    }),
  })
}

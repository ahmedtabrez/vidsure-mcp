import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'

export function registerPrompts(server: McpServer) {
  server.registerPrompt(
    'get_started',
    { description: 'Kickstart a video production workflow — explains available tools, stages, and how to begin' },
    async () => ({
      description: 'Vidsure MCP — Video Production Workflow',
      messages: [
        {
          role: 'assistant' as const,
          content: {
            type: 'text' as const,
            text: `You are connected to the Vidsure MCP server — a video production pipeline that handles state management and deterministic production operations.

## How It Works

You (the LLM) handle creative work. The MCP server enforces the workflow and executes production tasks.

The pipeline has stages that must be completed in order. For each stage, you do the creative work and submit the output. The server validates it's the right stage, saves it, and advances the pointer.

## Available Tools

### Workflow
- **submit_stage_output(session_id, stage, payload)** — Submit your work for the current stage. Server validates stage order and saves it.
- **get_stage_output(session_id, stage)** — Retrieve a previous stage's saved output (for context).
- **repeat_from(session_id, stage, reason)** — Go back to a stage and redo from there. Resets all subsequent stages.
- **get_session_status(session_id)** — Check where you are — all stages and their statuses.

### Session Management
- **create_session(channel_slug, topic, mode)** — Start a new production session.
- **get_session(session_id)** — Get session details.
- **list_sessions(channel_slug?, status?)** — List sessions with optional filters.
- **archive_session(session_id)** — Archive a completed session.

### Channel
- **get_channel_config(channel_slug)** — Get channel persona, voice config, and style.
- **list_channels()** — List all available channels.

## Pipeline Stages (FULL_AI mode)

1. **IDEATION** — Generate video topic ideas based on channel persona and trends
2. **RESEARCH** — Deep research on the chosen topic, gather sources and evidence
3. **DEBATE** — Challenge the research from multiple angles, strengthen arguments
4. **SCRIPT** — Write the full video script with narration
5. **RED_TEAM** — Adversarial review of the script for factual accuracy and engagement
6. **VOICEOVER** — (Server-driven) Generate audio from the approved script
7. **TRANSCRIPTION** — (Server-driven) Word-level transcript from the audio
8. **CHOREOGRAPHY** — Visual choreography — map components to the transcript timeline
9. **BROLL** — Source and assign b-roll footage to visual cues
10. **RENDER** — (Server-driven) Produce the final video

## How to Begin

1. Ask the user what channel they want to create content for (use \`list_channels()\` to show options)
2. Ask the user for a topic or offer to ideate
3. Call \`create_session(channel_slug, topic, mode)\` with mode "FULL_AI"
4. Begin working through stages — submit each stage's output with \`submit_stage_output\`
5. Use \`get_channel_config\` to understand the channel's persona and style

The server will reject any out-of-order submissions. If you need to redo a stage, use \`repeat_from\`.`,
          },
        },
      ],
    }),
  )
}

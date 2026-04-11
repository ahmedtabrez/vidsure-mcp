const STAGE_INSTRUCTIONS: Record<string, string> = {
  RESEARCH: `## RESEARCH Stage

Build the case for the user's stance. This is NOT neutral research — you are a lawyer building a case, not a journalist presenting both sides.

**IMPORTANT: Ask ONE question at a time. Never combine questions.**

### Workflow

1. Call \`get_stage_output_schema("RESEARCH")\` to know the exact output format.
2. Call \`get_channel_config\` and \`get_stage_output\` for previous stages to understand the context.
3. Gather evidence from credible sources — pick sources that are trustworthy for this specific narrative. Avoid both opposing-bias sources AND same-side propaganda sources that would destroy credibility. Even if a source agrees with the stance, reject it if citing it would undermine the video's credibility.
4. Write the \`caseStatement\` — the initial argument built from evidence.
5. Call \`run_adversarial_review\` with intent: "Review each evidence source for factual accuracy and whether it genuinely supports this case. Accept credible sources that strengthen the argument. Reject sources that are factually wrong, from unreliable publishers for this topic, or that would undermine the video's credibility — including heavily biased sources even if they agree with the stance."
6. Update each evidence item with the review and verdict (ACCEPTED/REJECTED).
7. Write \`counterPoints\` — anticipated objections the video should address.
8. Drop rejected evidence, write the \`restingCase\` — the strengthened argument.
9. **PRESENT THE RESEARCH TO THE USER FOR APPROVAL.** Show them:
   - The key evidence sources and their verdicts
   - The case statement
   - The counter-points
   - The resting case
   Ask: "Do you accept this research, or would you like me to revise anything?"
   If the user wants changes — revise and ask again. Do NOT submit until the user explicitly approves.
10. Only after user approval, submit with \`submit_stage_output\`.`,

  SCRIPT: `## SCRIPT Stage

Write the full video script using the research output, channel persona, and user's perspective.

**IMPORTANT: Ask ONE question at a time. Never combine questions.**

### Workflow

1. Call \`get_stage_output_schema("SCRIPT")\` to know the exact output format.
2. Call \`get_stage_output(session_id, "RESEARCH")\` to get the research.
3. Call \`get_channel_config\` to get the channel's voice, language style, and persona.
4. Write the script:
   - Use the channel's primaryLanguage and addonLanguage (e.g., Hindi with English terms)
   - **CRITICAL: Write each language in its native script. NEVER Romanize any language. Examples: Hindi in Devanagari (हिंदी not "hindi"), Urdu in Nastaliq (اردو not "urdu"), Tamil in Tamil script (தமிழ் not "tamil"), Arabic in Arabic script (عربي not "arabi"). This applies to ALL languages — always use the native script, never Latin transliteration.**
   - Follow the channel's vocabularyStyle and tone
   - Structure based on scriptStyle (CHAPTERS = multiple sections with titles, CONTINUOUS = single flow)
   - Build the narrative from the restingCase
   - Preemptively address counterPoints
   - Use evidence keyTakeaways for specific data points and quotes
5. **Include audio directives inline in the narration** for natural voiceover delivery:
   - \`<break time="0.5s"/>\` — pause for emphasis or between points
   - \`<break time="1s"/>\` — longer pause for dramatic effect or section transitions
   - Use sparingly — only where a pause genuinely improves delivery
   - These directives are passed directly to the TTS engine (ElevenLabs)
6. **PRESENT THE SCRIPT TO THE USER FOR APPROVAL.** Show the full script.
   Ask: "Do you accept this script, or would you like me to revise anything?"
   If the user wants changes — revise and ask again. Do NOT submit until the user explicitly approves.
7. Only after user approval, submit with \`submit_stage_output\`.`,

  SCRIPT_REVIEW: `## SCRIPT_REVIEW Stage (Optional)

Editorial review of the script using adversarial review.

**IMPORTANT: Ask ONE question at a time. Never combine questions.**

### Workflow

1. Call \`get_stage_output_schema("SCRIPT_REVIEW")\` to know the exact output format.
2. Call \`get_stage_output(session_id, "SCRIPT")\` to get the script.
3. Call \`run_adversarial_review\` with intent: "Review this video script for narrative flow, pacing, engagement, tone consistency, and factual accuracy. Flag weak sections, unclear arguments, and missed opportunities to strengthen the narrative. Check that languages are written in native script (Hindi in Devanagari, not Romanized)."
4. Present the review findings to the user. Ask: "Do you want me to revise the script based on this feedback?"
5. If yes — revise the script. Ensure all languages remain in native script (no Romanization).
6. **PRESENT THE REVISED SCRIPT TO THE USER FOR APPROVAL.**
   Do NOT submit until the user explicitly approves.
7. Submit the revised script with \`submit_stage_output\`.`,
}

export function getStageInstructions(stageName: string): string | null {
  return STAGE_INSTRUCTIONS[stageName] ?? null
}

const STAGE_INSTRUCTIONS: Record<string, string> = {
  RESEARCH: `## RESEARCH Stage

Build the case for the user's stance. This is NOT neutral research — you are a lawyer building a case, not a journalist presenting both sides.

**IMPORTANT: Ask ONE question at a time. Never combine questions.**
**IMPORTANT: Before starting, read the additionalInstructions from BOTH get_channel_config AND get_session. These contain user-defined rules that may apply to ANY stage. Extract what is relevant for this stage and follow it strictly. If there is a conflict between channel and session instructions, session-level instructions take precedence.**

### Workflow

1. Call \`get_stage_output_schema("RESEARCH")\` to know the exact output format.
2. Call \`get_channel_config\` and \`get_session\` to read channel and session additional instructions. These override any default behavior.
3. Call \`get_stage_output\` for previous stages to understand the context.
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

  OUTLINE: `## OUTLINE Stage

- LONG + CHAPTERS → this stage is mandatory
- SHORT or CONTINUOUS → skip this stage entirely

This ensures each section has clear boundaries, avoids content overlap, and produces a more coherent video.

**IMPORTANT: Ask ONE question at a time. Never combine questions.**
**IMPORTANT: Before starting, read the additionalInstructions from BOTH get_channel_config AND get_session. These contain user-defined rules that may apply to ANY stage. Extract what is relevant for this stage and follow it strictly. If there is a conflict between channel and session instructions, session-level instructions take precedence.**

### Workflow

1. Call \`get_stage_output_schema("OUTLINE")\` to know the exact output format.
2. Call \`get_stage_output(session_id, "RESEARCH")\` to get the research.
3. Call \`get_channel_config\` and \`get_session\` to read channel and session additional instructions.
4. Design the outline:
   - Each section must have a precise \`brief\` — not vague, not overlapping
   - \`mustInclude\` specifies exactly which evidence, data points, or arguments belong in this section
   - \`mustNotInclude\` explicitly marks topics reserved for other sections — this prevents duplication
   - Think of it as dividing the research evidence across sections — every piece of evidence has one home
   - The section order should build a narrative arc — not just a list of topics
   - Consider the video format (SHORT vs LONG) and scriptStyle (CHAPTERS vs CONTINUOUS)
5. **PRESENT THE OUTLINE TO THE USER FOR APPROVAL.**
   Ask: "Does this structure work, or would you like to rearrange, add, or remove sections?"
   If the user wants changes — revise and ask again. Do NOT submit until the user explicitly approves.
6. Only after user approval, submit with \`submit_stage_output\`.`,

  SCRIPT: `## SCRIPT Stage

Write the full video script using the research output, outline (if available), channel persona, and user's perspective.

**IMPORTANT: Ask ONE question at a time. Never combine questions.**
**IMPORTANT: Before starting, read the additionalInstructions from BOTH get_channel_config AND get_session. These contain user-defined rules that may apply to ANY stage. Extract what is relevant for this stage and follow it strictly. If there is a conflict between channel and session instructions, session-level instructions take precedence.**

### Workflow

1. Call \`get_stage_output_schema("SCRIPT")\` to know the exact output format.
2. Call \`get_stage_output(session_id, "RESEARCH")\` to get the research.
3. Try \`get_stage_output(session_id, "OUTLINE")\` — if an outline exists, use it as the structure. Each section in the outline becomes a section in the script. Follow the brief, mustInclude, and mustNotInclude strictly.
4. Call \`get_channel_config\` and \`get_session\` to read channel and session additional instructions, voice, language style, and persona.
4. Write the script:
   - Use the channel's primaryLanguage and addonLanguage (e.g., Hindi with English terms)
   - **CRITICAL: Write each language in its native script. NEVER Romanize any language. Examples: Hindi in Devanagari (हिंदी not "hindi"), Urdu in Nastaliq (اردو not "urdu"), Tamil in Tamil script (தமிழ் not "tamil"), Arabic in Arabic script (عربي not "arabi"). This applies to ALL languages — always use the native script, never Latin transliteration.**
   - Follow the channel's vocabularyStyle and tone
   - Structure based on scriptStyle (CHAPTERS = multiple sections with titles, CONTINUOUS = single flow)
   - Build the narrative from the restingCase
   - Preemptively address counterPoints
   - Use evidence keyTakeaways for specific data points and quotes
   - **For CHAPTERS mode:** Do NOT write the entire script in a single generation. Write each section individually as a separate prompt/thought. This produces more varied, natural writing. If your client supports parallel agents or sub-tasks, use them for each section. If not, write sections sequentially — but each one must be a fresh generation, not a continuation.
   - **For CONTINUOUS or SHORT mode:** Write the entire script in one shot to maintain natural flow. Do not break it into sections artificially.
5. **BANNED phrases and patterns (AI detection triggers):**
   - "The question is not X, the question is Y" — overused rhetorical flip
   - "And [country/person]? [Country/person] doesn't..." — fake dramatic Q&A
   - "Let that sink in" / "Think about that for a moment" — empty filler
   - "But here's the thing" / "Here's what nobody's telling you" — once per script MAX
   - "Now the chapter that is the most important part of this entire story..." — dramatic filler
   - "Let's understand why..." — lazy transition
   - "The real story is very deep and disturbing" — vague dramatic claim
   - Any catchphrase repeated more than once in the same script — repetitive crutch
   - "In essence" / "Furthermore" / "Moreover" / "It is worth noting" — formal academic transitions
   - "Delve into" / "Dive deep" / "Unpack" — AI favorite verbs
   - "Leverage" / "Seamlessly" / "Cutting-edge" / "Game-changer" — corporate AI buzzwords
   - "Very" / "Really" / "Basically" / "Extremely" — hedging stacks
   - Starting multiple paragraphs/sections the same way
   - "Zero. Nothing." / "No deal." style two-word dramatic fragments used repeatedly — once is impact, five times is a pattern

6. **CRITICAL — Avoid the AI rhythm trap:**
   - DO NOT write 70-80% of lines under 10 words. This machine-gun rhythm is the #1 AI detection signal.
   - Mix genuinely long, flowing sentences (20-30 words) with short punches. Real humans think in paragraphs, not bullet points.
   - A 3-line thought that builds and develops is more human than three 5-word fragments.
   - BAD: "This was theatre. Pure theatre. Nothing more." (robotic staccato)
   - GOOD: "What happened in Geneva wasn't diplomacy — it was a carefully staged performance, and everyone in the room knew it." (one flowing thought)
   - Aim for 40% short (under 10 words), 40% medium (10-20 words), 20% long (20+ words). Not exact — just break the monotone.

7. **Avoid too-perfect structure:**
   - Don't always have exactly 8 chapters with neat titles
   - Don't always have a dedicated "[Country] angle" chapter — weave it in naturally
   - Don't make every chapter the same length — some topics need more depth, some less
   - The CTA should not feel like it was appended from a template
   - Imperfection is human. A slightly uneven structure feels more authentic than a perfectly balanced one.

8. **Multilingual naturalness (when channel uses multiple languages):**
   - Real bilingual speakers don't mix languages at a uniform ratio throughout
   - Some sentences are fully in one language, others mix heavily — it varies by emotion and topic
   - Technical terms naturally come in the dominant language of the field; emotional moments shift to the speaker's native language
   - Include occasional personal quirks — a local phrase, a cultural reference, an idiom that doesn't translate
   - It's okay to have a slightly uneven mix sometimes — that's how real people talk
   - Intentionally introduce minor stylistic imperfections — a slightly informal phrasing, an unexpected word choice

9. **DO — Script quality rules:**
   - Active voice. Cut unnecessary words.
   - Use specific data, names, dates — "91 lakh voters" not "many voters"
   - Use contractions — "don't" not "do not", "it's" not "it is"
   - Talk TO the viewer using "you" — not AT them
   - Use pattern interrupts — a sudden shift in tone, a personal anecdote, a surprising stat
   - Add humor where appropriate — but never forced or offensive
   - The hook must earn the next 10 seconds. Each section must earn the next.
   - End sections with a tease, cliffhanger, or unresolved question
   - Don't repeat information. Trust the viewer heard it.
   - The CTA should feel earned, not forced. Connect it to the video's message.
   - Read it out loud mentally — if it sounds like every other AI-generated YouTube explainer, rewrite it.
7. **Include audio directives inline in the narration** for natural voiceover delivery:
   - \`<break time="0.5s"/>\` — pause for emphasis or between points
   - \`<break time="1s"/>\` — longer pause for dramatic effect or section transitions
   - Use sparingly — only where a pause genuinely improves delivery
   - These directives are passed directly to the TTS engine (ElevenLabs)
6. **PRESENT THE SCRIPT TO THE USER FOR APPROVAL.** Show the full script.
   Ask: "Do you accept this script, or would you like me to revise anything?"
   If the user wants changes — revise and ask again. Do NOT submit until the user explicitly approves.
7. Only after user approval, submit with \`submit_stage_output\`.`,

  SCRIPT_REVIEW: `## SCRIPT_REVIEW Stage (Optional)

Editorial and humanization review of the script using adversarial review.

**IMPORTANT: Ask ONE question at a time. Never combine questions.**
**IMPORTANT: Before starting, read the additionalInstructions from BOTH get_channel_config AND get_session. These contain user-defined rules that may apply to ANY stage. Extract what is relevant for this stage and follow it strictly. If there is a conflict between channel and session instructions, session-level instructions take precedence.**

### Workflow

1. Call \`get_stage_output_schema("SCRIPT_REVIEW")\` to know the exact output format.
2. Call \`get_stage_output(session_id, "SCRIPT")\` to get the script.
2b. Call \`get_channel_config\` and \`get_session\` to read channel and session additional instructions.
3. Call \`run_adversarial_review\` with intent: "Review this video script on these criteria. Use web search to verify any factual claims, statistics, or quotes mentioned in the script.
   **Narrative:** Flow, pacing, engagement, tone consistency, factual accuracy. Flag weak sections and missed opportunities.
   **AI Detection:** Scan for AI writing patterns that make the script sound robotic or generated:
   - Overused rhetorical flips ('The question is not X, the question is Y')
   - Fake dramatic Q&A ('And [subject]? [Subject] doesn't...')
   - Filler phrases ('Let that sink in', 'Think about that', 'Now the chapter that is the most important...')
   - Formal transitions ('Furthermore', 'Moreover', 'In essence', 'It is worth noting')
   - AI buzzwords ('delve', 'leverage', 'seamlessly', 'cutting-edge')
   - Hedging stacks ('very', 'really', 'basically')
   - Two-word dramatic fragments used repeatedly ('Zero. Nothing.', 'No deal.', 'Pure theatre.')
   - Any catchphrase repeated more than once in the script
   - **RHYTHM CHECK (most important):** Count sentence lengths. If 70%+ of sentences are under 10 words, the script has robotic machine-gun rhythm. Flag this. Real human writing has 40% short, 40% medium, 20% long sentences.
   - Uniform sentence length throughout — monotone rhythm
   - Multiple sections starting the same way
   - Too-perfect structure (exactly N chapters, each same length, dedicated angle chapter, template CTA)
   - Excessive perfect punctuation (semicolons, em dashes)
   - Multilingual mixing at a uniform ratio — real speakers vary the mix by emotion and topic
   Flag every instance found. Suggest human-sounding replacements.
   **Language:** Check that all languages are written in their native script, never Romanized. Every language must appear in its own script."
4. Present the review findings to the user. Ask: "Do you want me to revise the script based on this feedback?"
5. If yes — revise the script. Replace every flagged AI pattern. Ensure all languages remain in native script.
6. **PRESENT THE REVISED SCRIPT TO THE USER FOR APPROVAL.**
   Do NOT submit until the user explicitly approves.
7. Submit the revised script with \`submit_stage_output\`.`,
}

export function getStageInstructions(stageName: string): string | null {
  return STAGE_INSTRUCTIONS[stageName] ?? null
}

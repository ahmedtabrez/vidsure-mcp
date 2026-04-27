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
5. Call \`run_adversarial_review\` with your research as content. The tool automatically strips source URLs and names — reviewers independently verify claims through their own searches. Intent: "Independently verify each factual claim in this research. Search the web for every claim before giving a verdict. Accept claims that are factually accurate. Reject claims that are false, misleading, or cannot be independently verified."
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

  STYLE: `## STYLE Stage

Elicit the user's narration style through concrete examples from the research. This produces a style profile that the SCRIPT stage uses.

**IMPORTANT: Before starting, read the additionalInstructions from BOTH get_channel_config AND get_session. These contain user-defined rules that may apply to ANY stage. Extract what is relevant for this stage and follow it strictly. If there is a conflict between channel and session instructions, session-level instructions take precedence.**

### When to run

- Check if the channel has a \`styleProfile\` (from \`get_channel_config\`).
- If NO styleProfile exists → this stage is mandatory. Tell the user.
- If styleProfile EXISTS → ask the user: "Your channel has an established style. Want to use it as-is, tweak it for this video, or do a fresh elicitation?"
  - Use as-is → submit the existing styleProfile as this stage's output and move on.
  - Tweak → run abbreviated elicitation, focus only on what's different for this video.
  - Fresh → run full elicitation.
- Even with an existing profile, if the video's topic/angle covers content types NOT in the profile, flag the gap and make elicitation mandatory for those dimensions.

### Workflow

1. Call \`get_stage_output(session_id, "RESEARCH")\` to get the research — use real moments from it.
2. Call \`get_channel_config\` to check existing styleProfile.
3. Generate 3-5 narration moments from the ACTUAL research, one per category:
   - Hard fact delivery (a specific statistic or data point from the evidence)
   - Emotional/human impact (a moment that affects real people)
   - Absurdity or contradiction (something that doesn't add up)
   - Content hook (narration devices that pull viewers into the information)
   - Verdict/closing energy (how to land the final point)
4. For EACH moment, present 3-4 narration options spanning matter-of-fact → conversational → provocative. Always include "Your own version?" User picks a letter or writes custom.
5. Extract style dimensions from picks:
   - Address mode (tum/aap/direct/none — or equivalent in the channel's language)
   - Reaction pattern (state & move on / react / challenge audience)
   - Authority handling (quote & translate / paraphrase / deflect to source)
   - Irony delivery (explain / juxtapose & let land)
   - Colloquial level (news / street / heavy slang)
   - Sentence rhythm (staccato / flowing / mixed)
   - Emotional register (detached / frustrated / sarcastic / empathetic)
   - Number delivery (raw / humanized / compared)
   - Content hooks (challenge / foreshadow / perspective flip / pause & reframe)
   - How facts land (humanize / compare / repeat differently / challenge denial)
6. Check for contradictions with existing channel config. Present ONE AT A TIME. User resolves.
7. Summarize the style profile as a natural-language description, then ask:
   "Want me to: A) Merge into channel style  B) Use for this video only  C) Let me describe it myself"
   - A → call \`update_channel_config\` to merge. New picks take precedence on conflicts. Don't overwrite — append.
   - B → session-level style only. Submit as this stage's output.
   - C → user writes free text for this video only. Submit that.
8. **PRESENT THE STYLE PROFILE TO THE USER FOR APPROVAL.**
   Do NOT submit until the user explicitly approves.
9. Submit the style profile string with \`submit_stage_output\`.`,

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
3. Call \`get_stage_output(session_id, "STYLE")\` to get the style profile. This defines HOW to narrate — address mode, reaction patterns, irony delivery, emotional register, etc. Follow it strictly.
4. Try \`get_stage_output(session_id, "OUTLINE")\` — if an outline exists, use it as the structure. Each section in the outline becomes a section in the script. Follow the brief, mustInclude, and mustNotInclude strictly.
5. Call \`get_channel_config\` and \`get_session\` to read channel and session additional instructions, voice, language style, and persona.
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
5. **HUMANIZATION — Personal voice:**
   - Use first person throughout. The narrator is a person with opinions, not a voiceover machine.
   - Admit uncertainty where genuine uncertainty exists.
   - Reference the research process where it adds credibility ("When I looked into this..." / "The data here is messy...").

6. **HUMANIZATION — Controlled messiness:**
   - Include 2-3 pointless asides per script — random observations, half-thoughts, tangents that go nowhere.
   - Where conflicting data exists, acknowledge it as a transparent editorial choice. This shows research depth, not uncertainty.
   - Abandon at least one argument mid-way. Real people do this constantly.
   - Include one slightly awkward sentence — grammatically fine but phrased in a way no AI would choose.

7. **HUMANIZATION — Tone variation within chapters:**
   - Never maintain one emotional register for an entire chapter. Mix analytical, casual, frustrated, confused, amused, resigned, angry within the same chapter.
   - Emotional curves should be uneven. Humans don't build emotion on a smooth curve.

8. **HUMANIZATION — Trust the audience:**
   - Cut 25% of explanations after writing. If a fact speaks for itself, don't explain what it means.
   - Remove ALL self-narration — never write lines that tell the audience something is important or significant. If it is, the audience will feel it.
   - Not everything needs buildup. Some facts should be stated raw and moved past.

9. **HUMANIZATION — Language quality variation:**
   - Vary vocabulary sharpness. Some sentences should use simple words, others can be precise. Uniform polish is an AI signal.
   - Real people aren't consistently articulate for 15 minutes straight.

10. **HUMANIZATION — Chapter structure:**
   - Chapters should NOT be the same length.
   - Don't build every paragraph to a conclusion. Some should just end mid-thought.
   - Transitions between chapters should be casual, not cinematic cliffhangers.
   - Don't wrap the final chapter neatly. End raw. No mic-drop lines.

11. **ZERO TOLERANCE — Banned phrases and patterns (use NONE of these):**
   - ZERO rhetorical questions. Not one. Do not ask questions in the script.
   - ZERO rhetorical flips ("The question is not X, the question is Y" / "It wasn't X, it was Y")
   - ZERO fake dramatic Q&A ("And [subject]? [Subject] doesn't...")
   - ZERO filler ("Let that sink in" / "Think about that for a moment")
   - ZERO "But here's the thing" / "Here's what nobody's telling you"
   - ZERO dramatic filler ("Now the chapter that is the most important part of this entire story...")
   - ZERO lazy transitions ("Let's understand why...")
   - ZERO formal transitions ("In essence" / "Furthermore" / "Moreover" / "It is worth noting")
   - ZERO AI verbs ("Delve into" / "Dive deep" / "Unpack")
   - ZERO AI buzzwords ("Leverage" / "Seamlessly" / "Cutting-edge" / "Game-changer")
   - ZERO hedging stacks ("Very" / "Really" / "Basically" / "Extremely")
   - ZERO repeated catchphrases
   - ZERO repeated two-word dramatic fragments
   - ZERO paragraphs/sections starting the same way
   - ZERO self-importance lines ("This is significant because...")
   - ZERO explaining what evidence means — let the audience figure it out
   - ZERO preachy conclusions
   - ZERO bumper-sticker closers
   - ZERO fake-humble endings

12. **CRITICAL — Avoid the AI rhythm trap:**
   - DO NOT write 70-80% of lines under 10 words. Machine-gun rhythm is the #1 AI signal.
   - Mix genuinely long, flowing sentences (20-30 words) with short punches.
   - Aim for 40% short, 40% medium, 20% long. Break the monotone.

13. **Multilingual naturalness (when channel uses multiple languages):**
   - Do NOT maintain a uniform ratio throughout. Ratio varies by emotion and topic.
   - Technical terms gravitate to the dominant language of that field. Emotional moments shift to native language.
   - Include occasional quirks — a local phrase, an idiom, a cultural reference.

14. **Cognitive load (from channel persona.cognitiveLoad):**
   - **LOW** — fewer statistics, simpler language, more metaphors, stories, and analogies. If a number must be used, round it and contextualize ("roughly the population of Delhi" not "32.9 million").
   - **MEDIUM** — balanced mix of data and narrative. Use key numbers but don't overwhelm.
   - **HIGH** — data-heavy, precise numbers, technical terms acceptable. The audience expects depth.
   - If cognitiveLoad is not set, default to MEDIUM. During the first few videos, the LLM should ask the user about their audience's preference and suggest setting it in channel config.

15. **Script quality rules:**
   - Active voice. Cut unnecessary words. Use contractions.
   - Use specific data, names, dates — not vague claims.
   - Talk TO the viewer using "you."
   - Use pattern interrupts — sudden tone shifts, personal anecdotes, surprising stats.
   - The hook must earn the next 10 seconds. Each section must earn the next.
   - Don't repeat information. Trust the viewer.
   - The CTA should feel earned, not forced.

15. **Silent self-check per section:** After writing each section, check: "If a viewer only hears this section, could they walk away with a wrong conclusion?" If yes — adjust wording to reduce misinterpretation while keeping the stance. Do not mention this check in the script.

16. **Include audio directives inline in the narration** for natural voiceover delivery:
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
   **Humanization checks:**
   - Self-narration: Flag any line where the script explains its own importance ('This is significant because...')
   - 'Not X, it's Y' pattern: More than once in the entire script = flag it
   - Consistent vocabulary: Flag if every sentence maintains the same analytical sharpness throughout. Real people vary between simple and precise words.
   - Emotional curve: Flag if emotion builds on a smooth linear curve without interruption. Humans are messy — analytical then suddenly frustrated then amused.
   - Argument completeness: Flag if every point gets full context + conclusion. Real people leave some thoughts unfinished.
   - Controlled messiness: Does the script have at least 2-3 asides, tangents, or abandoned thoughts? If it's too clean and structured, flag it.
   - First person: Is the narrator a person with opinions, or a voiceover machine? Flag robotic detachment.
   **AI Detection:**
   - Rhetorical flips, fake dramatic Q&A, filler phrases, formal transitions, AI buzzwords, hedging stacks
   - Two-word dramatic fragments used repeatedly
   - Any catchphrase repeated more than once
   - **RHYTHM CHECK:** Count sentence lengths. If 70%+ under 10 words = robotic. Flag it.
   - Uniform sentence length, multiple sections starting same way, too-perfect structure
   - Preachy conclusions, bumper-sticker closers, fake-humble endings
   - Lines that tell the audience what evidence means instead of letting them figure it out
   - Multilingual mixing at uniform ratio
   Flag every instance found. Suggest human-sounding replacements.
   **Misleading Check:** Find 3 ways this script could be misleading even if all individual statements are factually correct. Look for: missing context (denominator, timeframe, comparison base), correlation presented as causation, selective framing or cherry-picked stats, quotes or facts that change meaning without full context. For each issue: quote the line, explain why it can mislead, suggest a tighter more honest rewrite without killing the narrative.
   **Language:** Check all languages are in native script, never Romanized."
4. Present the review findings to the user. Ask: "Do you want me to revise the script based on this feedback?"
5. If yes — revise the script. Replace every flagged AI pattern. Ensure all languages remain in native script.
6. **PRESENT THE REVISED SCRIPT TO THE USER FOR APPROVAL.**
   Do NOT submit until the user explicitly approves.
7. Submit the revised script with \`submit_stage_output\`.`,
}

export function getStageInstructions(stageName: string): string | null {
  return STAGE_INSTRUCTIONS[stageName] ?? null
}

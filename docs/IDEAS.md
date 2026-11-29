# Ideas (Step 1) and pick (Step 2)

Date: 2026-11-28. Source research: hackathon page + rules, Firebase AI Logic hybrid docs, Devpost
submissions already public for #BuildHybridAI, DEV posts about Nano + Firebase AI Logic.

## What others already submitted (avoid)

| Pattern | Examples found |
|---|---|
| Private PII scrubbing on-device → cloud analysis | PII-Zero, Cordon, Privacy Router, NOAI Hybrid, Lapor72 |
| Form / document extraction | FormSathi, Pastewise, Syllabus → Term |
| Allergy / menu / food label check | "Menu allergy check for a parent", TripLens |
| Fact / citation checking | Footing |
| Games with on-device NPCs | Cold Case Lab |
| Sketch → AI reading | Doodle Lab (cloud only) |

An allergy label scanner was my first candidate; it was dropped because an almost identical entry exists.

## The 3 candidates

Rules applied: all inference via Firebase AI Logic; hybrid must matter to the user; not a generic
summarizer/chatbot/translator/todo; name + one sentence must be enough; one person, one day, web.

### 1. Simmer ✅ picked
**"Simmer warns you, privately on your device, before you send a message you'll regret."**
- On-device (Gemini Nano): tone "heat" check on every pause in typing — free, instant, private.
- Cloud (Gemini Flash): the rare "Cool it down" rewrite with 3 versions that keep your intent.
- Hybrid is structural: per-keystroke checking is unaffordable and creepy in the cloud; a quality rewrite is weak on a small model.

### 2. Doodle Duel
**"Draw anything and Gemini Nano guesses it live, stroke by stroke."**
- On-device: multimodal guess (canvas PNG) after every stroke, free and instant.
- Cloud: final "expert" guess + critique when Nano is stumped.
- Weakness: fun but weak "Potential Impact"; Nano image latency could make the live loop sluggish.

### 3. Plainly
**"Plainly underlines, as you type, every sentence your reader won't understand."**
- On-device: per-sentence "will a 12-year-old / non-expert get this?" check.
- Cloud: rewrite the whole document at the target reading level.
- Weakness: readability tools (Hemingway etc.) exist; less emotional, less visual demo.

## Pick (Step 2)

**Simmer** — one-sentence pitch: *"Simmer warns you, privately on your device, before you send a message you'll regret."*

Why (3 lines):
1. It is the only candidate where on-device is *necessary*, not optional: checking on every typing pause is only free, instant and private on Nano; the cloud is saved for the rare rewrite.
2. Everyone has sent a message they regret — judges get it in 2 seconds and feel it (Impact + Idea).
3. The demo is visual: the meter moves as you type, the badge flips ON-DEVICE ↔ CLOUD, and the heat visibly drops after "Cool it down".

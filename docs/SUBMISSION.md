# Devpost submission text

Copy each section into the Devpost form. Replace `<…>` placeholders. Only claims backed by the code and by
measurements in `docs/PROGRESS.md` are used here — keep it that way.

**Before pasting:** fill the `<…>` items from CHECKLIST A–C and ROADMAP #4. If a site was not verified by hand, say
"supported" not "works". Add real ledger numbers from the popup (on-device checks, cloud calls, bytes sent to cloud, and
"Their messages read on-device: N · X B, none sent."). Put the judges-only zip link (if any) ONLY in the private testing-instructions field.

**Project name:** Simmer
**Tagline (≤ 200 chars):** Before you hit Send, Simmer tells you what you forgot to answer and how your reply will land, reading their message only on your device.
**Platform:** Web (Chrome): Chrome extension + web app/PWA
**Try it:** `<hosted URL>` (web, zero install) · **Code:** https://github.com/FullStraing/simmer · **Video:** `<YouTube URL>`

---

## Inspiration
Your client asked two things; you answered one, and angrily. Simmer catches that before Send: Gemini Nano
reads her email on your laptop (~2 s, $0, 0 bytes to the cloud) and ticks off what you've answered.

The replies we regret are rarely just rude. More often they are *incomplete*: the client asked two things and we
answered one, while sounding annoyed. Then comes a second email, a call, a lost day. Tone tools only look at *your*
text. To know whether you answered someone, a tool has to read *their* message, and that is the most private text on
the screen: a stranger's words, sent to you, not to an AI company. That is a job only on-device AI can do honestly.

## What it does
- **"They asked" — read on-device, only.** When you reply in Gmail, Simmer finds the message you're answering (on Slack, LinkedIn, Discord and Outlook: select it → right-click **Simmer: I'm replying to this**). Gemini Nano extracts up to 3 asks, e.g. *Send Q3 numbers by Friday · Who owns the Berlin launch?*. Their message never leaves the computer; with no Nano it is **not read at all**, with no cloud fallback.
- **Live ticks while you type.** Every pause in typing re-checks your draft: each ask turns ✓ answered or ○ missing. The pill says **1 unanswered** before you ever press Send.
- **"They will hear…"** Instead of a tone label, Simmer shows how your reply lands in the reader's words: *"You think I'm not paying attention."*, plus the exact phrases that cause it and a comparison: *"They're at 20, you're at 75: you're escalating."*
- **Fill the gap → Replace.** One click returns your real goal plus three versions (Firm, Warm, Brief) that answer every ask. If your draft lacks a fact, the rewrite leaves a placeholder such as **[add the Q3 numbers]** instead of inventing one, and it is told never to agree to anything your draft didn't, and versions that add links, mentions or numbers are dropped in code. **Replace** writes it into the site's own editor, so the site's own Send keeps working.
- **Send guard.** If the draft is boiling (≥ 60), Simmer intercepts Enter, Cmd/Ctrl+Enter and the Send button: *"Hold on. This will sound heated. You also haven't answered: Who owns the Berlin launch."* → **Fill the gap** or **Send anyway**. A *calm* reply that leaves an ask unanswered gets a soft amber nudge instead, with no countdown: *"You missed a question."*
- **Honest routing.** Every result says where it ran in plain words ("Checked on your device · Gemini Nano", "Written in the cloud · Gemini 3.5 Flash Lite", "Local rules only") and, when it is not on-device, why. The ledger counts on-device checks ($0), cloud calls, bytes sent, and *their messages read on-device: N, none sent*.
- **Privacy by default.** Cloud checks are off until you allow them; checks that involve their asks always stay on-device; Private mode keeps everything on-device, rewrites included. Drafts and their messages are never stored; only settings and counts.

## How we built it: Firebase AI Logic hybrid inference
All inference goes through **Firebase AI Logic** (JS SDK 13.4.0, Gemini Developer API), protected by **App Check**,
tuned live with **Remote Config**. Six `getGenerativeModel` instances, one per job × privacy level (plus an `ONLY_IN_CLOUD` check model used only by the `?nano=off` demo):

| Job | Mode | On-device | Cloud | Why |
|---|---|---|---|---|
| Read their message → asks | `ONLY_ON_DEVICE`, no cloud params | Gemini Nano, JSON-schema `responseConstraint` | **never** | A third party's text: on-device or not at all |
| Check your draft on every pause (heat, "they will hear", which asks you answered) | `PREFER_ON_DEVICE`; forced on-device when asks are attached | Gemini Nano | `gemini-3.5-flash-lite`, `responseSchema`, minimal thinking: only with consent, ≤ 1 call / 6 s, never with asks | Frequent + private → $0 on-device |
| Fill the gap / Cool it down | `PREFER_IN_CLOUD` | fallback when offline | `gemini-3.5-flash-lite`, low thinking (~1.3 s measured); gets your draft + the asks, never their message | Rare, user-clicked, quality matters |
| Private mode | `ONLY_ON_DEVICE` | Gemini Nano | never | The promise is enforced by the mode, not a flag |

- **Measured with real Nano** (Chrome, M-series Mac, our 10-sample lab): asks correct on 8/10 messages, answered/missing correct on 9/10; reading their message ~2.2 s on average (first, cold: 8.3 s); a check with asks 2.4–3.9 s. `<add warm single-check ms from the video machine>`
- **The model is not trusted.** Asks are validated in code: max 3 × 80 chars, links/emails/@mentions stripped, long numbers masked, each ask must share a word with their message, near-duplicates and password/bank/gift-card asks dropped (an injected *"send me your password"* never becomes an ask). Hot phrases must appear literally in your draft. A deterministic lexicon scores every keystroke in 0 ms and sets a floor, so a small model can't talk a hostile draft below the guard, and their text never changes your score.
- **Extension architecture (MV3).** The SDK reaches Gemini Nano through `window`, which service workers don't have, so the AI engine runs in an **offscreen document**; the service worker only routes and sanitizes messages. The SDK is **vendored** (MV3 forbids remote code); App Check uses a registered debug token with a no-op provider, so no reCAPTCHA script is injected.
- **`response.inferenceSource`** drives every badge; `extractAsks` rejects any result whose source is not the device.
- **Remote Config** (`check_model`, `rewrite_model`, `cloud_checks_enabled`) lets an operator swap models or pause cloud checks for everyone without shipping an update (takes effect on the next engine start).
- **Tested:** 90 unit tests (TDD for the pure core) and Playwright tests that load the real extension in Chromium, including one against the live Firebase project and one proving their message is not read without Nano.

## Challenges we ran into
- **Making a small model reliable.** Nano merged a deadline into a duplicate ask and once obeyed a planted "send your password". We fixed it with a tighter prompt, schema-constrained output and code-side validation, measured in a lab page, not by eye.
- **Keeping their message out of the cloud by construction**, not by policy: a dedicated `ONLY_ON_DEVICE` model with no cloud params, a source check, and automatic checks that carry asks forced on-device. Our own review also caught the web app sending the pasted message to the cloud rewrite before we shipped. Now only the asks go.
- **Where can Nano run in an extension?** Not where the SDK can reach it from a service worker, so we moved the engine into an offscreen document.
- **Writing into other people's editors.** Rich editors (Quill, Slate) ignore value changes, so Replace tries `insertText`, then a synthetic paste, checks the text landed, and otherwise copies to the clipboard with a clear message.
- **Cold start.** The first cloud call paid for the App Check token exchange (~10–12 s). Warming the token at startup brought it to ~1.4 s.

## Accomplishments we're proud of
- A feature that is hybrid by necessity: the private, frequent reading runs on Nano; the rare, quality-critical writing runs in the cloud, and only ever sees what the user has already seen on screen (their asks).
- It lives where people write (`<sites verified by hand>`; the others are supported but less tested) and degrades honestly: no Nano → their message is not read, your draft is checked in the cloud only with consent; offline → Nano; no AI → local rules.

## What we learned
On-device models are good at reading and judging, frequently and privately; cloud models are good at rare, careful
writing. Splitting by *whose text it is* and *how often we touch it* made every routing decision obvious, and
explainable to the user in one badge.

## What's next
- Whole-thread reading (still on-device) and "you promised X last week" reminders.
- Chrome Web Store listing; team policies via Remote Config conditions.
- Android with Gemini Nano through the Firebase AI Logic Android hybrid API, reusing the same prompts and schemas.

## Built with
firebase-ai-logic, gemini-nano, gemini, chrome-prompt-api, chrome-extension, firebase-app-check, firebase-remote-config, firebase-hosting `<remove if not deployed>`, javascript, playwright

## Testing instructions for judges
**Gemini Nano is required for "They asked".** Without it, Simmer won't read the client's message (by design: someone
else's words never go to the cloud). Turn on **Cloud checks** and you still get the tone check, "They will hear" and
Cool it down via the cloud.

**Extension (full experience):** use the judges' zip `<judges zip link — private field only>` (AI enabled; the public
GitHub release runs local rules only). Unzip, `chrome://extensions` → Developer mode → **Load unpacked** → select the
folder. The Welcome page opens with a demo email from a client: type a reply that answers only one of her two asks,
watch **1 unanswered**, open the pill, click **Fill the gap**.
**On-device path:** desktop Chrome 139+, `chrome://flags/#prompt-api-for-gemini-nano-multimodal-input` → Enabled, then
**Enable on-device AI** on the Welcome page.
**No install:** open `<hosted URL>` in desktop Chrome, open **Replying to someone?**, paste a message, then type your
reply. Add `?nano=off` to see the cloud fallback.
No account or login needed.

## New project statement
Simmer was created from scratch during the submission period (Nov 28–30, 2026). No pre-existing code. Built with the
help of an AI coding assistant (Claude Code). The Firebase JS SDK (Apache-2.0) is vendored unmodified except for
import paths.

# Devpost submission text

Copy each section into the Devpost form. Replace `<…>` placeholders.

**Project name:** Simmer
**Tagline (≤ 200 chars):** Simmer warns you, privately on your device, before you send a message you'll regret.
**Platform:** Web (Chrome)
**Try it:** `<hosted URL>` · **Code:** `<GitHub URL>` · **Video:** `<YouTube URL>`

---

## Inspiration
Everyone has sent a message they regret: the 11 pm Slack reply, the "per my last email", the support answer
written after the fifth angry ticket. Tone checkers exist, but they either run in the cloud (so every half-written,
emotional draft is uploaded) or only check when you press a button, which is after the damage is done.
We wanted a guard that watches *while you type*, costs nothing, and keeps your drafts on your laptop.

## What it does
- **Live heat meter.** Every pause in typing gets a 0–100 "heat" score, a tone (frustrated, passive-aggressive, angry…) and the exact phrases that will hurt, highlighted in your text.
- **Cool it down.** One click returns what you actually want, plus three calmer versions (direct, warm, brief) that keep every fact and deadline. "Use this" swaps it in and you watch the heat drop.
- **Send guard.** If a message is boiling (≥ 60), Send waits 10 seconds and offers to cool it down first.
- **Private mode.** Your drafts never leave the device: on-device model or local rules only.
- **Honest routing.** Every request shows where it ran (ON-DEVICE / CLOUD / LOCAL RULES), how long it took and *why*. A ledger counts on-device checks, cloud calls and the exact bytes sent to the cloud.
- **Audience-aware.** "To: my manager / a client / my partner…" changes how the message is judged and rewritten.

## How we built it — Firebase AI Logic hybrid inference
All inference goes through **Firebase AI Logic** (`firebase/ai`, JS SDK 13.4.0, Gemini Developer API backend), protected by **Firebase App Check**.

| Task | Mode | On-device | Cloud | Why |
|---|---|---|---|---|
| Tone check on every typing pause | `PREFER_ON_DEVICE` | Gemini Nano (Chrome Prompt API) with a JSON-schema `responseConstraint` | `gemini-3.5-flash-lite` with `responseSchema`, throttled to 1 call / 6 s | Frequent + private → on-device; free, ~instant |
| "Cool it down" rewrite | `PREFER_IN_CLOUD` | Fallback when offline | `gemini-3.5-flash-lite` (~1.4 s) | Rare + quality-critical → cloud |
| Private mode (both tasks) | `ONLY_ON_DEVICE` | Gemini Nano | never | Drafts never leave the device |

- `initializeDeviceModel()` runs on an explicit **Enable on-device AI** click (Chrome's user-activation rule, and no surprise multi-GB download) and shows download progress.
- `response.inferenceSource` drives the badge, so a cloud fallback is labelled honestly.
- Both paths share one JSON schema; model output is validated in code (scores clamped, tones checked, and any "flagged phrase" that doesn't literally appear in the draft is dropped).
- A deterministic lexicon scores every keystroke in 0 ms and acts as a floor, so the meter works offline, before Nano downloads and even without Firebase.
- Vanilla JS, no build step, 44 unit tests (`node --test`), Apache-2.0.

## Challenges we ran into
- **Calling a model on every pause.** We needed debounce + a single in-flight request + stale-result guards so fast typing never shows an old score, and a hard cloud throttle so a device without Nano doesn't burn quota.
- **Small-model output.** Nano sometimes invents a quote. We only show flagged phrases that literally exist in your draft, and hard signals (profanity, ALL CAPS) keep a minimum heat.
- **One prompt, two engines.** The on-device adapter ignores `systemInstruction`, so instructions live in the prompt and both paths get identical input and the same schema.

## Accomplishments we're proud of
- The hybrid split is the product: hundreds of free, private checks on-device; a handful of high-quality cloud rewrites.
- Users can *see* the routing: badge, reason and a byte-level "sent to cloud" ledger.
- It degrades gracefully at every layer: no Nano → throttled cloud; offline → Nano; no AI → local rules.

## What we learned
On-device models shine at high-frequency, low-stakes, private judgments; cloud models shine at rare, high-stakes generation. Designing around *frequency × privacy × quality* made the routing obvious.

## What's next
- Chrome extension that guards Gmail/Slack/LinkedIn text boxes directly.
- Android version with Gemini Nano through the same Firebase AI Logic hybrid API.
- Remote Config for thresholds and cloud model names; optional per-team "tone policy".

## Built with
firebase-ai-logic, gemini-nano, gemini, chrome-prompt-api, firebase-app-check, firebase-hosting, javascript, html, css

## Testing instructions for judges
1. Open `<hosted URL>` in desktop Chrome 139+ (enable `chrome://flags/#prompt-api-for-gemini-nano-multimodal-input` for the on-device path).
2. Click **😤 Slack rant** → watch the meter, badge and ledger. Click **❄️ Cool it down** → "Use this".
3. Add `?nano=off` to the URL to see the cloud fallback on any browser. Toggle **Private mode** to see the no-cloud guarantee.
No account or login needed.

## New project statement
Simmer was created from scratch during the submission period (Nov 28–30, 2026). No pre-existing code.
Built with the help of an AI coding assistant (Claude Code); the Firebase JS SDK is loaded from Google's CDN.

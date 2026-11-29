# Devpost submission text

Copy each section into the Devpost form. Replace `<…>` placeholders. Only claims backed by the code and by
measurements in `docs/PROGRESS.md` are used here — keep it that way.

**Before pasting:** fill the `<…>` items from CHECKLIST A–C. If the on-device badge was never seen in the
extension, do not submit the "Extension architecture" paragraph as-is. Add the measured Nano latency and a real
ledger ("N on-device checks · $0 · 0 B") to "How we built it". Put the judges-only zip link (if any) ONLY in the
private testing-instructions field, never in the public text.

**Project name:** Simmer
**Tagline (≤ 200 chars):** Simmer warns you, privately on your device, before you send a message you'll regret.
**Platform:** Web (Chrome) — Chrome extension + web app/PWA
**Try it:** `<hosted URL>` (web, zero install) · **Extension:** `<release zip URL>` · **Code:** https://github.com/FullStraing/simmer · **Video:** `<YouTube URL>`

---

## Inspiration
Everyone has sent a message they regret: the 11 pm Slack reply, the "per my last email", the support answer written
after the fifth angry ticket. Tone tools exist, but they upload every half-written, emotional draft to a server, or
they only check when you press a button — after the damage is done. We wanted a guard that sits **where you
actually type**, watches **while you type**, costs nothing per check, and keeps drafts on your computer.

## What it does
- **Live heat pill in Gmail, Slack, LinkedIn, Discord and Outlook.** Every pause in typing gets a 0–100 heat score and a tone (frustrated, passive-aggressive, hostile…). Open it to see the exact phrases that will hurt and a one-line tip.
- **Cool it down → Replace.** One click returns what you actually want, plus three calmer versions (direct, warm, brief) that keep every fact and deadline. **Replace** writes the chosen version into the site's editor through its own input pipeline, so the site's Send button and undo keep working.
- **Send guard.** If the draft is boiling (≥ 60), Simmer intercepts Enter, Cmd/Ctrl+Enter and the site's Send button, and offers "Cool it down" or "Send anyway" after a short countdown.
- **Honest routing.** Every check shows where it ran (ON-DEVICE / CLOUD / LOCAL) and why. A ledger counts on-device checks ($0), cloud calls and the exact bytes sent to the cloud.
- **Privacy by default.** Cloud checks are **off until you allow them**. Private mode means nothing ever leaves the device, not even rewrites. Drafts are never stored.
- **Same core, three surfaces.** The extension, a web app, and an installable PWA (phones fall back to the cloud) share one hybrid core.

## How we built it — Firebase AI Logic hybrid inference
All inference goes through **Firebase AI Logic** (JS SDK 13.4.0, Gemini Developer API), protected by **App Check**, tuned live with **Remote Config**.

| Task | Mode | On-device | Cloud | Why |
|---|---|---|---|---|
| Tone check on every typing pause | `PREFER_ON_DEVICE` | Gemini Nano (Chrome Prompt API), JSON-schema `responseConstraint` | `gemini-3.5-flash-lite`, `responseSchema`, minimal thinking — only with consent, ≤ 1 call / 6 s | Frequent + private → on-device, $0 |
| "Cool it down" rewrite | `PREFER_IN_CLOUD` | fallback when offline | `gemini-3.5-flash-lite`, low thinking (~1.3 s measured) | Rare, user-triggered, quality matters |
| Private mode (both) | `ONLY_ON_DEVICE` | Gemini Nano | never | The privacy promise is enforced by the mode, not by a flag |

- **Extension architecture (MV3).** The Firebase SDK reaches Gemini Nano through `window`, which service workers don't have, so the AI engine runs in an **offscreen document**; the service worker only routes messages and keeps settings. MV3 forbids remote code, so the Firebase SDK is **vendored**; App Check uses a registered debug token with a no-op provider so no reCAPTCHA script is ever injected.
- **`initializeDeviceModel()`** runs from an explicit "Enable on-device AI" click on the onboarding page (user activation; no surprise multi-GB download), with progress.
- **`response.inferenceSource`** drives every badge, so a fallback is labelled honestly.
- **Model output is validated in code**: scores clamped, tones checked against an enum, and any "hot phrase" that doesn't literally appear in the draft is dropped. A deterministic lexicon scores every keystroke in 0 ms and sets a floor, so a small model can't talk an obviously hostile draft below the send-guard threshold.
- **Remote Config** (`check_model`, `rewrite_model`, `cloud_checks_enabled`) is an operator cost lever: swap models or pause cloud checks for everyone without shipping an update.
- **Tested**: 63 unit tests, plus Playwright tests that load the real extension in Chromium — including one against the live Firebase project (check → Cool it down → Replace into a rich editor → heat drops below 60).

## Challenges we ran into
- **Where can Nano run in an extension?** The Prompt API works in extension service workers, but the Firebase SDK looks for it on `window`. Moving the engine into an offscreen document kept everything on Firebase AI Logic.
- **Writing into other people's editors.** Gmail, Slack (Quill), LinkedIn and Discord (Slate) each react differently. We insert via `execCommand('insertText')`, fall back to a synthetic paste, verify the text actually landed, and fall back to the clipboard with a clear message.
- **Calling a model on every pause** without flicker or quota burn: debounce, one request in flight, results bound to the exact text they scored, and a cloud cooldown that delays instead of dropping the final draft.
- **Cold start.** The first cloud call paid for the App Check token exchange (~10–12 s observed). Warming the token at startup brought the first call to ~1.4 s.

## Accomplishments we're proud of
- The hybrid split *is* the product: hundreds of free, private checks on-device; a handful of high-quality cloud rewrites; and the user can see and control which is which.
- It's built for the five places people actually write (verified live on `<sites you tested in CHECKLIST B>`; the others are supported but less tested), and degrades gracefully everywhere: no Nano → (consented) throttled cloud; offline → Nano; no AI at all → local rules.

## What we learned
On-device models shine at high-frequency, low-stakes, private judgments; cloud models shine at rare, high-stakes generation. Designing around *frequency × privacy × quality* made every routing decision obvious — and explainable to the user.

## What's next
- Chrome Web Store listing; per-team "tone policy" via Remote Config conditions.
- Android keyboard companion with Gemini Nano through the Firebase AI Logic Android hybrid API, reusing the same prompts and schemas.
- Opt-in, on-device "regret stats" (how often you cooled down before sending).

## Built with
firebase-ai-logic, gemini-nano, gemini, chrome-prompt-api, chrome-extension, firebase-app-check, firebase-remote-config, firebase-hosting `<remove if not deployed>`, javascript, playwright

## Testing instructions for judges
**Fastest (no install):** open `<hosted URL>` in desktop Chrome. Click **😤 Slack rant**, then **❄️ Cool it down** → **Use this**. Add `?nano=off` to see the cloud fallback.
**Extension:** download `<release zip URL>`, unzip, `chrome://extensions` → Developer mode → **Load unpacked** → select the folder. The Welcome page opens: turn on **Cloud checks** (if you don't have Gemini Nano), then try it on that page, or in Gmail / Slack / LinkedIn.
**On-device path:** desktop Chrome 139+, `chrome://flags/#prompt-api-for-gemini-nano-multimodal-input` → Enabled, then **Enable on-device AI** on the Welcome page.
No account or login needed.

## New project statement
Simmer was created from scratch during the submission period (Nov 28–30, 2026). No pre-existing code. Built with the
help of an AI coding assistant (Claude Code). The Firebase JS SDK (Apache-2.0) is vendored unmodified except for
import paths.

<p align="center"><img src="assets/icon.svg" width="96" alt="Simmer" /></p>

# Simmer

**Before you hit Send, Simmer tells you what you forgot to answer and how your reply will land, reading their message only on your device.**

A Chrome extension and web app for Gmail, Slack, LinkedIn, Discord and Outlook:

- **They asked.** Gemini Nano reads the message you're replying to (Gmail: automatically; elsewhere: right-click
  **Simmer: I'm replying to this**), *on-device only*, and lists up to 3 asks. With no Nano it is not read at all.
- **Live ticks.** Every pause in typing marks each ask ✓ answered or ○ missing; the pill says **1 unanswered**.
- **They will hear.** How your reply lands, in the reader's words, plus the exact phrases that cause it and a heat
  score (0–100) next to theirs.
- **Fill the gap → Replace.** Three versions (Firm, Warm, Brief) that answer every ask, with `[add …]` placeholders
  instead of invented facts; the cloud gets your draft + the asks, never their message. **Replace** puts one into the editor.
- **Send guard.** A boiling draft is held for a few seconds; a calm one that misses an ask gets a soft nudge
  (*"You missed a question."*) with Fill the gap / Send anyway.

Built for **#BuildHybridAI 2026** with **Firebase AI Logic hybrid inference** (Web / Chrome).

| Heat card in the page | Three cooler versions | Send guard |
|---|---|---|
| ![](docs/screenshots/2-heat-card.png) | ![](docs/screenshots/3-rewrites.png) | ![](docs/screenshots/4-send-guard.png) |

## Why hybrid is the product, not a checkbox

| | On-device · Gemini Nano | Cloud · Gemini |
|---|---|---|
| Job | Read **their message** → asks (on-device ONLY); check your draft on **every pause in typing** | **Fill the gap / Cool it down** (3 versions + your real intent) |
| Frequency | Hundreds of times a day | A few times a day, only when you click |
| Why there | $0, no network, the draft never leaves your computer | Rewriting while keeping intent is where a bigger model wins |
| Firebase AI Logic mode | Their message: `ONLY_ON_DEVICE`, no cloud params. Draft: `PREFER_ON_DEVICE` (forced on-device when asks are attached; `ONLY_ON_DEVICE` in Private mode) | `PREFER_IN_CLOUD` (falls back to Nano offline) |
| Without Nano | Their message is **not read**. Draft check in the cloud **only with your consent**, throttled to 1 call / 6 s | same |

- **Every request shows where it ran and why**: one quiet line from the real `response.inferenceSource` ("Checked on your device · Gemini Nano", "Written in the cloud · Gemini 3.5 Flash Lite", "Local rules only") and, off-device, the reason.
- **Routing ledger**: on-device checks ($0), cloud calls, and the exact bytes sent to the cloud.
- **Private mode**: nothing ever goes to the cloud, not even rewrites.
- **Works without any AI**: a deterministic lexicon scores every keystroke in 0 ms (offline, before Nano downloads, no config).
- **Operator cost lever**: Firebase **Remote Config** swaps cloud models or pauses cloud checks without a deploy.
- **One hybrid core, three surfaces**: the same `js/` modules (router, lexicon, validation, prompts, Firebase client) run the Chrome extension, the web app, and the installable PWA on phones (where it falls back to the cloud).

## Firebase used

| Product | How |
|---|---|
| **Firebase AI Logic** (JS SDK 13.4.0) | `getAI` + `GoogleAIBackend`, 6 `getGenerativeModel` instances with `mode`, `onDeviceParams.promptOptions.responseConstraint` (JSON schema) and `inCloudParams.generationConfig.responseSchema` + `thinkingConfig`, `initializeDeviceModel`, `generateContent`, `response.inferenceSource`. See [`js/ai.js`](js/ai.js). |
| **App Check** | Web: debug provider on localhost, reCAPTCHA v3 when hosted. Extension: registered debug token (reCAPTCHA can't attest `chrome-extension://`), no remote scripts. Token is warmed up at start. |
| **Remote Config** | `check_model`, `rewrite_model`, `cloud_checks_enabled` ([`remoteconfig.template.json`](remoteconfig.template.json)). |
| **Hosting** | `firebase deploy --only hosting` serves the web app + PWA. |

## Chrome extension

### Install (Load unpacked)
1. Get the code: `git clone https://github.com/FullStraing/simmer` (or download a release zip and unzip it).
2. Open `chrome://extensions`, turn on **Developer mode**, click **Load unpacked**, choose the `extension/` folder.
3. The **Welcome** page opens: set up Gemini Nano (one click) and choose whether cloud checks are allowed.
4. Open Gmail, Slack, LinkedIn, Discord or Outlook and start typing. Or try it right on the Welcome page.

Without `extension/firebase-config.js` the extension runs on local rules only (still useful, no AI).
To enable AI: follow **Setup** below, then `npm run sync` copies your config into `extension/`.

### How it is built
- **Content script** (`extension/content/`): finds the focused editor, scores every keystroke locally, shows a shadow-DOM pill + card, guards **Enter / Cmd+Enter / the site's Send button**, and inserts rewrites through the editor's own input pipeline (`insertText` → synthetic paste → clipboard fallback).
- **Service worker** (`background.js`): routing, settings, ledger. No AI there: the Firebase SDK reaches Gemini Nano through `window`, which service workers don't have.
- **Offscreen document** (`offscreen.js`): the AI engine. Firebase AI Logic + App Check + Remote Config, all vendored locally (MV3 forbids remote code).
- **No bundler**: `scripts/sync-extension.mjs` copies the shared `js/` modules and vendors the Firebase SDK; a test fails if they drift.

## Setup (≈15 minutes)

1. **Firebase project**: https://console.firebase.google.com → Create project → add a **Web app** (or `firebase projects:create` + `firebase apps:create web`).
2. **AI Logic**: console → AI Services → AI Logic → Get started → **Gemini Developer API** (or `firebase init ailogic`).
3. **Config**: `cp firebase-config.example.js firebase-config.js` and paste your `firebaseConfig` (`firebase apps:sdkconfig WEB <appId>`).
4. **App Check debug token** (localhost + extension): `firebase appcheck:debugtokens:create <uuid> --app <appId>`, put the UUID into `simmerConfig.appCheckDebugToken`.
5. **Remote Config** (optional): `firebase deploy --only remoteconfig`.
6. **Extension**: `npm run sync` (copies config + shared modules into `extension/`), then Load unpacked.
7. **Gemini Nano** (desktop Chrome 139+): `chrome://flags/#prompt-api-for-gemini-nano-multimodal-input` → Enabled → Relaunch, then click **Enable on-device AI** (Welcome page or web app). ~22 GB free disk needed.
8. **Web app**: `npm start` → http://localhost:5173. Add `?nano=off` to simulate a device without Nano (honest: it uses an `ONLY_IN_CLOUD` model).
9. **Hosting** (for judges): create a reCAPTCHA v3 key for your domain, register it in App Check, put the site key in `simmerConfig.recaptchaSiteKey`, then `firebase deploy --only hosting`.

## Tests
```bash
npm test          # 90 unit tests (node --test, zero deps): thread (asks + coverage), router, lexicon, validation, prompts, policy, sites, sync
npm run e2e       # 9 Playwright tests of the real extension in Chromium (pill, card, guard, contenteditable, their message without Nano)
npm run e2e:cloud # + 1 test against the real Firebase project (check → Cool it down → Replace → heat drops)
```

## Project docs
- [AGENTS.md](AGENTS.md): handoff guide for AI agents and contributors (start here)
- [docs/STRATEGY.md](docs/STRATEGY.md) (hackathon links, prizes, competitors, chances) · [docs/ROADMAP.md](docs/ROADMAP.md) · [docs/RISKS.md](docs/RISKS.md)
- Hackathon: [#BuildHybridAI 2026 on Devpost](https://firebasehybridaihackathon.devpost.com/) · [Rules](https://firebasehybridaihackathon.devpost.com/rules)
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) · [docs/DECISIONS.md](docs/DECISIONS.md) · [docs/PROGRESS.md](docs/PROGRESS.md)
- [docs/SUBMISSION.md](docs/SUBMISSION.md) · [docs/DEMO_SCRIPT.md](docs/DEMO_SCRIPT.md) · [docs/CHECKLIST.md](docs/CHECKLIST.md)

## License
[Apache-2.0](LICENSE). Built during the #BuildHybridAI 2026 submission period (Nov 28–30, 2026) with an AI coding
assistant (Claude Code). The Firebase JS SDK (Apache-2.0) is vendored in `extension/vendor/`.

# 🫖 Simmer

**Simmer warns you, privately on your device, before you send a message you'll regret.**

Type a Slack message, an email to your manager or a reply to a customer. Simmer reads it *while you type*
and shows how it will land: a 0–100 "heat" score, the tone, and the exact phrases that will hurt.
One click on **Cool it down** gives you three calmer versions that still say what you mean.

Built for **#BuildHybridAI 2026** with **Firebase AI Logic hybrid inference** (Web / Chrome).

## Why hybrid is the product, not a checkbox

| | On-device · Gemini Nano | Cloud · Gemini |
|---|---|---|
| Job | Tone check on **every pause in typing** | **Cool it down** rewrite (3 versions + your real intent) |
| Frequency | Hundreds of times a day | A few times a day, only when you click |
| Why there | $0, ~instant, the draft never leaves your laptop | Quality matters; a small model is weaker at rewriting while keeping intent |
| Mode | `InferenceMode.PREFER_ON_DEVICE` | `InferenceMode.PREFER_IN_CLOUD` |
| Fallback | No Nano → cloud `gemini-3.5-flash-lite`, throttled to 1 check / 6 s | Offline → SDK falls back to Nano |

- **Private mode** switches both tasks to `ONLY_ON_DEVICE`: your draft never leaves the device, ever. No Nano → instant local rules only.
- **Every request shows a badge** with the real `response.inferenceSource` (ON-DEVICE / CLOUD / LOCAL RULES) and *why* it ran there.
- **Routing ledger**: on-device checks, cloud calls, and the exact bytes sent to the cloud.
- **Send guard**: if the heat is ≥ 60, Send waits 10 seconds and offers "Cool it down" instead.
- **Works with no AI at all**: a deterministic lexicon scores every keystroke in 0 ms (offline, before Nano downloads, or without Firebase).

## Firebase used

- **Firebase AI Logic** (`firebase/ai`, SDK 13.4.0): `getAI` + `GoogleAIBackend`, `getGenerativeModel` with `mode`, `onDeviceParams` (`responseConstraint` JSON schema) and `inCloudParams` (`responseSchema`), `initializeDeviceModel`, `generateContent`, `response.inferenceSource`. See [`js/ai.js`](js/ai.js).
- **Firebase App Check**: debug provider on localhost, reCAPTCHA v3 on hosted pages.
- **Firebase Hosting** (optional deploy, `firebase.json`).

## Setup (≈15 minutes)

### 1. Create the Firebase project
1. Open https://console.firebase.google.com → **Create a project** (Google Analytics not needed).
2. **Project settings → General → Your apps → Add app → Web (`</>`)**. Register it (no Hosting needed yet). Keep the `firebaseConfig` object it shows.

### 2. Enable Firebase AI Logic
1. In the console: **AI Services → AI Logic → Get started**.
2. Choose **Gemini Developer API** (free tier, no billing needed).
3. Finish the guided setup. It enables the required APIs and **enforces App Check** for AI Logic.

### 3. Register App Check
1. Create a **reCAPTCHA v3** key at https://www.google.com/recaptcha/admin/create — domains: `localhost` and later your hosting domain (e.g. `your-project.web.app`).
2. Firebase console → **Security → App Check → Apps** → your web app → **reCAPTCHA** → paste the **secret** key → Save.

### 4. Paste your config
```bash
cp firebase-config.example.js firebase-config.js
```
Edit `firebase-config.js`: paste your `firebaseConfig` values and the reCAPTCHA **site** key into `simmerConfig.recaptchaSiteKey`.
`firebase-config.js` is gitignored.

### 5. Turn on Gemini Nano in Chrome (desktop Chrome 139+)
1. Open `chrome://flags/#prompt-api-for-gemini-nano-multimodal-input` → **Enabled** → Relaunch.
2. Optional: DevTools console → `await LanguageModel.availability()` should be `available`, `downloadable` or `downloading`.
   If `downloadable`, Simmer shows **Enable on-device AI** and downloads it with a progress bar (several GB, one time).

### 6. Run locally
```bash
npm start            # serves http://localhost:5173 (uses npx http-server)
# or: python3 -m http.server 5173
```
Open http://localhost:5173 in Chrome.

### 7. Register the App Check debug token (once per browser)
1. DevTools → Console: copy the line `Firebase App Check debug token: xxxxxxxx-…`.
2. Firebase console → **App Check → Apps** → your app → ⋮ → **Manage debug tokens** → **Add** → paste → Save.
3. Reload. Click **😤 Slack rant**: the badge shows **ON-DEVICE · GEMINI NANO** (or **CLOUD** if Nano is unavailable).

### Try every path
| Want to see | Do this |
|---|---|
| On-device check | Chrome with Nano ready → type or click a sample |
| Cloud fallback | Open `http://localhost:5173/?nano=off` (simulates a device without Nano; checks use `ONLY_IN_CLOUD`) |
| Cloud rewrite | Click **❄️ Cool it down** |
| Private mode | Toggle **Private mode** → only Nano or local rules, the ledger's "sent to cloud" stops growing |
| Offline | DevTools → Network → Offline → Nano checks and local rules keep working; rewrite falls back to Nano |

## Deploy (optional, recommended for judges)
```bash
npm i -g firebase-tools
firebase login
firebase use --add            # pick your project
firebase deploy --only hosting
```
Add the hosting domain to your reCAPTCHA key. Hosted pages use reCAPTCHA v3, not the debug provider.

## Tests
```bash
npm test          # 44 unit tests, node --test, zero dependencies
npm run coverage  # ~99% line coverage of the pure modules (router, lexicon, validation, prompts, format)
```

## Project docs
- [AGENTS.md](AGENTS.md) — handoff guide for AI agents and contributors (start here)
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) · [docs/DECISIONS.md](docs/DECISIONS.md) · [docs/PROGRESS.md](docs/PROGRESS.md)
- [docs/SUBMISSION.md](docs/SUBMISSION.md) · [docs/DEMO_SCRIPT.md](docs/DEMO_SCRIPT.md) · [docs/CHECKLIST.md](docs/CHECKLIST.md)

## License
[Apache-2.0](LICENSE). Built during the #BuildHybridAI 2026 submission period (Nov 2026) with the help of an AI coding assistant (Claude Code).

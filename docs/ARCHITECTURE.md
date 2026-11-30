# Architecture

## Request flow

```
keystroke ──► lexicon.js (0 ms, every key) ──► heat meter (instant, "LOCAL RULES")
     │
     └─ pause ──► router.planCheck(nanoStatus, privateMode, online, lastCloudAt, length)
                    ├─ local  → log row only (too short / private+no Nano / offline / cloud cooldown)
                    ├─ device → debounce 450 ms ─┐
                    └─ cloud  → debounce 1800 ms ┤
                                                 ▼
                               ai.check()  (Firebase AI Logic)
                               PREFER_ON_DEVICE or ONLY_ON_DEVICE
                                                 │ response.text() + response.inferenceSource
                                                 ▼
                               validate.parseCheckResult  (clamp, enum, drop invented phrases)
                                                 ▼
                               mergeHeat(ai, lexicon) → meter + badge + reason + ledger row

"Cool it down" click ──► router.planRewrite ──► ai.rewrite()  PREFER_IN_CLOUD (or ONLY_ON_DEVICE in private mode)
                                               └► validate.parseRewriteResult → 3 versions → "Use this" → re-check
```

## Firebase pieces

- `initializeApp(firebaseConfig)`
- App Check: `self.FIREBASE_APPCHECK_DEBUG_TOKEN = true` on localhost (or a configured debug token), else
  `ReCaptchaV3Provider(recaptchaSiteKey)`. Firebase AI Logic enforces App Check.
- `getAI(app, { backend: new GoogleAIBackend() })` — Gemini Developer API (free tier).
- 4 × `getGenerativeModel(ai, { mode, onDeviceParams, inCloudParams })` — see table in AGENTS.md.
- On-device structured output: `onDeviceParams.promptOptions.responseConstraint = <JSON schema>`.
- Cloud structured output: `inCloudParams.generationConfig = { responseMimeType: 'application/json', responseSchema }`.
- `model.initializeDeviceModel(progressCb)` from the first user gesture → Nano download progress in the banner.

SDK behaviour verified by reading the 13.4.0 bundle:
- `PREFER_ON_DEVICE`: uses device if `LanguageModel.availability()` is `available`, else cloud.
- `PREFER_IN_CLOUD`: cloud; on `FETCH_ERROR | ERROR | API_NOT_ENABLED` falls back to device if available.
- `ONLY_ON_DEVICE`: throws if no device model.
- `inferenceSource` values: `"on_device"` / `"in_cloud"` (normalised by `router.normalizeSource`).

## Throttling and races (app.js)

- One in-flight check at a time; newer drafts set `recheckQueued` and run after.
- `checkSeq` + "draft unchanged" guard prevent stale AI results from overwriting newer text.
- Cloud checks: min 6 s apart (`CHECK_TIMING.cloudMinIntervalMs`). Inside the cooldown the check is *delayed*, not dropped, so the final draft is always AI-checked; the lexicon covers the gap.
- `lastCloudAt` is also set when the SDK itself falls back to the cloud, so fallbacks are throttled too.
- `checkSeq` is bumped on every edit / audience change / privacy toggle; a result is shown only if its seq is current AND the draft text is unchanged (`resolveHeat`).
- Only one rewrite can run at a time (`state.rewriting`).

## Privacy model

- Drafts are never stored. Only `simmer.privateMode` is in localStorage.
- Private mode: no draft ever goes to the cloud (ONLY_ON_DEVICE or local rules).
- Ledger shows bytes sent to the cloud (prompt UTF-8 length) for every cloud call.

## Chrome extension (MV3)

```
 Gmail / Slack / LinkedIn / Discord / Outlook page
 ┌──────────────────────────────────────────────┐
 │ content.js → import(content/main.js)          │  every keystroke: core/lexicon.js (0 ms)
 │   editor.js  read/write editor text           │  pause (700 ms): runtime.sendMessage('simmer:check')
 │   view.js    shadow-DOM pill + card           │  Enter / Cmd+Enter / Send click: guard if heat ≥ 60
 └───────────────┬──────────────────────────────┘
                 │ chrome.runtime messages
 ┌───────────────▼──────────────────────────────┐
 │ background.js (service worker)               │  settings + ledger in chrome.storage.local
 │   ensureOffscreen() → forward {target:'offscreen'}                │
 └───────────────┬──────────────────────────────┘
 ┌───────────────▼──────────────────────────────┐
 │ offscreen.html / offscreen.js (document!)     │  lib/policy.js: consent, private mode,
 │   core/ai.js → vendor/firebase-*.js           │  Remote Config kill switch, cooldown → "defer"
 │   Firebase AI Logic · App Check · Remote Config│  Gemini Nano via window.LanguageModel
 └──────────────────────────────────────────────┘
```

- Why offscreen: the SDK passes `window` to its Chrome adapter (`chromeAdapterFactory(mode, window, …)`); in a
  service worker `window` is undefined, so on-device inference would silently never happen.
- Why vendored SDK: MV3 forbids remote code. `scripts/sync-extension.mjs` rewrites gstatic imports to `../vendor/`.
- App Check in the extension: debug token from `extension/firebase-config.js` + no-op `CustomProvider` (the reCAPTCHA
  provider would inject a remote script on initialize).
- Replace: `execCommand('insertText')` → synthetic `paste` with `DataTransfer` → clipboard; each step verified.
- Guard: capture-phase listeners on `window` (`keydown`, `pointerdown/mousedown/mouseup/click` on the site's Send
  button selector from `sites.js`). "Send anyway" sets a 20 s one-shot bypass; synthetic sends are never dispatched
  (sites ignore untrusted events), the user presses Send again.
- Onboarding (`pages/welcome.html`) runs the same `content/main.js` on a demo textarea, so "try it here" exercises
  the real code path.

## Their message → asks → coverage ("Did you answer them?", DECISIONS #26)

```
 their message (Gmail .a3s.aiL auto | [data-simmer-thread] | context menu selection | web app context box)
   │  content/their-message.js (≤ 1500 chars, never stored)
   ▼  'simmer:thread' → background (enabled? sanitize) → offscreen 'engine:thread'
 asksDevice model (ONLY_ON_DEVICE, no inCloudParams)  ── no Nano → status 'needs-nano', nothing read
   │  prompts.buildAsksPrompt → ASKS_SCHEMA → thread.parseAsksResult
   ▼  ≤ 3 asks × 80 chars, links/emails/mentions stripped, 4+ digit numbers → [number],
      must share a word with their message, near-duplicates + credential/money asks dropped
 content state.thread.asks ── shown in the card ("They asked", ON-DEVICE chip, Not this)
   │
   ├─ every pause: check(draft, asks) → forced on-device → `answered` ids
   │     thread.resolveCoverage(asks, lastAi, draft) = AI ids ∪ lexical keyword match → ✓ / ○, pill "N unanswered"
   ├─ send guard (thread.guardKind): heat ≥ 60 → 'hot' (5 s countdown, lists unanswered asks);
   │     calm + unanswered asks → 'missed' soft nudge (Send anyway at once); their text never changes the heat score
   └─ Fill the gap (click): cloud rewrite gets draft + asks only → [add …] placeholders for missing facts
```

- Web app: `js/thread-reader.js` (900 ms debounce) does the same for the context box.
- Ledger: `threadReads` / `threadBytes` count what was read on-device ("none sent") — popup line.
- Dev-only quality lab: `extension/pages/lab.html` (10 samples, excluded from zips).

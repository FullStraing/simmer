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

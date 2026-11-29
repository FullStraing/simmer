# Progress log

Append a new entry at the bottom of "Session log" after every work session. Keep "Current status" and
"Next steps" up to date — they are what the next agent reads first.

## Current status (2026-11-28)

| Area | State |
|---|---|
| Idea + pitch | ✅ Done (`docs/IDEAS.md`) |
| App code (UI, router, lexicon, Firebase AI Logic hybrid, App Check) | ✅ Done |
| Unit tests | ✅ 44 tests passing, ~99% line coverage of pure modules |
| Code review (code-reviewer agent) | ✅ 15 findings (4 HIGH) — all fixed, see DECISIONS #11 |
| Verified in a browser without Firebase config | ✅ local rules, highlights, ledger, send guard |
| Verified SDK wiring with a fake config | ✅ App Check debug token printed; router chose cloud (no Nano); SDK called `gemini-3.5-flash-lite` generateContent; invalid-key error shown gracefully |
| Verified with a REAL Firebase project | ✅ Project `simmer-hybrid-2fdgf`: cloud tone check (~1.2 s), rewrite (~1.4 s), Use this (heat 85→15), cooldown-delayed check — all via `?nano=off` on localhost |
| Verified on-device Nano path | ❌ Not yet (the agent's browser had no Nano) |
| Hosting | ❌ Not deployed |
| Video / Devpost form | ❌ Human tasks (`docs/CHECKLIST.md`) |

## Next steps (priority order)

1. Human: in your own desktop Chrome enable the Nano flag, run `npm start`, click **Enable on-device AI**, and confirm the ON-DEVICE badge (never verified yet).
2. Human: register App Check with reCAPTCHA v3 (needed only for the hosted URL), then deploy (CHECKLIST C).
3. If Nano returns weak/invalid JSON often: shorten the check prompt in `js/prompts.js`, or lower `flags` to 3. Watch the ledger reason "Model reply was not valid JSON".
4. Deploy to Firebase Hosting; put the URL in README + Devpost.
5. Record video (`docs/DEMO_SCRIPT.md`), submit (`docs/SUBMISSION.md`).
6. Nice-to-have only if time remains: Remote Config for thresholds/model names; Playwright E2E for the local-rules path; Chrome extension.

## Known issues / risks

- A preview server launched by the Claude desktop app from `~/Desktop` hung (likely macOS folder permission). Serve a copy from a temp folder, or run `npm start` yourself in Terminal.
- Nano latency for JSON output is unmeasured; if it is > 1.5 s, consider raising `deviceDebounceMs` in `js/router.js`.
- `navigator.clipboard` needs a secure context (localhost or https) — fine for local and Firebase Hosting.

## Session log

### 2026-11-28 — Session 1 (Claude Code, Opus)
- Read hackathon page, rules, Firebase AI Logic hybrid web docs (get-started, configuration, structured output).
- Researched existing #BuildHybridAI submissions to avoid duplicates; picked **Simmer** (`docs/IDEAS.md`).
- Inspected the Firebase JS SDK 13.4.0 CDN bundle to confirm exports and fallback semantics.
- Built the app: `index.html`, `styles.css`, `app.js`, `js/*` (10 modules), `firebase-config.example.js`, `firebase.json`.
- TDD for pure modules (lexicon, router, validate, prompts, format); 35 tests green.
- Browser-verified local mode and SDK wiring (fake config). Added `?nano=off` demo switch for showing the cloud fallback honestly.
- Wrote README, AGENTS.md, docs (architecture, decisions, submission text, demo script, checklist).
- Created public GitHub repo and pushed.

### 2026-11-28 — Session 1, part 2: code review fixes
- Ran the code-reviewer agent (read-only). Fixed all 15 findings; added tests first for the pure parts (resolveHeat, threshold floor, cooldown delay, fence escape, 3000-char check, deep freeze, safeStorage).
- New module `js/storage.js`. `app.js` rewritten around `resolveHeat` + `checkSeq` invalidation.
- Re-verified in the browser with `?nano=off` + fake config: ONLY_IN_CLOUD call reaches generateContent, invalid-key message is specific, local rules take over.
- 44/44 tests green. Pushed to GitHub.

### 2026-11-28 — Session 1, part 3: real Firebase project
- Installed firebase-tools 15.37.0; user ran `firebase login`.
- Created Firebase project **simmer-hybrid-2fdgf** + web app "Simmer Web" via CLI; wrote gitignored `firebase-config.js` from `apps:sdkconfig`.
- `firebase init ailogic` provisioned AI Logic for the web app (Gemini Developer API).
- Registered an App Check debug token via `firebase appcheck:debugtokens:create` (stored only in the local gitignored config, used only on localhost).
- Live results: check `gemini-3.5-flash-lite` 1.0–4.3 s; rewrite with `gemini-3.5-flash` took 19–26 s → switched the default rewrite model to `gemini-3.5-flash-lite` (~1.4 s, good quality). Added configurable `thinkingConfig.thinkingLevel` (check MINIMAL, rewrite LOW). Tightened the rewrite prompt so all versions read calm.
- Console shows two unexplained 403s on page load (calls still succeed) — likely a non-AI Firebase endpoint; investigate only if something breaks.

### 2026-11-28 — Session 1, part 4: Nano download already in progress
- User's Chrome reported `downloading` after a restart (download started before relaunch). The app showed an empty progress bar and would never notice completion.
- Fix: poll Nano status from boot while `downloading`/`downloadable`; banner shows a **Show progress** button (click → `initializeDeviceModel` attaches a monitor; SDK calls `create()` for DOWNLOADING too); toast + re-check when Nano becomes ready.
- Tip for humans: `chrome://on-device-internals` shows model download status; Chrome needs ~22 GB free disk.

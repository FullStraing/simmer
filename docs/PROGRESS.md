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
| Verified with a REAL Firebase project | ❌ Not yet (needs the human's project + debug token) |
| Verified on-device Nano path | ❌ Not yet (the agent's browser had no Nano) |
| Hosting | ❌ Not deployed |
| Video / Devpost form | ❌ Human tasks (`docs/CHECKLIST.md`) |

## Next steps (priority order)

1. Human: Firebase setup + debug token (CHECKLIST A–B). Then run every path in README "Try every path".
2. If Nano returns weak/invalid JSON often: shorten the check prompt in `js/prompts.js`, or lower `flags` to 3. Watch the ledger reason "Model reply was not valid JSON".
3. If `gemini-3.5-flash` / `gemini-3.5-flash-lite` names are rejected, update `simmerConfig` model names.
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

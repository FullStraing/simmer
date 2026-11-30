# Progress log

Append a new entry at the bottom of "Session log" after every work session. Keep "Current status" and
"Next steps" up to date — they are what the next agent reads first.

## Current status (2026-11-29, 15:00 PT)

**Time left:** deadline **Mon Nov 30, 2:00 PM PT** (≈ 23 h from this update). Feature freeze **Sun Nov 29, 11:00 PM PT**:
after it only bug fixes, docs, video and the Devpost form. Last pushed commit: `4fadd6e` (B+C).
**The product story changed in Session 3** (see DECISIONS #26): Simmer is now "Did you answer them?" — not only a
tone checker. `docs/SUBMISSION.md`, `docs/DEMO_SCRIPT.md` and `README.md` were rewritten for it (2026-11-29);
`docs/screenshots/` regenerated with the new design (cloud path); still missing: a "They asked" capture with real Nano.

| Area | State |
|---|---|
| Web app (hybrid, App Check, Remote Config, PWA) | ✅ Done; cloud path verified on real project |
| Chrome extension (5 sites, pill, card, rewrite+Replace, guard, consent, private mode, popup, onboarding) | ✅ Done |
| Unit tests | ✅ 90 passing |
| Extension e2e (Playwright, real Chromium) | ✅ 9/9 local (incl. their-message without Nano, no "null" in pill) + 1/1 real Firebase |
| Product-lead audit + security review | ✅ Done; all must-fix items fixed except the human-only ones (Nano, live sites, hosting, judges token) |
| Firebase project `simmer-hybrid-2fdgf` | ✅ AI Logic, App Check debug token, Remote Config template deployed |
| Measured latency (cloud) | check `gemini-3.5-flash-lite` ~1.0–1.3 s warm (first call after page load: 10–12 s before the App Check warm-up, 1.36 s after — measured 2026-11-29 on localhost); rewrite ~1.25–1.4 s |
| On-device Nano path | ✅ Verified 2026-11-29 in the user's Chrome: Welcome shows Nano **Ready**, check badge **ON-DEVICE · GEMINI NANO**, 2980 ms (first check; warm latency not measured yet). Nano works inside the offscreen document (risk R1 closed). |
| B+C "Did you answer them?" | ✅ Built (asks read on-device, coverage ticks, Fill the gap, context menu, Gmail auto, Welcome demo, web app). Nano lab: asks 8/10, coverage 9/10, read avg 2.2 s (first 8.3 s), check with asks 2.4–3.9 s. ❌ Not yet verified by hand in Gmail / via context menu |
| Real Gmail / Slack / LinkedIn | ❌ NOT verified by hand (selectors + insertion untested on live sites) |
| Hosting, video, Devpost form | ❌ Human tasks (`docs/CHECKLIST.md`) |

## Next steps (priority order)

The full, owner-tagged to-do list lives in **`docs/ROADMAP.md`** (Phase 1 = must do before submitting).
Risks: **`docs/RISKS.md`**. Strategy and official hackathon links: **`docs/STRATEGY.md`**.
Top 4 right now (Nano is verified):
1. **H** — reload the extension, hand-test the Welcome demo (Dana email), Gmail auto-capture, context menu in Slack (ROADMAP #4).
2. **H** — take 1–2 screenshots of the "They asked" card with real Nano (Welcome demo) for Devpost/README (ROADMAP #15, rest done).
3. **H → A** — hosting: reCAPTCHA key, then deploy (ROADMAP #6–7).
4. **H** — record the video, submit on Devpost several hours before the deadline (ROADMAP #11, #13).

## Known issues / risks

- A preview server launched by the Claude desktop app from `~/Desktop` hung (likely macOS folder permission). Serve a copy from a temp folder, or run `npm start` yourself in Terminal.
- Nano latency measured in the lab: check with asks 2.4–3.9 s, asks read avg 2.2 s (first, cold: 8.3 s). If checks feel laggy, raise `deviceDebounceMs` in `js/router.js`.
- Gmail `.a3s.aiL` may pick the user's own last message in a thread (RISKS R11); "Not this" + context menu are the escape hatch.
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

### 2026-11-28 — Session 2: Chrome extension + product polish
- Product-lead agent (`.claude/agents/simmer-product-lead.md`) set the bar: extension in real sites, consent-first onboarding, guard, Replace; cut order documented in DECISIONS #16.
- Built the MV3 extension (offscreen AI engine, vendored SDK, shadow-DOM UI, guard, Replace, popup, welcome), Remote Config, PWA, icons, screenshots, pack script.
- Playwright e2e found and fixed: nested array children in card render, card positioned off-screen, Esc not closing; screenshot review fixed rewrites/guard scroll, duplicate phrases, popup copy.
- App Check: switched debug-token mode to a no-op CustomProvider (ReCaptchaV3Provider injects a remote script on init). Added token warm-up.

### 2026-11-29 — Session 2, part 2: audit + security fixes
- Product-lead audit: SHIP AFTER FIXES (8/7.5/7/8). Fixed: no-config dead end copy, welcome notice, empty pill flash, second-person "Your goal", honest placeholders in SUBMISSION, localhost stripped from release zip, one tagline, Replace wording, Nano download error text.
- Security review: CRITICAL debug token would be hosted → moved to `local-secrets.js` + predeploy guard; HIGH separate judges token; MEDIUM sender checks, TRUSTED_CONTEXTS storage, rewrite rate limit, isTrusted UI, quoted-reply safety, risky-rewrite filter.
- Screenshot review caught a real first-run bug: Welcome stuck on "Checking…" (sender.tab check + offscreen not ready). Fixed with URL-based page detection + engine message retry; regression e2e added.

### 2026-11-29 — Session 2, part 3: planning docs
- Added `docs/STRATEGY.md` (hackathon + official links, prizes, problem, competitors, chances, browsers, launch),
  `docs/ROADMAP.md` (owner-tagged to-do: before submit / optional iOS / real launch), `docs/RISKS.md` (risk register).
- The user is moving to a new chat: the next agent should start from AGENTS.md → STRATEGY → PROGRESS → ROADMAP.

### 2026-11-29 — Session 3: idea audit + "Did you answer them?" (B+C)
- Product-lead idea audit: current Simmer scored 21/40 (idea 3.5/10, "Mail Goggles + tone detector"). Chosen: B+C (their message read on-device only → asks; live answered/missing ticks; cloud rewrite gets asks, never their text). Found and fixed a leak: the web app sent the context box to the cloud rewrite.
- Verified Nano in the extension's offscreen document (ON-DEVICE badge, 2980 ms first check).
- Built: `js/thread.js` (TDD), `asksDevice` ONLY_ON_DEVICE model, `simmer:thread` message, context menu, Gmail auto-capture, "They asked" card block, pill "N unanswered", guard lists unanswered asks, "Fill the gap", "They will hear" (reads_as), Firm/Warm/Brief, popup ledger line, web app context box.
- Nano lab (`extension/pages/lab.html`, 10 samples): asks 8/10, coverage 9/10. Fixed from it: near-duplicate asks, an injected "Send password" ask (credential/money asks now dropped), prompt asks only for things to do/answer.
- Code review (no CRITICAL): fixed HIGH — automatic checks with asks now stay on-device (asks reach the cloud only on Fill the gap / Cool it down); 4+ digit numbers/phones/amounts masked as [number]; asks fenced as data in prompts; rewrite may not agree/commit to anything new; retry after a failed read; disabled-extension and stale-block bugs. Known: Gmail `.a3s.aiL` may pick the user's own last message in a thread.
- Next: hand-test Welcome demo + Gmail + context menu in Slack; re-run lab; update SUBMISSION/DEMO_SCRIPT; record video.
- Committed and pushed as `4fadd6e` (88 unit + 9 e2e green).
- Docs pass for handoff: deadline/freeze and time left in "Current status", ROADMAP rows 1–3 marked done and B+C rows
  added (#4 extended, #15 story rewrite), DECISIONS #26 (B+C), ARCHITECTURE "Their message" flow, STRATEGY status.
- Story rewrite (ROADMAP #15): SUBMISSION, DEMO_SCRIPT, README now tell "Did you answer them?". Product-lead text audit:
  SHIP AFTER FIXES → fixed: ledger/private-mode shots that couldn't happen, no-Nano shot uses `?nano=off` (Nano is
  per Chrome install, not per profile), judges get the judges' zip (public zip = local rules only), Nano-required note
  first in testing instructions, unverified live-site and "undo" claims removed, "never agrees" worded as a prompt
  rule, Remote Config "next engine start", Welcome/popup copy updated, guard "?." bug fixed (`thread.askSentence`, TDD).
  89 unit + 9 e2e green. Open: screenshots are old (no "They asked" card); a calm reply that misses an ask is not
  guarded (guard fires only at heat ≥ 60) — product decision pending.
- Soft nudge (DECISIONS #27): a calm reply that misses an ask now gets an amber "Before you send: they asked something
  you haven't answered." with Fill the gap / Send anyway (no countdown); hot drafts keep the 5 s guard, and an open
  nudge upgrades to it if the draft turns hot. TDD for `thread.guardKind`; 90 unit + 9 e2e green. NOT covered by e2e
  (Playwright has no Nano, so no asks) — verify by hand on the Welcome demo (ROADMAP #4). Extension only.

### 2026-11-29 — Session 3, part 2: visual polish (autonomous, user asked for "simple, human, bright")
- New look across the in-page card/pill, Welcome, popup and web app (DECISIONS #28). Welcome leads with "Did you answer
  them?" + the Dana demo; settings below. Popup simplified. Web app: no emoji, context box open by default, flat palette.
- Bug found by screenshot review and fixed: the pill printed "null" whenever there were no unanswered asks
  (`replaceChildren(null)`); e2e now asserts it never contains "null".
- Dev-only `extension/pages/lab-ui.html` renders mock states for design review (not packed).
- `docs/screenshots/*` regenerated from the real extension (cloud path, no Nano in Playwright → no "They asked" asks).
- 90 unit + 10/10 e2e incl. real Firebase green.

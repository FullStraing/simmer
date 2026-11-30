# Roadmap / to-do

Owner: **H** = human (needs your accounts, browser or decision), **A** = AI agent can do it.
Deadline: **Mon Nov 30 2026, 2:00 PM PT**. Feature freeze: **Sun Nov 29, 11:00 PM PT**. Aim to submit by
**Mon 10:00 AM PT** (Devpost allows edits until the deadline). Detailed click-by-click steps for H items: `docs/CHECKLIST.md`.
Status updated 2026-11-29 15:00 PT.
Risks for every item: `docs/RISKS.md`.

## Phase 1 — Must do before submitting (≈ 2–3 h total)

| # | Task | Owner | Est. | Done when |
|---|---|---|---|---|
| 1 | ✅ DONE — Load the extension in your Chrome (`chrome://extensions` → Developer mode → Load unpacked → `extension/`) | H | 2 min | Welcome page opens |
| 2 | ✅ DONE 2026-11-29 (2980 ms) — Verify Gemini Nano: Welcome shows **Ready**; typing on Welcome shows **ON-DEVICE · GEMINI NANO** + ms | H | 5 min | Badge seen, ms noted in PROGRESS |
| 3 | ✅ Not needed (2 passed) | H → A | — | — |
| 4 | Reload the extension first. Test: Welcome demo (Dana email → "They asked", ✓/○, Fill the gap; a CALM reply answering one ask + Enter → amber nudge "Before you send…", Send anyway works at once); Gmail reply (asks auto-captured from the open message, "Not this"); Slack/LinkedIn: select their message → right-click "Simmer: I'm replying to this"; plus Slack (Enter blocked when hot, Replace, Send anyway), Gmail (Cmd/Ctrl+Enter + Send button, Replace) | H | 25 min | Note which sites work |
| 5 | Fix any site where Replace says "Copied" or the guard misses (selectors in `extension/content/sites.js`, insertion in `editor.js`) | A | 0.5–1 h | Re-tested by H |
| 6 | Create reCAPTCHA v3 key (domains: `simmer-hybrid-2fdgf.web.app`, `simmer-hybrid-2fdgf.firebaseapp.com`, `localhost`); paste secret in App Check console | H | 10 min | Site key handed to agent |
| 7 | Put site key in `firebase-config.js`, `firebase deploy --only hosting` (predeploy guard must pass), smoke-test the URL | A | 10 min | Public URL works with App Check |
| 8 | Cost guard: Firebase AI Logic API per-minute quota cap + billing budget alert (Cloud console) | H | 10 min | Caps set |
| 9 | Decide judges extension build: public zip only, or also a judges zip with a SEPARATE debug token | H | 2 min | Decision |
| 10 | Build zips (`npm run pack`, and if chosen `npm run pack:judges -- --judges-token=<uuid>` after registering it); public GitHub Release with the PUBLIC zip only | A | 10 min | Release link |
| 11 | Record the video per `docs/DEMO_SCRIPT.md` (real Nano, real Slack/Gmail, never fake a badge); upload to YouTube Public + English captions | H | 45–60 min | YouTube link |
| 12 | Fill `<…>` placeholders in `docs/SUBMISSION.md` with real numbers (Nano ms, ledger, verified sites, URLs) | A (with H's numbers) | 15 min | No placeholders left |
| 13 | Submit on Devpost: text, platform **Web (Chrome)**, 3–5 screenshots from `docs/screenshots/`, repo/video/URL/zip links; judges-only zip link only in private testing instructions | H | 20 min | Submitted before deadline |
| 14 | Final product-lead audit (`.claude/agents/simmer-product-lead.md`) before pressing Submit | A | 10 min | Verdict SHIP |
| 15 | ✅ Texts done 2026-11-29 (SUBMISSION, DEMO_SCRIPT, README, STRATEGY). Left: 1–2 screenshots of the "They asked" card with real Nano (Welcome demo; Playwright can't, it has no Nano) → `docs/screenshots/`, README table | H (+A to wire in) | 10 min | Screenshot in README + Devpost |

## Phase 2 — Option: iOS app (only if ≥ 12 h remain after Phase 1)

Goal: a second platform with a real on-device model → eligible for "multi-platform" consideration (Grand Prize,
Best iOS). Same prompts and JSON schemas, Firebase AI Logic Swift SDK with **Apple Foundation Models** on-device and
cloud Gemini fallback.

| # | Task | Owner | Est. |
|---|---|---|---|
| i1 | Install Xcode from the App Store (not installed: only Command Line Tools); enable Apple Intelligence on the Mac (Apple Silicon, macOS 26.6 — compatible) | H | 1–2 h download |
| i2 | Register an iOS app in Firebase project `simmer-hybrid-2fdgf`, download `GoogleService-Info.plist` (gitignored), App Check debug provider | A + H | 20 min |
| i3 | SwiftUI app: text field, live heat meter (on-device check), Cool it down (cloud rewrite), route badges, private mode | A | 5–7 h |
| i4 | Run in iOS Simulator, verify on-device badge, record 20 s for the video | A + H | 1 h |
| i5 | Update SUBMISSION/README/video for "Web + iOS" | A | 30 min |

Out of scope even with time: iOS keyboard extension, Android.

## Phase 3 — After the hackathon (real launch)

| Task | Why |
|---|---|
| Revoke all App Check debug tokens (dev + judges) after Dec 16 | Tokens bypass App Check |
| Production App Check for the extension: custom provider + Cloud Function minting tokens (Blaze plan) | reCAPTCHA can't attest `chrome-extension://`; debug tokens are not for production |
| `useLimitedUseAppCheckTokens` + replay protection | Stops token replay |
| Chrome Web Store listing ($5): store page, screenshots, privacy policy page, permission justifications | One-click install |
| Business model: free with Nano, paid/limited cloud | Cloud fallback costs money |
| Telemetry-free usage counters only; never store drafts | Keep the privacy promise |
| Site maintenance: selectors for Gmail/Slack/LinkedIn break when those apps change; add a weekly smoke test | Reliability |
| Edge/Brave testing; Safari Web Extension (cloud-only) if demand | Reach |
| Native iOS/Android (Foundation Models / Gemini Nano via AICore) | Multi-platform product |

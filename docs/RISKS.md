# Risk register

Likelihood / impact: H = high, M = medium, L = low. Status as of 2026-11-29. Update when a risk changes.

## Submission risks (before Nov 30, 2:00 PM PT)

| # | Risk | L | I | Mitigation / status |
|---|---|---|---|---|
| R1 | **Gemini Nano does not run inside the extension's offscreen document** (Prompt API availability there is not confirmed by docs or by us). The whole on-device story depends on it. | — | — | **CLOSED 2026-11-29**: ON-DEVICE · GEMINI NANO badge seen in the extension (2980 ms). Original plan: verify first (ROADMAP #2). Fallbacks: run the engine in an extension page (side panel) instead of offscreen; worst case show Nano in the web app and be honest in the video. |
| R2 | Nano works but is slow or returns invalid JSON often | M | M | Ledger shows "not valid JSON" reasons; shorten the check prompt (`js/prompts.js`), raise `deviceDebounceMs` (`js/router.js`). |
| R3 | Live sites behave differently from the test fixture: Replace falls back to "Copied", guard misses Gmail's Send (jsaction) or LinkedIn's Enter setting | M | H | Hand test (ROADMAP #4); adjust `sites.js` selectors / `editor.js` insertion; downgrade claims in SUBMISSION to verified sites. |
| R4 | Not enough time: video and Devpost form are human-only and take ~1.5 h | M | H | Do Phase 1 in order; cut iOS; cut Discord/Outlook claims; keep the web app as-is. |
| R5 | Judges can't install/try: Developer-mode install, no Nano on their machine, public zip has no AI config | H | M | Hosted web app (zero install); judges zip with separate token (private link); Welcome page explains consent + local rules; video carries the story. |
| R6 | Hosting not deployed (reCAPTCHA key missing) → "Try it" link missing; `firebase-hosting` claim false | M | M | ROADMAP #6–7; predeploy guard blocks unsafe deploys; remove claim if not deployed. |
| R7 | Claims in the text not backed by code/measurements (a judge who knows the SDK will notice) | M | H | SUBMISSION has explicit `<…>` placeholders; product-lead audit before submit (ROADMAP #14). |
| R8 | Video over 3:00 or without footage on the platform | L | H | Script targets 2:50; record real Chrome, never fake a badge. |
| R9 | Eligibility (country of residence) | L | H | Check the excluded-country list on the Rules page before submitting. |
| R10 | Devpost deadline/time-zone mistake (2:00 PM **PT** = 4:00 PM CST) | L | H | Submit several hours early; Devpost allows editing until the deadline. |

| R11 | Gmail auto-capture (`.a3s.aiL`) picks the wrong message (the user's own last reply, or an open thread while composing a new mail) | M | L | The card says "They asked" with a **Not this** button; the context menu works everywhere. Hand-test in Gmail. |
| R12 | Prompt injection via their message steers asks | M | M | Asks: on-device only, fenced as data, numbers masked, credential/money asks dropped, rewrite may not commit to anything new; never affect the send guard. |

## Security / cost risks

| # | Risk | L | I | Mitigation / status |
|---|---|---|---|---|
| S1 | App Check **debug token** leaks (hosting, git, judges zip forwarded) → anyone can call Gemini on the project | M | H | Token only in gitignored `local-secrets.js`; never hosted (predeploy guard); separate judges token; quota cap + budget alert (ROADMAP #8); revoke after Dec 16. |
| S2 | Free-tier quota exhausted during judging (abuse or popularity) → cloud calls fail | M | M | Quota cap, Remote Config `cloud_checks_enabled=false` kill switch, local rules + Nano keep working. |
| S3 | Prompt injection via quoted third-party text steering rewrites | L | M | Quoted replies/signatures excluded from read + Replace; rewrites adding links/numbers/mentions dropped. |
| S4 | A page scripts clicks on Simmer's UI to burn cloud quota | L | M | `isTrusted` checks, rewrite rate limit, consent required for automatic cloud checks. |
| S5 | Compromised content-script context forges settings | L | M | TRUSTED_CONTEXTS storage, sender checks, payload sanitizing; offscreen ignores content scripts. |
| S6 | Not using limited-use App Check tokens (replay) | L | L | Accepted for the hackathon (DECISIONS #12, #25); enable after judging. |

## Product / competition risks

| # | Risk | L | I | Mitigation |
|---|---|---|---|---|
| P1 | "Tone checker" seen as not novel | M | M | Lead with the hybrid frequency × privacy split, the send guard and working in real sites; show the ledger numbers. |
| P2 | Many strong Web entries (Web is the easiest platform) | H | M | Extension in real sites + polish + honest hybrid; strong first 30 s of video. |
| P3 | Multi-platform entries favored for Grand Prize | H | M | Accept; optional iOS (ROADMAP Phase 2) only if time allows. |
| P4 | Users without capable hardware never get Nano | H (real world) | M | Cloud fallback with consent; local rules always; documented requirements. |

## Real-launch risks (after the hackathon)

| # | Risk | Mitigation |
|---|---|---|
| L1 | Debug tokens are not acceptable in production | Custom App Check provider + Cloud Function (Blaze billing). |
| L2 | Chrome Web Store review rejects broad host permissions or the offscreen reason | Justify each permission; keep `host_permissions` to Firebase APIs only. |
| L3 | Gmail/Slack/LinkedIn DOM changes break the guard or Replace | Weekly smoke test; site config isolated in `sites.js`. |
| L4 | Cloud costs grow with users without Nano | Pricing (free with Nano, limited cloud), Remote Config model switch. |
| L5 | Privacy expectations: users must trust drafts aren't stored | Keep "never store drafts" invariant; publish a privacy policy; open source. |

## Environment notes (for the next agent)
- Firebase project `simmer-hybrid-2fdgf`, web app `1:1089316293621:web:5adf897d35486a8c5feebc`, Firebase CLI logged in on this Mac.
- Local, gitignored: `firebase-config.js`, `local-secrets.js` (debug token), and their copies in `extension/` (`npm run sync`).
- A static server may be running in a terminal tab (`npm start`, port 5173). Preview servers started by the Claude app from `~/Desktop` can hang on macOS folder permissions: serve a copy from a temp folder instead.
- Xcode is NOT installed (only Command Line Tools). Mac: Apple Silicon, macOS 26.6.

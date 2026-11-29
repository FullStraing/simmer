# Decision log

Newest last. Format: date — decision — why — alternatives rejected.

1. **2026-11-28 — Idea: Simmer (live tone check before sending).** Hybrid is structural (per-pause checks need on-device; rewrite needs cloud). Rejected: allergy label scanner (already submitted by others), PII scrubbing (5+ similar entries), Doodle Duel (weak impact), Plainly (readability tools exist). See `IDEAS.md`.
2. **2026-11-28 — Vanilla JS + Firebase SDK 13.4.0 from gstatic CDN, no build step.** User requirement; fastest path; judges can read the code directly. 13.4.0 is the latest release (2026-11-16) and exports `InferenceMode`, `Schema`, `initializeDeviceModel`, `inferenceSource`.
3. **2026-11-28 — Plain JSON schemas (not the SDK `Schema` helper).** Same object works for on-device `responseConstraint` and cloud `responseSchema` (docs show both), and keeps `schemas.js` testable in Node.
4. **2026-11-28 — Four model instances instead of one.** Mode is fixed per `GenerativeModel`; check vs rewrite need different modes, configs and cloud models; private mode needs ONLY_ON_DEVICE variants.
5. **2026-11-28 — Deterministic lexicon as the 0 ms floor.** Gives instant feedback between AI checks, offline/no-config mode, and a floor so a small model can't call an obviously hostile draft "calm" (`mergeHeat`).
6. **2026-11-28 — Cloud tone checks throttled (1.8 s debounce, ≥ 6 s apart).** Protects free-tier quota and privacy; makes the on-device advantage visible in the ledger.
7. **2026-11-28 — Instructions in the prompt, not `systemInstruction`.** The on-device adapter only sends `contents` to the Prompt API, so both paths get identical instructions.
8. **2026-11-28 — `firebase-config.js` gitignored, example committed.** Rules forbid production keys in the repo; also keeps App Check debug tokens out of git.
9. **2026-11-28 — Apache-2.0 license.** Preferred by the hackathon rules.
10. **2026-11-28 — Send = copy to clipboard.** No real messaging integration in one day; the "hold on 10 s" guard demonstrates the product moment without touching any external service.
11. **2026-11-28 — Code review fixes (15 findings, 4 HIGH).** Heat floor tied to the send-guard threshold; AI results bound to the exact text; cooldown delays instead of skipping; Nano download only via explicit button with retry; single rewrite at a time; SDK cloud fallbacks throttled; prompt fence collapses any 3+ quote run; full 3000-char drafts checked; debug token never used off-localhost; safe localStorage; deep-frozen model output.
12. **2026-11-28 — Not using `useLimitedUseAppCheckTokens`.** Supported by SDK 13.4.0 and adds replay protection, but fetches a fresh token per request (extra latency + App Check quota) right before the deadline. Revisit after judging.
13. **2026-11-28 — `?nano=off` demo switch uses an `ONLY_IN_CLOUD` model.** Lets the video show the cloud fallback honestly on a machine that has Nano; the badge still reads the real `inferenceSource`.
14. **2026-11-28 — Rewrite defaults to `gemini-3.5-flash-lite`.** Measured on the real project: flash 19–26 s vs flash-lite ~1.4 s with good rewrites. A 20 s wait kills the demo and the UX. `rewriteModel` stays configurable.
15. **2026-11-28 — Thinking levels configurable (`checkThinking`, `rewriteThinking`).** SDK 13.4.0 supports `thinkingConfig.thinkingLevel`; low levels keep latency down.
16. **2026-11-28 — Chrome extension is the main product; web app stays as zero-install demo + PWA.** Product-lead brief: Impact is only credible where people type. Target Best Web/Chrome + Grand Prize via "one hybrid core, three surfaces". Native Android cut (no AICore device to test, ~30 h left).
17. **2026-11-28 — AI engine in an offscreen document, not the service worker.** The SDK only finds Gemini Nano through `window`. Offscreen documents only get `chrome.runtime`, so settings/ledger live in the service worker.
18. **2026-11-28 — Vendored Firebase SDK + sync script instead of a bundler.** Keeps "no build step" for the web app; generated files are committed so Load unpacked works from a clone; a test fails on drift or on any remote import.
19. **2026-11-28 — Cloud checks in the extension need explicit consent (off by default).** Privacy story for a judge without Nano; "Cool it down" is an explicit action and may use the cloud unless Private mode is on.
20. **2026-11-28 — Remote Config as an operator cost lever** (`check_model`, `rewrite_model`, `cloud_checks_enabled`). Judge (Firebase AI Logic PM) values secure, budget-conscious AI; it never blocks startup (3.5 s timeout).
21. **2026-11-28 — Playwright e2e of the real extension** (7 deterministic + 1 real-Firebase). Found 3 real bugs (nested children render, card off-screen, Esc) before any human saw them.
22. **2026-11-29 — Debug token moved to never-hosted `local-secrets.js` + predeploy guard.** Security review (CRITICAL): Hosting serves the repo root, so a token in `firebase-config.js` would have been public. Nothing was deployed yet.
23. **2026-11-29 — Extension hardening from security review**: TRUSTED_CONTEXTS storage, sender checks, payload sanitizing, rewrite rate limit, trusted-events-only UI, meta opt-out only on own origins, localhost stripped from release builds, separate judges token. Kept the shadow root `open` (Playwright needs it); scripted clicks are blocked by `isTrusted` instead.
24. **2026-11-29 — Quoted-reply safety.** Simmer reads/replaces only the user's own text above a quote/signature; rewrites that add links/numbers/mentions are dropped. Prevents prompt injection via quoted third-party mail and protects the thread.
25. **2026-11-29 — Not using `useLimitedUseAppCheckTokens` (again).** Still a latency + quota trade-off before the deadline; revisit with replay protection after judging.

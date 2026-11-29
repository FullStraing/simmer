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

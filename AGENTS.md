# AGENTS.md — handoff guide for any AI agent (or human) picking up Simmer

Read this file first. It is the single source of truth for project state, rules and next steps.
Then read `docs/PROGRESS.md` (session log + current status) before changing anything.

## 1. What this is

**Simmer** — *"Simmer warns you, privately on your device, before you send a message you'll regret."*

Two surfaces on one shared core: a **Chrome MV3 extension** (Gmail, Slack, LinkedIn, Discord, Outlook — the main
product) and a **web app / PWA** (zero-install demo for judges, works on phones via cloud fallback).
Firebase project: **`simmer-hybrid-2fdgf`** (web app "Simmer Web"). Target prize: **Best Web/Chrome** + Grand Prize contention.
A product-lead agent is defined in `.claude/agents/simmer-product-lead.md` — run it before and after each milestone.

Entry for the **#BuildHybridAI 2026** hackathon (Devpost, Firebase/Google).
- Hackathon page: https://firebasehybridaihackathon.devpost.com/ · Rules: https://firebasehybridaihackathon.devpost.com/rules
  (all official links + plain-language strategy: `docs/STRATEGY.md`)
- **Deadline: Mon Nov 30 2026, 2:00 PM Pacific Time.** Judging Dec 10–16.
- Platform category: **Web (Chrome)**.
- Judging criteria: Technological Implementation · Design · Potential Impact · Quality of the Idea.
- Hard requirements: Firebase AI Logic actually called at runtime, App Check (debug tokens OK),
  public repo with an OSI license visible on GitHub (we use Apache-2.0), demo video ≤ 3 min on YouTube,
  English text description, free to use. No production keys / secrets / PII in the repo.

## 2. Why hybrid matters here (the core idea — do not dilute it)

A tone check runs on **every pause in typing**. That is hundreds of model calls per day per user.
It is only viable **on-device** (Gemini Nano: $0, ~instant, the draft never leaves the laptop).
The **cloud** is used for (a) a hard-throttled fallback when Nano is missing and (b) the rare,
user-triggered heavy **rewrite** where quality matters. Every request shows a badge with the real
`response.inferenceSource` and a human-readable reason.

| Task | Inference mode | Cloud model | Why |
|---|---|---|---|
| Tone check (default) | `PREFER_ON_DEVICE` | `gemini-3.5-flash-lite` | Frequent → Nano; cloud fallback throttled to 1 call / 6 s |
| Tone check (Private mode) | `ONLY_ON_DEVICE` | — | Draft must never leave the device; no Nano → local rules |
| Rewrite "Cool it down" | `PREFER_IN_CLOUD` | `gemini-3.5-flash-lite` (configurable) | Rare + quality-critical → cloud; SDK falls back to Nano when offline |
| Rewrite (Private mode) | `ONLY_ON_DEVICE` | — | Same privacy promise |
| Every keystroke | none (deterministic lexicon) | — | 0 ms floor; works offline and without Firebase |
| `?nano=off` demo (web) | `ONLY_IN_CLOUD` | `gemini-3.5-flash-lite` | Shows the cloud fallback honestly on a machine that has Nano |

Extension-only rule: automatic cloud checks need **explicit consent** (`cloudConsent`, off by default). Remote Config
`cloud_checks_enabled=false` pauses them for everyone (operator kill switch).

## 3. Run it

```bash
cp firebase-config.example.js firebase-config.js   # public identifiers (hosted!) — see README
cp local-secrets.example.js local-secrets.js       # App Check debug token (never hosted, gitignored)
npm start                                          # static server on http://localhost:5173
npm test                                           # unit tests (node --test, no deps)
npm run coverage                                   # coverage report
npm run sync                                       # js/* → extension/core/*, config → extension/ (run after editing js/)
npm run sync:vendor                                # also re-download the Firebase SDK into extension/vendor/
npm run e2e                                        # Playwright: real extension in Chromium (local-rules path)
npm run e2e:cloud                                  # + real Firebase test (needs extension/firebase-config.js)
npm run screenshots                                # regenerate docs/screenshots from the real extension
npm run pack                                       # dist/ zip without config;  npm run pack:judges = WITH debug token
```
No build step for the web app. Firebase JS SDK **13.4.0** is imported from `https://www.gstatic.com/firebasejs/13.4.0/…`.
The extension cannot load remote code (MV3), so it uses vendored copies; **never edit `extension/core/*` by hand**.
Without `firebase-config.js` the app still runs on local rules and shows a setup banner.

Note for agents in the Claude desktop app: a preview server started from `~/Desktop` may hang on macOS
folder permissions. Workaround used so far: rsync the project to a temp folder and serve that copy.

## 4. File map

| Path | Role |
|---|---|
| `index.html` | Markup only. Loads `app.js` as an ES module. |
| `styles.css` | All styling. Light theme, CSS variables at top. |
| `app.js` | Controller: state, debounce/in-flight logic, events, boot. |
| `js/ai.js` | **The only file that imports Firebase.** App Check (+ token warm-up), Remote Config, 5 GenerativeModel instances, `check()`/`rewrite()`/`initDevice()`. `createAiClient` is **async**. |
| `js/remote-settings.js` | Pure: parse Remote Config values (model names, kill switch). |
| `js/router.js` | Pure: decides device / cloud / local and the reason text. |
| `js/lexicon.js` | Pure: deterministic instant heat score + flagged phrases. |
| `js/validate.js` | Pure: parse/clamp model JSON, drop invented phrases, merge AI + lexicon heat. |
| `js/prompts.js` | Pure: prompt builders + byte counter for the "sent to cloud" ledger. |
| `js/schemas.js` | Pure: JSON schemas shared by on-device `responseConstraint` and cloud `responseSchema`. |
| `js/format.js` | Pure: heat levels, highlight segmentation, friendly error messages. |
| `js/env.js` | Nano availability probe, config loader, `?nano=off` demo switch (no Firebase import → app boots offline). |
| `js/thread.js` | Pure: validate Nano's asks (grounding, dedupe, phishing filter), keyword coverage, merge with the AI's `answered`. |
| `js/thread-reader.js` | Web app: debounced on-device read of the context box (no Nano → not read). |
| `js/storage.js` | `safeStorage`: localStorage that never throws (only the private-mode toggle is stored). |
| `js/ui.js` | DOM rendering (textContent only). |
| `js/samples.js` | Demo drafts + typing animation. |
| `tests/*.test.js` | Unit tests for every pure module (incl. extension policy/sites and sync drift). |
| `extension/manifest.json` | MV3 manifest: content scripts on 5 sites + localhost, offscreen + storage permissions. |
| `extension/background.js` | Service worker: message routing, settings, ledger (chrome.storage). No AI here. |
| `extension/offscreen.js` | AI engine (needs `window` for Nano): Firebase AI Logic via `core/ai.js`. |
| `extension/lib/policy.js` | Pure: consent + kill switch + cooldown "defer" on top of `router.js`; stats reducer. |
| `extension/content/main.js` | In-page controller: editor tracking, debounce, engine calls, rewrite/replace, send guard. |
| `extension/content/view.js` + `view.css.js` | Shadow-DOM pill + card (textContent only). `view-thread.js`: "They asked" block. `dom.js`: element builder. |
| `extension/content/their-message.js` | Finds their message above the editor (per-site `threadSelector`). |
| `extension/pages/lab.html` | DEV ONLY (not packed): Nano eval of the asks reader on 10 samples. |
| `extension/pages/lab-ui.html` | DEV ONLY (not packed): renders the real in-page view in fixed mock states (card, hot guard, nudge, rewrites) for design review/screenshots. Mock data — never use as product screenshots. |
| `extension/content/editor.js` | Read/write editor text (insertText → paste → clipboard). |
| `extension/content/sites.js` | Pure: per-site send gesture, Send button selector, default audience, editor eligibility. |
| `extension/pages/` | Popup (status, toggles, ledger) and Welcome/onboarding (Nano setup, consent, try-it demo). |
| `extension/core/`, `extension/vendor/` | GENERATED copies (shared modules, Firebase SDK). Committed so Load unpacked works. |
| `e2e/` | Playwright extension tests + fixture page. |
| `scripts/` | sync, render-icons, screenshots, pack. |
| `remoteconfig.template.json` | Remote Config parameters (`firebase deploy --only remoteconfig`). |
| `manifest.webmanifest`, `sw.js`, `icons/` | PWA. |
| `firebase-config.example.js` | Config template. Real `firebase-config.js` is **gitignored**. |
| `firebase.json` | Firebase Hosting config (deploy the folder as-is). |
| `docs/` | Ideas, architecture, decisions, progress log, Devpost text, demo script, checklist. |

## 5. Invariants (do not break)

1. **All AI inference goes through Firebase AI Logic in `js/ai.js`.** Never call `LanguageModel.prompt()` or a Gemini REST API directly. (`env.js` only calls `LanguageModel.availability()` for the status pill.)
2. **Private mode never sends a draft to the cloud** (ONLY_ON_DEVICE models or local rules).
3. **User text reaches the DOM only via `textContent`/`createTextNode`.** No `innerHTML` with user or model text.
4. **Model output is untrusted**: always go through `validate.js` (clamp, enum check, flags must literally appear in the draft).
5. **Drafts are never persisted** (no localStorage/Firestore for message text). Only the private-mode toggle is stored.
6. **No secrets in git.** `firebase-config.js` stays gitignored. Never commit App Check debug tokens.
7. `initializeDeviceModel()` is only called from the explicit **Enable on-device AI** click (user activation + no silent multi-GB download). Failures reset so the user can retry.
8. Badges show the **real** `inferenceSource`, never the planned route.
9. AI results are stored as `{ text, result }` and applied **only to that exact text** (`validate.resolveHeat`). Edits, audience or privacy changes bump `checkSeq`, so superseded results are logged but never shown.
10. The send guard threshold (`HOT_THRESHOLD = 60`) cannot be undercut by the model when the lexicon says the draft is clearly hostile (lexicon ≥ 70).
11. **Extension: no remote code.** All Firebase code is vendored; no `gstatic`/reCAPTCHA script loads (App Check uses a no-op `CustomProvider` in debug-token mode). `tests/extension-sync.test.js` enforces this.
12. **Extension: automatic cloud checks only with consent** (`cloudConsent`), never in Private mode, never when Remote Config pauses them. "Cool it down" is an explicit user action and may use the cloud unless Private mode is on.
13. **Extension: only the extension origin calls Firebase.** Content scripts never import `core/ai.js`; they message the background.
14. **The App Check debug token is a secret**: only in gitignored `local-secrets.js` (root + extension copy), loaded only on localhost / in the extension (`env.canLoadSecrets`). NEVER in `firebase-config.js` — Hosting serves the repo root, and `scripts/predeploy-check.mjs` blocks a deploy that would publish it. Judges builds use a SEPARATE token (`npm run pack:judges -- --judges-token=<uuid>`); revoke it after judging.
15. **Extension messaging is locked down**: `chrome.storage` is TRUSTED_CONTEXTS-only (content scripts get prefs via `simmer:prefs`), background checks `sender`, payloads go through `policy.sanitizePayload`, the offscreen engine ignores anything from a content script, cloud rewrites are rate-limited (`canRewrite`), and in-page buttons ignore untrusted (scripted) events.
16. **Quoted replies are never scored or replaced**: `editor.js` stops at `.gmail_quote`, signatures, `blockquote`, Outlook reply headers. Rewrites that ADD links, emails, mentions or 4+ digit numbers not in the draft are dropped (`validate.parseRewriteResult(raw, draft)`).
17. **Their message (the one being replied to) is read ON-DEVICE ONLY.** It goes only to the `asksDevice` model (`ONLY_ON_DEVICE`, no `inCloudParams`), `extractAsks` rejects any non-device result, and with no Nano it is not read at all (no cloud fallback, ever). It is never stored, never logged, capped at 1500 chars. Only validated asks leave the reader (`thread.parseAsksResult`: max 3 × 80 chars, links/emails/mentions stripped, must share a word with their message, near-duplicates and credential/money asks dropped); the user sees them before any cloud call. Check and rewrite prompts take asks, never their raw text. Their text never changes the send-guard score. Sources: Gmail `.a3s.aiL` (auto), `[data-simmer-thread]` (demo/Welcome), the context menu "Simmer: I'm replying to this" (user selection, every supported site), the web app's context box.

## 6. Conventions

- Vanilla JS ES modules, no framework, no bundler. Keep files < 400 lines, functions < 50 lines.
- Immutability: state updates via `setState({...})` creating a new frozen object; pure modules return frozen objects.
- TDD for pure logic: add/adjust a test in `tests/` first, see it fail, implement, `npm test`.
- No `console.log` (use `console.warn`/`console.error` for real problems, prefixed `[simmer]`).
- Commits: conventional (`feat:`, `fix:`, `docs:`, `test:`, `chore:`). Push to `origin main`.
- After each work session: append to `docs/PROGRESS.md` (what changed, what was verified, what is next).

## 7. Current status and next steps

Start with these, in order:
1. `docs/STRATEGY.md` — the hackathon (with official links), prizes, problem, competitors, chances.
2. `docs/PROGRESS.md` — current status and session log.
3. `docs/ROADMAP.md` — the to-do list (Phase 1 before submitting, Phase 2 optional iOS, Phase 3 real launch) with owners.
4. `docs/RISKS.md` — risk register (submission, security/cost, product, launch) + environment notes.
5. `docs/CHECKLIST.md` — click-by-click steps for the human-only tasks.

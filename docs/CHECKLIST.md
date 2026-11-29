# Manual checklist (what an AI agent cannot do for you)

Deadline: **Mon Nov 30 2026, 2:00 PM PT**. Already done by the agent: Firebase project `simmer-hybrid-2fdgf`,
web app, AI Logic, App Check debug token, Remote Config template, local configs, extension, tests, docs, repo.

## A. Verify on-device (Nano) — 10 min — BLOCKER for the video
- [ ] In your Chrome: `npm run sync`, then `chrome://extensions` → Developer mode → **Load unpacked** → `extension/`.
- [ ] Welcome page: Gemini Nano shows **Ready** (or click Enable on-device AI).
- [ ] Type on the Welcome page: the card's route says **ON-DEVICE · GEMINI NANO** with ms. Note the ms for the video.
- [ ] Web app http://localhost:5173 (no `?nano=off`): badge **ON-DEVICE**.
- [ ] If the badge stays CLOUD/LOCAL: copy the "why" line + `chrome://on-device-internals` status to the agent.

## B. Real sites — 15 min
- [ ] Slack (test workspace): pill appears, Enter is blocked when hot, Replace works, Send anyway works.
- [ ] Gmail: Cmd/Ctrl+Enter and the Send button are blocked when hot; Replace works.
- [ ] LinkedIn messaging: pill + Replace. (Discord/Outlook optional.)
- [ ] Report any site where Replace says "Copied" instead of "Replaced" — the agent can add a site-specific path.

## C. Hosting for judges — 15 min
- [ ] Create a reCAPTCHA v3 key: https://www.google.com/recaptcha/admin/create — domains `simmer-hybrid-2fdgf.web.app`, `simmer-hybrid-2fdgf.firebaseapp.com`, `localhost`.
- [ ] Firebase console → App Check → Apps → Simmer Web → reCAPTCHA → paste the **secret** key → Save.
- [ ] Put the **site** key into `firebase-config.js` → `simmerConfig.recaptchaSiteKey`.
- [ ] `firebase deploy --only hosting --project simmer-hybrid-2fdgf` → the predeploy guard blocks it if a secret would be published or the reCAPTCHA key is missing. Then open the URL and run a sample.
- [ ] Optional cost guard: Google Cloud console → Billing → budget alert (the project is on the free Spark plan by default).

## D. Extension download for judges
- [ ] Decide: (1) public zip without config (`npm run pack`, local rules only) and/or (2) judges zip with AI enabled.
- [ ] For (2): register a SEPARATE judges token: `firebase appcheck:debugtokens:create $(uuidgen | tr A-Z a-z) --app 1:1089316293621:web:5adf897d35486a8c5feebc --project simmer-hybrid-2fdgf`, then `npm run pack:judges -- --judges-token=<that uuid>`. Share the link only in the judges-only testing instructions (confirm Devpost visibility), never in a public release. Revoke after Dec 16.
- [ ] Cost guard (strongly recommended before sharing any token): Google Cloud console → APIs & Services → Firebase AI Logic API → Quotas → set a per-minute cap; Billing → budget alert.
- [ ] Public GitHub Release with the PUBLIC zip only: `gh release create v1.0.0 dist/simmer-extension-v1.0.0.zip` (never the `-judges` zip). The agent can do this once you decide.

## E. Video — 45 min
- [ ] Follow `docs/DEMO_SCRIPT.md` (≤ 3:00). Upload to YouTube as **Public**, English captions.

## F. Devpost form
- [ ] Paste `docs/SUBMISSION.md`; platform **Web (Chrome)**; "New project"; add 3–5 images from `docs/screenshots/`.
- [ ] Links: repo, video, hosted URL, extension zip. No secrets in the form text except the private zip link if you chose option D2.
- [ ] Confirm eligibility (residency list on the Rules page) and submit before the deadline.

## G. After judging (Dec 16+)
- [ ] Revoke App Check debug tokens: `firebase appcheck:debugtokens:delete` or console → App Check → Manage debug tokens.

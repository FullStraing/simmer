# Manual checklist (things an AI agent cannot do for you)

Deadline: **Mon Nov 30 2026, 2:00 PM PT** (= 4:00 PM CST). Tick items as you go.

## A. Firebase (≈15 min) — see README "Setup"
- [ ] Create Firebase project; add a Web app; copy `firebaseConfig`.
- [ ] AI Services → AI Logic → Get started → **Gemini Developer API**.
- [ ] Create reCAPTCHA v3 key (domains: `localhost`, `<project>.web.app`, `<project>.firebaseapp.com`).
- [ ] App Check → Apps → register the web app with reCAPTCHA (secret key).
- [ ] `cp firebase-config.example.js firebase-config.js` and paste config + site key.

## B. Make it work end-to-end (≈20 min)
- [ ] Chrome flag `prompt-api-for-gemini-nano-multimodal-input` = Enabled, relaunch.
- [ ] `npm start`, open http://localhost:5173, copy the App Check debug token from DevTools, add it in App Check → Manage debug tokens.
- [ ] Sample click → badge **ON-DEVICE** (Nano) ✔
- [ ] `?nano=off` → badge **CLOUD** ✔
- [ ] **Cool it down** → 3 versions, badge **CLOUD** ✔
- [ ] Private mode → no cloud calls in the ledger ✔
- [ ] DevTools Offline → still works ✔
- [ ] If the cloud model names fail (404 model not found), change `checkModel` / `rewriteModel` in `firebase-config.js` to a model listed at https://firebase.google.com/docs/ai-logic/models.

## C. Hosting (≈10 min, strongly encouraged by the rules)
- [ ] `npm i -g firebase-tools && firebase login && firebase use --add && firebase deploy --only hosting`
- [ ] Open the hosted URL, run a sample, confirm App Check passes (reCAPTCHA v3).
- [ ] Put the hosted URL into README (top) and the GitHub repo "Website" field.

## D. GitHub
- [ ] Repo is **public**; About section shows **Apache-2.0** license, description and website.
- [ ] `firebase-config.js` is NOT in the repo (`git ls-files | grep firebase-config` shows only the example).

## E. Video (≈45 min)
- [ ] Record following `docs/DEMO_SCRIPT.md` (≤ 3:00, shows the app running on Chrome).
- [ ] Upload to YouTube as **Public** (or Unlisted only if the rules allow — Public is safest). English captions.

## F. Devpost form
- [ ] Join the hackathon on Devpost (if not yet).
- [ ] New project: paste text from `docs/SUBMISSION.md`; platform **Web (Chrome)**; "New project".
- [ ] Links: GitHub repo, YouTube video, hosted URL. Add 3–5 screenshots (meter hot, rewrite, ledger, guard dialog).
- [ ] Testing instructions (from SUBMISSION.md). No secrets, no debug tokens in the form.
- [ ] Confirm eligibility (residency rules on the Rules page) and submit before the deadline.

## G. After judging (Dec 16+)
- [ ] Revoke App Check debug tokens in the Firebase console.

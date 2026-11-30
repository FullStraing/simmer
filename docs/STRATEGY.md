# Strategy: what we are doing, why, and our chances

Written 2026-11-29 for anyone (human or AI) picking up the project. Plain language.

## Read from scratch: official links
- Hackathon overview (requirements, prizes, judging criteria, judge): https://firebasehybridaihackathon.devpost.com/
- Official rules (eligibility, dates, submission requirements): https://firebasehybridaihackathon.devpost.com/rules
- Resources page: https://firebasehybridaihackathon.devpost.com/resources
- FAQ: https://firebasehybridaihackathon.devpost.com/details/faqs
- Project gallery (other entries, once published): https://firebasehybridaihackathon.devpost.com/project-gallery
- Updates from organizers: https://firebasehybridaihackathon.devpost.com/updates
- Firebase AI Logic hybrid inference overview: https://firebase.google.com/docs/ai-logic/hybrid
- Web hybrid get-started: https://firebase.google.com/docs/ai-logic/hybrid/web/get-started
- Web configuration (inference modes, `inferenceSource`): https://firebase.google.com/docs/ai-logic/hybrid/web/configuration-options
- Web structured output (JSON schema on-device + cloud): https://firebase.google.com/docs/ai-logic/hybrid/web/generate-structured-output
- Chrome Prompt API (Gemini Nano): https://developer.chrome.com/docs/ai/prompt-api
- Our repo: https://github.com/FullStraing/simmer · Firebase console: https://console.firebase.google.com/project/simmer-hybrid-2fdgf/overview

## The hackathon
- **#BuildHybridAI 2026**, run by Google/Firebase on Devpost. Online, asynchronous. ~6,000 registered participants.
- **Deadline: Mon Nov 30 2026, 2:00 PM PT.** Judging Dec 10–16, winners ~Dec 21.
- The task: build an app whose AI runs **hybrid** through **Firebase AI Logic**: an on-device model when available
  (Gemini Nano in Chrome/Android, Apple Foundation Models on iOS), cloud Gemini when not. Google wants convincing
  examples where the hybrid split actually matters.
- Required: Firebase AI Logic called at runtime, App Check, public repo with an OSI license, ≤ 3 min YouTube video,
  English description. Judging criteria (equal): Technological Implementation, Design, Potential Impact, Quality of the Idea.
- Judge listed: **Ankita Saxena, Product Manager, Firebase AI Logic** (wrote the hybrid-inference launch post; pitches
  AI Logic as "secure, budget-conscious AI"). Expect deep SDK knowledge; she will reward honest routing, cost control,
  App Check, use of more Firebase products.

## Prizes ("tracks")
| Prize | Amount | Our position |
|---|---|---|
| Grand Prize | $10,000 | Long shot (≈ ≤5%): rules give multi-platform apps "strong consideration"; we are Web-only today |
| 1st / 2nd Runner-up | $7,000 / $4,000 | Long shot, same reason |
| **Best Web/Chrome App** | **$3,000** | **Primary target.** Realistic contender (gut estimate 10–25% to win) if Nano works on video and the demo is strong |
| Best Android / Best iOS | $3,000 each | Not ours unless we build a native app (see ROADMAP "Option: iOS") |

Every project is automatically in the overall ranking. Whether one project can win two prizes was NOT checked in the rules.

## The problem we solve
> **Update 2026-11-29 (Session 3, DECISIONS #26):** the lead story is now **"Did you answer them?"** — Gemini Nano
> reads the message you are replying to *on-device only*, lists what they asked, and ticks each ask off live as you
> type; "They will hear" shows how your reply lands; **Fill the gap** (cloud) gets your draft + the asks, never their
> text. The tone checker / send guard below is the second half of the story. Why it is hybrid-native: a stranger's
> message is the most private text on screen, so it may only be read on-device.

People send messages they regret: the 11 pm Slack reply, the passive-aggressive "per my last email", the curt answer
to a client. It damages relationships and reputations, and sending can't be undone.

**Simmer** (Chrome extension + web app/PWA) reads the message **while you type** in Gmail, Slack, LinkedIn, Discord
and Outlook: heat score 0–100, tone, the exact phrases that hurt. **Cool it down** gives 3 calmer versions that keep the
meaning; **Replace** inserts one. A **send guard** holds back a "boiling" message for a few seconds.

**Why hybrid is essential, not a checkbox:** checking on every typing pause = hundreds of calls per day. In the cloud
that is expensive and uploads every emotional draft. On-device (Gemini Nano) it is free, instant and private. The cloud
is used only for the rare, user-triggered, quality-critical rewrite (and, with consent, as a throttled fallback).

## Competitors
**Commercial:** Grammarly (tone detector, rewrites), Gemini in Gmail ("Help me write"), Copilot Coaching in Outlook.
Our differences: they are cloud-only (drafts go to a server), check on request rather than continuously, none blocks a
hot send, none shows the user where each request ran.

**Inside the hackathon (public entries seen on Nov 28):** many "scrub PII on-device, then cloud" privacy tools
(PII-Zero, Cordon, Privacy Router, NOAI Hybrid, Lapor72), form/document extraction (Pastewise, FormSathi,
Syllabus → Term), a menu allergy checker, a detective game (Cold Case Lab), a citation checker (Footing).
No live "regret guard" where people actually type was found — but most teams submit on the last day.

## Our strengths / weaknesses
Strengths: complete product (not a demo); works on real sites; transparent hybrid (badges, ledger, consent, private
mode); 3 Firebase products (AI Logic, App Check, Remote Config); tests (88 unit + 9 e2e incl. real Firebase);
security-reviewed; matches exactly what the judge's team promotes; Nano verified in the extension (2026-11-29);
"Did you answer them?" is a new job, not just a tone score.

Weaknesses: tone checking is a known category; Web-only; no video yet; live-site behaviour
(Gmail/Slack/LinkedIn, Gmail auto-capture, context menu) not verified by hand.

## What moves the score most (in order)
1. ~~Nano ON-DEVICE badge working~~ — done 2026-11-29.
2. Video: first 30 s = a client email asks two things, you reply to one, Simmer shows "1 unanswered" and
   "They will hear…", Fill the gap adds the missing answer; then the hot-send guard.
3. A zero-install link for judges (Firebase Hosting).
4. Only then: iOS (multi-platform) — see ROADMAP.

## Can it ship as a real product?
Yes, after: Chrome Web Store listing ($5, review 1+ days), a production App Check provider for the extension (custom
provider backed by a Cloud Function; needs Blaze billing), a privacy policy, and a business model for cloud usage
(users without Nano cost money). See ROADMAP "After the hackathon".

## Browsers
- **Chrome desktop:** full product (Nano + cloud). Load unpacked now; Web Store later.
- **Edge / Brave / Arc / Dia (Chromium):** the extension loads; no Gemini Nano → cloud (with consent) or local rules. Not tested.
- **Safari / iPhone:** the web app/PWA works cloud-only. A Safari extension would need Xcode conversion + Apple
  Developer account ($99/yr) and would still be cloud-only. Apple's on-device model (Foundation Models) is only for
  native apps → the iOS option in ROADMAP.

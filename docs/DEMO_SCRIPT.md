# 3-minute demo video script

Target: **2:50**. English voice-over (or English captions). Screen: desktop Chrome with Nano ready, window ~1280×800.
Before recording: register the App Check debug token, warm Nano up once (type anything), clear the ledger (reload),
open a second tab with `?nano=off`. Hide bookmarks bar. Zoom 110%.

| Time | On screen | Voice-over |
|---|---|---|
| 0:00–0:12 | Close-up: an angry Slack message being typed into a generic chat box | "We've all sent a message we regret. The 11 pm Slack reply. The 'per my last email'." |
| 0:12–0:22 | Simmer home page, title + tagline | "Simmer warns you — privately, on your device — before you send something you'll regret." |
| 0:22–0:50 | Click **😤 Slack rant**. Meter climbs live to ~75, phrases highlight, badge flips **ON-DEVICE · GEMINI NANO · 300 ms** | "As I type, every pause is checked by Gemini Nano, running inside Chrome through Firebase AI Logic. It costs nothing, it's instant, and this draft never leaves my laptop. It shows the heat, the tone, and exactly which words will hurt." |
| 0:50–1:05 | Point at the reason line and the ledger (on-device checks counting up, 0 B sent to cloud) | "Every request says where it ran and why. The ledger proves it: a dozen checks, zero bytes sent to the cloud." |
| 1:05–1:35 | Click **❄️ Cool it down** → badge **CLOUD · GEMINI-3.5-FLASH**, intent line + 3 versions. Click **Use this** on "direct" → meter drops to ~10 | "Rewriting well is a heavier job, so it goes to Gemini in the cloud, only when I ask. It tells me what I actually want and gives three versions that keep every fact. One click, and the heat drops." |
| 1:35–1:55 | Type a new hot line, click **Send** → "Hold on a second" with countdown | "And if I try to send something boiling, Simmer asks for ten seconds first." |
| 1:55–2:15 | Switch to the `?nano=off` tab, click **🙃 Passive-aggressive** → badge **CLOUD**, reason "Gemini Nano is unavailable… throttled" | "No Nano on this machine? The same Firebase AI Logic call falls back to the cloud automatically, throttled to protect quota, and the badge says so honestly." |
| 2:15–2:35 | Back to Nano tab, toggle **Private mode**, DevTools → Offline, type → still ON-DEVICE | "Private mode pins everything to the device. Even offline, Nano keeps protecting me; without Nano, instant local rules take over." |
| 2:35–2:50 | Architecture slide: table *Tone check → PREFER_ON_DEVICE · Rewrite → PREFER_IN_CLOUD · Private → ONLY_ON_DEVICE · App Check* | "Hundreds of private, free checks on-device. A few high-quality rewrites in the cloud. One SDK. That's Simmer." |
| 2:50–2:55 | Logo + repo URL | "Simmer. Cool down before you send." |

Recording tips
- Use QuickTime / OBS, 1080p. Add English captions in YouTube Studio (auto-captions + quick fix).
- If Nano is not available on your machine, record the on-device part on any Chrome machine that has it; do **not** fake the badge.
- Keep the mouse calm; zoom (Cmd +) into the badge when it flips.

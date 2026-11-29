# 3-minute demo video script

Target **2:50**, English voice-over (+ English captions). No title card first: the "aha" must land in 30 seconds.

**Before recording**
- Desktop Chrome with Gemini Nano **ready** (Welcome page shows "Ready"), extension loaded, cloud checks ON.
- Logged into Slack and Gmail with a test workspace / test recipient (never a real colleague).
- Reset the ledger: `chrome://extensions` → Simmer → service worker console → `chrome.storage.local.set({stats:{device:0,cloud:0,local:0,bytes:0}})`.
- Second Chrome profile WITHOUT Nano (or the web app with `?nano=off`) for the fallback shot.
- 1080p, zoom 110–125 %, hide bookmarks and notifications. Never show the App Check debug token.

| Time | On screen | Voice-over |
|---|---|---|
| 0:00–0:08 | Real Slack. Typing: *"per my last message, this is the THIRD time the deploy broke…"*. The pill turns red mid-sentence: **ON-DEVICE**. | "It's 11 pm and I'm about to send this to a coworker." |
| 0:08–0:20 | Press **Enter**. Simmer blocks it: **Hold on — this reads 82/100**. Click **❄️ Cool it down** → badge **CLOUD**, three versions. Click **Replace** on *warm* → text swaps in Slack, pill goes green, press Enter, it sends. | "Simmer caught it before Slack did. One click, and I'm sending the version I'd actually be proud of." |
| 0:20–0:32 | Gmail compose: same pill while typing a curt reply to a client; open the card: hot phrases + tip. | "It works where I actually write: Gmail, Slack, LinkedIn, Discord, Outlook." |
| 0:32–0:55 | Open the card's route line: **ON-DEVICE · GEMINI NANO** + ms; then the popup ledger: *N on-device checks · $0 · 0 B sent*. | "Here's the hybrid part. Every pause in typing is checked by Gemini Nano, inside Chrome, through Firebase AI Logic. That's hundreds of checks a day — free, instant, and my draft never leaves this laptop." |
| 0:55–1:20 | Click **Cool it down** again: badge **CLOUD · GEMINI-3.5-FLASH-LITE · ~1.3 s**. Show "What you want: …" line. | "Rewriting well is a different job. It's rare, I ask for it, and quality matters — so that goes to Gemini in the cloud. Same SDK, different inference mode." |
| 1:20–1:45 | Switch to the profile without Nano. Welcome page: Nano "Not available here", **Cloud checks** toggle OFF → pill says LOCAL with the reason; turn it ON → pill says **CLOUD**, "throttled to 1 check / 6 s". | "No Nano? Nothing leaves your computer until you say so. With consent, Firebase AI Logic falls back to the cloud — throttled, and the badge always tells you where it ran." |
| 1:45–2:05 | Toggle **Private mode** in the popup → rewrite runs ON-DEVICE, ledger bytes stop growing. | "Private mode pins everything to the device. The promise is enforced by the inference mode, not by a checkbox." |
| 2:05–2:25 | Firebase console: Remote Config `cloud_checks_enabled` → false → publish; pill now says "paused by the operator". | "And for whoever runs it: Remote Config can swap cloud models or pause cloud checks for everyone, without shipping an update. App Check protects every call." |
| 2:25–2:45 | Architecture slide: *content script → service worker → offscreen engine (Firebase AI Logic: PREFER_ON_DEVICE / PREFER_IN_CLOUD / ONLY_ON_DEVICE) · App Check · Remote Config*. Same core powers the web app + PWA. | "One hybrid core, three surfaces: the extension, the web app, and a PWA that falls back to the cloud on phones." |
| 2:45–2:55 | Logo + repo URL. | "Simmer. Cool down before you send." |

**Rules**
- Record the on-device shots on a machine where Nano really runs. Never fake a badge.
- If Slack/Gmail editors misbehave on the day, record on the Welcome page "Try it right here" box (same code path) and say so in captions.
- Re-measure the ms numbers you say out loud; the 1.3 s rewrite figure came from `docs/PROGRESS.md`.

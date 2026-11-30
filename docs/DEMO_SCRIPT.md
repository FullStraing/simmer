# 3-minute demo video script

Target **2:50**, English voice-over (+ English captions). No title card first: the "aha" (an unanswered question
caught before Send) must land in 30 seconds. Story: DECISIONS #26, "Did you answer them?".

**Before recording**
- Desktop Chrome with Gemini Nano **ready** (Welcome page shows "Ready"), extension reloaded, cloud checks ON.
- Warm Nano up first: read one message and run one check off-camera (the first read is cold, ~8 s).
- Gmail with a test sender (never a real colleague). Send yourself the "Dana" email from the Welcome page:
  *"Hi, I still haven't received the Q3 numbers. Can you send them by Friday? Our board meets Monday and I need to
  know who owns the Berlin launch now."* Slack test workspace with one incoming message for the context-menu shot.
- Reset the ledger: `chrome://extensions` → Simmer → service worker console →
  `chrome.storage.local.set({stats:{device:0,cloud:0,local:0,bytes:0,threadReads:0,threadBytes:0}})`.
- No-Nano shot: the web app with `?nano=off` (pill "Nano: off (demo ?nano=off)"). A second Chrome profile does NOT
  work: the Nano flag and model are per Chrome install, not per profile. Remote Config shot: set
  `cloud_checks_enabled=false` before recording and reload the extension (it is read at engine start).
- 1080p, zoom 110–125 %, hide bookmarks and notifications. Never show the App Check debug token.
- Gmail auto-capture is not hand-tested yet (RISKS R11): rehearse 0:00–0:50 first. If it picks the wrong message, open
  on the Welcome page demo (same code path, same Dana email) or use the context menu, and say so in captions.
- The guard prints the unanswered asks; check it reads cleanly before recording.

| Time | On screen | Voice-over |
|---|---|---|
| 0:00–0:10 | Gmail: Dana's email open. Click Reply. The card shows **They asked**: ○ *Send Q3 numbers by Friday* · ○ *Who owns the Berlin launch*, and in blue *"Read on your device. Never sent."* | "A client asked me two things. Simmer read her email with Gemini Nano, on this laptop, and listed them." |
| 0:10–0:25 | Type: *"Per my last email, I already sent them. Seriously?!"* Pill turns red: **1 unanswered**. Card: ✓ Q3 numbers · ○ Berlin launch; **They will hear**: *"You think I'm not paying attention."*; *"They're at 20, you're at 75: you're escalating."* | "I answered one, forgot the other, and this is how she'll hear me." |
| 0:25–0:40 | Press **Cmd+Enter**. Red banner: **Hold on. This will sound heated.** *You also haven't answered: Who owns the Berlin launch.* Click **Fill the gap** → *Written in the cloud · Gemini 3.5 Flash Lite*, Firm / Warm / Brief, with **[add who owns the Berlin launch]**. | "Simmer stops the send. Fill the gap writes a calm reply that answers both, and where I didn't give a fact, it leaves a blank instead of inventing one." |
| 0:40–0:50 | **Replace** on *Warm* → text lands in Gmail; type the name into the placeholder; all ✓, pill green; send. | "I fill in one name, and now I'm sending the reply I meant." |
| 0:50–1:15 | Card footer: *Checked on your device · Gemini Nano · 1.x s*; the blue line *"Read on your device. Never sent."* (hover shows the bytes). Popup ledger: on-device checks · $0, 1 cloud call, X B sent to cloud, and *Their messages read on-device: 1 · X B, none sent.* | "Here's the hybrid part. Her email is someone else's words; it's read only by Gemini Nano, through Firebase AI Logic in on-device-only mode. Every pause in my typing is checked there too: free, instant, private. The only bytes that left were my draft and two asks." |
| 1:15–1:35 | Back on the Fill the gap result: *Written in the cloud · Gemini 3.5 Flash Lite · 1.x s* (say the number on screen), "Your goal: …" line. | "Rewriting well is a different job: rare, I ask for it, quality matters. So it goes to Gemini in the cloud, with my draft and the two asks I saw on screen. Never her email." |
| 1:35–1:55 | Slack: select an incoming message → right-click **Simmer: I'm replying to this** → card shows its asks; type a reply, ticks update. | "It works where I write: Gmail picks the message automatically; in Slack or LinkedIn I just right-click it." |
| 1:55–2:15 | Web app with `?nano=off`: pill "Nano: off (demo ?nano=off)"; paste Dana's email into **Replying to someone?** → it explains it can't read without Gemini Nano; type a draft → badge *Cloud · Gemini 3.5 Flash Lite*, the reason says "Throttled to 1 check / 6s". | "No Nano? Then Simmer doesn't read their message at all: there is no cloud fallback for someone else's words. My own draft goes to the cloud only if I allow it." |
| 2:15–2:30 | Popup **Private mode** on → Fill the gap shows *Written on your device · Gemini Nano*, "sent to cloud" doesn't move. Then the Firebase console Remote Config screen with `cloud_checks_enabled = false` (pre-set) and, on a no-Nano setup, the card reason "Cloud checks are paused by the operator (Firebase Remote Config)." | "Private mode pins everything to the device; it's enforced by the inference mode. And Remote Config lets the operator swap models or pause cloud checks for everyone without shipping an update, with App Check on every call." |
| 2:30–2:45 | Architecture slide: *their message → Nano (ONLY_ON_DEVICE) → asks · draft → Nano (PREFER_ON_DEVICE) → ✓/○ + heat · Fill the gap → Gemini (PREFER_IN_CLOUD) gets draft + asks*. Same core in the web app + PWA. | "Reading is private and frequent, so it's on-device. Writing is rare and careful, so it's in the cloud. One hybrid core, three surfaces." |
| 2:45–2:55 | Logo + repo URL. | "Simmer. Answer them, calmly, before you send." |

**Rules**
- Record the on-device shots on a machine where Nano really runs. Never fake a badge or a tick.
- Say only numbers you measured on the recording machine (ms, ledger); the ~1.3 s rewrite figure is from `docs/PROGRESS.md`.
- If a heat value or a tick differs from the script on the day, say what is on screen, not what is written here.

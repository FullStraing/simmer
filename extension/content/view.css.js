// Styles for the in-page UI. Lives inside a shadow root, so host-page CSS can't leak in or out.
// Look: plain white card, one bright colour per meaning (green = fine/answered, amber = check this, red = heated,
// blue = on your device, violet = cloud). No all-caps labels, no gradients, no jargon in the main view.
export const CSS = `
:host { all: initial; }
* { box-sizing: border-box; font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; }
.root {
  --bg: #ffffff; --ink: #15161a; --muted: #6b6f76; --line: #e8e9ec; --soft: #f5f6f8;
  --green: #12b76a; --amber: #ffb020; --amber-ink: #8a5a00; --red: #f04438; --blue: #2e6bff; --violet: #7a5af8; --grey: #8a8f98;
  position: fixed; z-index: 2147483646; top: 0; left: 0; color: var(--ink);
}
@media (prefers-color-scheme: dark) {
  .root { --bg: #1b1c20; --ink: #f2f3f5; --muted: #a3a7ae; --line: #2f3137; --soft: #24262b; --amber-ink: #ffcf70; }
}
[hidden] { display: none !important; }
p { margin: 0; }

/* ---------- pill: one solid colour = how it sounds ---------- */
.pill {
  --c: var(--green); --on: #fff;
  display: inline-flex; align-items: center; gap: 7px; height: 28px; padding: 0 5px 0 11px;
  border-radius: 999px; border: none; background: var(--c); color: var(--on);
  box-shadow: 0 4px 14px rgba(0,0,0,.18); cursor: pointer; font-size: 12.5px; font-weight: 700;
  transition: transform .15s ease, background-color .25s ease;
}
.pill:hover { transform: translateY(-1px); }
.pill[data-level="warm"] { --c: var(--amber); --on: #2b1d00; }
.pill[data-level="hot"] { --c: var(--red); }
.pill.is-pending .num { animation: pulse 1s ease-in-out infinite; }
@keyframes pulse { 50% { opacity: .4; } }
.num { font-variant-numeric: tabular-nums; font-weight: 800; }
.tone { font-weight: 600; }
.miss { background: var(--bg); color: var(--amber-ink); border-radius: 999px; padding: 2px 8px; font-size: 11.5px; }
.pill .chip { background: rgba(255,255,255,.24); color: inherit; border-radius: 999px; padding: 3px 8px; font-size: 11px; font-weight: 600; }
.pill[data-level="warm"] .chip { background: rgba(0,0,0,.1); }
.pill:focus-visible, button:focus-visible, select:focus-visible { outline: 2px solid var(--blue); outline-offset: 2px; }

/* ---------- card ---------- */
.card {
  position: fixed; width: 344px; max-height: min(600px, calc(100vh - 24px)); overflow: auto;
  background: var(--bg); border: 1px solid var(--line); border-radius: 16px; padding: 14px 16px 12px;
  box-shadow: 0 20px 50px rgba(16,18,24,.18); font-size: 13.5px; line-height: 1.45;
  display: grid; gap: 14px;
}
.card[data-level="cool"] { --level: var(--green); } .card[data-level="warm"] { --level: var(--amber); } .card[data-level="hot"] { --level: var(--red); }
.head { display: flex; align-items: center; gap: 8px; }
.brand { font-weight: 800; font-size: 15px; flex: 1; display: inline-flex; align-items: center; gap: 7px; }
.brand img { border-radius: 6px; }
select { font: inherit; font-size: 12.5px; color: var(--ink); background: var(--soft); border: none; border-radius: 999px; padding: 5px 10px; cursor: pointer; }
.x { border: none; background: none; color: var(--muted); font-size: 20px; line-height: 1; cursor: pointer; padding: 2px 4px; border-radius: 6px; }
.x:hover { background: var(--soft); color: var(--ink); }
.h { display: block; font-size: 12.5px; font-weight: 700; color: var(--muted); }

/* They asked */
.thread { background: var(--soft); border-radius: 12px; padding: 12px; display: grid; gap: 8px; }
.thread-head { display: flex; align-items: center; }
.thread-head .h { flex: 1; color: var(--ink); font-size: 13px; }
.link { border: none; background: none; color: var(--muted); font: inherit; font-size: 12px; cursor: pointer; padding: 0; }
.link:hover { color: var(--ink); text-decoration: underline; }
ul { list-style: none; margin: 0; padding: 0; display: grid; gap: 7px; }
.ask { display: flex; gap: 9px; align-items: flex-start; font-weight: 600; font-size: 14px; }
.tick { width: 18px; height: 18px; flex-shrink: 0; border-radius: 50%; margin-top: 1px; display: grid; place-items: center;
  font-size: 11px; font-weight: 900; color: #fff; border: 2px solid var(--amber); }
.ask.done { color: var(--muted); font-weight: 500; }
.ask.done .tick { background: var(--green); border-color: var(--green); }
.note { color: var(--muted); font-size: 12.5px; }
.privacy { display: flex; align-items: center; gap: 6px; font-size: 11.5px; color: var(--blue); font-weight: 600; }
.lock { width: 8px; height: 8px; border-radius: 50%; background: var(--blue); }

/* How it sounds */
.tone-block { display: grid; gap: 9px; }
.score { display: flex; align-items: center; gap: 11px; }
.score .n { min-width: 46px; height: 46px; padding: 0 6px; border-radius: 12px; background: var(--level); color: #fff;
  display: grid; place-items: center; font-size: 22px; font-weight: 800; font-variant-numeric: tabular-nums; }
.card[data-level="warm"] .score .n { color: #2b1d00; }
.what { display: grid; }
.what strong { font-size: 16px; }
.sub { color: var(--muted); font-size: 12.5px; }
.bar { height: 6px; border-radius: 99px; background: var(--soft); overflow: hidden; }
.fill { height: 100%; background: var(--level); border-radius: 99px; transition: width .3s ease; }
.compare { font-size: 12.5px; color: var(--muted); }
.compare.up { color: var(--red); font-weight: 600; }
.hears { margin: 0; padding: 10px 12px; border-radius: 12px; background: var(--soft); border-left: 4px solid var(--level); display: grid; gap: 3px; }
.hears q { font-size: 15.5px; font-weight: 700; line-height: 1.35; }
.tip { padding: 10px 12px; border-radius: 12px; background: var(--soft); }
.marks { display: flex; flex-wrap: wrap; gap: 6px; }
mark { background: #ffe4e1; color: #b42318; border-radius: 6px; padding: 1px 6px; font-weight: 600; font-size: 12.5px; }
@media (prefers-color-scheme: dark) { mark { background: #4a1f1c; color: #ffb4ab; } }

/* Buttons */
.actions { display: flex; gap: 8px; }
.btn { font: inherit; font-weight: 700; font-size: 13px; border-radius: 10px; padding: 9px 14px; cursor: pointer; border: 1.5px solid transparent; }
.btn:disabled { opacity: .45; cursor: not-allowed; }
.primary { background: var(--ink); color: var(--bg); }
.primary:hover:not(:disabled) { opacity: .88; }
.ghost { background: transparent; color: inherit; border-color: currentColor; }
.wide { width: 100%; padding: 11px 14px; font-size: 14px; }
.small { padding: 6px 11px; font-size: 12.5px; border-radius: 8px; }

/* Guard banners: bright, short, two buttons */
.guard { border-radius: 12px; padding: 12px; display: grid; gap: 8px; background: var(--red); color: #fff; }
.guard strong { font-size: 15px; }
.guard .primary { background: #fff; color: #b42318; flex: 1; }
.guard .ghost { border-color: rgba(255,255,255,.7); }
.guard.soft { background: var(--amber); color: #2b1d00; }
.guard.soft .primary { background: #2b1d00; color: #fff; }
.guard.soft .ghost { border-color: rgba(43,29,0,.5); }

/* Rewrites */
.rewrites { display: grid; gap: 10px; }
.intent { font-weight: 600; }
.versions { display: grid; gap: 8px; }
.ver { border: 1.5px solid var(--line); border-radius: 12px; padding: 10px 12px; display: grid; gap: 6px; }
.ver p { white-space: pre-wrap; }
.style { font-size: 12px; font-weight: 800; color: var(--blue); }
.ver-warm .style { color: #e8590c; } .ver-brief .style { color: var(--violet); }
.ver-actions { display: flex; gap: 6px; }
.slot { background: #fff1c2; color: #6b4500; border-radius: 5px; padding: 0 4px; font-weight: 600; }
@media (prefers-color-scheme: dark) { .slot { background: #4a3a10; color: #ffe08a; } }
.skeleton { height: 64px; border-radius: 12px; background: var(--soft); animation: pulse 1.2s ease-in-out infinite; }

/* Footer: where it ran, in one quiet line */
.foot { display: grid; gap: 3px; border-top: 1px solid var(--line); padding-top: 10px; }
.route { display: flex; align-items: center; gap: 7px; font-size: 12px; font-weight: 600; color: var(--muted); }
.src-dot { width: 8px; height: 8px; border-radius: 50%; background: var(--grey); flex-shrink: 0; }
.route.src-device .src-dot { background: var(--blue); } .route.src-device { color: var(--blue); }
.route.src-cloud .src-dot { background: var(--violet); } .route.src-cloud { color: var(--violet); }
.route.src-error .src-dot { background: var(--red); }
.reason { color: var(--muted); font-size: 12px; }
.fine { color: var(--muted); font-size: 11px; }
.notice { font-size: 12.5px; font-weight: 600; color: var(--blue); }
.err { color: var(--red); font-weight: 600; }
.sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
@media (prefers-reduced-motion: reduce) { * { animation: none !important; transition: none !important; } }
`;

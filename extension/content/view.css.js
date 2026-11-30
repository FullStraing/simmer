// Styles for the in-page UI. Lives inside a shadow root, so host-page CSS can't leak in or out.
export const CSS = `
:host { all: initial; }
* { box-sizing: border-box; font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; }
.root {
  --bg: #ffffff; --ink: #1d1b19; --muted: #6f6a63; --line: #e8e2d9; --soft: #faf8f4;
  --cool: #1f9d8a; --warm: #d98a0b; --hot: #d6453d; --device: #2563eb; --cloud: #7c3aed; --local: #57534e;
  position: fixed; z-index: 2147483646; top: 0; left: 0; color: var(--ink);
}
@media (prefers-color-scheme: dark) {
  .root { --bg: #1f1d1b; --ink: #f3efe8; --muted: #b3ada4; --line: #3a3632; --soft: #282522; }
}
[hidden] { display: none !important; }

.pill {
  display: inline-flex; align-items: center; gap: 6px; height: 26px; padding: 0 9px 0 7px;
  border-radius: 999px; border: 1px solid var(--line); background: var(--bg); color: var(--ink);
  box-shadow: 0 2px 10px rgba(0,0,0,.12); cursor: pointer; font-size: 12px; font-weight: 700;
  transition: transform .15s ease, border-color .2s;
}
.pill:hover { transform: translateY(-1px); }
.pill:focus-visible, button:focus-visible, select:focus-visible { outline: 2px solid var(--device); outline-offset: 2px; }
.dot { width: 9px; height: 9px; border-radius: 50%; background: var(--level, var(--cool)); }
.pill.is-pending .dot { animation: pulse 1s ease-in-out infinite; }
@keyframes pulse { 50% { opacity: .35; } }
.num { font-variant-numeric: tabular-nums; color: var(--level, var(--cool)); }
.tone { font-weight: 600; color: var(--muted); }
.chip { font-size: 9.5px; letter-spacing: .05em; padding: 2px 6px; border-radius: 5px; color: #fff; background: var(--local); }
.src-device { background: var(--device); } .src-cloud { background: var(--cloud); } .src-pending { background: #a8a29e; } .src-error { background: var(--hot); }
[data-level="cool"] { --level: var(--cool); } [data-level="warm"] { --level: var(--warm); } [data-level="hot"] { --level: var(--hot); }
.pill[data-level="hot"] { border-color: var(--hot); }

.card {
  position: fixed; width: 344px; max-height: min(560px, calc(100vh - 24px)); overflow: auto;
  background: var(--bg); border: 1px solid var(--line); border-radius: 14px; padding: 14px;
  box-shadow: 0 18px 50px rgba(0,0,0,.22); font-size: 13px; line-height: 1.45;
}
.head { display: flex; align-items: center; gap: 8px; margin-bottom: 10px; }
.brand { font-weight: 800; font-size: 14px; flex: 1; display: inline-flex; align-items: center; gap: 6px; }
.brand img { border-radius: 5px; }
select { font: inherit; font-size: 12px; color: var(--ink); background: var(--soft); border: 1px solid var(--line); border-radius: 8px; padding: 3px 6px; }
.x { border: none; background: none; color: var(--muted); font-size: 18px; cursor: pointer; padding: 0 4px; }
.big { display: flex; align-items: baseline; gap: 8px; }
.big .n { font-size: 34px; font-weight: 800; letter-spacing: -.03em; color: var(--level); line-height: 1; }
.big .lbl { font-weight: 700; color: var(--level); }
.bar { height: 8px; border-radius: 99px; background: linear-gradient(90deg,#d8efe9,#fbe7c4 50%,#f8d2ce); margin: 8px 0 10px; overflow: hidden; }
.fill { height: 100%; background: var(--level); border-radius: 99px; transition: width .3s ease; }
.route { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.route .chip { font-size: 10px; padding: 3px 7px; }
.ms { color: var(--muted); font-size: 11.5px; }
.reason { color: var(--muted); font-size: 12px; margin: 6px 0 0; }
.tip { margin: 10px 0 0; padding: 8px 10px; border-left: 3px solid var(--cool); background: var(--soft); border-radius: 6px; }
.sec { font-size: 10.5px; text-transform: uppercase; letter-spacing: .07em; color: var(--muted); margin: 12px 0 6px; font-weight: 700; }
ul { list-style: none; margin: 0; padding: 0; display: grid; gap: 5px; }
mark { background: #fde2df; color: #8b2c26; border-radius: 4px; padding: 0 3px; }
.actions { display: flex; gap: 8px; margin-top: 12px; }
.btn { font: inherit; font-weight: 700; font-size: 12.5px; border-radius: 9px; padding: 8px 12px; cursor: pointer; border: 1px solid transparent; }
.btn:disabled { opacity: .5; cursor: not-allowed; }
.primary { background: #e8f6f3; color: #0f6b5c; border-color: #bfe5dc; flex: 1; }
.ghost { background: transparent; color: var(--ink); border-color: var(--line); }
.danger { background: var(--hot); color: #fff; }
.guard { background: #fdecea; color: #7f1d1d; border: 1px solid #f6c9c4; border-radius: 10px; padding: 10px; margin-bottom: 10px; }
@media (prefers-color-scheme: dark) { .guard { background: #3b1d1b; color: #fecaca; border-color: #7f1d1d; } .primary { background: #12352f; color: #a7f3d0; border-color: #1f5c51; } }
.guard strong { display: block; margin-bottom: 6px; }
.guard.soft { background: #fff7e8; color: #7a4a05; border-color: #f3d9a4; }
@media (prefers-color-scheme: dark) { .guard.soft { background: #33270f; color: #fde4b0; border-color: #6b4e14; } }
.versions { display: grid; gap: 8px; }
.ver { border: 1px solid var(--line); border-radius: 10px; padding: 10px; display: grid; gap: 8px; }
.ver-head { display: flex; align-items: center; justify-content: space-between; gap: 6px; }
.style { font-size: 10.5px; text-transform: uppercase; letter-spacing: .07em; font-weight: 800; color: var(--cool); }
.ver p { margin: 0; white-space: pre-wrap; }
.intent { font-weight: 600; margin: 4px 0 8px; }
.skeleton { height: 54px; border-radius: 10px; background: linear-gradient(90deg, var(--soft), var(--line), var(--soft)); background-size: 200% 100%; animation: shimmer 1.2s linear infinite; }
@keyframes shimmer { to { background-position: -200% 0; } }
.notice { margin-top: 10px; font-size: 12px; font-weight: 600; color: var(--device); }
.err { color: var(--hot); font-weight: 600; }
.foot { margin-top: 12px; font-size: 11px; color: var(--muted); }
.miss { font-size: 10.5px; color: var(--warm); border: 1px solid var(--warm); border-radius: 999px; padding: 0 6px; }
.thread { border: 1px solid var(--line); background: var(--soft); border-radius: 10px; padding: 10px; margin-bottom: 12px; }
.thread-head { display: flex; align-items: center; gap: 8px; }
.thread-head .sec { margin: 0; flex: 1; }
.link { border: none; background: none; color: var(--muted); font: inherit; font-size: 11.5px; cursor: pointer; text-decoration: underline; padding: 0; }
.asks { margin: 8px 0 0; gap: 6px; }
.ask { display: flex; gap: 8px; align-items: baseline; font-weight: 600; }
.tick { width: 16px; flex-shrink: 0; text-align: center; font-weight: 800; }
.ask.done { color: var(--muted); } .ask.done .tick { color: var(--cool); }
.ask.missing .tick { color: var(--warm); }
.thread-note { margin: 8px 0 0; color: var(--muted); font-size: 12px; }
.compare { margin: 8px 0 0; font-size: 12px; font-weight: 600; }
.compare.up { color: var(--hot); }
.privacy { margin: 6px 0 0; font-size: 11px; color: var(--muted); }
.hears { margin: 10px 0 0; display: grid; gap: 2px; }
.hears .sec { margin: 0; }
.hears q { font-size: 15px; font-weight: 700; line-height: 1.35; }
.marks { margin: 8px 0 10px; display: flex; flex-wrap: wrap; gap: 6px; }
.sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
@media (prefers-reduced-motion: reduce) { * { animation: none !important; transition: none !important; } }
`;

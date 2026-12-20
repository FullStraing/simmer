// Content controller: watches the focused editor, scores every keystroke locally, asks the engine
// (Firebase AI Logic via background → offscreen) on pauses, and guards the site's send gesture.

import { scoreLexicon } from '../core/lexicon.js';
import { resolveHeat, HOT_THRESHOLD } from '../core/validate.js';
import { resolveCoverage, missingAsks, guardKind } from '../core/thread.js';
import { findTheirMessage, selectionText } from './their-message.js';
import { siteFor, isSendKey, isEligibleEditor } from './sites.js';
import { findEditor, editorFacts, getText, replaceText } from './editor.js';
import { createView } from './view.js';

const CHECK_DEBOUNCE_MS = 700;
const GUARD_SECONDS = 5;
const BYPASS_MS = 20000;
const POSITION_MS = 400;
const GUARD_EVENTS = Object.freeze(['pointerdown', 'mousedown', 'mouseup', 'click']);

const IDLE_REWRITE = Object.freeze({ status: 'idle' });
const NO_GUARD = Object.freeze({ open: false, secondsLeft: 0, kind: null });
// Their message is never kept here, only what Nano made of it (asks + heat) and where it came from.
const NO_THREAD = Object.freeze({ status: 'none', asks: Object.freeze([]) });
const INITIAL = Object.freeze({
  text: '', lastAi: null, source: 'local', modelName: '', ms: undefined,
  reason: 'Every pause in typing is checked. On-device when possible.',
  audience: 'coworker', cardOpen: false, rewrite: IDLE_REWRITE, thread: NO_THREAD,
  guard: NO_GUARD, notice: ''
});

export async function start({ siteId } = {}) {
  const site = siteId ? { ...siteFor('localhost'), id: siteId } : siteFor(location.hostname);
  // Settings come from the service worker: chrome.storage is TRUSTED_CONTEXTS-only, content scripts can't read it.
  const prefs = await chrome.runtime.sendMessage({ type: 'simmer:prefs', payload: { siteId: site.id } }).catch(() => null);
  let enabled = prefs?.enabled !== false;
  let state = Object.freeze({ ...INITIAL, audience: prefs?.audience || site.audience });
  let active = null;
  let checkTimer = null;
  let guardTimer = null;
  let seq = 0;
  let bypassUntil = 0;
  let lastTheirText = '';
  let threadSeq = 0;

  const setState = (patch) => { state = Object.freeze({ ...state, ...patch }); };
  const view = createView({
    onToggle: () => { setState({ cardOpen: !state.cardOpen, notice: '' }); render(); if (state.cardOpen) view.focusCard(); },
    onClose: closeCard,
    onAudience: (audience) => {
      setState({ audience, lastAi: null });
      chrome.runtime.sendMessage({ type: 'simmer:set-audience', payload: { siteId: site.id, audience } }).catch(() => {});
      onText();
    },
    onCoolDown: coolDown,
    onForgetThread: () => { lastTheirText = ''; threadSeq += 1; setState({ thread: NO_THREAD, lastAi: null }); onText(); },
    onReplace: (i) => applyVersion(i),
    onCopy: (i) => copyVersion(i),
    onGuardCool: () => { stopGuard(); coolDown(); },
    onGuardSend: () => {
      stopGuard();
      bypassUntil = Date.now() + BYPASS_MS;
      setState({ notice: 'Send unlocked for 20 s: press Send (or Enter) again.' });
      render();
      active?.focus();
    }
  });

  // ---------- derived ----------
  const heatNow = () => resolveHeat(state.lastAi, scoreLexicon(state.text), state.text);
  const asksNow = () => (state.thread.status === 'done' ? state.thread.asks : []);
  const coverageNow = () => resolveCoverage(asksNow(), state.lastAi, state.text);
  const viewState = () => {
    const h = heatNow();
    const coverage = coverageNow();
    return {
      ...state, heat: h.heat, tone: h.tone, flags: h.flags, tip: h.tip, readsAs: h.readsAs,
      coverage, missing: missingAsks(coverage), canRewrite: state.text.trim().length >= 12
    };
  };
  const rect = () => (active?.isConnected ? active.getBoundingClientRect() : null);
  function render() { view.render(viewState(), rect()); }

  // ---------- engine ----------
  async function send(type, payload) {
    try {
      return await chrome.runtime.sendMessage({ type, payload });
    } catch (error) {
      const stale = /context invalidated/i.test(String(error?.message));
      return { error: stale ? 'Simmer was updated. Reload this page to reconnect.' : 'Simmer engine is unavailable right now.' };
    }
  }

  async function runCheck(mySeq) {
    const text = state.text;
    if (mySeq !== seq || !text.trim()) return;
    const res = await send('simmer:check', { text, audience: state.audience, asks: asksNow() });
    if (mySeq !== seq || text !== state.text) return; // superseded by newer typing
    if (res?.disabled) { enabled = false; active = null; setState({ ...INITIAL, audience: state.audience }); render(); return; }
    if (res?.error) { setState({ source: 'error', reason: res.error }); render(); return; }
    if (res.source === 'defer') {
      setState({ source: 'local', reason: res.reason });
      checkTimer = setTimeout(() => runCheck(mySeq), res.deferMs);
    } else {
      setState({
        lastAi: res.ai ? Object.freeze({ text, result: res.ai }) : state.lastAi,
        source: res.source, modelName: res.modelName || '', ms: res.ms, reason: res.reason
      });
    }
    render();
  }

  function onText() {
    if (!active || !enabled) return;
    seq += 1;
    clearTimeout(checkTimer);
    const text = getText(active);
    setState({ text, source: text.trim() ? 'pending' : 'local', notice: '' });
    render();
    if (text.trim()) {
      const mySeq = seq;
      checkTimer = setTimeout(() => runCheck(mySeq), CHECK_DEBOUNCE_MS);
    }
  }

  // ---------- their message (on-device only) ----------
  async function readThread(theirText, origin) {
    if (!enabled || !theirText || theirText === lastTheirText) return;
    lastTheirText = theirText;
    const mine = ++threadSeq;
    setState({ thread: Object.freeze({ status: 'reading', asks: Object.freeze([]), origin }) });
    render();
    const res = await send('simmer:thread', { context: theirText });
    if (mine !== threadSeq) return;
    if (res?.disabled) { enabled = false; lastTheirText = ''; setState({ thread: NO_THREAD }); render(); return; }
    if (res?.error || !Array.isArray(res?.asks)) lastTheirText = ''; // allow a retry on refocus (e.g. once Nano is ready)
    const thread = res?.error || !Array.isArray(res?.asks)
      ? Object.freeze({ status: res?.error === 'needs-nano' ? 'needs-nano' : 'error', asks: Object.freeze([]), origin, reason: res?.reason || res?.error || 'Could not read their message.' })
      : Object.freeze({ status: 'done', asks: res.asks, heat: res.heat, ms: res.ms, theirBytes: res.theirBytes, origin });
    setState({ thread, lastAi: null });
    onText(); // re-check the draft against their asks
  }

  // The context menu ("Simmer: I'm replying to this") works on every supported site, including Slack and LinkedIn.
  chrome.runtime.onMessage.addListener((msg, sender) => {
    if (sender.id !== chrome.runtime.id || sender.tab || msg?.type !== 'simmer:their-message') return false;
    readThread(selectionText(msg.text), 'selection');
    return false;
  });

  // ---------- rewrite ----------
  async function coolDown() {
    if (state.rewrite.status === 'loading' || !state.text.trim()) return;
    setState({ cardOpen: true, rewrite: Object.freeze({ status: 'loading' }), notice: '' });
    render();
    const res = await send('simmer:rewrite', { text: state.text, audience: state.audience, asks: asksNow() });
    if (res?.disabled) { enabled = false; active = null; setState({ ...INITIAL, audience: state.audience }); render(); return; }
    setState({
      rewrite: res?.error
        ? Object.freeze({ status: 'error', error: res.error })
        : Object.freeze({ status: 'done', ...res.result, source: res.source, modelName: res.modelName, ms: res.ms, reason: res.reason })
    });
    render();
  }

  async function applyVersion(i) {
    const version = state.rewrite.versions?.[i];
    if (!version || !active) return;
    const outcome = await replaceText(active, version.text);
    const notice = outcome === 'replaced' ? 'Replaced. Watch the heat drop.'
      : outcome === 'copied' ? 'This editor blocked direct insertion. Copied: press ⌘V / Ctrl+V to paste.'
        : 'Could not insert the text. Use Copy instead.';
    setState({ lastAi: null, rewrite: IDLE_REWRITE });
    onText();
    setState({ notice, cardOpen: true });
    render();
  }

  async function copyVersion(i) {
    const version = state.rewrite.versions?.[i];
    if (!version) return;
    try {
      await navigator.clipboard.writeText(version.text);
      setState({ notice: 'Copied.' });
    } catch {
      setState({ notice: 'Copy failed: select the text and copy it.' });
    }
    render();
  }

  // ---------- guard ----------
  function closeCard() {
    stopGuard();
    setState({ cardOpen: false, notice: '' });
    render();
    active?.focus();
  }

  function stopGuard() {
    clearInterval(guardTimer);
    setState({ guard: NO_GUARD });
  }

  // 'hot': a countdown before Send anyway. 'missed' (calm, but asks unanswered): a soft nudge, Send anyway at once.
  function openGuard(kind) {
    // An open nudge is upgraded if the draft turned hot meanwhile, so a hot send never skips the countdown.
    if (state.guard.open && (state.guard.kind === kind || state.guard.kind === 'hot')) return;
    clearInterval(guardTimer);
    let left = kind === 'hot' ? GUARD_SECONDS : 0;
    setState({ cardOpen: true, notice: '', guard: Object.freeze({ open: true, secondsLeft: left, kind }) });
    render();
    if (left <= 0) return;
    guardTimer = setInterval(() => {
      left -= 1;
      setState({ guard: Object.freeze({ open: true, secondsLeft: Math.max(0, left), kind }) });
      render();
      if (left <= 0) clearInterval(guardTimer);
    }, 1000);
  }

  /** @returns {'hot'|'missed'|null} the guard this send attempt gets */
  const blockKind = () => {
    if (!enabled || !active || !state.text.trim() || Date.now() <= bypassUntil) return null;
    return guardKind({ heat: heatNow().heat, missing: missingAsks(coverageNow()).length, hot: HOT_THRESHOLD });
  };

  function guardSend(e) {
    const kind = blockKind();
    if (!kind) return false;
    e.preventDefault();
    e.stopImmediatePropagation();
    openGuard(kind);
    return true;
  }

  // ---------- wiring ----------
  function activate(el) {
    if (el === active) return;
    active = el;
    setState({ lastAi: null, rewrite: IDLE_REWRITE, cardOpen: false });
    const theirs = findTheirMessage(site, el);
    if (!theirs && state.thread.origin === 'page') { lastTheirText = ''; threadSeq += 1; setState({ thread: NO_THREAD }); }
    onText();
    if (theirs) readThread(theirs, 'page');
  }

  document.addEventListener('focusin', (e) => {
    const el = findEditor(e.composedPath()[0]);
    if (el && isEligibleEditor(editorFacts(el))) activate(el);
  }, true);

  document.addEventListener('input', (e) => {
    if (active && (e.target === active || active.contains(e.target))) onText();
  }, true);

  window.addEventListener('keydown', (e) => {
    const inEditor = active && (e.target === active || active.contains(e.target));
    const inSimmer = e.composedPath().some((n) => n instanceof Element && n.tagName === 'SIMMER-ROOT');
    if (e.key === 'Escape' && state.cardOpen && (inEditor || inSimmer || e.target === document.body)) {
      e.stopPropagation();
      closeCard();
      return;
    }
    if (!inEditor || !isSendKey(site, e)) return;
    if (!guardSend(e) && Date.now() <= bypassUntil) { bypassUntil = 0; setState({ notice: '' }); }
  }, true);

  if (site.sendButton) {
    GUARD_EVENTS.forEach((type) => window.addEventListener(type, (e) => {
      const button = e.target instanceof Element ? e.target.closest(site.sendButton) : null;
      if (!button) return;
      if (!guardSend(e) && type === 'click' && Date.now() <= bypassUntil) bypassUntil = 0;
    }, true));
  }

  const reposition = () => {
    if (active && !active.isConnected) { active = null; setState({ ...INITIAL, audience: state.audience }); }
    view.reposition(rect(), viewState());
  };
  window.addEventListener('scroll', reposition, true);
  window.addEventListener('resize', reposition);
  setInterval(reposition, POSITION_MS);

  // Turning Simmer off in the popup takes effect at the next pause (the engine answers { disabled: true }).
}

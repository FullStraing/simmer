// Simmer controller: wires the UI to the router, the lexicon and Firebase AI Logic.
// Flow per pause in typing:
//   1. instant local lexicon score (every keystroke, 0 ms)
//   2. router decides device | cloud | local and the debounce
//   3. Firebase AI Logic hybrid call → validated JSON → merged heat → badge with the real inferenceSource
// AI results are stored with the exact text they were computed for and never applied to other text.

import { scoreLexicon } from './js/lexicon.js';
import { planCheck, planRewrite, nanoReady } from './js/router.js';
import { parseCheckResult, parseRewriteResult, resolveHeat, HOT_THRESHOLD } from './js/validate.js';
import { friendlyError } from './js/format.js';
import { detectNano, isConfigured, loadConfig, SIMULATE_NO_NANO } from './js/env.js';
import { SAMPLES, typeInto } from './js/samples.js';
import { safeStorage } from './js/storage.js';
import * as ui from './js/ui.js';
import { resolveCoverage } from './js/thread.js';
import { createThreadReader, NO_THREAD } from './js/thread-reader.js';

const { els } = ui;
const GUARD_SECONDS = 10;
const NANO_POLL_MS = 3000;
const NANO_POLL_MAX = 200; // ~10 minutes of download polling
const PRIVATE_KEY = 'simmer.privateMode';

let state = Object.freeze({
  nanoStatus: 'checking',
  online: navigator.onLine,
  configured: false,
  privateMode: safeStorage.get(PRIVATE_KEY) === '1',
  lastCloudAt: 0,
  lastAi: null, // { text, result } — result applies ONLY to that exact text
  downloadProgress: 0,
  rewriting: false,
  thread: NO_THREAD, // what Nano read in their message (asks + heat); their text itself is never kept in state
  stats: Object.freeze({ device: 0, cloud: 0, local: 0, bytes: 0 })
});
const setState = (patch) => { state = Object.freeze({ ...state, ...patch }); };
const bump = (key, bytes = 0) => setState({ stats: Object.freeze({ ...state.stats, [key]: state.stats[key] + 1, bytes: state.stats.bytes + bytes }) });

let ai = null;
let checkTimer = null;
let checkSeq = 0; // bumped on every edit / audience / privacy change; results from older seqs are dropped
let inFlight = false;
let recheckQueued = false;
let cancelTyping = null;

// ---------- Rendering ----------

const draftText = () => els.draft.value;
const asksNow = () => (state.thread.status === 'done' ? state.thread.asks : []);
const currentHeat = () => resolveHeat(state.lastAi, scoreLexicon(draftText()), draftText());

function renderChrome() {
  ui.renderPills({ ...state, simulated: SIMULATE_NO_NANO });
  ui.renderNanoBanner(state.nanoStatus, state.configured, state.downloadProgress);
  ui.renderStats(state.stats);
  const text = draftText();
  const rw = rewritePlan();
  if (!state.rewriting) els.rewriteBtn.disabled = !(state.configured && rw.enabled && text.trim().length >= 12);
  els.sendBtn.disabled = !text.trim();
  els.rewritePlan.textContent = state.configured ? rw.reason : 'Rewrite needs Firebase AI Logic (see README).';
  els.charCount.textContent = `${text.length} / 3000`;
  ui.renderAsks(state.thread, resolveCoverage(asksNow(), state.lastAi, text));
}

const threadReader = createThreadReader({
  getAi: () => ai,
  canReadOnDevice: () => !SIMULATE_NO_NANO && nanoReady(state.nanoStatus),
  onChange: (thread) => {
    const asksChanged = thread.status === 'done' || thread.status === 'none';
    setState(asksChanged ? { thread, lastAi: null } : { thread });
    if (asksChanged) scheduleCheck(); else renderChrome();
  },
  log: (row) => ui.addLogRow(row)
});

const planInput = (length) => ({ ...state, online: navigator.onLine, now: Date.now(), length });
const rewritePlan = () => planRewrite(planInput(0));

function checkPlan(length) {
  if (!ai) return Object.freeze({ route: 'local', debounceMs: 0, reason: 'Firebase not configured: local rules only.' });
  const plan = planCheck(planInput(length));
  if (plan.route === 'cloud' && !ai.remote.cloudChecksEnabled) {
    return Object.freeze({ route: 'local', debounceMs: 0, reason: 'Cloud checks are paused by the operator (Firebase Remote Config). On-device and local rules still run.' });
  }
  return plan;
}

// ---------- Tone check ----------

/** Invalidate in-flight results (text, audience or privacy changed) and plan the next check. */
function scheduleCheck() {
  checkSeq += 1;
  const text = draftText();
  clearTimeout(checkTimer);
  ui.renderHeat({ ...currentHeat(), pending: Boolean(text.trim()) });
  renderChrome();
  if (!text.trim()) {
    ui.renderPath({ source: 'local', reason: 'Every pause in typing is checked. On-device when possible.' });
    return;
  }
  const plan = checkPlan(text.trim().length);
  ui.renderPath(plan.route === 'local'
    ? { source: 'local', reason: plan.reason }
    : { source: 'pending', reason: `${plan.reason} Waiting for a pause…` });
  const seq = checkSeq;
  checkTimer = setTimeout(() => runCheck(text, plan, seq), plan.route === 'local' ? 600 : plan.debounceMs);
}

function sourceReason(plan, source) {
  if (source === 'device') return 'Gemini Nano on this device: $0, ~instant, the draft never left this computer.';
  if (plan.route !== 'cloud') return 'The SDK fell back to the cloud: the on-device model could not take this request.';
  return plan.reason.startsWith('Cloud cooldown')
    ? 'Cloud check after the cooldown (throttled to save quota and keep drafts local where possible).'
    : plan.reason;
}

function finishLocal(reason) {
  bump('local');
  ui.renderHeat(currentHeat());
  ui.renderPath({ source: 'local', reason });
  ui.addLogRow({ task: 'tone check', source: 'local', reason });
}

async function runCheck(text, plan, seq) {
  if (seq !== checkSeq || text !== draftText()) return;
  if (plan.route === 'local') { finishLocal(plan.reason); renderChrome(); return; }
  if (inFlight) { recheckQueued = true; return; }
  inFlight = true;
  if (plan.route === 'cloud') setState({ lastCloudAt: Date.now() });
  try {
    // With asks (derived from THEIR message) the automatic check stays on-device: they reach the cloud only on a click.
    const asks = asksNow();
    const result = await ai.check(text, els.audience.value, { privateMode: state.privateMode || asks.length > 0, forceCloud: SIMULATE_NO_NANO && asks.length === 0, asks });
    if (result.source === 'cloud') setState({ lastCloudAt: Date.now() }); // throttle SDK fallbacks too
    bump(result.source, result.bytesToCloud);
    const parsed = parseCheckResult(result.text, text, asks.length);
    const current = seq === checkSeq && text === draftText();
    const reason = parsed ? sourceReason(plan, result.source) : 'Model reply was not valid JSON → kept local rules for this pause.';
    ui.addLogRow({ task: current ? 'tone check' : 'tone check (superseded)', ...result, reason });
    if (!current) return;
    if (parsed) setState({ lastAi: Object.freeze({ text, result: parsed }) });
    ui.renderHeat(currentHeat());
    ui.renderPath({ ...result, reason });
  } catch (error) {
    console.error('[simmer] tone check failed', error);
    if (seq === checkSeq) finishLocal(`${friendlyError(error)} Showing local rules.`);
    refreshNano();
  } finally {
    inFlight = false;
    renderChrome();
    if (recheckQueued) { recheckQueued = false; scheduleCheck(); }
  }
}

// ---------- Rewrite ----------

async function onRewrite() {
  if (state.rewriting) return;
  const plan = rewritePlan();
  const text = draftText();
  if (!ai || !plan.enabled || !text.trim()) { ui.toast(plan.reason); return; }
  setState({ rewriting: true });
  ui.setBusy(els.rewriteBtn, true);
  try {
    // Only the asks Nano found go to the rewrite, never their message itself.
    const result = await ai.rewrite(text, els.audience.value, asksNow(), { privateMode: state.privateMode });
    bump(result.source, result.bytesToCloud);
    const reason = result.source === plan.route ? plan.reason
      : 'Cloud was unreachable, so the SDK fell back to Gemini Nano on this device.';
    ui.addLogRow({ task: 'rewrite', ...result, reason });
    const parsed = parseRewriteResult(result.text, text);
    if (!parsed) { ui.toast('The model returned an unusable rewrite. Try again.'); return; }
    ui.renderRewrites(parsed, { ...result, reason }, useVersion);
  } catch (error) {
    console.error('[simmer] rewrite failed', error);
    ui.toast(friendlyError(error), 5000);
    ui.addLogRow({ task: 'rewrite', source: 'local', reason: `Failed: ${friendlyError(error)}` });
  } finally {
    setState({ rewriting: false });
    ui.setBusy(els.rewriteBtn, false);
    renderChrome();
  }
}

function useVersion(text) {
  cancelTyping?.();
  els.draft.value = text;
  setState({ lastAi: null });
  scheduleCheck();
  els.draft.focus();
  ui.toast('Replaced. Watch the heat drop.');
}

// ---------- Send guard ----------

let guardTimer = null;

function onSend() {
  const { heat } = currentHeat();
  if (heat < HOT_THRESHOLD) { copyDraft(); return; }
  let left = GUARD_SECONDS;
  els.guardHeat.textContent = String(heat);
  els.guardCount.textContent = String(left);
  els.guardSend.disabled = true;
  els.guard.showModal();
  guardTimer = setInterval(() => {
    left -= 1;
    els.guardCount.textContent = String(Math.max(0, left));
    if (left <= 0) { clearInterval(guardTimer); els.guardSend.disabled = false; }
  }, 1000);
}

function closeGuard() {
  clearInterval(guardTimer);
  if (els.guard.open) els.guard.close();
}

async function copyDraft() {
  try {
    await navigator.clipboard.writeText(draftText());
    ui.toast('Copied. Paste it where you were writing. (Simmer never stores your drafts.)');
  } catch (error) {
    console.error('[simmer] clipboard failed', error);
    ui.toast('Could not copy automatically. Select the text and copy it.');
  }
}

// ---------- On-device model lifecycle ----------

let nanoPoller = null;
let nanoPolls = 0;

function stopPolling() {
  clearInterval(nanoPoller);
  nanoPoller = null;
}

function startPolling() {
  nanoPolls = 0;
  if (!nanoPoller) nanoPoller = setInterval(refreshNano, NANO_POLL_MS);
}

async function refreshNano() {
  const previous = state.nanoStatus;
  const nanoStatus = await detectNano();
  setState({ nanoStatus });
  if (nanoStatus === 'available' && (previous === 'downloading' || previous === 'downloadable')) {
    ui.toast('Gemini Nano is ready. Checks now run on this device.');
    scheduleCheck();
    if (els.context.value.trim()) threadReader.retry(els.context.value);
  }
  renderChrome();
  nanoPolls += 1;
  if (nanoStatus === 'available' || nanoStatus === 'unavailable' || nanoStatus === 'unsupported' || nanoPolls > NANO_POLL_MAX) stopPolling();
  return nanoStatus;
}

/** Explicit opt-in (button click = user activation, required by Chrome). Retries are allowed after a failure. */
async function enableNano() {
  if (!ai || ['available', 'unavailable', 'unsupported'].includes(state.nanoStatus)) return;
  setState({ nanoStatus: 'downloading' });
  renderChrome();
  startPolling();
  try {
    await ai.initDevice((pct) => { setState({ downloadProgress: pct }); renderChrome(); });
    await refreshNano();
  } catch (error) {
    console.error('[simmer] Gemini Nano download failed', error);
    stopPolling();
    await refreshNano();
    ui.toast('Could not download Gemini Nano (disk space or Chrome settings). Cloud fallback stays on.', 5000);
  }
}

// ---------- Events ----------

function bindEvents() {
  els.draft.addEventListener('input', scheduleCheck);
  els.context.addEventListener('input', () => threadReader.schedule(els.context.value));
  els.draft.addEventListener('keydown', () => cancelTyping?.());
  els.audience.addEventListener('change', () => { setState({ lastAi: null }); scheduleCheck(); });
  els.rewriteBtn.addEventListener('click', onRewrite);
  els.sendBtn.addEventListener('click', onSend);
  els.enableNano.addEventListener('click', enableNano);
  els.privateToggle.addEventListener('change', () => {
    setState({ privateMode: els.privateToggle.checked, lastAi: null });
    safeStorage.set(PRIVATE_KEY, state.privateMode ? '1' : '0');
    ui.toast(state.privateMode ? 'Private mode on: drafts never leave this device.' : 'Private mode off: cloud fallback allowed.');
    scheduleCheck();
  });
  els.samples.forEach((btn) => btn.addEventListener('click', () => {
    const sample = SAMPLES[btn.dataset.sample];
    if (!sample) return;
    cancelTyping?.();
    els.audience.value = sample.audience;
    setState({ lastAi: null });
    cancelTyping = typeInto(els.draft, sample.text);
  }));
  els.guardSend.addEventListener('click', () => { closeGuard(); copyDraft(); });
  els.guardCool.addEventListener('click', () => { closeGuard(); onRewrite(); });
  els.guardClose.addEventListener('click', closeGuard);
  els.guard.addEventListener('close', () => clearInterval(guardTimer));
  window.addEventListener('online', () => { setState({ online: true }); renderChrome(); });
  window.addEventListener('offline', () => { setState({ online: false }); renderChrome(); ui.toast('Offline: Nano and local rules keep working.'); });
}

// ---------- Boot ----------

async function boot() {
  els.privateToggle.checked = state.privateMode;
  bindEvents();
  renderChrome();
  ui.renderHeat(currentHeat());
  await refreshNano();
  const conf = await loadConfig();
  if (!conf || !isConfigured(conf.firebaseConfig)) {
    els.setupBanner.hidden = false;
  } else {
    try {
      const { createAiClient } = await import('./js/ai.js');
      ai = await createAiClient(conf.firebaseConfig, conf.simmerConfig);
      setState({ configured: true });
      const r = ai.remote;
      ui.addLogRow({ task: 'config', source: 'config', reason: `${r.source === 'remote' ? 'Firebase Remote Config' : 'Local config (Remote Config unreachable)'}: checks → ${r.checkModel}, rewrites → ${r.rewriteModel}, cloud checks ${r.cloudChecksEnabled ? 'on' : 'paused'}.` });
    } catch (error) {
      console.error('[simmer] AI client failed to start', error);
      els.setupBanner.hidden = false;
      els.setupBanner.textContent = `Firebase AI Logic could not start: ${error.message}. Running on local rules only.`;
    }
  }
  // Chrome may already be downloading Nano (e.g. started before a restart): watch for it to finish.
  if (state.nanoStatus === 'downloading' || state.nanoStatus === 'downloadable') startPolling();
  if (draftText().trim()) scheduleCheck(); // text typed before boot finished
  if (els.context.value.trim()) threadReader.retry(els.context.value);
  renderChrome();
}

boot();

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js').catch((error) => console.warn('[simmer] offline shell unavailable', error));
}

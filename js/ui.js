// DOM rendering. Uses textContent / createElement only (never innerHTML with user text).

import { heatLevel, HEAT_LABEL, TONE_LABEL, segmentText } from './format.js';

const $ = (id) => document.getElementById(id);

export const els = Object.freeze({
  draft: $('draft'), context: $('context'), asks: $('asks'), audience: $('audience'), charCount: $('char-count'),
  privateToggle: $('private-toggle'), nanoPill: $('nano-pill'), cloudPill: $('cloud-pill'),
  setupBanner: $('setup-banner'), nanoBanner: $('nano-banner'), nanoBannerText: $('nano-banner-text'),
  enableNano: $('btn-enable-nano'), nanoProgress: $('nano-progress'), nanoProgressFill: $('nano-progress-fill'),
  rewriteBtn: $('btn-rewrite'), sendBtn: $('btn-send'), rewritePlan: $('rewrite-plan'),
  gauge: document.querySelector('.gauge'), heatValue: $('heat-value'), heatFill: $('heat-fill'),
  heatMeter: $('heat-meter'), heatLabel: $('heat-label'), tone: $('tone-label'),
  pathBadge: $('path-badge'), pathMeta: $('path-meta'), pathReason: $('path-reason'),
  tip: $('tip'), flags: $('flags'), preview: $('preview'),
  rewrites: $('rewrites'), rewriteBadge: $('rewrite-badge'), rewriteReason: $('rewrite-reason'),
  rewriteIntent: $('rewrite-intent'), rewriteList: $('rewrite-list'),
  statDevice: $('stat-device'), statCloud: $('stat-cloud'), statLocal: $('stat-local'), statBytes: $('stat-bytes'),
  log: $('log'), guard: $('guard'), guardHeat: $('guard-heat'), guardCount: $('guard-count'),
  guardSend: $('guard-send'), guardCool: $('guard-cool'), guardClose: $('guard-close'), toast: $('toast'),
  samples: document.querySelectorAll('[data-sample]')
});

const BADGE = Object.freeze({
  device: { cls: 'badge-device', label: 'On your device · Gemini Nano' },
  cloud: { cls: 'badge-cloud', label: 'Cloud · Gemini' },
  local: { cls: 'badge-local', label: 'Local rules' },
  pending: { cls: 'badge-pending', label: 'Checking…' },
  config: { cls: 'badge-local', label: 'Config' }
});

/** "gemini-3.5-flash-lite" → "Gemini 3.5 Flash Lite" */
const prettyModel = (name) => String(name).replace(/^gemini-/i, 'Gemini ').replace(/-/g, ' ')
  .replace(/\b(flash|lite|pro)\b/gi, (w) => w[0].toUpperCase() + w.slice(1));

export function setBadge(el, source, modelName) {
  const b = BADGE[source] || BADGE.local;
  el.className = `badge ${b.cls}`;
  el.textContent = source === 'cloud' && modelName ? `Cloud · ${prettyModel(modelName)}` : b.label;
}

const NANO_PILL = Object.freeze({
  available: ['pill-ok', 'Nano: ready'],
  downloading: ['pill-warn', 'Nano: downloading'],
  downloadable: ['pill-warn', 'Nano: not downloaded'],
  unavailable: ['pill-off', 'Nano: unavailable'],
  unsupported: ['pill-off', 'Nano: not supported']
});

export function renderPills({ nanoStatus, online, configured, simulated }) {
  const [cls, text] = simulated ? ['pill-off', 'Nano: off (demo ?nano=off)'] : NANO_PILL[nanoStatus] || ['pill-muted', 'Nano: checking…'];
  els.nanoPill.className = `pill ${cls}`;
  els.nanoPill.textContent = text;
  const cloud = !configured ? ['pill-off', 'Cloud: not configured'] : online ? ['pill-ok', 'Cloud: online'] : ['pill-off', 'Cloud: offline'];
  els.cloudPill.className = `pill ${cloud[0]}`;
  els.cloudPill.textContent = cloud[1];
}

export function renderNanoBanner(nanoStatus, configured, progress) {
  const show = configured && (nanoStatus === 'downloadable' || nanoStatus === 'downloading');
  els.nanoBanner.hidden = !show;
  if (!show) return;
  const downloading = nanoStatus === 'downloading';
  // While Chrome downloads in the background (e.g. started before a restart) we have no
  // progress events until a click attaches a monitor, so offer that click.
  els.enableNano.hidden = downloading && Boolean(progress);
  els.enableNano.textContent = downloading ? 'Show progress' : 'Enable on-device AI';
  els.nanoProgress.hidden = !downloading || !progress;
  els.nanoProgressFill.style.width = `${progress || 0}%`;
  els.nanoBannerText.textContent = downloading
    ? `Downloading Gemini Nano… ${progress ? `${progress}%` : '(chrome://on-device-internals shows details)'} Checks use the cloud until it's ready.`
    : 'Gemini Nano can run on this device: instant, free and private checks.';
}

export function renderHeat({ heat, tone, flags, tip, pending }) {
  const level = heatLevel(heat);
  els.gauge.dataset.level = level;
  els.gauge.classList.toggle('is-pending', Boolean(pending));
  els.heatValue.textContent = String(heat);
  els.heatFill.style.width = `${heat}%`;
  els.heatMeter.setAttribute('aria-valuenow', String(heat));
  els.heatLabel.textContent = els.draft.value.trim() ? HEAT_LABEL[level] : 'Start typing';
  els.tone.textContent = TONE_LABEL[tone] || '—';
  els.tip.hidden = !tip;
  els.tip.textContent = tip || '';
  renderFlags(flags);
  renderPreview(els.draft.value, flags.map((f) => f.phrase));
}

function renderFlags(flags) {
  els.flags.replaceChildren(...(flags.length ? flags.map((f) => {
    const li = document.createElement('li');
    const mark = document.createElement('mark');
    mark.textContent = f.phrase;
    li.append(mark, document.createTextNode(` — ${f.why}`));
    return li;
  }) : [Object.assign(document.createElement('li'), { className: 'muted', textContent: 'None. Looks good.' })]));
}

function renderPreview(text, phrases) {
  if (!text.trim()) {
    els.preview.className = 'preview muted';
    els.preview.textContent = 'Your highlighted message appears here.';
    return;
  }
  els.preview.className = 'preview';
  els.preview.replaceChildren(...segmentText(text, phrases).map((s) => {
    if (!s.flagged) return document.createTextNode(s.text);
    const mark = document.createElement('mark');
    mark.textContent = s.text;
    return mark;
  }));
}

export function renderPath({ source, modelName, ms, reason }) {
  setBadge(els.pathBadge, source, modelName);
  els.pathMeta.textContent = typeof ms === 'number' ? `${ms} ms` : '';
  els.pathReason.textContent = reason;
}

export function renderRewrites(result, meta, onUse) {
  els.rewrites.hidden = false;
  setBadge(els.rewriteBadge, meta.source, meta.modelName);
  els.rewriteReason.textContent = `${meta.reason} (${meta.ms} ms)`;
  els.rewriteIntent.textContent = result.intent ? `Your goal: ${result.intent}` : '';
  els.rewriteList.replaceChildren(...result.versions.map((v) => {
    const card = document.createElement('article');
    card.className = 'rewrite';
    const head = document.createElement('div');
    head.className = 'rewrite-head';
    const style = Object.assign(document.createElement('span'), { className: 'rewrite-style', textContent: v.style });
    const use = Object.assign(document.createElement('button'), { className: 'btn btn-secondary btn-use', type: 'button', textContent: 'Replace' });
    use.addEventListener('click', () => onUse(v.text));
    head.append(style, use);
    card.append(head, Object.assign(document.createElement('p'), { textContent: v.text }));
    return card;
  }));
  els.rewrites.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

const formatBytes = (n) => (n < 1024 ? `${n} B` : `${(n / 1024).toFixed(1)} KB`);

export function renderStats(stats) {
  els.statDevice.textContent = String(stats.device);
  els.statCloud.textContent = String(stats.cloud);
  els.statLocal.textContent = String(stats.local);
  els.statBytes.textContent = formatBytes(stats.bytes);
}

const MAX_LOG_ROWS = 60;

export function addLogRow({ task, source, modelName, ms, reason }) {
  const tr = document.createElement('tr');
  const badge = document.createElement('span');
  setBadge(badge, source, modelName);
  const cells = [new Date().toLocaleTimeString(), task, badge, typeof ms === 'number' ? String(ms) : '—', reason];
  tr.append(...cells.map((c) => {
    const td = document.createElement('td');
    if (typeof c === 'string') td.textContent = c; else td.append(c);
    return td;
  }));
  els.log.prepend(tr);
  while (els.log.children.length > MAX_LOG_ROWS) els.log.lastElementChild.remove();
}

let toastTimer;
export function toast(message, ms = 3200) {
  els.toast.textContent = message;
  els.toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { els.toast.hidden = true; }, ms);
}

export function setBusy(button, busy) {
  button.classList.toggle('is-busy', busy);
  button.disabled = busy;
}

/**
 * "They asked" list for the context box: what Gemini Nano found in their message, ticked as the draft answers it.
 * @param {{ status: string, reason?: string, heat?: number, ms?: number, theirBytes?: number }} thread
 * @param {Array<{ id: number, text: string, answered: boolean }>} coverage
 */
export function renderAsks(thread, coverage) {
  if (!els.asks) return;
  els.asks.hidden = thread.status === 'none';
  if (thread.status === 'none') { els.asks.replaceChildren(); return; }
  const note = (text) => Object.assign(document.createElement('p'), { className: 'muted small', textContent: text });
  if (thread.status === 'reading') { els.asks.replaceChildren(note('Reading their message with Gemini Nano on this device…')); return; }
  if (thread.status !== 'done') { els.asks.replaceChildren(note(thread.reason || 'Could not read their message.')); return; }
  const list = document.createElement('ul');
  coverage.forEach((c) => {
    const li = document.createElement('li');
    li.className = c.answered ? 'ask done' : 'ask missing';
    const tick = Object.assign(document.createElement('span'), { className: 'tick', textContent: c.answered ? '✓' : '' });
    tick.setAttribute('aria-hidden', 'true');
    li.append(tick, c.text, Object.assign(document.createElement('span'), { className: 'sr', textContent: c.answered ? ' (answered)' : ' (not answered yet)' }));
    list.append(li);
  });
  const head = Object.assign(document.createElement('strong'), { textContent: coverage.length ? 'They asked' : "They didn't ask for anything specific." });
  const privacy = Object.assign(document.createElement('p'), { className: 'privacy', textContent: `Read on your device in ${(thread.ms / 1000).toFixed(1)} s. Never sent. They sound ${thread.heat}/100.` });
  privacy.title = `Their message (${thread.theirBytes} B) never leaves this device; only these asks go with a rewrite.`;
  els.asks.replaceChildren(head, list, privacy);
}

// In-page UI: a pill next to the editor and an expandable card. Shadow DOM, textContent only.

import { CSS } from './view.css.js';
import { heatLevel, HEAT_LABEL, TONE_LABEL } from '../core/format.js';
import { AUDIENCES } from '../core/schemas.js';

const SRC_LABEL = Object.freeze({ device: 'ON-DEVICE', cloud: 'CLOUD', local: 'LOCAL', pending: '…', error: '!' });
const AUDIENCE_LABEL = Object.freeze({ coworker: 'a coworker', boss: 'my manager', client: 'a client', family: 'partner / family', friend: 'a friend' });

/** Tiny element builder: h('div', { class: 'x', onclick }, child, 'text'). */
function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  Object.entries(props).forEach(([k, v]) => {
    if (v === undefined || v === null || v === false) return;
    // Ignore synthetic events: a page script must not be able to click "Cool it down" or "Replace" for the user.
    if (k.startsWith('on')) el.addEventListener(k.slice(2), (e) => { if (e.isTrusted) v(e); });
    else if (k === 'class') el.className = v;
    else el.setAttribute(k, v === true ? '' : String(v));
  });
  el.append(...children.flat().filter((c) => c !== null && c !== undefined && c !== false));
  return el;
}

const chip = (source, modelName) => h('span', { class: `chip src-${source}` },
  source === 'cloud' && modelName ? `CLOUD · ${modelName.toUpperCase()}` : source === 'device' ? 'ON-DEVICE · GEMINI NANO' : SRC_LABEL[source] || 'LOCAL');

/**
 * @param {object} handlers { onToggle, onClose, onAudience, onCoolDown, onReplace, onCopy, onGuardCool, onGuardSend }
 */
export function createView(handlers) {
  const host = document.createElement('simmer-root');
  const shadow = host.attachShadow({ mode: 'open' });
  const root = h('div', { class: 'root' });
  const live = h('div', { 'aria-live': 'polite', style: 'position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)' });
  const pill = h('button', { class: 'pill', type: 'button', hidden: true, 'aria-expanded': 'false', 'aria-label': 'Simmer tone check', onclick: () => handlers.onToggle() });
  const card = h('div', { class: 'card', role: 'dialog', 'aria-label': 'Simmer', hidden: true });
  card.addEventListener('keydown', (e) => { if (e.isTrusted && e.key === 'Escape') { e.stopPropagation(); handlers.onClose(); } });
  shadow.append(h('style', {}, CSS), root);
  root.append(pill, card, live);
  document.documentElement.append(host);
  let lastLevel = '';
  let lastRewriteStatus = 'idle';
  let lastGuardOpen = false;
  const logo = chrome.runtime.getURL('icons/icon32.png');

  function renderPill(s) {
    const level = heatLevel(s.heat);
    pill.dataset.level = level;
    pill.classList.toggle('is-pending', s.source === 'pending');
    pill.title = s.reason || '';
    pill.setAttribute('aria-expanded', String(s.cardOpen));
    pill.replaceChildren(h('span', { class: 'dot' }), h('span', { class: 'num' }, String(s.heat)),
      h('span', { class: 'tone' }, TONE_LABEL[s.tone] || ''), h('span', { class: `chip src-${s.source}` }, SRC_LABEL[s.source] || 'LOCAL'));
    if (level !== lastLevel && s.text) live.textContent = `Simmer: ${HEAT_LABEL[level]}, ${s.heat} out of 100.`;
    lastLevel = level;
  }

  function guardBlock(s) {
    if (!s.guard.open) return null;
    const ready = s.guard.secondsLeft <= 0;
    return h('div', { class: 'guard', role: 'alert' },
      h('strong', {}, `Hold on — this reads ${s.heat}/100.`),
      h('div', {}, 'People rarely regret waiting a few seconds.'),
      h('div', { class: 'actions' },
        h('button', { class: 'btn primary', type: 'button', onclick: handlers.onGuardCool }, '❄️ Cool it down'),
        h('button', { class: 'btn danger', type: 'button', disabled: !ready, onclick: handlers.onGuardSend },
          ready ? 'Send anyway' : `Send anyway (${s.guard.secondsLeft})`)));
  }

  function rewriteBlock(s) {
    const r = s.rewrite;
    if (r.status === 'idle') return null;
    if (r.status === 'loading') return [h('div', { class: 'sec' }, 'Cooler versions'), h('div', { class: 'skeleton' }), h('div', { class: 'skeleton' })];
    if (r.status === 'error') return h('p', { class: 'err' }, r.error);
    return [
      h('div', { class: 'sec' }, 'Cooler versions'),
      h('div', { class: 'route' }, chip(r.source, r.modelName), h('span', { class: 'ms' }, `${r.ms} ms`)),
      h('p', { class: 'reason' }, r.reason),
      r.intent ? h('p', { class: 'intent' }, `Your goal: ${r.intent}`) : null,
      h('div', { class: 'versions' }, r.versions.map((v, i) => h('div', { class: 'ver' },
        h('div', { class: 'ver-head' }, h('span', { class: 'style' }, v.style),
          h('span', {}, h('button', { class: 'btn ghost', type: 'button', onclick: () => handlers.onCopy(i) }, 'Copy'), ' ',
            h('button', { class: 'btn primary', type: 'button', onclick: () => handlers.onReplace(i) }, 'Replace'))),
        h('p', {}, v.text))))
    ];
  }

  function renderCard(s) {
    card.hidden = !s.cardOpen;
    if (!s.cardOpen) return;
    const level = heatLevel(s.heat);
    const select = h('select', { 'aria-label': 'Who are you writing to?', onchange: (e) => handlers.onAudience(e.target.value) },
      Object.keys(AUDIENCES).map((k) => h('option', { value: k, selected: k === s.audience }, `To: ${AUDIENCE_LABEL[k]}`)));
    card.dataset.level = level;
    card.replaceChildren(...[
      h('div', { class: 'head' }, h('span', { class: 'brand' }, h('img', { src: logo, alt: '', width: 18, height: 18 }), 'Simmer'), select,
        h('button', { class: 'x', type: 'button', 'aria-label': 'Close', onclick: handlers.onClose }, '×')),
      guardBlock(s),
      h('div', { class: 'big' }, h('span', { class: 'n' }, String(s.heat)), h('span', { class: 'lbl' }, `${HEAT_LABEL[level]} · ${TONE_LABEL[s.tone] || ''}`)),
      h('div', { class: 'bar' }, h('div', { class: 'fill', style: `width:${s.heat}%` })),
      h('div', { class: 'route' }, chip(s.source, s.modelName), typeof s.ms === 'number' ? h('span', { class: 'ms' }, `${s.ms} ms`) : null),
      h('p', { class: 'reason' }, s.reason),
      s.tip ? h('p', { class: 'tip' }, `💡 ${s.tip}`) : null,
      s.flags.length ? [h('div', { class: 'sec' }, 'Hot phrases'),
        h('ul', {}, s.flags.slice(0, 5).map((f) => h('li', {}, h('mark', {}, f.phrase), ` — ${f.why}`)))] : null,
      h('div', { class: 'actions' },
        h('button', { class: 'btn primary', type: 'button', disabled: s.rewrite.status === 'loading' || !s.canRewrite, onclick: handlers.onCoolDown },
          s.rewrite.status === 'loading' ? 'Cooling…' : '❄️ Cool it down')),
      rewriteBlock(s),
      s.notice ? h('p', { class: 'notice', role: 'status' }, s.notice) : null,
      h('p', { class: 'foot' }, 'Drafts are never stored. Esc closes.')
    ].flat().filter(Boolean));
    // When rewrites arrive, bring them into view inside the card (they can be below the fold).
    if (s.rewrite.status !== lastRewriteStatus && (s.rewrite.status === 'done' || s.rewrite.status === 'loading')) {
      const target = card.querySelector('.versions, .skeleton');
      if (target) card.scrollTop = Math.max(0, target.offsetTop - 90);
    }
    lastRewriteStatus = s.rewrite.status;
    if (s.guard.open && !lastGuardOpen) card.scrollTop = 0; // the guard banner sits at the top
    lastGuardOpen = s.guard.open;
  }

  function position(rect, s) {
    if (!rect || !s.text) { pill.hidden = true; card.hidden = true; return; }
    pill.hidden = false;
    const pw = pill.offsetWidth || 120;
    const above = rect.top > 44;
    const top = above ? rect.top - 32 : Math.min(window.innerHeight - 34, rect.bottom + 6);
    const left = Math.max(6, Math.min(window.innerWidth - pw - 6, rect.right - pw));
    pill.style.cssText = `position:fixed;top:${top}px;left:${left}px`;
    if (card.hidden) return;
    // Open toward the larger free space and never past the viewport edge (fixed elements can't scroll).
    const spaceBelow = window.innerHeight - (top + 32) - 8;
    const spaceAbove = top - 14;
    const below = spaceBelow >= 360 || spaceBelow >= spaceAbove;
    const cl = Math.max(8, Math.min(window.innerWidth - 352, left + pw - 344));
    card.style.cssText = below
      ? `left:${cl}px;top:${top + 32}px;max-height:${Math.max(160, spaceBelow)}px`
      : `left:${cl}px;bottom:${window.innerHeight - top + 6}px;max-height:${Math.max(160, spaceAbove)}px`;
  }

  return Object.freeze({
    render(s, rect) { renderPill(s); renderCard(s); position(rect, s); },
    reposition(rect, s) { position(rect, s); },
    focusCard() { card.querySelector('select, button')?.focus(); },
    destroy() { host.remove(); }
  });
}

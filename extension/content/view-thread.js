// "They asked" block: what Gemini Nano read in their message (on this device), and whether the draft answers it.

import { h } from './dom.js';

const ESCALATION_GAP = 30;

function statusLine(t) {
  if (t.status === 'reading') return h('p', { class: 'note' }, 'Reading their message on this device…');
  return h('p', { class: 'note' }, t.reason || 'Could not read their message.');
}

function askList(s) {
  if (s.coverage.length === 0) return h('p', { class: 'note' }, "They didn't ask for anything specific.");
  return h('ul', { class: 'asks' }, s.coverage.map((c) => h('li', { class: c.answered ? 'ask done' : 'ask missing' },
    h('span', { class: 'tick', 'aria-hidden': 'true' }, c.answered ? '✓' : ''),
    h('span', {}, c.text),
    h('span', { class: 'sr' }, c.answered ? ' (answered)' : ' (not answered yet)'))));
}

/** "They're at 22. You're at 78 — you're escalating." Shown under the tone, only when we know their heat. */
export function compareLine(s) {
  const t = s.thread;
  if (!t || t.status !== 'done' || !s.text || typeof t.heat !== 'number') return null;
  const up = s.heat - t.heat >= ESCALATION_GAP;
  return h('p', { class: up ? 'compare up' : 'compare' },
    up ? `They're at ${t.heat}, you're at ${s.heat}: you're escalating.` : `They're at ${t.heat}, you're at ${s.heat}.`);
}

/** @returns {Element|null} */
export function threadBlock(s, onForget) {
  const t = s.thread;
  if (!t || t.status === 'none') return null;
  const head = h('div', { class: 'thread-head' },
    h('span', { class: 'h' }, 'They asked'),
    h('button', { class: 'link', type: 'button', 'aria-label': 'Not replying to this message', onclick: onForget }, 'Not this'));
  if (t.status !== 'done') return h('section', { class: 'thread' }, head, statusLine(t));
  return h('section', { class: 'thread' }, head, askList(s),
    h('p', { class: 'privacy', title: `Read by Gemini Nano in ${t.ms} ms. Their message never leaves this device; only the asks above go with Fill the gap.` },
      h('span', { class: 'lock', 'aria-hidden': 'true' }), 'Read on your device. Never sent.'));
}

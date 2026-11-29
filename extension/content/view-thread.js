// "They asked" block: what Gemini Nano read in their message (on this device), and whether the draft answers it.

import { h } from './dom.js';

const ESCALATION_GAP = 30;
const bytes = (n) => `${Number(n || 0).toLocaleString('en-US')} B`;

function statusLine(t) {
  if (t.status === 'reading') return h('p', { class: 'thread-note' }, 'Reading their message with Gemini Nano on this device…');
  return h('p', { class: 'thread-note' }, t.reason || 'Could not read their message.');
}

function askList(s) {
  if (s.coverage.length === 0) return h('p', { class: 'thread-note' }, "They didn't ask for anything specific.");
  return h('ul', { class: 'asks' }, s.coverage.map((c) => h('li', { class: c.answered ? 'ask done' : 'ask missing' },
    h('span', { class: 'tick', 'aria-hidden': 'true' }, c.answered ? '✓' : '○'),
    h('span', {}, c.text),
    h('span', { class: 'sr' }, c.answered ? ' (answered)' : ' (not answered yet)'))));
}

function compare(s) {
  const them = s.thread.heat;
  const gap = s.heat - them;
  const text = gap >= ESCALATION_GAP ? `They're at ${them}, you're at ${s.heat}: you're escalating.` : `They're at ${them}, you're at ${s.heat}.`;
  return h('p', { class: gap >= ESCALATION_GAP ? 'compare up' : 'compare' }, text);
}

/** @returns {Element|null} */
export function threadBlock(s, onForget) {
  const t = s.thread;
  if (!t || t.status === 'none') return null;
  const head = h('div', { class: 'thread-head' },
    h('span', { class: 'sec' }, 'They asked'),
    h('span', { class: 'chip src-device' }, 'ON-DEVICE'),
    h('button', { class: 'link', type: 'button', 'aria-label': 'Not replying to this message', onclick: onForget }, 'Not this'));
  if (t.status !== 'done') return h('div', { class: 'thread' }, head, statusLine(t));
  return h('div', { class: 'thread' }, head, askList(s), s.text ? compare(s) : null,
    h('p', { class: 'privacy' }, `Read by Gemini Nano in ${t.ms} ms. Their message (${bytes(t.theirBytes)}) never leaves this device;`
      + (s.coverage.length ? ' only these asks go with Fill the gap.' : ' nothing is shared.')));
}

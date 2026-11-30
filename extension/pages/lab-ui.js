// Dev only: mock states for the in-page view (no engine, no AI). Clicks do nothing.
import { createView } from '../content/view.js';

const noop = () => {};
const handlers = new Proxy({}, { get: () => noop });
const ASKS = [{ id: 1, text: 'Send Q3 numbers by Friday', answered: true }, { id: 2, text: 'Who owns the Berlin launch?', answered: false }];
const THREAD = { status: 'done', asks: ASKS, heat: 22, ms: 2140, theirBytes: 182, origin: 'page' };
const BASE = {
  text: 'x', heat: 78, tone: 'passive_aggressive', source: 'device', modelName: '', ms: 1180,
  reason: 'On-device: Gemini Nano is ready. Free, private, instant.', audience: 'client', cardOpen: true,
  flags: [{ phrase: 'Per my last email', why: '' }, { phrase: 'Seriously?!', why: '' }],
  tip: 'Lead with the answer, drop the blame.', readsAs: "You think I'm not paying attention.",
  rewrite: { status: 'idle' }, thread: THREAD, coverage: ASKS, missing: ['Who owns the Berlin launch?'],
  guard: { open: false, secondsLeft: 0, kind: null }, notice: '', canRewrite: true
};
const REWRITE = {
  status: 'done', source: 'cloud', modelName: 'gemini-3.5-flash-lite', ms: 1312, reason: 'Cloud: you asked for a rewrite.',
  intent: 'Get Dana the numbers and name the Berlin owner.',
  versions: [
    { style: 'firm', text: 'Hi Dana, the Q3 numbers went out Monday; I\'ll resend them today. [add who owns the Berlin launch] owns Berlin.' },
    { style: 'warm', text: 'Hi Dana, sorry for the confusion! Resending the Q3 numbers now. For Berlin, [add who owns the Berlin launch] is taking it over.' },
    { style: 'brief', text: 'Resending Q3 now. Berlin: [add who owns the Berlin launch].' }
  ]
};
const STATES = [
  { ...BASE },
  { ...BASE, guard: { open: true, secondsLeft: 3, kind: 'hot' } },
  { ...BASE, heat: 12, tone: 'friendly', readsAs: 'Thanks, the numbers are coming.', flags: [], guard: { open: true, secondsLeft: 0, kind: 'missed' } },
  { ...BASE, rewrite: REWRITE }
];
const params = new URLSearchParams(location.search);
const only = params.has('s') ? [Number(params.get('s'))] : STATES.map((_, i) => i);
only.forEach((i, col) => {
  const x = 24 + col * 384;
  const slot = Object.assign(document.createElement('div'), { className: 'slot' });
  slot.style.left = `${x}px`;
  document.body.append(slot);
  const view = createView(handlers);
  view.render(STATES[i], slot.getBoundingClientRect());
});

// Service worker: routing + chrome.* APIs only. AI runs in offscreen.html (needs a document).
// Holds no state in memory (it can be killed any time); settings and the ledger live in chrome.storage.local.

import { DEFAULT_SETTINGS, addToStats } from './lib/policy.js';

const OFFSCREEN_PATH = 'offscreen.html';
let creating = null;

async function ensureOffscreen() {
  const url = chrome.runtime.getURL(OFFSCREEN_PATH);
  const existing = await chrome.runtime.getContexts({ contextTypes: ['OFFSCREEN_DOCUMENT'], documentUrls: [url] });
  if (existing.length > 0) return;
  if (!creating) {
    creating = chrome.offscreen.createDocument({
      url: OFFSCREEN_PATH,
      reasons: ['DOM_PARSER'],
      justification: 'Runs Firebase AI Logic hybrid inference: the on-device Gemini Nano model is only reachable from a document context.'
    }).finally(() => { creating = null; });
  }
  await creating;
}

async function getSettings() {
  const stored = await chrome.storage.local.get(Object.keys(DEFAULT_SETTINGS));
  return { ...DEFAULT_SETTINGS, ...stored };
}

async function toEngine(type, payload) {
  await ensureOffscreen();
  return chrome.runtime.sendMessage({ target: 'offscreen', type, payload });
}

async function recordStats(source, bytes) {
  if (!source || source === 'defer') return;
  const { stats } = await chrome.storage.local.get('stats');
  await chrome.storage.local.set({ stats: addToStats(stats, source, bytes) });
}

const HANDLERS = Object.freeze({
  async 'simmer:check'(payload) {
    const settings = await getSettings();
    const res = await toEngine('engine:check', { ...payload, settings });
    await recordStats(res?.source, res?.bytesToCloud);
    return res;
  },
  async 'simmer:rewrite'(payload) {
    const settings = await getSettings();
    const res = await toEngine('engine:rewrite', { ...payload, settings });
    if (!res?.error) await recordStats(res.source, res.bytesToCloud);
    return res;
  },
  async 'simmer:status'() {
    return toEngine('engine:status', {});
  }
});

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  const handler = HANDLERS[msg?.type];
  if (!handler) return false;
  handler(msg.payload || {})
    .then(sendResponse)
    .catch((error) => {
      console.error('[simmer] background', error);
      sendResponse({ error: 'Simmer engine is restarting. Try again in a second.' });
    });
  return true;
});

chrome.runtime.onInstalled.addListener(async ({ reason }) => {
  if (reason === 'install') {
    await chrome.storage.local.set({ ...DEFAULT_SETTINGS, stats: { device: 0, cloud: 0, local: 0, bytes: 0 } });
    await chrome.tabs.create({ url: chrome.runtime.getURL('pages/welcome.html') });
  }
});

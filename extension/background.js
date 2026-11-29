// Service worker: routing + chrome.* APIs only. AI runs in offscreen.html (needs a document).
// Holds no state in memory (it can be killed any time); settings and the ledger live in chrome.storage.
// Security: storage is TRUSTED_CONTEXTS only (content scripts can't flip consent/private mode), every message is
// sender-checked, payloads are sanitized, and cloud rewrites are rate-limited even though they are user-triggered.

import { DEFAULT_SETTINGS, addToStats, addThreadStats, canRewrite, sanitizePayload } from './lib/policy.js';

const OFFSCREEN_PATH = 'offscreen.html';
const EXTENSION_ORIGIN = `chrome-extension://${chrome.runtime.id}/`;
let creating = null;

chrome.storage.local.setAccessLevel?.({ accessLevel: 'TRUSTED_CONTEXTS' }).catch((error) => console.warn('[simmer] setAccessLevel', error));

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

const ENGINE_RETRY_MS = 300;
const ENGINE_ATTEMPTS = 5;

/** A freshly created offscreen document may not have registered its listener yet: retry briefly. */
async function toEngine(type, payload) {
  await ensureOffscreen();
  for (let attempt = 1; ; attempt += 1) {
    try {
      return await chrome.runtime.sendMessage({ target: 'offscreen', type, payload });
    } catch (error) {
      const notReady = /Receiving end does not exist|Could not establish connection/i.test(String(error?.message));
      if (!notReady || attempt >= ENGINE_ATTEMPTS) throw error;
      await new Promise((resolve) => setTimeout(resolve, ENGINE_RETRY_MS));
    }
  }
}

async function recordStats(source, bytes) {
  if (!source || source === 'defer') return;
  const { stats } = await chrome.storage.local.get('stats');
  await chrome.storage.local.set({ stats: addToStats(stats, source, bytes) });
}

const audienceKey = (siteId) => `audience:${siteId || 'generic'}`;

const HANDLERS = Object.freeze({
  async 'simmer:check'(raw) {
    const settings = await getSettings();
    if (!settings.enabled) return { disabled: true };
    const { text, audience, asks } = sanitizePayload(raw);
    const res = await toEngine('engine:check', { text, audience, asks, settings });
    await recordStats(res?.source, res?.bytesToCloud);
    return res;
  },
  async 'simmer:rewrite'(raw) {
    const settings = await getSettings();
    const { text, audience, asks } = sanitizePayload(raw);
    const { rewriteLog = [] } = await chrome.storage.session.get('rewriteLog');
    const now = Date.now();
    const gate = canRewrite(rewriteLog, now);
    if (!gate.ok) return { error: `Easy there: try again in ${Math.ceil(gate.retryInMs / 1000)} s.` };
    await chrome.storage.session.set({ rewriteLog: [...rewriteLog.filter((t) => now - t < 3_600_000), now] });
    const res = await toEngine('engine:rewrite', { text, audience, asks, settings });
    if (!res?.error) await recordStats(res.source, res.bytesToCloud);
    return res;
  },
  /** Their message → Gemini Nano on this device only. Only the counts reach storage, never the text. */
  async 'simmer:thread'(raw) {
    const settings = await getSettings();
    if (!settings.enabled) return { disabled: true };
    const { context } = sanitizePayload(raw);
    const res = await toEngine('engine:thread', { context });
    if (!res?.error) {
      const { stats } = await chrome.storage.local.get('stats');
      await chrome.storage.local.set({ stats: addThreadStats(stats, res.theirBytes) });
    }
    return res;
  },
  async 'simmer:prefs'(raw) {
    const { siteId } = sanitizePayload(raw);
    const stored = await chrome.storage.local.get(['enabled', audienceKey(siteId)]);
    return { enabled: stored.enabled !== false, audience: stored[audienceKey(siteId)] || '' };
  },
  async 'simmer:set-audience'(raw) {
    const { siteId, audience } = sanitizePayload(raw);
    await chrome.storage.local.set({ [audienceKey(siteId)]: audience });
    return { ok: true };
  },
  async 'simmer:status'() {
    return toEngine('engine:status', {});
  }
});

const FROM_CONTENT_OR_PAGES = new Set(['simmer:check', 'simmer:rewrite', 'simmer:thread', 'simmer:prefs', 'simmer:set-audience']);

/** Content scripts (sender.tab) and our own extension pages may talk to us; nothing else. */
function allowed(type, sender) {
  if (sender.id !== chrome.runtime.id) return false;
  // Extension pages can live in a tab (Welcome), so identify them by URL, not by the absence of sender.tab.
  const fromExtensionPage = String(sender.url || '').startsWith(EXTENSION_ORIGIN);
  if (type === 'simmer:status') return fromExtensionPage;
  return FROM_CONTENT_OR_PAGES.has(type) && (Boolean(sender.tab) || fromExtensionPage);
}

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  const handler = HANDLERS[msg?.type];
  if (!handler || !allowed(msg.type, sender)) return false;
  handler(msg.payload || {})
    .then(sendResponse)
    .catch((error) => {
      console.error('[simmer] background', error);
      sendResponse({ error: 'Simmer engine is restarting. Try again in a second.' });
    });
  return true;
});

const MENU_ID = 'simmer-replying-to';

/** Right-click on selected text → "Simmer: I'm replying to this". Only on the sites Simmer runs on. */
async function createMenu() {
  await chrome.contextMenus.removeAll();
  const patterns = chrome.runtime.getManifest().content_scripts.flatMap((c) => c.matches);
  chrome.contextMenus.create({ id: MENU_ID, title: "Simmer: I'm replying to this", contexts: ['selection'], documentUrlPatterns: patterns });
}

// A user click in the browser's own menu: the selection goes to that tab's Simmer, which sends it to Nano on-device.
chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId !== MENU_ID || !tab?.id || !info.selectionText) return;
  chrome.tabs.sendMessage(tab.id, { type: 'simmer:their-message', text: info.selectionText }, { frameId: info.frameId ?? 0 })
    .catch((error) => console.warn('[simmer] page not ready for their message', error));
});

chrome.runtime.onInstalled.addListener(async ({ reason }) => {
  await createMenu().catch((error) => console.warn('[simmer] context menu', error));
  if (reason === 'install') {
    await chrome.storage.local.set({ ...DEFAULT_SETTINGS, stats: { device: 0, cloud: 0, local: 0, bytes: 0 } });
    await chrome.tabs.create({ url: chrome.runtime.getURL('pages/welcome.html') });
  }
});

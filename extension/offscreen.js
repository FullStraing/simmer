// AI engine of the extension. Runs in an offscreen DOCUMENT because the Firebase AI Logic SDK
// looks for Chrome's on-device model on `window` (absent in service workers).
// Offscreen documents only get chrome.runtime messaging; everything else goes through background.js.

import { detectNano, isConfigured, loadConfig } from './core/env.js';
import { scoreLexicon } from './core/lexicon.js';
import { planRewrite, nanoReady } from './core/router.js';
import { parseCheckResult, parseRewriteResult } from './core/validate.js';
import { parseAsksResult } from './core/thread.js';
import { friendlyError } from './core/format.js';
import { planExtensionCheck, DEFAULT_SETTINGS } from './lib/policy.js';

let ai = null;
let configError = '';
let lastCloudAt = 0;
let nanoStatus = 'checking';

const ready = (async () => {
  nanoStatus = await detectNano();
  const conf = await loadConfig();
  if (!conf || !isConfigured(conf.firebaseConfig)) {
    configError = "This build isn't connected to Firebase, so AI checks are off. Local rules still work.";
    return;
  }
  try {
    const { createAiClient } = await import('./core/ai.js');
    ai = await createAiClient(conf.firebaseConfig, conf.simmerConfig);
  } catch (error) {
    console.error('[simmer] engine failed to start', error);
    configError = error.message;
  }
})();

function sourceReason(plan, source) {
  if (source === 'device') return 'Gemini Nano on this device: $0, the draft never left this computer.';
  if (plan.route !== 'cloud') return 'The SDK fell back to the cloud: the on-device model could not take this request.';
  return plan.reason.startsWith('Cloud cooldown') ? 'Cloud check after the cooldown (throttled to save quota).' : plan.reason;
}

async function status() {
  await ready;
  nanoStatus = await detectNano();
  return { configured: Boolean(ai), configError, nanoStatus, remote: ai?.remote || null };
}

async function check({ text, audience, asks = [], settings }) {
  await ready;
  const s = { ...DEFAULT_SETTINGS, ...settings };
  const lex = scoreLexicon(text);
  const plan = planExtensionCheck({
    settings: s, configured: Boolean(ai), cloudPaused: ai ? !ai.remote.cloudChecksEnabled : false, nanoStatus, online: navigator.onLine,
    now: Date.now(), lastCloudAt, length: text.trim().length
  });
  if (plan.route === 'local') return { source: 'local', reason: plan.reason, ai: null };
  if (plan.route === 'defer') return { source: 'defer', reason: plan.reason, deferMs: plan.deferMs, ai: null };
  if (plan.route === 'cloud') lastCloudAt = Date.now();
  try {
    // With asks (derived from THEIR message) the automatic check stays on-device: they reach the cloud only on a click.
    const result = await ai.check(text, audience, { privateMode: s.privateMode || !s.cloudConsent || asks.length > 0, asks });
    if (result.source === 'cloud') lastCloudAt = Date.now();
    const parsed = parseCheckResult(result.text, text, asks.length);
    return {
      source: result.source, modelName: result.modelName, ms: result.ms, bytesToCloud: result.bytesToCloud,
      reason: parsed ? sourceReason(plan, result.source) : 'Model reply was not valid JSON, so local rules are shown.',
      ai: parsed
    };
  } catch (error) {
    console.error('[simmer] check failed', error);
    nanoStatus = await detectNano();
    return { source: 'local', reason: `${friendlyError(error)} Showing local rules.`, ai: null, lexHeat: lex.heat };
  }
}

async function rewrite({ text, audience, asks = [], settings }) {
  await ready;
  const s = { ...DEFAULT_SETTINGS, ...settings };
  if (!ai) return { error: configError || "This build isn't connected to Firebase, so AI checks are off. Local rules still work." };
  const plan = planRewrite({ nanoStatus, privateMode: s.privateMode, online: navigator.onLine });
  if (!plan.enabled) return { error: plan.reason };
  try {
    const result = await ai.rewrite(text, audience, asks, { privateMode: s.privateMode });
    const parsed = parseRewriteResult(result.text, text);
    if (!parsed) return { error: 'No safe rewrite this time (the model added links, numbers or mentions that were not in your draft). Try again.' };
    const base = result.source === plan.route ? plan.reason : 'Cloud was unreachable, so the SDK fell back to Gemini Nano on this device.';
    const reason = parsed.dropped ? `${base} ${parsed.dropped} version(s) hidden: they added a link, number or mention that wasn't in your draft.` : base;
    return { source: result.source, modelName: result.modelName, ms: result.ms, bytesToCloud: result.bytesToCloud, reason, result: parsed };
  } catch (error) {
    console.error('[simmer] rewrite failed', error);
    return { error: friendlyError(error) };
  }
}

/**
 * Reads THEIR message (a third party's text) with Gemini Nano on this device. No Nano → no reading at all:
 * there is no cloud path for their text, by design (see AGENTS.md invariant 17).
 */
async function thread({ context }) {
  await ready;
  const theirText = String(context || '').trim();
  if (!theirText) return { error: 'Nothing to read: select their message first.' };
  if (!ai) return { error: configError || "This build isn't connected to Firebase, so AI is off." };
  nanoStatus = await detectNano();
  if (!nanoReady(nanoStatus)) {
    return { error: 'needs-nano', reason: 'Simmer reads their message only with Gemini Nano on this device, and Nano is not ready. Nothing was sent anywhere.' };
  }
  try {
    const result = await ai.extractAsks(theirText);
    const parsed = parseAsksResult(result.text, theirText);
    if (!parsed) return { error: 'Gemini Nano could not read their message this time. Try again.' };
    return { source: 'device', ms: result.ms, theirBytes: result.theirBytes, asks: parsed.asks, heat: parsed.heat };
  } catch (error) {
    console.error('[simmer] reading their message failed', error);
    return { error: friendlyError(error) };
  }
}

const HANDLERS = Object.freeze({ 'engine:status': status, 'engine:check': check, 'engine:rewrite': rewrite, 'engine:thread': thread });

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg?.target !== 'offscreen') return false;
  // Only the service worker / extension pages may drive the engine; never a content script (sender.tab).
  if (sender.id !== chrome.runtime.id || sender.tab) return false;
  const handler = HANDLERS[msg.type];
  if (!handler) return false;
  handler(msg.payload || {})
    .then(sendResponse)
    .catch((error) => sendResponse({ error: friendlyError(error) }));
  return true; // async response
});

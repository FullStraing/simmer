// Extension routing policy on top of the shared router. Pure module (tests/policy.test.js).
// Adds two extension-only rules:
//  1. Explicit consent: without `cloudConsent`, drafts never go to the cloud for automatic checks.
//  2. Cooldown: instead of a timer in the engine, the content script is told to retry later ("defer").

import { planCheck, nanoReady, CHECK_TIMING } from '../core/router.js';
import { AUDIENCES } from '../core/schemas.js';

export const DEFAULT_SETTINGS = Object.freeze({
  enabled: true,
  privateMode: false,
  cloudConsent: false
});

/**
 * @param {{ settings: object, configured: boolean, cloudPaused?: boolean, nanoStatus: string, online: boolean, now: number, lastCloudAt: number, length: number }} s
 * @returns {Readonly<{ route: 'device'|'cloud'|'local'|'defer', reason: string, deferMs?: number }>}
 */
export function planExtensionCheck(s) {
  const settings = { ...DEFAULT_SETTINGS, ...s.settings };
  if (!s.configured) {
    return Object.freeze({ route: 'local', reason: "This build isn't connected to Firebase, so AI checks are off. Local rules still work." });
  }
  const noCloud = settings.privateMode || !settings.cloudConsent || Boolean(s.cloudPaused);
  const plan = planCheck({ nanoStatus: s.nanoStatus, privateMode: noCloud, online: s.online, now: s.now, lastCloudAt: s.lastCloudAt, length: s.length });
  if (plan.route === 'local' && s.cloudPaused && !settings.privateMode && !nanoReady(s.nanoStatus) && s.length >= CHECK_TIMING.minChars) {
    return Object.freeze({ route: 'local', reason: 'Cloud checks are paused by the operator (Firebase Remote Config). Local rules still run.' });
  }
  const blockedOnlyByConsent = plan.route === 'local' && !settings.privateMode && !settings.cloudConsent
    && !nanoReady(s.nanoStatus) && s.length >= CHECK_TIMING.minChars;
  if (blockedOnlyByConsent) {
    return Object.freeze({ route: 'local', reason: 'Gemini Nano is not ready and cloud checks are off, so only local rules run. Turn on cloud checks or set up Nano in Simmer.' });
  }
  if (plan.route === 'cloud' && s.now - s.lastCloudAt < CHECK_TIMING.cloudMinIntervalMs) {
    return Object.freeze({ route: 'defer', deferMs: plan.debounceMs, reason: plan.reason });
  }
  return Object.freeze({ route: plan.route, reason: plan.reason });
}

const EMPTY_STATS = Object.freeze({ device: 0, cloud: 0, local: 0, bytes: 0, threadReads: 0, threadBytes: 0 });

/** Pure stats reducer for the routing ledger. */
export function addToStats(stats, source, bytes = 0) {
  const base = { ...EMPTY_STATS, ...stats };
  const key = ['device', 'cloud', 'local'].includes(source) ? source : 'local';
  return Object.freeze({ ...base, [key]: base[key] + 1, bytes: base.bytes + (bytes || 0) });
}

/** Their message was read by Gemini Nano on this device: count it and its bytes (none of them went to the cloud). */
export function addThreadStats(stats, theirBytes = 0) {
  const base = { ...EMPTY_STATS, ...stats };
  return Object.freeze({ ...base, threadReads: base.threadReads + 1, threadBytes: base.threadBytes + (theirBytes || 0) });
}

/** Cloud rewrites are user-triggered, but a page could script clicks: cap them anyway. */
export const REWRITE_LIMITS = Object.freeze({ minGapMs: 3000, perHour: 30 });
const HOUR_MS = 3_600_000;

/** @param {number[]} history timestamps of past rewrites */
export function canRewrite(history, now) {
  const recent = (history || []).filter((t) => now - t < HOUR_MS);
  const last = recent.length ? Math.max(...recent) : 0;
  if (last && now - last < REWRITE_LIMITS.minGapMs) return { ok: false, retryInMs: REWRITE_LIMITS.minGapMs - (now - last) };
  if (recent.length >= REWRITE_LIMITS.perHour) return { ok: false, retryInMs: HOUR_MS - (now - Math.min(...recent)) };
  return { ok: true, retryInMs: 0 };
}

/**
 * The gate background.js applies before a rewrite reaches the engine. The master switch comes
 * first: a tab opened before the user turned Simmer off still shows its card, and its Cool it
 * down click must not send the draft anywhere (check/thread already honour `enabled`).
 */
export function rewriteGate(settings, history, now) {
  if (settings?.enabled === false) return Object.freeze({ ok: false, disabled: true });
  const gate = canRewrite(history, now);
  return gate.ok
    ? Object.freeze({ ok: true })
    : Object.freeze({ ok: false, retryInMs: gate.retryInMs, error: `Easy there: try again in ${Math.ceil(gate.retryInMs / 1000)} s.` });
}

const MAX_TEXT = 3000;
const MAX_CONTEXT = 1500;
const MAX_ASKS = 3;
const MAX_ASK_CHARS = 80;
const str = (v, max) => (typeof v === 'string' ? v.slice(0, max) : '');

function sanitizeAsks(list) {
  if (!Array.isArray(list)) return Object.freeze([]);
  const asks = list
    .filter((a) => a && Number.isInteger(a.id) && a.id >= 1 && a.id <= MAX_ASKS && typeof a.text === 'string' && a.text.trim())
    .filter((a, i, all) => all.findIndex((o) => o.id === a.id) === i)
    .slice(0, MAX_ASKS)
    .map((a) => Object.freeze({ id: a.id, text: a.text.replace(/\s+/g, ' ').trim().slice(0, MAX_ASK_CHARS) }));
  return Object.freeze(asks);
}

/** Never trust message payloads, even from our own content scripts (the page's renderer could be compromised). */
export function sanitizePayload(p = {}) {
  return Object.freeze({
    text: str(p.text, MAX_TEXT),
    audience: Object.hasOwn(AUDIENCES, p.audience) ? p.audience : 'coworker',
    context: str(p.context, MAX_CONTEXT),
    asks: sanitizeAsks(p.asks),
    siteId: str(p.siteId, 40)
  });
}

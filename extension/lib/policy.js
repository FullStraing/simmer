// Extension routing policy on top of the shared router. Pure module (tests/policy.test.js).
// Adds two extension-only rules:
//  1. Explicit consent: without `cloudConsent`, drafts never go to the cloud for automatic checks.
//  2. Cooldown: instead of a timer in the engine, the content script is told to retry later ("defer").

import { planCheck, nanoReady, CHECK_TIMING } from '../core/router.js';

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
    return Object.freeze({ route: 'local', reason: 'Firebase AI Logic is not configured yet (see README → Chrome extension). Local rules only.' });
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

/** Pure stats reducer for the routing ledger. */
export function addToStats(stats, source, bytes = 0) {
  const base = { device: 0, cloud: 0, local: 0, bytes: 0, ...stats };
  const key = ['device', 'cloud', 'local'].includes(source) ? source : 'local';
  return Object.freeze({ ...base, [key]: base[key] + 1, bytes: base.bytes + (bytes || 0) });
}

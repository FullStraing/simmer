// Decides WHERE each request runs and WHY. Pure module, covered by tests/router.test.js.
//
// The core product idea: a tone check runs on every pause in typing. That is only viable
// on-device (free, ~instant, private). In the cloud we throttle hard to protect quota and
// the user's privacy. The heavy rewrite is the opposite: rare, user-triggered, quality matters
// → prefer the cloud, fall back to Nano when offline.

export const CHECK_TIMING = Object.freeze({
  deviceDebounceMs: 450,
  cloudDebounceMs: 1800,
  cloudMinIntervalMs: 6000,
  minChars: 12
});

const NANO_REASON = Object.freeze({
  unsupported: 'this browser has no on-device model (needs desktop Chrome 139+)',
  unavailable: 'Gemini Nano is unavailable on this device',
  downloadable: 'Gemini Nano is not downloaded yet',
  downloading: 'Gemini Nano is still downloading',
  unknown: 'on-device model status is unknown'
});

export const nanoReady = (status) => status === 'available';
const nanoWhy = (status) => NANO_REASON[status] || NANO_REASON.unknown;

const plan = (route, debounceMs, reason) => Object.freeze({ route, debounceMs, reason });

/**
 * @param {{ nanoStatus: string, privateMode: boolean, online: boolean, now: number, lastCloudAt: number, length: number }} s
 * @returns {Readonly<{ route: 'device'|'cloud'|'local', debounceMs: number, reason: string }>}
 */
export function planCheck(s) {
  if (s.length < CHECK_TIMING.minChars) {
    return plan('local', 0, 'Draft too short for AI: instant local rules.');
  }
  if (nanoReady(s.nanoStatus)) {
    const why = s.privateMode ? 'Private mode + Gemini Nano ready' : 'Gemini Nano ready';
    return plan('device', CHECK_TIMING.deviceDebounceMs, `${why}: checked on this device, $0, nothing sent.`);
  }
  if (s.privateMode) {
    return plan('local', 0, `Private mode: ${nanoWhy(s.nanoStatus)}, so only local rules run. Nothing leaves the device.`);
  }
  if (!s.online) {
    return plan('local', 0, `Offline and ${nanoWhy(s.nanoStatus)}: local rules only.`);
  }
  const waitMs = s.lastCloudAt + CHECK_TIMING.cloudMinIntervalMs - s.now;
  if (waitMs > 0) {
    // Still check the final draft in the cloud, just later; local rules cover the gap.
    return plan('cloud', Math.max(CHECK_TIMING.cloudDebounceMs, waitMs), `Cloud cooldown (saving quota): local rules now, cloud check in ${Math.ceil(Math.max(CHECK_TIMING.cloudDebounceMs, waitMs) / 1000)}s. ${nanoWhy(s.nanoStatus)}.`);
  }
  return plan('cloud', CHECK_TIMING.cloudDebounceMs, `Cloud fallback: ${nanoWhy(s.nanoStatus)}. Throttled to 1 check / ${CHECK_TIMING.cloudMinIntervalMs / 1000}s.`);
}

/**
 * @param {{ nanoStatus: string, privateMode: boolean, online: boolean }} s
 * @returns {Readonly<{ enabled: boolean, route: 'device'|'cloud'|'none', reason: string }>}
 */
export function planRewrite(s) {
  const ready = nanoReady(s.nanoStatus);
  if (s.privateMode) {
    return ready
      ? Object.freeze({ enabled: true, route: 'device', reason: 'Private mode: rewrite runs on Gemini Nano, nothing sent.' })
      : Object.freeze({ enabled: false, route: 'none', reason: `Private mode is on and ${nanoWhy(s.nanoStatus)}. Turn off private mode to rewrite in the cloud.` });
  }
  if (s.online) {
    return Object.freeze({ enabled: true, route: 'cloud', reason: 'Heavy rewrite: cloud Gemini keeps your intent and writes 3 versions. Falls back to Nano if the cloud fails.' });
  }
  return ready
    ? Object.freeze({ enabled: true, route: 'device', reason: 'Offline: rewrite falls back to Gemini Nano on this device.' })
    : Object.freeze({ enabled: false, route: 'none', reason: `Offline and ${nanoWhy(s.nanoStatus)}: rewrite unavailable.` });
}

/** Maps the SDK's `response.inferenceSource` ("on_device" | "in_cloud") to 'device' | 'cloud'. */
export function normalizeSource(source) {
  return String(source || '').toLowerCase().includes('device') ? 'device' : 'cloud';
}

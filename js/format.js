// Pure display helpers (no DOM). Covered by tests/format.test.js.

export function heatLevel(heat) {
  if (heat >= 60) return 'hot';
  if (heat >= 30) return 'warm';
  return 'cool';
}

export const HEAT_LABEL = Object.freeze({
  cool: 'Safe to send',
  warm: 'A bit tense: read it once more',
  hot: 'You may regret sending this'
});

export const TONE_LABEL = Object.freeze({
  calm: 'Calm', friendly: 'Friendly', anxious: 'Anxious', frustrated: 'Frustrated',
  passive_aggressive: 'Passive-aggressive', sarcastic: 'Sarcastic', angry: 'Angry', hostile: 'Hostile'
});

const escapeRegExp = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Splits text into segments, marking every case-insensitive occurrence of a flagged phrase.
 * The UI renders segments with textContent only (no innerHTML), so this is XSS-safe.
 * @returns {Array<{ text: string, flagged: boolean }>}
 */
export function segmentText(text, phrases) {
  const source = String(text || '');
  const clean = [...new Set((phrases || []).filter((p) => typeof p === 'string' && p.trim()))]
    .sort((a, b) => b.length - a.length);
  if (!source || clean.length === 0) return source ? [{ text: source, flagged: false }] : [];
  const pattern = new RegExp(`(${clean.map(escapeRegExp).join('|')})`, 'gi');
  return source
    .split(pattern)
    .filter((part) => part !== '')
    .map((part) => ({ text: part, flagged: clean.some((p) => p.toLowerCase() === part.toLowerCase()) }));
}

/** Turns SDK / network errors into a short message a user can act on. */
export function friendlyError(err) {
  const msg = String(err?.message || err || '').toLowerCase();
  const code = String(err?.code || '').toLowerCase();
  if (msg.includes('api key not valid') || msg.includes('api_key_invalid')) {
    return 'The Firebase API key is invalid. Re-copy firebaseConfig from Firebase console → Project settings.';
  }
  if (/app[\s-]?check/.test(msg) || code.includes('appcheck')) {
    return 'App Check rejected the request. Register your debug token in Firebase console → App Check → Manage debug tokens.';
  }
  if (msg.includes('429') || msg.includes('quota') || msg.includes('resource_exhausted')) {
    return 'Cloud quota reached. On-device checks still work; try the rewrite again in a minute.';
  }
  if (msg.includes('api-not-enabled') || msg.includes('api not enabled') || msg.includes('has not been used')) {
    return 'Firebase AI Logic API is not enabled for this project. Open Firebase console → AI Logic → Get started.';
  }
  if (msg.includes('timed out') || msg.includes('timeout')) {
    return 'The model took too long. Try again, or shorten the message.';
  }
  if (msg.includes('failed to fetch') || msg.includes('networkerror') || msg.includes('network error') || globalThis.navigator?.onLine === false) {
    return 'Network error reaching the cloud model.';
  }
  return 'The AI request failed. Local rules are still protecting you.';
}

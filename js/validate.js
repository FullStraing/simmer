// Never trust model output: parse, clamp, and drop anything the model made up.
// Pure module, covered by tests/validate.test.js.

import { toneFromHeat } from './lexicon.js';
import { TONES, STYLES } from './schemas.js';

const MAX_FLAGS = 6;
const MAX_VERSIONS = 3;
const MAX_TEXT = 2000;

const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
const asText = (v, max = MAX_TEXT) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

function parseJson(raw) {
  if (typeof raw !== 'string') return null;
  const unfenced = raw.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  try {
    const value = JSON.parse(unfenced);
    return value && typeof value === 'object' ? value : null;
  } catch {
    return null;
  }
}

/** Keeps only flags whose phrase literally appears in the draft (case-insensitive). */
function groundFlags(flags, draft) {
  if (!Array.isArray(flags)) return [];
  const haystack = draft.toLowerCase();
  return flags
    .map((f) => ({ phrase: asText(f?.phrase, 120), why: asText(f?.why, 200) }))
    .filter((f) => f.phrase && haystack.includes(f.phrase.toLowerCase()))
    .slice(0, MAX_FLAGS);
}

/**
 * @param {string} raw model response text
 * @param {string} draft the text that was checked
 * @returns {Readonly<{ heat: number, tone: string, flags: Array<{phrase:string, why:string}>, tip: string }> | null}
 */
export function parseCheckResult(raw, draft) {
  const data = parseJson(raw);
  if (!data || typeof data.heat !== 'number' || Number.isNaN(data.heat)) return null;
  const heat = Math.round(clamp(data.heat, 0, 100));
  const tone = TONES.includes(data.tone) ? data.tone : toneFromHeat(heat);
  return Object.freeze({ heat, tone, flags: groundFlags(data.flags, draft || ''), tip: asText(data.tip, 240) });
}

/**
 * @param {string} raw
 * @returns {Readonly<{ intent: string, versions: Array<{style: string, text: string}> }> | null}
 */
export function parseRewriteResult(raw) {
  const data = parseJson(raw);
  if (!data || !Array.isArray(data.versions)) return null;
  const versions = data.versions
    .map((v) => ({ style: asText(v?.style, 20), text: asText(v?.text) }))
    .filter((v) => v.text && STYLES.includes(v.style))
    .filter((v, i, all) => all.findIndex((o) => o.style === v.style) === i)
    .slice(0, MAX_VERSIONS);
  if (versions.length === 0) return null;
  return Object.freeze({ intent: asText(data.intent, 300), versions });
}

/**
 * The AI score wins, but hard lexical signals (profanity, caps) keep a floor so a
 * small model can't talk a clearly hostile draft down to "calm".
 * @returns {number}
 */
export function mergeHeat(ai, lexicon) {
  const lex = lexicon?.heat ?? 0;
  if (!ai || typeof ai.heat !== 'number') return lex;
  const floor = Math.min(50, Math.round(lex * 0.67));
  return Math.max(ai.heat, floor);
}

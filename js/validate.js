// Never trust model output: parse, clamp, and drop anything the model made up.
// Pure module, covered by tests/validate.test.js.

import { toneFromHeat } from './lexicon.js';
import { TONES, STYLES } from './schemas.js';

const MAX_FLAGS = 6;
const MAX_VERSIONS = 3;
const MAX_TEXT = 2000;

/** Heat at or above this triggers the 10-second send guard. */
export const HOT_THRESHOLD = 60;
/** Lexicon heat at or above this is "clearly hostile": the AI can't pull it below HOT_THRESHOLD. */
const HARD_LEXICON_HEAT = 70;

const freezeAll = (items) => Object.freeze(items.map((item) => Object.freeze({ ...item })));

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
  return Object.freeze({ heat, tone, flags: freezeAll(groundFlags(data.flags, draft || '')), tip: asText(data.tip, 240) });
}

// Things a rewrite must never ADD: an injected instruction in quoted third-party text could otherwise
// slip a link, a payment number or a broadcast ping into the message the user sends.
const RISKY = Object.freeze([
  /https?:\/\/\S+|www\.\S+/gi,
  /[\w.+-]+@[\w-]+\.[\w.]+/g,
  /<!(here|channel|everyone)>|@(here|channel|everyone)\b/gi,
  /@\w{2,}/g,
  /\d{4,}/g
]);

function introducesRisk(text, draft) {
  const source = String(draft || '').toLowerCase();
  return RISKY.some((re) => (text.match(re) || []).some((hit) => !source.includes(hit.toLowerCase())));
}

/**
 * @param {string} raw
 * @param {string} [draft] the original draft; versions that introduce new links/emails/mentions/numbers are dropped
 * @returns {Readonly<{ intent: string, versions: Array<{style: string, text: string}>, dropped: number }> | null}
 */
export function parseRewriteResult(raw, draft = '') {
  const data = parseJson(raw);
  if (!data || !Array.isArray(data.versions)) return null;
  const versions = data.versions
    .map((v) => ({ style: asText(v?.style, 20), text: asText(v?.text) }))
    .filter((v) => v.text && STYLES.includes(v.style))
    .filter((v, i, all) => all.findIndex((o) => o.style === v.style) === i)
    .slice(0, MAX_VERSIONS);
  const safe = versions.filter((v) => !introducesRisk(v.text, draft));
  if (safe.length === 0) return null;
  return Object.freeze({ intent: asText(data.intent, 300), versions: freezeAll(safe), dropped: versions.length - safe.length });
}

/**
 * The AI score wins, but hard lexical signals (profanity, insults, caps) keep a floor so a
 * small or manipulated model can't talk a clearly hostile draft down below the send guard.
 * @returns {number}
 */
export function mergeHeat(ai, lexicon) {
  const lex = lexicon?.heat ?? 0;
  if (!ai || typeof ai.heat !== 'number') return lex;
  const scaled = Math.round(lex * 0.67);
  const floor = lex >= HARD_LEXICON_HEAT ? Math.max(HOT_THRESHOLD, scaled) : scaled;
  return Math.max(ai.heat, floor);
}

/** AI flags first; drop exact duplicates and any phrase already contained in a longer kept phrase. */
function mergeFlags(aiFlags, lexFlags) {
  const all = [...aiFlags, ...lexFlags];
  const lower = all.map((f) => f.phrase.toLowerCase());
  return all.filter((f, i) => {
    const key = lower[i];
    const duplicate = lower.indexOf(key) !== i;
    const contained = lower.some((other, j) => j !== i && other.length > key.length && other.includes(key));
    return !duplicate && !contained;
  });
}

/**
 * What the meter shows for `text` right now.
 * The AI result is applied ONLY if it was computed for exactly this text; otherwise the
 * instant lexicon score is used until the next AI check lands (no stale scores).
 * @param {{ text: string, result: object } | null} lastAi
 * @param {{ heat: number, tone: string, flags: Array }} lex lexicon score of `text`
 * @param {string} text current draft
 */
export function resolveHeat(lastAi, lex, text) {
  if (!String(text || '').trim()) {
    return Object.freeze({ heat: 0, tone: 'calm', flags: freezeAll([]), tip: '', aiFresh: false });
  }
  const fresh = Boolean(lastAi && lastAi.text === text && lastAi.result);
  if (!fresh) {
    return Object.freeze({ heat: lex.heat, tone: lex.tone, flags: freezeAll(lex.flags), tip: '', aiFresh: false });
  }
  const ai = lastAi.result;
  return Object.freeze({
    heat: mergeHeat(ai, lex),
    tone: ai.tone || lex.tone,
    flags: freezeAll(mergeFlags(ai.flags || [], lex.flags)),
    tip: ai.tip || '',
    aiFresh: true
  });
}

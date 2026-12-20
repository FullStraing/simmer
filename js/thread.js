// The message the user is replying to ("their message") and what it asks for.
// Their message is a THIRD PARTY's text: it is read only by Gemini Nano on this device and never sent to the cloud.
// What leaves this module are short, validated "asks" (max 3 × 80 chars, numbers masked). They are shown to the user,
// used by on-device checks, and sent to the cloud only when the user clicks Fill the gap / Cool it down.
// Pure module, covered by tests/thread.test.js.

export const MAX_ASKS = 3;
const MAX_ASK_CHARS = 80;

const STOPWORDS = new Set(('about also been could does from have here just know like make please really should '
  + 'some than thanks that their them then there these they this were what when where which will with would your '
  + 'yours you can the and for are but not all any was has had its our out who how why let get got may').split(' '));

// A reply must never be nudged to hand over credentials or move money: those "asks" are phishing or prompt injection.
const SENSITIVE = /\b(pass(word|code|phrase)|pin|otp|2fa|one[- ]time code|verification code|login|credentials?|ssn|social security|credit card|card number|cvv|iban|routing|bank account|wire|gift ?cards?|crypto|bitcoin|seed phrase)s?\b/i;
const DUPLICATE_SHARE = 0.6;

// Links leave an ask in every form they arrive in: scheme, www, bare domain and IP literal
// (the same shapes validate.js drops from rewrites). Order matters: scheme/www first.
const RISKY = /https?:\/\/\S+|www\.\S+|\b(?:[a-z0-9-]+\.)+(?:com|net|org|io|co|ai|app|dev|me|info|biz|xyz|site|online|link|click|ru|kg)(?:\/\S*)?|\b(?:\d{1,3}\.){3}\d{1,3}(?:\/\S*)?|[\w.+-]+@[\w-]+\.[\w.]+|<!\w+>|@\w+/gi;

const asText = (v) => (typeof v === 'string' ? v : '');
const stem = (w) => (w.length > 4 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w);

/** Content words: lowercase, no stopwords, simple plural stemming. Short tokens survive only with a digit (Q3). */
export function keywords(text) {
  const tokens = String(text || '').toLowerCase().replace(/\[[^\]]*\]/g, ' ').match(/[a-z0-9]+/g) || [];
  const kept = tokens.filter((t) => !STOPWORDS.has(t) && (t.length >= 4 || /\d/.test(t))).map(stem);
  return [...new Set(kept)];
}

const sameWord = (a, b) => a === b || (Math.min(a.length, b.length) >= 4 && (a.startsWith(b) || b.startsWith(a)));
const hits = (words, pool) => words.filter((w) => pool.some((p) => sameWord(w, p))).length;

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

// Phone numbers, amounts, IDs: anything with 4+ digits is masked, so their details can't ride along in an ask.
const NUMBERISH = /[$€£]?\d[\d,.\- ()]*\d/g;
const maskNumbers = (text) => text.replace(NUMBERISH, (m) => ((m.match(/\d/g) || []).length >= 4 ? '[number]' : m));

function cleanAsk(value) {
  return maskNumbers(asText(value).replace(RISKY, ' ')).replace(/\s+/g, ' ').trim().slice(0, MAX_ASK_CHARS).trim();
}

/** Drops an ask when most of its key words are already in an earlier kept ask (Nano often repeats itself). */
function dropNearDuplicates(texts) {
  return texts.reduce((kept, text) => {
    const words = keywords(text);
    const repeat = kept.some((k) => words.length > 0 && hits(words, keywords(k)) / words.length >= DUPLICATE_SHARE);
    return repeat ? kept : [...kept, text];
  }, []);
}

/**
 * Validates Nano's reading of their message.
 * Asks must share at least one content word with their message (drops invented asks); near-duplicates and
 * asks for credentials or money moves are dropped (`blocked` counts the latter).
 * @returns {Readonly<{ asks: ReadonlyArray<{id:number, text:string}>, heat: number, blocked: number }> | null}
 */
export function parseAsksResult(raw, theirText) {
  const data = parseJson(raw);
  if (!data || !Array.isArray(data.asks)) return null;
  const pool = keywords(theirText);
  const grounded = data.asks.map((a) => cleanAsk(a?.ask ?? a)).filter((t) => t && hits(keywords(t), pool) > 0);
  const safe = grounded.filter((t) => !SENSITIVE.test(t));
  const texts = dropNearDuplicates(safe).slice(0, MAX_ASKS);
  const heat = typeof data.heat === 'number' && !Number.isNaN(data.heat) ? Math.round(Math.min(100, Math.max(0, data.heat))) : 0;
  return Object.freeze({
    asks: Object.freeze(texts.map((text, i) => Object.freeze({ id: i + 1, text }))),
    heat,
    blocked: grounded.length - safe.length
  });
}

/** Instant, offline floor: an ask counts as answered when the reply mentions at least half of its key words. */
export function lexicalCoverage(asks, draft) {
  const pool = keywords(draft);
  return Object.freeze((asks || []).map((a) => {
    const words = keywords(a.text);
    const answered = words.length > 0 && hits(words, pool) >= Math.ceil(words.length / 2);
    return Object.freeze({ id: a.id, text: a.text, answered });
  }));
}

/**
 * Lexical ticks, plus the AI's `answered` list when it was computed for exactly this text.
 * @param {ReadonlyArray<{id:number, text:string}>} asks
 * @param {{ text: string, result: { answered?: number[] } } | null} lastAi
 * @param {string} draft
 */
export function resolveCoverage(asks, lastAi, draft) {
  const lexical = lexicalCoverage(asks, draft);
  const fresh = lastAi && lastAi.text === draft && Array.isArray(lastAi.result?.answered) ? lastAi.result.answered : [];
  return Object.freeze(lexical.map((c) => Object.freeze({ ...c, answered: c.answered || fresh.includes(c.id) })));
}

/** @returns {string[]} texts of the asks the reply does not address yet */
export const missingAsks = (coverage) => (coverage || []).filter((c) => !c.answered).map((c) => c.text);

/** Asks as one sentence for the guard: "A; B." (an ask's own trailing ?/!/. is dropped so we never print "?."). */
export const askSentence = (texts) => {
  const parts = (texts || []).map((t) => String(t).trim().replace(/[.?!;:,]+$/, '')).filter(Boolean);
  return parts.length ? `${parts.join('; ')}.` : '';
};

/**
 * Which send guard (if any) a send attempt gets.
 * 'hot': the draft is boiling (countdown). 'missed': calm, but it leaves their asks unanswered (soft nudge, no countdown).
 * @param {{ heat: number, missing: number, hot: number }} s
 * @returns {'hot'|'missed'|null}
 */
export function guardKind({ heat, missing, hot }) {
  if (heat >= hot) return 'hot';
  return missing > 0 ? 'missed' : null;
}

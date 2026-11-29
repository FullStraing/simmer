// Deterministic, instant, offline "heat" scoring.
// Runs on every keystroke with zero latency and is the floor when no AI is available.
// Pure module: no DOM, no Firebase. Covered by tests/lexicon.test.js.

const MAX_HEAT = 100;
const MAX_SHOUT_WORDS = 3;

/** @type {ReadonlyArray<{ id: string, pattern: RegExp, weight: number, why: string, kind: string }>} */
export const RULES = Object.freeze([
  { id: 'profanity', pattern: /\b(wtf|f+u+c+k\w*|sh[i1]t\w*|damn\w*|crap|bs|bullsh\w*)\b/gi, weight: 30, why: 'Profanity reads as anger in writing.', kind: 'angry' },
  { id: 'insult', pattern: /\b(ridiculous|unacceptable|incompetent|useless|pathetic|stupid|idiot\w*|absurd|lazy|a joke)\b/gi, weight: 20, why: 'Judgmental word: attacks the person, not the problem.', kind: 'angry' },
  { id: 'absolute', pattern: /\byou (always|never)\b/gi, weight: 20, why: '"Always/never" turns one issue into a character verdict.', kind: 'angry' },
  { id: 'passive', pattern: /\b(per my (last|previous) (email|message)|as i (already |previously )?(said|mentioned|stated)|as previously (stated|mentioned)|going forward,? please|not sure (if|why) (this|that) (wasn't|was not) clear)\b/gi, weight: 20, why: 'Classic passive-aggressive phrase.', kind: 'passive_aggressive' },
  { id: 'dismissive', pattern: /\b(whatever|obviously|clearly you|seriously\?|fine\.|if you say so)/gi, weight: 12, why: 'Dismissive: signals contempt.', kind: 'passive_aggressive' },
  { id: 'pressure', pattern: /\b(friendly reminder|just following up again|still waiting)\b/gi, weight: 8, why: 'Can read as pressure or impatience.', kind: 'passive_aggressive' },
  { id: 'punctuation', pattern: /(!{2,}|\?{2,}|\?!|!\?)/g, weight: 10, why: 'Repeated punctuation reads as yelling.', kind: 'angry' }
]);

const SHOUT_PATTERN = /\b[A-Z]{4,}\b/g;
const SHOUT_WEIGHT = 12;

const freezeFlags = (flags) => Object.freeze(flags.map((f) => Object.freeze({ ...f })));

function collectRuleMatches(text) {
  return RULES.flatMap((rule) =>
    Array.from(text.matchAll(rule.pattern), (m) => ({ phrase: m[0], why: rule.why, weight: rule.weight, kind: rule.kind }))
  );
}

function collectShouting(text) {
  return Array.from(text.matchAll(SHOUT_PATTERN), (m) => m[0])
    .slice(0, MAX_SHOUT_WORDS)
    .map((word) => ({ phrase: word, why: 'ALL CAPS reads as shouting.', weight: SHOUT_WEIGHT, kind: 'angry' }));
}

function dedupeByPhrase(matches) {
  const seen = new Set();
  return matches.filter((m) => {
    const key = m.phrase.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function toneFromHeat(heat, kinds = []) {
  if (heat < 15) return 'calm';
  const angry = kinds.filter((k) => k === 'angry').length;
  const passive = kinds.filter((k) => k === 'passive_aggressive').length;
  if (passive > angry) return 'passive_aggressive';
  if (heat >= 50) return 'angry';
  return 'frustrated';
}

/**
 * @param {unknown} input
 * @returns {Readonly<{ heat: number, tone: string, flags: ReadonlyArray<{phrase: string, why: string}> }>}
 */
export function scoreLexicon(input) {
  const text = typeof input === 'string' ? input : '';
  if (!text.trim()) return Object.freeze({ heat: 0, tone: 'calm', flags: freezeFlags([]) });

  // Weight counts every occurrence (two insults are hotter than one); flags are deduped for display.
  const matches = [...collectRuleMatches(text), ...collectShouting(text)];
  const heat = Math.min(MAX_HEAT, matches.reduce((sum, m) => sum + m.weight, 0));
  const unique = dedupeByPhrase(matches);
  const tone = toneFromHeat(heat, matches.map((m) => m.kind));
  return Object.freeze({
    heat,
    tone,
    flags: freezeFlags(unique.map(({ phrase, why }) => ({ phrase, why })))
  });
}

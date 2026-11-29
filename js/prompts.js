// Prompt builders. Kept short and explicit because Gemini Nano is a small model.
// Instructions live in the prompt itself (not systemInstruction) so both paths see identical input.

import { AUDIENCES } from './schemas.js';

export const LIMITS = Object.freeze({ checkChars: 3000, rewriteChars: 3000, contextChars: 1500 });

// Collapse ANY run of 3+ quotes so user or third-party text can never close our """ fence.
const fence = (text, max) => String(text || '').replace(/"{3,}/g, '"').slice(0, max);
const audienceOf = (key) => AUDIENCES[key] || AUDIENCES.coworker;

export function buildCheckPrompt(draft, audienceKey) {
  return [
    `You are a tone checker. Rate how the message below will FEEL to ${audienceOf(audienceKey)} reading it.`,
    'heat: 0 = calm and kind, 30 = a bit tense, 60 = clearly upset, 100 = hostile.',
    'tone: one word from the allowed list.',
    'flags: up to 4 EXACT phrases copied from the message that raise the heat. Empty list if none.',
    'tip: one short calming suggestion, max 15 words.',
    'Reply only with JSON.',
    '',
    'Message:',
    '"""',
    fence(draft, LIMITS.checkChars),
    '"""'
  ].join('\n');
}

export function buildRewritePrompt(draft, audienceKey, context) {
  const contextBlock = context && context.trim()
    ? ['They are replying to this message:', '"""', fence(context, LIMITS.contextChars), '"""', '']
    : [];
  return [
    `Rewrite the message below so it is safe to send to ${audienceOf(audienceKey)}.`,
    "Keep the writer's real goal, every fact, name, number and deadline. Do not invent facts.",
    'Remove hostility, sarcasm, blame and passive aggression. Stay honest and firm where needed.',
    'Every version must read as calm and respectful to the recipient (no "as I said", "just following up", "per my last email").',
    'Return intent: the writer\'s real goal as a short imperative addressed to the writer, under 15 words (e.g. "Get them to use the numbers you sent Monday.").',
    'Then exactly 3 versions:',
    '- style "direct": clear and firm',
    '- style "warm": kind, relationship-first',
    '- style "brief": one or two sentences',
    'Reply only with JSON.',
    '',
    ...contextBlock,
    'Message to rewrite:',
    '"""',
    fence(draft, LIMITS.rewriteChars),
    '"""'
  ].join('\n');
}

/** UTF-8 byte length: used for the "bytes sent to cloud" ledger. */
export const byteLength = (text) => new TextEncoder().encode(String(text || '')).length;

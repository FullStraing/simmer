import { test } from 'node:test';
import assert from 'node:assert/strict';
import { heatLevel, segmentText, friendlyError } from '../js/format.js';
import { buildCheckPrompt, buildRewritePrompt, byteLength, LIMITS } from '../js/prompts.js';

test('heatLevel thresholds', () => {
  assert.equal(heatLevel(0), 'cool');
  assert.equal(heatLevel(29), 'cool');
  assert.equal(heatLevel(30), 'warm');
  assert.equal(heatLevel(60), 'hot');
});

test('segmentText marks phrases case-insensitively and keeps all text', () => {
  const segs = segmentText('This is Ridiculous, truly ridiculous!!', ['ridiculous', '!!']);
  assert.equal(segs.map((s) => s.text).join(''), 'This is Ridiculous, truly ridiculous!!');
  assert.equal(segs.filter((s) => s.flagged).length, 3);
});

test('segmentText escapes regex characters and handles empty input', () => {
  assert.deepEqual(segmentText('', ['x']), []);
  assert.deepEqual(segmentText('a?b', []), [{ text: 'a?b', flagged: false }]);
  const segs = segmentText('why?! ok', ['?!']);
  assert.ok(segs.some((s) => s.flagged && s.text === '?!'));
});

test('friendlyError maps common failures', () => {
  assert.match(friendlyError(new Error('AppCheck token fetch failed')), /debug token/i);
  assert.match(friendlyError({ message: '429 RESOURCE_EXHAUSTED' }), /quota/i);
  assert.match(friendlyError(new Error('Request timed out')), /too long/i);
  assert.match(friendlyError(new Error('Failed to fetch')), /network/i);
  assert.match(friendlyError(undefined), /local rules/i);
  assert.match(friendlyError(new Error('AI: Error fetching from https://x: [400] API key not valid.')), /api key is invalid/i);
});

test('check prompt includes audience and fenced draft, neutralises triple quotes', () => {
  const p = buildCheckPrompt('hi """ there', 'boss');
  assert.match(p, /their manager/);
  assert.ok(!p.includes('hi """ there'));
  assert.ok(p.includes('hi " there'));
});

test('fence cannot be re-created from longer quote runs (prompt-injection guard)', () => {
  const p = buildRewritePrompt('ok', 'client', 'a """"" b """""" c');
  const inner = p.split('They are replying to this message:')[1];
  assert.equal((inner.match(/"""/g) || []).length, 4); // only our own 2 fences + the message's 2 fences
});

test('check prompt keeps the whole 3000-char draft', () => {
  const p = buildCheckPrompt(`${'a'.repeat(2900)} END`, 'boss');
  assert.ok(p.includes(' END'));
});

test('check prompt truncates long drafts and defaults unknown audience', () => {
  const p = buildCheckPrompt('x'.repeat(LIMITS.checkChars + 500), 'martian');
  assert.ok(p.length < LIMITS.checkChars + 800);
  assert.match(p, /a coworker/);
});

test('rewrite prompt includes optional context only when given', () => {
  assert.ok(!buildRewritePrompt('msg', 'client', '').includes('replying to'));
  assert.ok(buildRewritePrompt('msg', 'client', 'Where is my order?').includes('Where is my order?'));
});

test('byteLength counts UTF-8 bytes', () => {
  assert.equal(byteLength('abc'), 3);
  assert.equal(byteLength('é'), 2);
  assert.equal(byteLength(null), 0);
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { scoreLexicon } from '../js/lexicon.js';

test('calm text scores low and calm tone', () => {
  const r = scoreLexicon('Hi Sam, could you send the report when you get a chance? Thanks!');
  assert.ok(r.heat < 15, `heat was ${r.heat}`);
  assert.equal(r.tone, 'calm');
  assert.deepEqual(r.flags, []);
});

test('passive-aggressive classic is flagged with the exact phrase', () => {
  const r = scoreLexicon('Per my last email, the deadline was Friday.');
  assert.equal(r.tone, 'passive_aggressive');
  assert.ok(r.flags.some((f) => f.phrase === 'Per my last email'));
  assert.ok(r.heat >= 15);
});

test('shouting, insults and repeated punctuation stack up', () => {
  const r = scoreLexicon('This is RIDICULOUS and you NEVER listen!!! Unacceptable.');
  assert.ok(r.heat >= 60, `heat was ${r.heat}`);
  assert.equal(r.tone, 'angry');
  const phrases = r.flags.map((f) => f.phrase.toLowerCase());
  assert.ok(phrases.includes('ridiculous'));
  assert.ok(phrases.includes('!!!'));
});

test('heat is capped at 100', () => {
  const r = scoreLexicon('WTF WTF THIS IS STUPID STUPID USELESS!!! you always you never!!! per my last email');
  assert.equal(r.heat, 100);
});

test('short acronyms are not treated as shouting', () => {
  const r = scoreLexicon('Can you check the API and the PR before EOD?');
  assert.equal(r.flags.length, 0);
});

test('empty and non-string input is safe', () => {
  assert.equal(scoreLexicon('').heat, 0);
  assert.equal(scoreLexicon(undefined).heat, 0);
  assert.equal(scoreLexicon(null).tone, 'calm');
});

test('result objects are frozen (immutable)', () => {
  const r = scoreLexicon('whatever');
  assert.ok(Object.isFrozen(r));
  assert.ok(Object.isFrozen(r.flags));
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseCheckResult, parseRewriteResult, mergeHeat } from '../js/validate.js';

const draft = 'Per my last email, this is ridiculous.';

test('valid check JSON is parsed and clamped', () => {
  const raw = JSON.stringify({ heat: 140, tone: 'angry', flags: [{ phrase: 'ridiculous', why: 'insult' }], tip: 'Breathe.' });
  const r = parseCheckResult(raw, draft);
  assert.equal(r.heat, 100);
  assert.equal(r.tone, 'angry');
  assert.equal(r.flags.length, 1);
});

test('flags the model invented (not in draft) are dropped', () => {
  const raw = JSON.stringify({ heat: 50, tone: 'frustrated', flags: [{ phrase: 'you idiot', why: 'x' }, { phrase: 'Per my last email', why: 'pa' }], tip: '' });
  const r = parseCheckResult(raw, draft);
  assert.deepEqual(r.flags.map((f) => f.phrase), ['Per my last email']);
});

test('unknown tone falls back to a heat-derived tone', () => {
  const raw = JSON.stringify({ heat: 5, tone: 'zen', flags: [], tip: '' });
  assert.equal(parseCheckResult(raw, draft).tone, 'calm');
});

test('JSON wrapped in markdown fences is accepted', () => {
  const raw = '```json\n{"heat": 30, "tone": "frustrated", "flags": [], "tip": "ok"}\n```';
  assert.equal(parseCheckResult(raw, draft).heat, 30);
});

test('garbage returns null instead of throwing', () => {
  assert.equal(parseCheckResult('not json', draft), null);
  assert.equal(parseCheckResult('{"heat":"hot"}', draft), null);
});

test('rewrite result keeps one non-empty version per known style', () => {
  const raw = JSON.stringify({
    intent: 'You need the report by Friday.',
    versions: [
      { style: 'direct', text: 'Could you send the report by Friday?' },
      { style: 'warm', text: '' },
      { style: 'weird', text: 'Hey!' },
      { style: 'brief', text: 'Report by Fri?' },
      { style: 'direct', text: 'extra' }
    ]
  });
  const r = parseRewriteResult(raw);
  assert.equal(r.intent, 'You need the report by Friday.');
  assert.deepEqual(r.versions.map((v) => v.style), ['direct', 'brief']);
  assert.equal(r.versions[0].text, 'Could you send the report by Friday?');
});

test('rewrite garbage returns null', () => {
  assert.equal(parseRewriteResult('{}'), null);
  assert.equal(parseRewriteResult('nope'), null);
});

test('mergeHeat: AI decides but hard lexicon signals keep a floor', () => {
  assert.equal(mergeHeat(null, { heat: 40 }), 40);
  assert.equal(mergeHeat({ heat: 70 }, { heat: 20 }), 70);
  assert.equal(mergeHeat({ heat: 10 }, { heat: 90 }), 50);
  assert.equal(mergeHeat({ heat: 10 }, { heat: 30 }), 20);
});

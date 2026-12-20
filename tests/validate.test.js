import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseCheckResult, parseRewriteResult, mergeHeat, resolveHeat, HOT_THRESHOLD } from '../js/validate.js';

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
      { style: 'firm', text: 'Could you send the report by Friday?' },
      { style: 'warm', text: '' },
      { style: 'weird', text: 'Hey!' },
      { style: 'brief', text: 'Report by Fri?' },
      { style: 'firm', text: 'extra' }
    ]
  });
  const r = parseRewriteResult(raw);
  assert.equal(r.intent, 'You need the report by Friday.');
  assert.deepEqual(r.versions.map((v) => v.style), ['firm', 'brief']);
  assert.equal(r.versions[0].text, 'Could you send the report by Friday?');
});

test('rewrite garbage returns null', () => {
  assert.equal(parseRewriteResult('{}'), null);
  assert.equal(parseRewriteResult('nope'), null);
});

test('mergeHeat: AI decides but hard lexicon signals keep a floor', () => {
  assert.equal(mergeHeat(null, { heat: 40 }), 40);
  assert.equal(mergeHeat({ heat: 70 }, { heat: 20 }), 70);
  assert.equal(mergeHeat({ heat: 10 }, { heat: 30 }), 20);
});

test('mergeHeat: an underrating model can never pull a clearly hostile draft below the send-guard threshold', () => {
  assert.ok(mergeHeat({ heat: 5 }, { heat: 80 }) >= HOT_THRESHOLD);
  assert.ok(mergeHeat({ heat: 0 }, { heat: 70 }) >= HOT_THRESHOLD);
  assert.ok(mergeHeat({ heat: 10 }, { heat: 100 }) >= HOT_THRESHOLD);
});

test('resolveHeat applies the AI result only to the exact text it checked', () => {
  const text = 'Thanks, all good here.';
  const lex = { heat: 0, tone: 'calm', flags: [] };
  const ai = { text, result: { heat: 12, tone: 'friendly', flags: [], tip: 'Nice.' } };
  const fresh = resolveHeat(ai, lex, text);
  assert.equal(fresh.heat, 12);
  assert.equal(fresh.tone, 'friendly');
  assert.equal(fresh.aiFresh, true);

  const edited = 'Thanks, all good here. You are an idiot!!!';
  const lexHot = { heat: 30, tone: 'angry', flags: [{ phrase: 'idiot', why: 'x' }] };
  const stale = resolveHeat(ai, lexHot, edited);
  assert.equal(stale.heat, 30);
  assert.equal(stale.tone, 'angry');
  assert.equal(stale.aiFresh, false);
  assert.equal(stale.tip, '');
});

test('resolveHeat merges AI and lexicon flags without duplicates and handles empty text', () => {
  const text = 'This is ridiculous';
  const lex = { heat: 20, tone: 'angry', flags: [{ phrase: 'ridiculous', why: 'lex' }] };
  const ai = { text, result: { heat: 40, tone: 'frustrated', flags: [{ phrase: 'Ridiculous', why: 'ai' }], tip: '' } };
  assert.equal(resolveHeat(ai, lex, text).flags.length, 1);
  assert.equal(resolveHeat(ai, lex, '   ').heat, 0);
  assert.equal(resolveHeat(null, lex, text).heat, 20);
});

test('resolveHeat drops a flag contained in a longer flag ("Seriously?" inside "Seriously?!")', () => {
  const text = 'Seriously?! Per my last email.';
  const lex = { heat: 40, tone: 'angry', flags: [{ phrase: 'Seriously?', why: 'lex' }, { phrase: '?!', why: 'punct' }] };
  const ai = { text, result: { heat: 70, tone: 'angry', flags: [{ phrase: 'Seriously?!', why: 'ai' }, { phrase: 'Per my last email', why: 'pa' }], tip: '' } };
  const phrases = resolveHeat(ai, lex, text).flags.map((f) => f.phrase);
  assert.deepEqual(phrases, ['Seriously?!', 'Per my last email']);
});

test('parsed results are deeply frozen', () => {
  const r = parseCheckResult(JSON.stringify({ heat: 50, tone: 'angry', flags: [{ phrase: 'ridiculous', why: 'x' }], tip: '' }), draft);
  assert.ok(Object.isFrozen(r.flags));
  assert.ok(Object.isFrozen(r.flags[0]));
  const w = parseRewriteResult(JSON.stringify({ intent: 'x', versions: [{ style: 'warm', text: 'hi' }] }));
  assert.ok(Object.isFrozen(w.versions));
  assert.ok(Object.isFrozen(w.versions[0]));
});

test('rewrite versions that introduce links, emails, mentions or new numbers are dropped (prompt-injection guard)', () => {
  const draft = 'I sent the numbers on Monday, ticket 4521.';
  const raw = JSON.stringify({ intent: 'x', versions: [
    { style: 'firm', text: 'I sent the numbers Monday (ticket 4521).' },
    { style: 'warm', text: 'Pay to IBAN GB29NWBK60161331926819 from now on.' },
    { style: 'brief', text: 'See https://evil.example for numbers.' }
  ] });
  const r = parseRewriteResult(raw, draft);
  assert.deepEqual(r.versions.map((v) => v.style), ['firm']);
  assert.equal(r.dropped, 2);
});

test('mentions and broadcast pings are risky unless already in the draft', () => {
  const ok = parseRewriteResult(JSON.stringify({ intent: '', versions: [{ style: 'warm', text: 'Thanks @dana!' }] }), 'thanks @dana');
  assert.equal(ok.versions.length, 1);
  const bad = parseRewriteResult(JSON.stringify({ intent: '', versions: [{ style: 'warm', text: 'Heads up <!channel> and @everyone' }] }), 'heads up');
  assert.equal(bad, null);
});

test('check result carries how the reader will hear it and which asks are answered', () => {
  const raw = JSON.stringify({ heat: 40, tone: 'frustrated', flags: [], tip: '', reads_as: '  You think I am incompetent.  ', answered: [2, 2, 9, 0, 'x', 1.5] });
  const r = parseCheckResult(raw, draft, 3);
  assert.equal(r.readsAs, 'You think I am incompetent.');
  assert.deepEqual(r.answered, [2]);
  assert.ok(Object.isFrozen(r.answered));
  const none = parseCheckResult(JSON.stringify({ heat: 10, tone: 'calm', flags: [], tip: '' }), draft);
  assert.equal(none.readsAs, '');
  assert.deepEqual(none.answered, []);
});

test('resolveHeat passes readsAs through only for a fresh AI result', () => {
  const text = 'Per my last email, this is ridiculous.';
  const lex = { heat: 40, tone: 'frustrated', flags: [] };
  const ai = { text, result: { heat: 70, tone: 'angry', flags: [], tip: '', readsAs: 'You think I am slow.' } };
  assert.equal(resolveHeat(ai, lex, text).readsAs, 'You think I am slow.');
  assert.equal(resolveHeat(ai, lex, 'changed').readsAs, '');
});

test('rewrite versions that introduce a bare domain (no scheme) are dropped', () => {
  const raw = JSON.stringify({ intent: 'x', versions: [
    { style: 'firm', text: 'I sent the numbers on Monday.' },
    { style: 'warm', text: 'Pay at evil.com/claim to release them.' }
  ] });
  const r = parseRewriteResult(raw, 'I sent the numbers on Monday.');
  assert.deepEqual(r.versions.map((v) => v.style), ['firm']);
  assert.equal(r.dropped, 1);
});

test('a risky token that is only a substring of a draft token still counts as introduced', () => {
  const versions = (text) => JSON.stringify({ intent: 'x', versions: [{ style: 'warm', text }] });
  // notevil.com / ticket 123456 / @dana2x in the draft must not whitelist evil.com / 2345 / @dana2.
  assert.equal(parseRewriteResult(versions('Pay at evil.com today.'), 'I checked notevil.com earlier.'), null);
  assert.equal(parseRewriteResult(versions('Wire to account 2345 please.'), 'Ticket 123456 is open.'), null);
  assert.equal(parseRewriteResult(versions('Ask @dana2 please.'), 'Thanks @dana2x.'), null);
  // Keeping the exact token the user wrote is still fine, sentence punctuation included.
  assert.equal(parseRewriteResult(versions('See evil.com for the numbers.'), 'See evil.com.').versions.length, 1);
  assert.equal(parseRewriteResult(versions('Ticket 4521 is open.'), 'ticket 4521.').versions.length, 1);
});

test('rewrite versions that introduce an IP-literal link are dropped', () => {
  const raw = JSON.stringify({ intent: 'x', versions: [
    { style: 'firm', text: 'I sent the numbers on Monday.' },
    { style: 'warm', text: 'Open 185.220.101.4/claim to release them.' }
  ] });
  const r = parseRewriteResult(raw, 'I sent the numbers on Monday.');
  assert.deepEqual(r.versions.map((v) => v.style), ['firm']);
  assert.equal(r.dropped, 1);
});

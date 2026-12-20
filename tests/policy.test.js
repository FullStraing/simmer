import { test } from 'node:test';
import assert from 'node:assert/strict';
import { planExtensionCheck, addToStats } from '../extension/lib/policy.js';
import { CHECK_TIMING } from '../extension/core/router.js';

const base = {
  settings: { privateMode: false, cloudConsent: true },
  configured: true, nanoStatus: 'available', online: true, now: 100000, lastCloudAt: 0, length: 40
};

test('not configured → local with a setup hint', () => {
  const p = planExtensionCheck({ ...base, configured: false });
  assert.equal(p.route, 'local');
  assert.match(p.reason, /isn't connected to Firebase/);
});

test('Nano ready → device regardless of consent', () => {
  assert.equal(planExtensionCheck(base).route, 'device');
  assert.equal(planExtensionCheck({ ...base, settings: { cloudConsent: false } }).route, 'device');
});

test('no Nano + no consent → local, explains how to enable', () => {
  const p = planExtensionCheck({ ...base, nanoStatus: 'unavailable', settings: { cloudConsent: false } });
  assert.equal(p.route, 'local');
  assert.match(p.reason, /cloud checks are off/);
});

test('no Nano + consent → cloud, then defer during cooldown', () => {
  const s = { ...base, nanoStatus: 'unavailable' };
  assert.equal(planExtensionCheck(s).route, 'cloud');
  const d = planExtensionCheck({ ...s, lastCloudAt: s.now - 1000 });
  assert.equal(d.route, 'defer');
  assert.equal(d.deferMs, CHECK_TIMING.cloudMinIntervalMs - 1000);
});

test('private mode beats consent', () => {
  const p = planExtensionCheck({ ...base, nanoStatus: 'unavailable', settings: { privateMode: true, cloudConsent: true } });
  assert.equal(p.route, 'local');
  assert.match(p.reason, /Private mode/);
});

test('operator kill switch (Remote Config) blocks cloud checks even with consent', () => {
  const p = planExtensionCheck({ ...base, nanoStatus: 'unavailable', cloudPaused: true });
  assert.equal(p.route, 'local');
  assert.match(p.reason, /Remote Config/);
  assert.equal(planExtensionCheck({ ...base, cloudPaused: true }).route, 'device');
});

test('addToStats is immutable and counts bytes', () => {
  const a = addToStats(undefined, 'device');
  const b = addToStats(a, 'cloud', 500);
  assert.deepEqual(a, { device: 1, cloud: 0, local: 0, bytes: 0, threadReads: 0, threadBytes: 0 });
  assert.deepEqual(b, { device: 1, cloud: 1, local: 0, bytes: 500, threadReads: 0, threadBytes: 0 });
  assert.equal(addToStats(b, 'weird').local, 1);
  assert.ok(Object.isFrozen(b));
});

test('rewrite rate limit: min gap and hourly cap', async () => {
  const { canRewrite, REWRITE_LIMITS } = await import('../extension/lib/policy.js');
  const now = 1_000_000;
  assert.deepEqual(canRewrite([], now), { ok: true, retryInMs: 0 });
  const tooSoon = canRewrite([now - 1000], now);
  assert.equal(tooSoon.ok, false);
  assert.equal(tooSoon.retryInMs, REWRITE_LIMITS.minGapMs - 1000);
  const full = Array.from({ length: REWRITE_LIMITS.perHour }, (_, i) => now - 60_000 - i * 1000);
  assert.equal(canRewrite(full, now).ok, false);
  const old = Array.from({ length: REWRITE_LIMITS.perHour }, () => now - 3_700_000);
  assert.equal(canRewrite(old, now).ok, true);
});

test('sanitizePayload clamps text and audience', async () => {
  const { sanitizePayload } = await import('../extension/lib/policy.js');
  const p = sanitizePayload({ text: 'x'.repeat(5000), audience: 'martian', context: 42 });
  assert.equal(p.text.length, 3000);
  assert.equal(p.audience, 'coworker');
  assert.equal(p.context, '');
  assert.equal(sanitizePayload({ text: 5 }).text, '');
});

test('sanitizePayload keeps only well-formed asks (max 3, ids 1-3, 80 chars)', async () => {
  const { sanitizePayload } = await import('../extension/lib/policy.js');
  const p = sanitizePayload({ asks: [{ id: 1, text: 'Q3 numbers' }, { id: 9, text: 'bad id' }, { id: 2, text: 'y'.repeat(200) }, 'junk', { id: 3, text: 7 }] });
  assert.deepEqual(p.asks.map((a) => a.id), [1, 2]);
  assert.equal(p.asks[1].text.length, 80);
  assert.deepEqual(sanitizePayload({ asks: 'nope' }).asks, []);
  assert.ok(Object.isFrozen(p.asks));
});

test('addThreadStats counts their messages read on-device and their bytes (never sent)', async () => {
  const { addThreadStats } = await import('../extension/lib/policy.js');
  const s = addThreadStats(addThreadStats(undefined, 1200), 40);
  assert.deepEqual({ reads: s.threadReads, bytes: s.threadBytes, cloud: s.bytes }, { reads: 2, bytes: 1240, cloud: 0 });
  assert.ok(Object.isFrozen(s));
});

test('sanitizePayload drops duplicate ask ids and newlines', async () => {
  const { sanitizePayload } = await import('../extension/lib/policy.js');
  const p = sanitizePayload({ asks: [{ id: 1, text: 'a\nb' }, { id: 1, text: 'dup' }] });
  assert.deepEqual(p.asks, [{ id: 1, text: 'a b' }]);
});

test('rewrite gate: the master switch blocks rewrites from a tab opened before Simmer was turned off', async () => {
  const { rewriteGate } = await import('../extension/lib/policy.js');
  const now = 1_000_000;
  assert.deepEqual(rewriteGate({ enabled: false }, [], now), { ok: false, disabled: true });
  assert.deepEqual(rewriteGate({ enabled: true }, [], now), { ok: true });
  const limited = rewriteGate({ enabled: true }, [now - 1000], now);
  assert.equal(limited.ok, false);
  assert.match(limited.error, /try again in 2 s/);
});

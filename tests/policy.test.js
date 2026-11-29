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
  assert.match(p.reason, /not configured/);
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
  assert.deepEqual(a, { device: 1, cloud: 0, local: 0, bytes: 0 });
  assert.deepEqual(b, { device: 1, cloud: 1, local: 0, bytes: 500 });
  assert.equal(addToStats(b, 'weird').local, 1);
  assert.ok(Object.isFrozen(b));
});

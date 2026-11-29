import { test } from 'node:test';
import assert from 'node:assert/strict';
import { planCheck, planRewrite, normalizeSource, CHECK_TIMING } from '../js/router.js';

const base = { nanoStatus: 'available', privateMode: false, online: true, now: 100000, lastCloudAt: 0, length: 40 };

test('nano available → on-device check with short debounce', () => {
  const p = planCheck(base);
  assert.equal(p.route, 'device');
  assert.equal(p.debounceMs, CHECK_TIMING.deviceDebounceMs);
  assert.match(p.reason, /on this device/i);
});

test('very short drafts use local rules only', () => {
  const p = planCheck({ ...base, length: 5 });
  assert.equal(p.route, 'local');
});

test('nano unavailable + online → throttled cloud fallback', () => {
  const p = planCheck({ ...base, nanoStatus: 'unavailable' });
  assert.equal(p.route, 'cloud');
  assert.equal(p.debounceMs, CHECK_TIMING.cloudDebounceMs);
  assert.match(p.reason, /unavailable/i);
});

test('nano downloading reports the download as the reason', () => {
  const p = planCheck({ ...base, nanoStatus: 'downloading' });
  assert.equal(p.route, 'cloud');
  assert.match(p.reason, /download/i);
});

test('cloud cooldown → cloud check is delayed until the interval passes (final draft is still checked)', () => {
  const p = planCheck({ ...base, nanoStatus: 'unavailable', lastCloudAt: base.now - 1000 });
  assert.equal(p.route, 'cloud');
  assert.equal(p.debounceMs, CHECK_TIMING.cloudMinIntervalMs - 1000);
  assert.match(p.reason, /cooldown/i);
  const later = planCheck({ ...base, nanoStatus: 'unavailable', lastCloudAt: base.now - CHECK_TIMING.cloudMinIntervalMs });
  assert.equal(later.route, 'cloud');
  assert.equal(later.debounceMs, CHECK_TIMING.cloudDebounceMs);
});

test('cooldown delay is never shorter than the normal cloud debounce', () => {
  const p = planCheck({ ...base, nanoStatus: 'unavailable', lastCloudAt: base.now - (CHECK_TIMING.cloudMinIntervalMs - 100) });
  assert.equal(p.debounceMs, CHECK_TIMING.cloudDebounceMs);
});

test('private mode never routes a check to the cloud', () => {
  assert.equal(planCheck({ ...base, privateMode: true }).route, 'device');
  const p = planCheck({ ...base, privateMode: true, nanoStatus: 'unavailable' });
  assert.equal(p.route, 'local');
  assert.match(p.reason, /private/i);
});

test('offline without nano → local rules', () => {
  const p = planCheck({ ...base, nanoStatus: 'unsupported', online: false });
  assert.equal(p.route, 'local');
  assert.match(p.reason, /offline/i);
});

test('rewrite prefers cloud when online', () => {
  const p = planRewrite(base);
  assert.equal(p.route, 'cloud');
  assert.equal(p.enabled, true);
});

test('rewrite offline with nano → device', () => {
  const p = planRewrite({ ...base, online: false });
  assert.equal(p.route, 'device');
});

test('rewrite in private mode stays on device or is disabled', () => {
  assert.equal(planRewrite({ ...base, privateMode: true }).route, 'device');
  const p = planRewrite({ ...base, privateMode: true, nanoStatus: 'unavailable' });
  assert.equal(p.enabled, false);
});

test('rewrite offline without nano is disabled', () => {
  const p = planRewrite({ ...base, online: false, nanoStatus: 'unavailable' });
  assert.equal(p.enabled, false);
});

test('normalizeSource maps SDK values', () => {
  assert.equal(normalizeSource('on_device'), 'device');
  assert.equal(normalizeSource('ON_DEVICE'), 'device');
  assert.equal(normalizeSource('in_cloud'), 'cloud');
  assert.equal(normalizeSource(undefined), 'cloud');
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { toRemoteSettings, RC_DEFAULTS } from '../js/remote-settings.js';

const fallback = { checkModel: 'gemini-a', rewriteModel: 'gemini-b' };

test('valid remote values win', () => {
  const s = toRemoteSettings({ check_model: 'gemini-3.5-flash-lite', rewrite_model: 'gemini-3.5-flash', cloud_checks_enabled: 'true' }, fallback);
  assert.deepEqual(s, { checkModel: 'gemini-3.5-flash-lite', rewriteModel: 'gemini-3.5-flash', cloudChecksEnabled: true });
});

test('kill switch pauses cloud checks', () => {
  assert.equal(toRemoteSettings({ cloud_checks_enabled: 'false' }, fallback).cloudChecksEnabled, false);
  assert.equal(toRemoteSettings({ cloud_checks_enabled: 'FALSE' }, fallback).cloudChecksEnabled, false);
});

test('invalid or missing model names fall back to local config', () => {
  const s = toRemoteSettings({ check_model: 'gpt-4', rewrite_model: '' }, fallback);
  assert.equal(s.checkModel, 'gemini-a');
  assert.equal(s.rewriteModel, 'gemini-b');
  assert.equal(toRemoteSettings(undefined, fallback).cloudChecksEnabled, true);
});

test('defaults are sensible', () => {
  assert.equal(RC_DEFAULTS.cloud_checks_enabled, 'true');
  assert.match(RC_DEFAULTS.check_model, /^gemini-/);
});

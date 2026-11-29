import { test } from 'node:test';
import assert from 'node:assert/strict';
import { siteFor, isSendKey, isEligibleEditor } from '../extension/content/sites.js';

test('siteFor recognises supported sites and falls back to generic', () => {
  assert.equal(siteFor('mail.google.com').id, 'gmail');
  assert.equal(siteFor('app.slack.com').id, 'slack');
  assert.equal(siteFor('www.linkedin.com').id, 'linkedin');
  assert.equal(siteFor('discord.com').id, 'discord');
  assert.equal(siteFor('outlook.office.com').id, 'outlook');
  assert.equal(siteFor('localhost').id, 'demo');
  assert.equal(siteFor('evil-mail.google.com.attacker.io').id, 'generic');
  assert.equal(siteFor(undefined).id, 'generic');
});

test('chat apps: plain Enter sends, Shift+Enter is a newline', () => {
  const slack = siteFor('app.slack.com');
  assert.equal(isSendKey(slack, { key: 'Enter' }), true);
  assert.equal(isSendKey(slack, { key: 'Enter', shiftKey: true }), false);
  assert.equal(isSendKey(slack, { key: 'Enter', isComposing: true }), false);
  assert.equal(isSendKey(slack, { key: 'a' }), false);
});

test('email: only Cmd/Ctrl+Enter sends', () => {
  const gmail = siteFor('mail.google.com');
  assert.equal(isSendKey(gmail, { key: 'Enter' }), false);
  assert.equal(isSendKey(gmail, { key: 'Enter', metaKey: true }), true);
  assert.equal(isSendKey(gmail, { key: 'Enter', ctrlKey: true }), true);
});

test('editor eligibility skips inputs, tiny boxes and search/subject fields', () => {
  const big = { tag: 'div', editable: true, width: 500, height: 120, label: 'Message Body' };
  assert.equal(isEligibleEditor(big), true);
  assert.equal(isEligibleEditor({ ...big, tag: 'textarea', editable: false }), true);
  assert.equal(isEligibleEditor({ ...big, tag: 'input' }), false);
  assert.equal(isEligibleEditor({ ...big, editable: false }), false);
  assert.equal(isEligibleEditor({ ...big, width: 100 }), false);
  assert.equal(isEligibleEditor({ ...big, label: 'Search mail' }), false);
  assert.equal(isEligibleEditor({ ...big, label: 'Subject' }), false);
});

test('their message is found automatically only in Gmail and the demo page; elsewhere via the context menu', () => {
  assert.equal(siteFor('mail.google.com').threadSelector, '.a3s.aiL');
  assert.equal(siteFor('localhost').threadSelector, '[data-simmer-thread]');
  assert.equal(siteFor('app.slack.com').threadSelector, '');
  assert.equal(siteFor('example.com').threadSelector, '');
});

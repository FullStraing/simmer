import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ROOT, SHARED, toExtensionModule, toVendorModule } from '../scripts/sync-extension.mjs';

test('extension/core copies are in sync with js/ (run `npm run sync` if this fails)', async () => {
  for (const file of SHARED) {
    const source = await readFile(join(ROOT, 'js', file), 'utf8');
    const copy = await readFile(join(ROOT, 'extension/core', file), 'utf8');
    assert.equal(copy, toExtensionModule(source), `extension/core/${file} is stale`);
  }
});

test('no remote code: extension modules never import from a CDN', async () => {
  for (const file of SHARED) {
    const copy = await readFile(join(ROOT, 'extension/core', file), 'utf8');
    assert.ok(!copy.includes('https://www.gstatic.com'), `${file} still imports remote code`);
  }
  for (const file of ['firebase-app.js', 'firebase-app-check.js', 'firebase-ai.js']) {
    const vendored = await readFile(join(ROOT, 'extension/vendor', file), 'utf8');
    assert.ok(!/from\s*"https?:\/\//.test(vendored), `vendor/${file} imports remote code`);
  }
});

test('rewrite helpers map CDN URLs to local paths', () => {
  const src = "import { x } from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-ai.js';";
  assert.match(toExtensionModule(src), /'\.\.\/vendor\/firebase-ai\.js'/);
  assert.equal(toVendorModule('from"https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js"'), 'from"./firebase-app.js"');
});

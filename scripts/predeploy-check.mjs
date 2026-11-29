#!/usr/bin/env node
// Firebase Hosting predeploy guard: refuses to deploy if a secret would be published.
// Hosting serves the repo root, so firebase-config.js IS public; the App Check debug token must never be in it.
import { readFile, access } from 'node:fs/promises';
import { join } from 'node:path';
import { ROOT } from './sync-extension.mjs';

const TOKEN_IN_CONFIG = /appCheckDebugToken\s*:\s*['"][^'"]+['"]/;
const MUST_IGNORE = ['local-secrets.js', 'dist/**', '*.zip'];

async function main() {
  const problems = [];
  try {
    await access(join(ROOT, 'firebase-config.js'));
    const cfg = await readFile(join(ROOT, 'firebase-config.js'), 'utf8');
    if (TOKEN_IN_CONFIG.test(cfg)) problems.push('firebase-config.js contains appCheckDebugToken (move it to local-secrets.js).');
    if (!/recaptchaSiteKey\s*:\s*['"][^'"]+['"]/.test(cfg)) problems.push('simmerConfig.recaptchaSiteKey is empty: App Check would fail on the hosted page.');
  } catch {
    problems.push('firebase-config.js is missing.');
  }
  const { hosting } = JSON.parse(await readFile(join(ROOT, 'firebase.json'), 'utf8'));
  MUST_IGNORE.filter((p) => !hosting.ignore.includes(p)).forEach((p) => problems.push(`firebase.json hosting.ignore must include "${p}".`));
  if (problems.length) {
    console.error(`[predeploy] BLOCKED:\n - ${problems.join('\n - ')}`);
    process.exitCode = 1;
  } else {
    console.info('[predeploy] OK: no secrets in hosted files.');
  }
}

main();

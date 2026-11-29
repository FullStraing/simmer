#!/usr/bin/env node
// Packs the extension into dist/ for "Load unpacked" testers or a GitHub Release.
//   node scripts/pack-extension.mjs                → dist/simmer-extension-vX.Y.Z.zip (NO Firebase config: local rules only)
//   node scripts/pack-extension.mjs --with-config  → also includes extension/firebase-config.js (App Check debug token!)
// The --with-config build contains a secret debug token. Share it only with judges and revoke the token after judging.
import { readFile, mkdir, rm, cp, access } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { ROOT } from './sync-extension.mjs';

async function main() {
  const withConfig = process.argv.includes('--with-config');
  const { version } = JSON.parse(await readFile(join(ROOT, 'extension/manifest.json'), 'utf8'));
  const stage = join(ROOT, 'dist/simmer-extension');
  const zip = join(ROOT, `dist/simmer-extension-v${version}${withConfig ? '-judges' : ''}.zip`);
  await rm(stage, { recursive: true, force: true });
  await mkdir(join(ROOT, 'dist'), { recursive: true });
  await cp(join(ROOT, 'extension'), stage, { recursive: true, filter: (src) => !src.endsWith('firebase-config.js') });
  if (withConfig) {
    await access(join(ROOT, 'extension/firebase-config.js'));
    await cp(join(ROOT, 'extension/firebase-config.js'), join(stage, 'firebase-config.js'));
  }
  await rm(zip, { force: true });
  execFileSync('zip', ['-r', '-q', zip, 'simmer-extension'], { cwd: join(ROOT, 'dist') });
  console.info(`[pack] ${zip}${withConfig ? '  ⚠ contains the App Check debug token: share privately, revoke after judging' : ''}`);
}

main().catch((error) => { console.error('[pack] failed:', error.message); process.exitCode = 1; });

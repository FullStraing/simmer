#!/usr/bin/env node
// Packs the extension into dist/ for "Load unpacked" testers or a GitHub Release.
//   node scripts/pack-extension.mjs                → dist/simmer-extension-vX.Y.Z.zip (NO Firebase config: local rules only)
//   node scripts/pack-extension.mjs --with-config --judges-token=<uuid>
//        → also includes firebase-config.js + a local-secrets.js with a SEPARATE judges-only App Check debug token.
// Register that token first (firebase appcheck:debugtokens:create <uuid> --app <appId>), share the zip privately,
// and revoke the token after judging. The build refuses to reuse your own dev token.
import { readFile, writeFile, mkdir, rm, cp, access } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { ROOT } from './sync-extension.mjs';

const DEV_MATCH = /^http:\/\/(localhost|127\.0\.0\.1)\//;

/** Release builds don't inject into localhost (dev servers, the Simmer web app itself). Kept in git for e2e. */
async function stripDevMatches(path) {
  const manifest = JSON.parse(await readFile(path, 'utf8'));
  const keep = (list) => list.filter((m) => !DEV_MATCH.test(m));
  const next = {
    ...manifest,
    content_scripts: manifest.content_scripts.map((cs) => ({ ...cs, matches: keep(cs.matches) })),
    web_accessible_resources: manifest.web_accessible_resources.map((w) => ({ ...w, matches: keep(w.matches) }))
  };
  await writeFile(path, `${JSON.stringify(next, null, 2)}\n`);
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function judgesToken() {
  const arg = process.argv.find((a) => a.startsWith('--judges-token='));
  const token = arg ? arg.split('=')[1] : '';
  if (!UUID.test(token)) throw new Error('--with-config needs --judges-token=<registered uuid v4>.');
  return token;
}

async function main() {
  const withConfig = process.argv.includes('--with-config');
  const { version } = JSON.parse(await readFile(join(ROOT, 'extension/manifest.json'), 'utf8'));
  const stage = join(ROOT, 'dist/simmer-extension');
  const zip = join(ROOT, `dist/simmer-extension-v${version}${withConfig ? '-judges' : ''}.zip`);
  await rm(stage, { recursive: true, force: true });
  await mkdir(join(ROOT, 'dist'), { recursive: true });
  // Gitignored config, and the dev-only lab page (Nano eval), never ship.
  const local = (src) => src.endsWith('firebase-config.js') || src.endsWith('local-secrets.js') || /[\\/]pages[\\/]lab[^\\/]*$/.test(src);
  await cp(join(ROOT, 'extension'), stage, { recursive: true, filter: (src) => !local(src) });
  await stripDevMatches(join(stage, 'manifest.json'));
  if (withConfig) {
    const token = judgesToken();
    await access(join(ROOT, 'extension/firebase-config.js'));
    const devSecrets = await readFile(join(ROOT, 'local-secrets.js'), 'utf8').catch(() => '');
    if (devSecrets.includes(token)) throw new Error('Refusing to ship your dev token: register a separate judges token.');
    await cp(join(ROOT, 'extension/firebase-config.js'), join(stage, 'firebase-config.js'));
    await writeFile(join(stage, 'local-secrets.js'), `// Judges build. Revoke this App Check debug token after judging.\nexport const appCheckDebugToken = '${token}';\n`);
    console.info(`[pack] judges token …${token.slice(-4)} (revoke it after judging)`);
  }
  await rm(zip, { force: true });
  execFileSync('zip', ['-r', '-q', zip, 'simmer-extension'], { cwd: join(ROOT, 'dist') });
  const manifest = await readFile(join(stage, 'manifest.json'), 'utf8');
  if (/"http:\/\//.test(manifest)) throw new Error('Release manifest still matches http:// pages.');
  console.info(`[pack] ${zip}${withConfig ? '  ⚠ contains a judges-only App Check debug token: share privately' : ''}`);
}

main().catch((error) => { console.error('[pack] failed:', error.message); process.exitCode = 1; });

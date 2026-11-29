#!/usr/bin/env node
// Renders assets/icon.svg to the PNG sizes the extension and the PWA need (uses Playwright's Chromium).
//   node scripts/render-icons.mjs
import { chromium } from '@playwright/test';
import { readFile, mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { ROOT } from './sync-extension.mjs';

const TARGETS = Object.freeze([
  ...[16, 32, 48, 128].map((size) => ({ size, out: `extension/icons/icon${size}.png` })),
  ...[192, 512].map((size) => ({ size, out: `icons/icon-${size}.png` })),
  { size: 180, out: 'icons/apple-touch-icon.png' }
]);

async function main() {
  const svg = await readFile(join(ROOT, 'assets/icon.svg'), 'utf8');
  await mkdir(join(ROOT, 'extension/icons'), { recursive: true });
  await mkdir(join(ROOT, 'icons'), { recursive: true });
  const browser = await chromium.launch();
  try {
    for (const { size, out } of TARGETS) {
      const page = await browser.newPage({ viewport: { width: size, height: size }, deviceScaleFactor: 1 });
      await page.setContent(`<style>html,body{margin:0;background:transparent}svg{width:${size}px;height:${size}px;display:block}</style>${svg}`);
      await page.locator('svg').screenshot({ path: join(ROOT, out), omitBackground: true });
      await page.close();
    }
    console.info(`[icons] rendered ${TARGETS.length} PNGs`);
  } finally {
    await browser.close();
  }
}

main().catch((error) => { console.error('[icons] failed:', error.message); process.exitCode = 1; });

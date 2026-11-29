#!/usr/bin/env node
// Captures README / Devpost screenshots from the REAL extension (Playwright Chromium, real Firebase).
//   node scripts/screenshots.mjs        → docs/screenshots/*.png
// Needs extension/firebase-config.js (npm run sync). Uses the cloud path (no Nano in Playwright's Chromium).
import { chromium } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { ROOT } from './sync-extension.mjs';

const EXT = join(ROOT, 'extension');
const OUT = join(ROOT, 'docs/screenshots');
const HOT = 'Per my last email, I already sent the numbers on Monday. Not sure why this wasn\'t clear, but this is the THIRD time I\'m asking. Seriously?!';

async function main() {
  await mkdir(OUT, { recursive: true });
  const ctx = await chromium.launchPersistentContext('', {
    channel: 'chromium', headless: true, viewport: { width: 1280, height: 860 }, deviceScaleFactor: 2,
    args: [`--disable-extensions-except=${EXT}`, `--load-extension=${EXT}`]
  });
  try {
    const sw = ctx.serviceWorkers()[0] || await ctx.waitForEvent('serviceworker');
    const id = new URL(sw.url()).host;
    await sw.evaluate(() => chrome.storage.local.set({ cloudConsent: true }));
    const page = await ctx.newPage();
    await page.goto(`chrome-extension://${id}/pages/welcome.html`);
    await page.waitForFunction(() => document.getElementById('nano')?.textContent !== 'Checking…', null, { timeout: 15000 });
    await page.screenshot({ path: join(OUT, '1-welcome.png') });

    const demo = page.locator('#demo');
    await demo.scrollIntoViewIfNeeded();
    await demo.click();
    await page.keyboard.type(HOT, { delay: 4 });
    await page.locator('simmer-root .pill .chip', { hasText: 'CLOUD' }).waitFor({ timeout: 30000 });
    await page.locator('simmer-root .pill').click();
    await page.waitForTimeout(400);
    await page.screenshot({ path: join(OUT, '2-heat-card.png') });

    await page.locator('simmer-root .card').getByRole('button', { name: /Cool it down/ }).click();
    await page.locator('simmer-root .ver').first().waitFor({ timeout: 40000 });
    await page.waitForTimeout(1000);
    await page.screenshot({ path: join(OUT, '3-rewrites.png') });

    await page.keyboard.press('Escape');
    await demo.click();
    await demo.press('Enter');
    await page.locator('simmer-root .guard').waitFor();
    await page.waitForTimeout(300);
    await page.screenshot({ path: join(OUT, '4-send-guard.png') });

    const popup = await ctx.newPage();
    await popup.setViewportSize({ width: 380, height: 470 });
    await popup.goto(`chrome-extension://${id}/pages/popup.html`);
    await popup.waitForTimeout(1500);
    await popup.screenshot({ path: join(OUT, '5-popup.png') });
    console.info('[screenshots] saved to docs/screenshots/');
  } finally {
    await ctx.close();
  }
}

main().catch((error) => { console.error('[screenshots] failed:', error.message); process.exitCode = 1; });

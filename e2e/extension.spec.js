// End-to-end tests of the real Chrome extension in Chromium (Playwright).
// Deterministic by default: Playwright's Chromium has no Gemini Nano and cloud checks are off, so the
// local-rules path is exercised. Set SIMMER_E2E_CLOUD=1 to also hit the real Firebase project.

import { test, expect, chromium } from '@playwright/test';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const HERE = dirname(fileURLToPath(import.meta.url));
const EXTENSION = join(HERE, '..', 'extension');
const HOT = 'Per my last email, this is the THIRD time. This is ridiculous and you NEVER listen!!!';

let server;
let baseUrl;
let context;

test.beforeAll(async () => {
  const html = await readFile(join(HERE, 'fixture.html'));
  server = createServer((_req, res) => { res.writeHead(200, { 'content-type': 'text/html' }); res.end(html); });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}/`;
  context = await chromium.launchPersistentContext('', {
    channel: 'chromium',
    headless: true,
    args: [`--disable-extensions-except=${EXTENSION}`, `--load-extension=${EXTENSION}`]
  });
});

test.afterAll(async () => {
  await context?.close();
  server?.close();
});

async function openFixture() {
  const page = await context.newPage();
  await page.goto(baseUrl);
  return page;
}

const pill = (page) => page.locator('simmer-root .pill');
const card = (page) => page.locator('simmer-root .card');

test('welcome page opens on install and shows a real Nano status (not stuck on Checking…)', async () => {
  await expect.poll(() => context.pages().some((p) => p.url().endsWith('/pages/welcome.html')), { timeout: 10000 }).toBe(true);
  const welcome = context.pages().find((p) => p.url().endsWith('/pages/welcome.html'));
  await expect(welcome.locator('#nano')).not.toHaveText('Checking…', { timeout: 15000 });
});

test('pill shows a hot score while typing in a textarea', async () => {
  const page = await openFixture();
  await page.locator('#ta').click();
  await page.locator('#ta').fill(HOT);
  await expect(pill(page)).toBeVisible();
  await expect(pill(page).locator('.num')).toHaveText(/^(6\d|[7-9]\d|100)$/);
  await expect(pill(page)).toHaveAttribute('data-level', 'hot');
  await expect(pill(page)).not.toContainText('null');
  await page.close();
});

test('card explains the route and lists hot phrases', async () => {
  const page = await openFixture();
  await page.locator('#ta').click();
  await page.locator('#ta').fill(HOT);
  await pill(page).click();
  await expect(card(page)).toBeVisible();
  await expect(card(page).locator('mark').first()).toBeVisible();
  await expect(card(page).locator('.reason').first()).toContainText(/local rules|cloud|Nano/i);
  await page.keyboard.press('Escape');
  await expect(card(page)).toBeHidden();
  await page.close();
});

test('send guard blocks Enter on a hot draft, then allows it after "Send anyway"', async () => {
  const page = await openFixture();
  const ta = page.locator('#ta');
  await ta.click();
  await ta.fill(HOT);
  await expect(pill(page)).toHaveAttribute('data-level', 'hot');
  await ta.press('Enter');
  await expect(page.locator('#sent')).toHaveText('');
  await expect(card(page).locator('.guard')).toContainText('Hold on');
  const sendAnyway = card(page).getByRole('button', { name: /Send anyway/ });
  await expect(sendAnyway).toBeEnabled({ timeout: 8000 });
  await sendAnyway.click();
  await ta.press('Enter');
  await expect(page.locator('#sent')).toHaveText(/^SENT:/);
  await page.close();
});

test('Shift+Enter never triggers the guard; calm drafts send normally', async () => {
  const page = await openFixture();
  const ta = page.locator('#ta');
  await ta.click();
  await ta.fill(HOT);
  await ta.press('Shift+Enter');
  await expect(card(page)).toBeHidden();
  await ta.fill('Hi Dana, thanks for the quick review! Could we move our sync to 3pm tomorrow?');
  await expect(pill(page)).toHaveAttribute('data-level', 'cool');
  await ta.press('Enter');
  await expect(page.locator('#sent')).toHaveText(/^SENT:Hi Dana/);
  await page.close();
});

test('send button click is guarded too', async () => {
  const page = await openFixture();
  await page.locator('#ta').click();
  await page.locator('#ta').fill(HOT);
  await expect(pill(page)).toHaveAttribute('data-level', 'hot');
  await page.locator('#send').click();
  await expect(page.locator('#sent')).toHaveText('');
  await expect(card(page).locator('.guard')).toBeVisible();
  await page.close();
});

test('works in a rich contenteditable editor', async () => {
  const page = await openFixture();
  const ce = page.locator('#ce');
  await ce.click();
  await page.keyboard.type('You always do this. Seriously?! Unacceptable.');
  await expect(pill(page)).toBeVisible();
  await expect(pill(page).locator('.num')).not.toHaveText('0');
  await page.close();
});

test('cloud path: check + Cool it down + Replace (real Firebase)', async () => {
  test.skip(!process.env.SIMMER_E2E_CLOUD, 'Set SIMMER_E2E_CLOUD=1 to call the real Firebase project.');
  test.setTimeout(120000);
  const worker = context.serviceWorkers()[0] || await context.waitForEvent('serviceworker', { timeout: 10000 });
  await worker.evaluate(() => chrome.storage.local.set({ cloudConsent: true }));
  const page = await openFixture();
  const ce = page.locator('#ce');
  await ce.click();
  await page.keyboard.type(HOT);
  await expect(pill(page).locator('.chip')).toHaveText('cloud', { timeout: 20000 });
  await pill(page).click();
  await card(page).getByRole('button', { name: /Cool it down/ }).click();
  await expect(card(page).locator('.ver').first()).toBeVisible({ timeout: 30000 });
  await card(page).getByRole('button', { name: 'Replace' }).nth(1).click();
  await expect(card(page).locator('.notice')).toContainText(/Replaced|Copied/);
  await expect.poll(async () => Number(await pill(page).locator('.num').textContent()), { timeout: 20000 }).toBeLessThan(60);
  await page.close();
});

test('quoted reply text is ignored: only the user\'s own text is scored', async () => {
  const page = await openFixture();
  await page.locator('#mine').click();
  await page.keyboard.type('Thanks Alex, sounds good to me.');
  await expect(pill(page)).toBeVisible();
  await expect(pill(page)).toHaveAttribute('data-level', 'cool');
  await page.close();
});

test('their message: without Gemini Nano it is not read at all, and the card says so', async () => {
  const page = await openFixture();
  await page.evaluate(() => {
    const q = document.createElement('blockquote');
    q.setAttribute('data-simmer-thread', '');
    q.textContent = 'Hi, can you send the Q3 numbers by Friday?';
    document.body.prepend(q);
  });
  await page.locator('#ta').click();
  await page.locator('#ta').fill(HOT);
  await pill(page).click();
  const thread = card(page).locator('.thread');
  await expect(thread).toContainText('They asked');
  await expect(thread).toContainText(/Nano|Firebase/, { timeout: 15000 });
  await expect(thread).not.toContainText('Reading their message');
  await expect(card(page).getByRole('button', { name: 'Cool it down' })).toBeVisible();
  await thread.getByRole('button', { name: 'Not replying to this message' }).click();
  await expect(card(page).locator('.thread')).toHaveCount(0);
  await page.close();
});

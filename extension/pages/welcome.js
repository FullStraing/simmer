import { engineStatus, setPill, bindToggle } from './settings.js';
import { start } from '../content/main.js';
import { loadConfig, isConfigured } from '../core/env.js';

const $ = (id) => document.getElementById(id);
const POLL_MS = 3000;
let poll = null;

async function statusWithRetry(attempts = 5) {
  for (let i = 0; i < attempts; i += 1) {
    const status = await engineStatus();
    if (status.nanoStatus !== 'checking') return status;
    await new Promise((r) => setTimeout(r, 1500)); // engine may still be starting
  }
  return engineStatus();
}

async function refresh() {
  const status = await statusWithRetry();
  // Only show the notice once the engine has actually answered "not configured" (not while it is starting).
  const notConfigured = status.configured === false && Boolean(status.configError) && status.nanoStatus !== 'checking';
  $('config-note').hidden = !notConfigured;
  $('config-note').textContent = notConfigured ? status.configError : '';
  $('cloudConsent').disabled = notConfigured;
  setPill($('nano'), status.nanoStatus);
  const canDownload = status.nanoStatus === 'downloadable' || status.nanoStatus === 'downloading';
  $('nano-actions').hidden = !canDownload;
  $('nano-help').hidden = !['unavailable', 'unsupported'].includes(status.nanoStatus);
  if (!canDownload && poll) { clearInterval(poll); poll = null; }
  return status;
}

/** Download Nano from a click (Chrome requires user activation), through Firebase AI Logic. */
async function enableNano() {
  const button = $('enable');
  button.disabled = true;
  button.textContent = 'Downloading…';
  if (!poll) poll = setInterval(refresh, POLL_MS);
  try {
    const conf = await loadConfig();
    if (!conf || !isConfigured(conf.firebaseConfig)) throw new Error('Firebase config missing in the extension.');
    const { createAiClient } = await import('../core/ai.js');
    const ai = await createAiClient(conf.firebaseConfig, conf.simmerConfig);
    await ai.initDevice((pct) => { $('bar').style.width = `${pct}%`; });
    button.textContent = 'Ready';
  } catch (error) {
    console.error('[simmer] Nano download failed', error);
    button.disabled = false;
    button.textContent = 'Try again';
    $('nano-help').hidden = false;
    $('nano-help').textContent = `Download failed: ${error?.message || 'unknown error'}. Check free disk space (~22 GB) and the Chrome flag, then try again.`;
  }
  await refresh();
}

function wireDemo() {
  $('demo-send').addEventListener('click', () => {
    $('sent').textContent = $('demo').value.trim() ? '✓ Sent (demo)' : '';
  });
  $('demo').addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.defaultPrevented) {
      e.preventDefault();
      $('demo-send').click();
    }
  });
}

async function init() {
  await Promise.all([bindToggle($('cloudConsent'), 'cloudConsent', false), bindToggle($('privateMode'), 'privateMode', false)]);
  $('enable').addEventListener('click', enableNano);
  wireDemo();
  await start({ siteId: 'demo' });
  const status = await refresh();
  if (status.nanoStatus === 'downloading' && !poll) poll = setInterval(refresh, POLL_MS);
}

init().catch((error) => console.error('[simmer] welcome', error));

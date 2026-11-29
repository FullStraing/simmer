import { engineStatus, setPill, bindToggle, formatBytes } from './settings.js';

const $ = (id) => document.getElementById(id);

async function renderStats() {
  const { stats = {} } = await chrome.storage.local.get('stats');
  $('device').textContent = String(stats.device || 0);
  $('cloud').textContent = String(stats.cloud || 0);
  $('bytes').textContent = formatBytes(stats.bytes);
}

async function init() {
  await Promise.all([
    bindToggle($('enabled'), 'enabled', true),
    bindToggle($('cloudConsent'), 'cloudConsent', false),
    bindToggle($('privateMode'), 'privateMode', false),
    renderStats()
  ]);
  const status = await engineStatus();
  setPill($('nano'), status.nanoStatus);
  if (!status.configured) {
    $('config').hidden = false;
    $('config').className = 'small pill off';
    $('config').textContent = `AI is not configured: ${status.configError || 'see README'}. Local rules still work.`;
  }
  chrome.storage.onChanged.addListener((changes) => { if (changes.stats) renderStats(); });
}

init().catch((error) => console.error('[simmer] popup', error));

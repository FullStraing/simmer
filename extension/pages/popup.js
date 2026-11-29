import { engineStatus, setPill, bindToggle, formatBytes } from './settings.js';

const $ = (id) => document.getElementById(id);

async function renderStats() {
  const { stats = {} } = await chrome.storage.local.get('stats');
  $('device').textContent = String(stats.device || 0);
  $('cloud').textContent = String(stats.cloud || 0);
  $('bytes').textContent = formatBytes(stats.bytes);
  $('theirs').textContent = `Their messages read on-device: ${stats.threadReads || 0} · ${formatBytes(stats.threadBytes)}, none sent.`;
}

async function init() {
  await Promise.all([
    bindToggle($('enabled'), 'enabled', true),
    bindToggle($('cloudConsent'), 'cloudConsent', false),
    bindToggle($('privateMode'), 'privateMode', false),
    renderStats()
  ]);
  let status = await engineStatus();
  for (let i = 0; i < 4 && status.nanoStatus === 'checking'; i += 1) {
    await new Promise((r) => setTimeout(r, 1000)); // engine may still be starting
    status = await engineStatus();
  }
  setPill($('nano'), status.nanoStatus);
  if (!status.configured) {
    $('config').hidden = false;
    $('config').className = 'small pill off';
    $('config').textContent = status.configError || "This build isn't connected to Firebase, so AI checks are off. Local rules still work.";
  }
  chrome.storage.onChanged.addListener((changes) => { if (changes.stats) renderStats(); });
}

init().catch((error) => console.error('[simmer] popup', error));

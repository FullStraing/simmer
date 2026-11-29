// Shared helpers for the popup and the welcome page.

export const NANO_TEXT = Object.freeze({
  available: ['ok', 'Ready'],
  downloadable: ['warn', 'Not downloaded'],
  downloading: ['warn', 'Downloading…'],
  unavailable: ['off', 'Not available here'],
  unsupported: ['off', 'Needs Chrome 139+'],
  checking: ['', 'Checking…']
});

export async function engineStatus() {
  try {
    const res = await chrome.runtime.sendMessage({ type: 'simmer:status' });
    return res?.nanoStatus ? res : { configured: false, nanoStatus: 'checking', configError: '' };
  } catch (error) {
    console.warn('[simmer] status unavailable', error);
    return { configured: false, nanoStatus: 'checking', configError: 'Engine is starting.' };
  }
}

export function setPill(el, nanoStatus) {
  const [cls, text] = NANO_TEXT[nanoStatus] || NANO_TEXT.checking;
  el.className = `pill ${cls}`;
  el.textContent = text;
}

/** Binds a checkbox to a chrome.storage.local boolean. */
export async function bindToggle(input, key, fallback = false) {
  const stored = await chrome.storage.local.get(key);
  input.checked = stored[key] ?? fallback;
  input.addEventListener('change', () => chrome.storage.local.set({ [key]: input.checked }));
}

export const formatBytes = (n = 0) => (n < 1024 ? `${n} B` : `${(n / 1024).toFixed(1)} KB`);

// Environment probes with NO Firebase/CDN dependency, so the app still boots offline
// or before Firebase is configured.

export const ON_DEVICE_IO = Object.freeze({
  expectedInputs: [{ type: 'text', languages: ['en'] }],
  expectedOutputs: [{ type: 'text', languages: ['en'] }]
});

/**
 * Demo switch: open the app with `?nano=off` to behave like a device without Gemini Nano.
 * Checks then use an ONLY_IN_CLOUD model, so the badge still shows the REAL inferenceSource.
 */
export const SIMULATE_NO_NANO = new URLSearchParams(self.location?.search || '').get('nano') === 'off';

/** Chrome Prompt API availability: 'available' | 'downloadable' | 'downloading' | 'unavailable' | 'unsupported'. */
export async function detectNano() {
  if (SIMULATE_NO_NANO) return 'unavailable';
  if (typeof self.LanguageModel === 'undefined') return 'unsupported';
  try {
    return await self.LanguageModel.availability(ON_DEVICE_IO);
  } catch (error) {
    console.warn('[simmer] LanguageModel.availability failed', error);
    return 'unavailable';
  }
}

export function isConfigured(firebaseConfig) {
  const key = String(firebaseConfig?.apiKey || '');
  return Boolean(key && firebaseConfig?.appId && !key.startsWith('PASTE_'));
}

const TRUSTED_LOCAL = new Set(['localhost', '127.0.0.1', '[::1]']);

/** Secrets (the App Check debug token) are only ever loaded on localhost or inside the extension. */
export const canLoadSecrets = () =>
  self.location?.protocol === 'chrome-extension:' || TRUSTED_LOCAL.has(self.location?.hostname);

async function loadSecrets() {
  if (!canLoadSecrets()) return {};
  try {
    const mod = await import('../local-secrets.js');
    return { appCheckDebugToken: mod.appCheckDebugToken || '' };
  } catch {
    return {}; // optional file
  }
}

/**
 * Loads the gitignored ./firebase-config.js (public identifiers, safe to host) and, on localhost / in the
 * extension only, the gitignored ./local-secrets.js (never hosted). Returns null when the config is missing.
 */
export async function loadConfig() {
  try {
    const mod = await import('../firebase-config.js');
    const secrets = await loadSecrets();
    const { appCheckDebugToken: _ignored, ...publicConfig } = mod.simmerConfig || {};
    return Object.freeze({ firebaseConfig: mod.firebaseConfig, simmerConfig: { ...publicConfig, ...secrets } });
  } catch (error) {
    console.warn('[simmer] firebase-config.js not found or invalid; running on local rules only.', error);
    return null;
  }
}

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

/** Loads the gitignored ./firebase-config.js. Returns null when it does not exist yet. */
export async function loadConfig() {
  try {
    const mod = await import('../firebase-config.js');
    return Object.freeze({ firebaseConfig: mod.firebaseConfig, simmerConfig: mod.simmerConfig || {} });
  } catch (error) {
    console.warn('[simmer] firebase-config.js not found or invalid; running on local rules only.', error);
    return null;
  }
}

// The ONLY module that talks to Firebase. All AI inference goes through Firebase AI Logic.
//
// GenerativeModel instances, one per (task × privacy) pair (+ checkCloudOnly for the `?nano=off` demo):
//   checkHybrid    PREFER_ON_DEVICE  → Gemini Nano; SDK falls back to cloud flash-lite
//   checkPrivate   ONLY_ON_DEVICE    → Gemini Nano or error (private mode never touches the cloud)
//   rewriteHybrid  PREFER_IN_CLOUD   → cloud Gemini Flash; SDK falls back to Nano on network errors
//   rewritePrivate ONLY_ON_DEVICE    → Gemini Nano only
//   asksDevice     ONLY_ON_DEVICE    → reads THEIR message (third-party text): Gemini Nano only, never the cloud
// Every response carries `inferenceSource`, which the UI shows as the path badge.

import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js';
import { initializeAppCheck, ReCaptchaV3Provider, CustomProvider, getToken } from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-app-check.js';
import { getAI, getGenerativeModel, GoogleAIBackend, InferenceMode } from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-ai.js';
import { getRemoteConfig, fetchAndActivate, getAll } from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-remote-config.js';
import { CHECK_SCHEMA, REWRITE_SCHEMA, ASKS_SCHEMA } from './schemas.js';
import { buildCheckPrompt, buildRewritePrompt, buildAsksPrompt, byteLength } from './prompts.js';
import { normalizeSource } from './router.js';
import { ON_DEVICE_IO } from './env.js';
import { RC_DEFAULTS, toRemoteSettings } from './remote-settings.js';

const TIMEOUT_MS = Object.freeze({ check: 20000, rewrite: 45000, asks: 20000, remoteConfig: 3500 });
const RC_MIN_FETCH_INTERVAL_MS = 10 * 60 * 1000;
const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]']);

function setUpAppCheck(app, cfg) {
  const isLocal = LOCAL_HOSTS.has(self.location.hostname);
  // reCAPTCHA cannot attest chrome-extension:// origins, so the extension uses a registered debug token
  // (accepted by the hackathon rules). The token lives in the gitignored extension/firebase-config.js.
  const isExtension = self.location.protocol === 'chrome-extension:';
  if (isExtension && !cfg.appCheckDebugToken) {
    throw new Error('The extension needs simmerConfig.appCheckDebugToken (see extension/README section in README.md).');
  }
  if (isLocal || isExtension) {
    // Debug provider: prints a token in DevTools to register in the Firebase console,
    // or uses the pre-registered simmerConfig.appCheckDebugToken.
    self.FIREBASE_APPCHECK_DEBUG_TOKEN = cfg.appCheckDebugToken || true;
  } else if (!cfg.recaptchaSiteKey) {
    throw new Error('App Check needs simmerConfig.recaptchaSiteKey on a hosted page.');
  } else if (cfg.appCheckDebugToken) {
    console.warn('[simmer] appCheckDebugToken is ignored outside localhost (it would be public).');
  }
  // In debug mode the SDK uses the debug token and never calls the provider. On localhost/extension we
  // use a no-op CustomProvider so no reCAPTCHA script is injected (MV3 forbids remote code).
  const provider = isLocal || isExtension
    ? new CustomProvider({ getToken: () => Promise.reject(new Error('Debug-token mode: provider unused.')) })
    : new ReCaptchaV3Provider(cfg.recaptchaSiteKey);
  return initializeAppCheck(app, { provider, isTokenAutoRefreshEnabled: true });
}

/** Low thinking keeps cloud latency demo-friendly. '' disables the override (model default). */
const thinking = (level) => (level ? { thinkingConfig: { thinkingLevel: level } } : {});

function buildModels(ai, cfg) {
  const checkDevice = { createOptions: ON_DEVICE_IO, promptOptions: { responseConstraint: CHECK_SCHEMA } };
  const checkCloud = {
    model: cfg.checkModel,
    generationConfig: {
      temperature: 0.2, responseMimeType: 'application/json', responseSchema: CHECK_SCHEMA,
      ...thinking(cfg.checkThinking)
    }
  };
  const rewriteDevice = { createOptions: ON_DEVICE_IO, promptOptions: { responseConstraint: REWRITE_SCHEMA } };
  const asksDevice = { createOptions: ON_DEVICE_IO, promptOptions: { responseConstraint: ASKS_SCHEMA } };
  const rewriteCloud = {
    model: cfg.rewriteModel,
    generationConfig: {
      temperature: 0.7, responseMimeType: 'application/json', responseSchema: REWRITE_SCHEMA,
      ...thinking(cfg.rewriteThinking)
    }
  };
  return Object.freeze({
    checkHybrid: getGenerativeModel(ai, { mode: InferenceMode.PREFER_ON_DEVICE, onDeviceParams: checkDevice, inCloudParams: checkCloud }),
    checkPrivate: getGenerativeModel(ai, { mode: InferenceMode.ONLY_ON_DEVICE, onDeviceParams: checkDevice, inCloudParams: checkCloud }),
    checkCloudOnly: getGenerativeModel(ai, { mode: InferenceMode.ONLY_IN_CLOUD, inCloudParams: checkCloud }),
    rewriteHybrid: getGenerativeModel(ai, { mode: InferenceMode.PREFER_IN_CLOUD, onDeviceParams: rewriteDevice, inCloudParams: rewriteCloud }),
    rewritePrivate: getGenerativeModel(ai, { mode: InferenceMode.ONLY_ON_DEVICE, onDeviceParams: rewriteDevice, inCloudParams: rewriteCloud }),
    // No inCloudParams on purpose: their message has no cloud path at all.
    asksDevice: getGenerativeModel(ai, { mode: InferenceMode.ONLY_ON_DEVICE, onDeviceParams: asksDevice })
  });
}

function withTimeout(promise, ms) {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(`Request timed out after ${ms / 1000}s`)), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

async function run(model, prompt, timeoutMs, cloudModelName) {
  const started = performance.now();
  const result = await withTimeout(model.generateContent(prompt, { timeout: timeoutMs }), timeoutMs);
  const source = normalizeSource(result.response.inferenceSource);
  return Object.freeze({
    text: result.response.text(),
    source,
    modelName: source === 'device' ? 'Gemini Nano' : cloudModelName,
    ms: Math.round(performance.now() - started),
    bytesToCloud: source === 'cloud' ? byteLength(prompt) : 0
  });
}

/**
 * Firebase Remote Config: the operator can swap cloud models or pause cloud checks without a deploy.
 * Never blocks the app: on timeout/failure the local config is used.
 */
async function loadRemoteSettings(app, cfg) {
  const fallback = { checkModel: cfg.checkModel, rewriteModel: cfg.rewriteModel };
  try {
    const rc = getRemoteConfig(app);
    rc.settings = { minimumFetchIntervalMillis: RC_MIN_FETCH_INTERVAL_MS, fetchTimeoutMillis: TIMEOUT_MS.remoteConfig };
    rc.defaultConfig = { ...RC_DEFAULTS, check_model: cfg.checkModel, rewrite_model: cfg.rewriteModel };
    await withTimeout(fetchAndActivate(rc), TIMEOUT_MS.remoteConfig);
    const values = Object.fromEntries(Object.entries(getAll(rc)).map(([k, v]) => [k, v.asString()]));
    return Object.freeze({ ...toRemoteSettings(values, fallback), source: 'remote' });
  } catch (error) {
    console.warn('[simmer] Remote Config unavailable, using local config', error);
    return Object.freeze({ ...toRemoteSettings({}, fallback), source: 'defaults' });
  }
}

/**
 * @param {object} firebaseConfig
 * @param {object} simmerConfig
 */
export async function createAiClient(firebaseConfig, simmerConfig) {
  const local = Object.freeze({
    checkModel: 'gemini-3.5-flash-lite', rewriteModel: 'gemini-3.5-flash-lite',
    checkThinking: 'MINIMAL', rewriteThinking: 'LOW',
    ...simmerConfig
  });
  let app;
  try {
    app = initializeApp(firebaseConfig);
    const appCheck = setUpAppCheck(app, local);
    // Warm-up: fetch the App Check token now so the first cloud call doesn't pay for it (~10 s → ~1 s).
    getToken(appCheck).catch((error) => console.warn('[simmer] App Check warm-up failed', error));
  } catch (error) {
    console.error('[simmer] Firebase init failed', error);
    throw new Error(`Firebase setup failed: ${error.message}`);
  }
  const remote = await loadRemoteSettings(app, local);
  const cfg = Object.freeze({ ...local, checkModel: remote.checkModel, rewriteModel: remote.rewriteModel });
  const ai = getAI(app, { backend: new GoogleAIBackend() });
  const models = buildModels(ai, cfg);
  let deviceInitStarted = false;

  return Object.freeze({
    cfg,
    remote,

    /**
     * Must be called from a user gesture. Starts the Nano download if needed.
     * The model is per browser, so one adapter is enough (the others see it as available).
     * Rejects on failure and allows a retry.
     */
    async initDevice(onProgress) {
      if (deviceInitStarted) return;
      deviceInitStarted = true;
      try {
        await models.checkHybrid.initializeDeviceModel((v) => onProgress?.(Math.round(v * 1000) / 10));
      } catch (error) {
        deviceInitStarted = false;
        throw error;
      }
    },

    /**
     * forceCloud is only used by the `?nano=off` demo switch (see env.js).
     * asks: validated asks from their message (never their raw text).
     */
    check(draft, audience, { privateMode, forceCloud = false, asks = [] }) {
      const model = privateMode ? models.checkPrivate : forceCloud ? models.checkCloudOnly : models.checkHybrid;
      return run(model, buildCheckPrompt(draft, audience, asks), TIMEOUT_MS.check, cfg.checkModel);
    },

    rewrite(draft, audience, asks, { privateMode }) {
      const model = privateMode ? models.rewritePrivate : models.rewriteHybrid;
      return run(model, buildRewritePrompt(draft, audience, asks), TIMEOUT_MS.rewrite, cfg.rewriteModel);
    },

    /**
     * Reads THEIR message on this device only. Rejects instead of ever touching the cloud.
     * Callers must check Nano availability first (no silent download from here).
     */
    async extractAsks(theirText) {
      const result = await run(models.asksDevice, buildAsksPrompt(theirText), TIMEOUT_MS.asks, '');
      if (result.source !== 'device') throw new Error('Their message must be read on-device only.');
      return Object.freeze({ ...result, theirBytes: byteLength(theirText) });
    }
  });
}

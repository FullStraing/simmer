// Pure parsing of Firebase Remote Config values (no Firebase import → testable in Node).
// Remote Config is the operator's live cost lever: swap cloud models or pause cloud checks without a deploy.

export const RC_DEFAULTS = Object.freeze({
  check_model: 'gemini-3.5-flash-lite',
  rewrite_model: 'gemini-3.5-flash-lite',
  cloud_checks_enabled: 'true'
});

const MODEL = /^gemini-[a-z0-9.-]{1,60}$/;

/**
 * @param {Record<string, string>} values raw string values (from getValue(...).asString())
 * @param {{ checkModel: string, rewriteModel: string }} fallback local config
 */
export function toRemoteSettings(values, fallback) {
  const pickModel = (v, alt) => (typeof v === 'string' && MODEL.test(v) ? v : alt);
  return Object.freeze({
    checkModel: pickModel(values?.check_model, fallback.checkModel),
    rewriteModel: pickModel(values?.rewrite_model, fallback.rewriteModel),
    cloudChecksEnabled: String(values?.cloud_checks_enabled ?? 'true').toLowerCase() !== 'false'
  });
}

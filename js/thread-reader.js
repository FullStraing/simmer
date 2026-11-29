// Web app: reads "their message" (the context box) with Gemini Nano on this device only.
// No Nano → it is not read at all (there is no cloud path for a third party's text). Only validated asks leave here.

import { parseAsksResult } from './thread.js';
import { friendlyError } from './format.js';

const READ_DEBOUNCE_MS = 900;
export const NO_THREAD = Object.freeze({ status: 'none', asks: Object.freeze([]) });

/**
 * @param {{ getAi: () => object|null, canReadOnDevice: () => boolean, onChange: (thread: object) => void, log: (row: object) => void }} deps
 */
export function createThreadReader({ getAi, canReadOnDevice, onChange, log }) {
  let timer = null;
  let seq = 0;
  let lastText = '';

  async function read(text) {
    const mine = ++seq;
    const ai = getAi();
    if (!ai) return onChange(Object.freeze({ ...NO_THREAD, status: 'error', reason: 'Reading their message needs Firebase AI Logic (see README).' }));
    if (!canReadOnDevice()) {
      return onChange(Object.freeze({ ...NO_THREAD, status: 'needs-nano', reason: 'Simmer reads their message only with Gemini Nano on this device, and Nano is not ready here. Nothing was sent.' }));
    }
    onChange(Object.freeze({ ...NO_THREAD, status: 'reading' }));
    try {
      const result = await ai.extractAsks(text);
      if (mine !== seq) return undefined;
      const parsed = parseAsksResult(result.text, text);
      if (!parsed) return onChange(Object.freeze({ ...NO_THREAD, status: 'error', reason: 'Gemini Nano could not read their message this time.' }));
      log({ task: 'their message', source: 'device', modelName: 'Gemini Nano', ms: result.ms, reason: `Read on this device: ${result.theirBytes} B, 0 B sent. ${parsed.asks.length} ask(s) found.` });
      return onChange(Object.freeze({ status: 'done', asks: parsed.asks, heat: parsed.heat, ms: result.ms, theirBytes: result.theirBytes }));
    } catch (error) {
      console.error('[simmer] reading their message failed', error);
      if (mine === seq) onChange(Object.freeze({ ...NO_THREAD, status: 'error', reason: friendlyError(error) }));
      return undefined;
    }
  }

  return Object.freeze({
    /** Call on every edit of the context box. */
    schedule(value) {
      const text = String(value || '').trim();
      clearTimeout(timer);
      if (text === lastText) return;
      lastText = text;
      if (!text) { seq += 1; onChange(NO_THREAD); return; }
      timer = setTimeout(() => read(text), READ_DEBOUNCE_MS);
    },
    /** Re-read after Nano became ready or Firebase finished booting. */
    retry(value) { lastText = ''; this.schedule(value); }
  });
}

// Plain JSON schemas shared by BOTH inference paths:
//  - on-device (Chrome Prompt API): onDeviceParams.promptOptions.responseConstraint
//  - cloud (Gemini): inCloudParams.generationConfig.responseSchema
// Plain JSON (not the SDK's Schema helper) so this file is importable by Node tests.

export const TONES = Object.freeze(['calm', 'friendly', 'anxious', 'frustrated', 'passive_aggressive', 'sarcastic', 'angry', 'hostile']);
export const STYLES = Object.freeze(['firm', 'warm', 'brief']);
export const AUDIENCES = Object.freeze({
  boss: 'their manager',
  coworker: 'a coworker',
  client: 'a client or customer',
  family: 'a partner or family member',
  friend: 'a friend'
});

export const CHECK_SCHEMA = Object.freeze({
  type: 'object',
  properties: {
    heat: { type: 'integer', description: '0 = calm and kind, 100 = hostile' },
    tone: { type: 'string', enum: [...TONES] },
    flags: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          phrase: { type: 'string', description: 'exact words copied from the message' },
          why: { type: 'string', description: 'how the reader will feel, max 12 words' }
        },
        required: ['phrase', 'why']
      }
    },
    reads_as: { type: 'string', description: "what the reader will hear, in the reader's words, max 12 words" },
    tip: { type: 'string', description: 'one short calming suggestion' },
    answered: { type: 'array', items: { type: 'integer' }, description: 'numbers of the asks this reply addresses' }
  },
  required: ['heat', 'tone', 'flags', 'reads_as', 'tip', 'answered']
});

// Their message, read on-device only.
export const ASKS_SCHEMA = Object.freeze({
  type: 'object',
  properties: {
    asks: {
      type: 'array',
      items: {
        type: 'object',
        properties: { ask: { type: 'string', description: 'one thing they ask for, max 8 words' } },
        required: ['ask']
      }
    },
    heat: { type: 'integer', description: "how heated the sender's message is, 0-100" }
  },
  required: ['asks', 'heat']
});

export const REWRITE_SCHEMA = Object.freeze({
  type: 'object',
  properties: {
    intent: { type: 'string', description: 'the real goal as a short imperative to the writer, under 15 words' },
    versions: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          style: { type: 'string', enum: [...STYLES] },
          text: { type: 'string' }
        },
        required: ['style', 'text']
      }
    }
  },
  required: ['intent', 'versions']
});

// Plain JSON schemas shared by BOTH inference paths:
//  - on-device (Chrome Prompt API): onDeviceParams.promptOptions.responseConstraint
//  - cloud (Gemini): inCloudParams.generationConfig.responseSchema
// Plain JSON (not the SDK's Schema helper) so this file is importable by Node tests.

export const TONES = Object.freeze(['calm', 'friendly', 'anxious', 'frustrated', 'passive_aggressive', 'sarcastic', 'angry', 'hostile']);
export const STYLES = Object.freeze(['direct', 'warm', 'brief']);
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
    tip: { type: 'string', description: 'one short calming suggestion' }
  },
  required: ['heat', 'tone', 'flags', 'tip']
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

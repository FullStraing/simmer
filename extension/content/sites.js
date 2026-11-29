// Per-site knowledge: how "send" works and who you usually write to there. Pure module (tests/sites.test.js).

/**
 * sendKey: 'enter'      → Enter (without Shift) sends (chat apps)
 *          'mod+enter'  → Cmd/Ctrl+Enter sends (email)
 * sendButton: CSS selector for the site's Send button (click is guarded too), or '' if none.
 */
export const SITES = Object.freeze([
  { id: 'gmail', label: 'Gmail', host: /(^|\.)mail\.google\.com$/, sendKey: 'mod+enter', audience: 'coworker',
    sendButton: 'div[role="button"][data-tooltip^="Send"], div[role="button"][aria-label^="Send"]' },
  { id: 'slack', label: 'Slack', host: /(^|\.)app\.slack\.com$/, sendKey: 'enter', audience: 'coworker',
    sendButton: 'button[data-qa="texty_send_button"]' },
  { id: 'linkedin', label: 'LinkedIn', host: /(^|\.)linkedin\.com$/, sendKey: 'enter', audience: 'client',
    sendButton: 'button.msg-form__send-button, button.msg-form__send-btn' },
  { id: 'discord', label: 'Discord', host: /(^|\.)discord\.com$/, sendKey: 'enter', audience: 'friend', sendButton: '' },
  { id: 'outlook', label: 'Outlook', host: /^outlook\.(live|office|office365)\.com$/, sendKey: 'mod+enter', audience: 'coworker',
    sendButton: 'button[aria-label="Send"], button[title^="Send"]' },
  { id: 'demo', label: 'Demo', host: /^(localhost|127\.0\.0\.1)$/, sendKey: 'enter', audience: 'coworker',
    sendButton: '[data-simmer-send]' }
]);

const GENERIC = Object.freeze({ id: 'generic', label: 'this site', sendKey: 'mod+enter', audience: 'coworker', sendButton: '' });

/** @param {string} hostname */
export function siteFor(hostname) {
  return SITES.find((s) => s.host.test(String(hostname || ''))) || GENERIC;
}

/**
 * Is this keydown the site's "send" gesture?
 * @param {{ sendKey: string }} site
 * @param {{ key: string, shiftKey?: boolean, metaKey?: boolean, ctrlKey?: boolean, altKey?: boolean, isComposing?: boolean }} e
 */
export function isSendKey(site, e) {
  if (e.key !== 'Enter' || e.shiftKey || e.altKey || e.isComposing) return false;
  const mod = Boolean(e.metaKey || e.ctrlKey);
  return site.sendKey === 'enter' ? true : mod;
}

const MIN_WIDTH = 160;
const MIN_HEIGHT = 18;
const SKIP_LABEL = /search|find|filter|subject|address|to:|recipient|password|e-?mail address/i;

/**
 * Should Simmer attach to this editable? Pure: takes plain facts about the element.
 * @param {{ tag: string, type?: string, editable: boolean, width: number, height: number, label?: string }} f
 */
export function isEligibleEditor(f) {
  const tag = String(f.tag || '').toLowerCase();
  if (tag === 'input') return false;
  if (tag !== 'textarea' && !f.editable) return false;
  if (f.width < MIN_WIDTH || f.height < MIN_HEIGHT) return false;
  return !SKIP_LABEL.test(String(f.label || ''));
}

// Reading and writing text in the host site's editor (textarea or rich contenteditable).
// Writing must go through the editor's own input pipeline, otherwise Gmail/Slack/LinkedIn don't
// "see" the new text (Send stays disabled, undo breaks). Strategy, verified after each step:
//   1. execCommand('insertText')  — works in Gmail, Outlook, Quill (Slack), most contenteditables
//   2. synthetic paste with DataTransfer — Slate (Discord), Draft/LinkedIn
//   3. clipboard fallback — the user presses ⌘V/Ctrl+V

const EDITABLE = 'textarea, [contenteditable="true"], [contenteditable=""], [contenteditable="plaintext-only"]';

/** Returns the outermost editable element for an event target, or null. */
export function findEditor(target) {
  if (!(target instanceof Element)) return null;
  let el = target.closest(EDITABLE);
  if (!el) return null;
  while (el.parentElement?.isContentEditable) el = el.parentElement.closest(EDITABLE) || el.parentElement;
  return el;
}

/** Plain facts for sites.isEligibleEditor (keeps that function pure/testable). */
export function editorFacts(el) {
  const rect = el.getBoundingClientRect();
  return {
    tag: el.tagName,
    editable: Boolean(el.isContentEditable),
    width: rect.width,
    height: rect.height,
    label: el.getAttribute('aria-label') || el.getAttribute('placeholder') || el.getAttribute('name') || ''
  };
}

export function getText(el) {
  if (!el) return '';
  if (el instanceof HTMLTextAreaElement) return el.value;
  return (el.innerText || '').replace(/​/g, '').replace(/\n{3,}/g, '\n\n').trimEnd();
}

const normalize = (s) => String(s).replace(/\s+/g, ' ').trim();
const landed = (el, text) => normalize(getText(el)) === normalize(text);

function setTextareaValue(el, text) {
  const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set;
  setter.call(el, text);
  el.dispatchEvent(new Event('input', { bubbles: true }));
}

function selectAllIn(el) {
  el.focus();
  const range = document.createRange();
  range.selectNodeContents(el);
  const selection = window.getSelection();
  selection.removeAllRanges();
  selection.addRange(range);
}

function tryInsertText(el, text) {
  selectAllIn(el);
  try {
    document.execCommand('insertText', false, text);
  } catch {
    return false;
  }
  return landed(el, text);
}

function tryPaste(el, text) {
  selectAllIn(el);
  const data = new DataTransfer();
  data.setData('text/plain', text);
  el.dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }));
  return landed(el, text);
}

/**
 * @returns {Promise<'replaced'|'copied'|'failed'>}
 */
export async function replaceText(el, text) {
  if (!el?.isConnected) return 'failed';
  if (el instanceof HTMLTextAreaElement) {
    el.focus();
    setTextareaValue(el, text);
    return 'replaced';
  }
  if (tryInsertText(el, text) || tryPaste(el, text)) return 'replaced';
  try {
    await navigator.clipboard.writeText(text);
    return 'copied';
  } catch (error) {
    console.warn('[simmer] clipboard fallback failed', error);
    return 'failed';
  }
}

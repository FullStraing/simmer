// Finds "their message": the one the user is replying to. Its text goes ONLY to the on-device engine
// (background → offscreen → Gemini Nano). It is never stored and never sent to the cloud.

const MAX_CHARS = 1500;

const visible = (el) => el.isConnected && el.getClientRects().length > 0;
const before = (el, editor) => Boolean(el.compareDocumentPosition(editor) & Node.DOCUMENT_POSITION_FOLLOWING);

/** Plain text of a message element, trimmed to what the engine accepts. */
export function messageText(el) {
  return String(el?.innerText || el?.textContent || '').replace(/​/g, '').replace(/\n{3,}/g, '\n\n').trim().slice(0, MAX_CHARS);
}

/**
 * The last visible message above the editor (Gmail: the newest open message of the thread).
 * @param {{ threadSelector: string }} site
 * @param {Element} editor
 * @returns {string} '' when the site has no automatic reader or nothing is found
 */
export function findTheirMessage(site, editor) {
  if (!site.threadSelector || !editor) return '';
  const candidates = [...document.querySelectorAll(site.threadSelector)]
    .filter((el) => visible(el) && !editor.contains(el) && !el.contains(editor) && before(el, editor));
  const last = candidates.at(-1);
  return last ? messageText(last) : '';
}

/** Selection text from the context menu arrives as one line; keep it bounded the same way. */
export const selectionText = (text) => String(text || '').trim().slice(0, MAX_CHARS);

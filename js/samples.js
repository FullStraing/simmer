// Demo drafts for the "Try:" chips. Typed in character by character so the live meter is visible.

export const SAMPLES = Object.freeze({
  slack: {
    audience: 'coworker',
    text: "Seriously?! This is the THIRD time the deploy broke because you never run the tests. This is ridiculous. Fix it before standup or I'm escalating."
  },
  boss: {
    audience: 'boss',
    text: "Per my last email, I already sent the numbers on Monday. Not sure why this wasn't clear, but going forward, please check your inbox before asking again."
  },
  client: {
    audience: 'client',
    text: 'We told you twice that refunds take 5 business days. Obviously nobody reads the ticket history. Whatever, I escalated it AGAIN.'
  },
  calm: {
    audience: 'coworker',
    text: 'Hi Dana, thanks for the quick review! Could we move our sync to 3pm tomorrow? Happy to share notes beforehand.'
  }
});

/**
 * Types `text` into `el`, firing input events. Returns a cancel function.
 * @param {HTMLTextAreaElement} el
 */
export function typeInto(el, text, { cps = 45, onDone } = {}) {
  let i = 0;
  let cancelled = false;
  el.value = '';
  const step = () => {
    if (cancelled) return;
    i = Math.min(text.length, i + 2);
    el.value = text.slice(0, i);
    el.dispatchEvent(new Event('input', { bubbles: true }));
    if (i < text.length) setTimeout(step, 2000 / cps);
    else onDone?.();
  };
  step();
  return () => { cancelled = true; };
}

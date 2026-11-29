// Tiny element builder shared by the in-page views: h('div', { class: 'x', onclick }, child, 'text').
// Text only ever lands via append() (text nodes), never innerHTML.

export function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  Object.entries(props).forEach(([k, v]) => {
    if (v === undefined || v === null || v === false) return;
    // Ignore synthetic events: a page script must not be able to click "Cool it down" or "Replace" for the user.
    if (k.startsWith('on')) el.addEventListener(k.slice(2), (e) => { if (e.isTrusted) v(e); });
    else if (k === 'class') el.className = v;
    else el.setAttribute(k, v === true ? '' : String(v));
  });
  el.append(...children.flat().filter((c) => c !== null && c !== undefined && c !== false));
  return el;
}

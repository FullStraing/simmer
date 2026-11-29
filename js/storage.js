// localStorage that never throws (blocked storage, private windows, sandboxed iframes).
// Only non-sensitive UI preferences are stored. Drafts are NEVER stored.

export const safeStorage = Object.freeze({
  get(key) {
    try {
      return globalThis.localStorage?.getItem(key) ?? null;
    } catch {
      return null;
    }
  },
  set(key, value) {
    try {
      globalThis.localStorage?.setItem(key, value);
      return true;
    } catch {
      return false;
    }
  }
});

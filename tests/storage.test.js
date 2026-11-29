import { test } from 'node:test';
import assert from 'node:assert/strict';
import { safeStorage } from '../js/storage.js';

test('safeStorage returns null / false instead of throwing when storage is blocked', () => {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    get() { throw new Error('SecurityError'); }
  });
  try {
    assert.equal(safeStorage.get('x'), null);
    assert.equal(safeStorage.set('x', '1'), false);
  } finally {
    if (original) Object.defineProperty(globalThis, 'localStorage', original);
    else delete globalThis.localStorage;
  }
});

test('safeStorage works with a normal storage', () => {
  const store = new Map();
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, v) }
  });
  try {
    assert.equal(safeStorage.set('a', '1'), true);
    assert.equal(safeStorage.get('a'), '1');
    assert.equal(safeStorage.get('missing'), null);
  } finally {
    if (original) Object.defineProperty(globalThis, 'localStorage', original);
    else delete globalThis.localStorage;
  }
});

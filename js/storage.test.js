// js/storage.test.js — unit tests for storage.js
// Requirements: 3.3, 5.3, 6.2, 9.5, 11.2, 13.3

import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  storageGet,
  storageSet,
  KEY_THEME,
  KEY_NAME,
  KEY_POMODORO,
  KEY_TASKS,
  KEY_LINKS,
  KEY_SORT,
} from './storage.js';

// ---------------------------------------------------------------------------
// Helpers — minimal localStorage mock
// ---------------------------------------------------------------------------

function createLocalStorageMock() {
  let store = {};
  return {
    getItem: vi.fn((key) => (key in store ? store[key] : null)),
    setItem: vi.fn((key, value) => { store[key] = String(value); }),
    removeItem: vi.fn((key) => { delete store[key]; }),
    clear: vi.fn(() => { store = {}; }),
    _store: () => store,
  };
}

// ---------------------------------------------------------------------------
// storageGet tests
// ---------------------------------------------------------------------------

describe('storageGet', () => {
  let mockStorage;

  beforeEach(() => {
    mockStorage = createLocalStorageMock();
    vi.stubGlobal('localStorage', mockStorage);
  });

  it('returns the fallback when the key is absent', () => {
    const result = storageGet('nonExistentKey', 'default');
    expect(result).toBe('default');
  });

  it('returns the fallback when the stored value is corrupt JSON', () => {
    mockStorage.setItem('badKey', 'not-valid-json{{{');
    const result = storageGet('badKey', 42);
    expect(result).toBe(42);
  });

  it('returns the parsed value when the key exists and JSON is valid', () => {
    mockStorage.setItem('myKey', JSON.stringify({ hello: 'world' }));
    const result = storageGet('myKey', null);
    expect(result).toEqual({ hello: 'world' });
  });

  it('returns the fallback when localStorage throws a SecurityError', () => {
    mockStorage.getItem.mockImplementation(() => {
      const err = new DOMException('SecurityError', 'SecurityError');
      throw err;
    });
    const result = storageGet('anyKey', 'safe');
    expect(result).toBe('safe');
  });

  it('returns the fallback (null) when no fallback is provided and key is absent', () => {
    const result = storageGet('missingKey', null);
    expect(result).toBeNull();
  });

  it('correctly deserialises a stored array', () => {
    const arr = [1, 2, 3];
    mockStorage.setItem('arrKey', JSON.stringify(arr));
    expect(storageGet('arrKey', [])).toEqual(arr);
  });
});

// ---------------------------------------------------------------------------
// storageSet tests
// ---------------------------------------------------------------------------

describe('storageSet', () => {
  let mockStorage;

  beforeEach(() => {
    mockStorage = createLocalStorageMock();
    vi.stubGlobal('localStorage', mockStorage);
  });

  it('returns true and writes the value on success', () => {
    const result = storageSet('myKey', { a: 1 });
    expect(result).toBe(true);
    expect(mockStorage.getItem('myKey')).toBe(JSON.stringify({ a: 1 }));
  });

  it('returns false when a QuotaExceededError is thrown', () => {
    mockStorage.setItem.mockImplementation(() => {
      const err = new DOMException('QuotaExceededError', 'QuotaExceededError');
      throw err;
    });
    const result = storageSet('anyKey', 'anyValue');
    expect(result).toBe(false);
  });

  it('returns false when a SecurityError is thrown', () => {
    mockStorage.setItem.mockImplementation(() => {
      const err = new DOMException('SecurityError', 'SecurityError');
      throw err;
    });
    const result = storageSet('anyKey', 'anyValue');
    expect(result).toBe(false);
  });

  it('serialises arrays correctly', () => {
    const tasks = [{ id: '1', title: 'Buy milk', completed: false, createdAt: 1000 }];
    storageSet('tasks', tasks);
    expect(mockStorage.getItem('tasks')).toBe(JSON.stringify(tasks));
  });
});

// ---------------------------------------------------------------------------
// Storage key constants
// ---------------------------------------------------------------------------

describe('storage key constants', () => {
  it('KEY_THEME equals "theme"',         () => expect(KEY_THEME).toBe('theme'));
  it('KEY_NAME equals "userName"',       () => expect(KEY_NAME).toBe('userName'));
  it('KEY_POMODORO equals "pomodoroDuration"', () => expect(KEY_POMODORO).toBe('pomodoroDuration'));
  it('KEY_TASKS equals "tasks"',         () => expect(KEY_TASKS).toBe('tasks'));
  it('KEY_LINKS equals "quickLinks"',    () => expect(KEY_LINKS).toBe('quickLinks'));
  it('KEY_SORT equals "taskSort"',       () => expect(KEY_SORT).toBe('taskSort'));
});

// js/storage.js — localStorage abstraction layer

// ---------------------------------------------------------------------------
// Storage key constants
// ---------------------------------------------------------------------------

export const KEY_THEME    = 'theme';
export const KEY_NAME     = 'userName';
export const KEY_POMODORO = 'pomodoroDuration';
export const KEY_TASKS    = 'tasks';
export const KEY_LINKS    = 'quickLinks';
export const KEY_SORT     = 'taskSort';

// ---------------------------------------------------------------------------
// storageGet
// ---------------------------------------------------------------------------

/**
 * Reads a value from localStorage and deserialises it from JSON.
 * Returns `fallback` when:
 *   - the key is absent (getItem returns null)
 *   - the stored string is not valid JSON
 *   - localStorage is inaccessible (SecurityError in private-browsing mode)
 *
 * @param {string} key
 * @param {*} fallback  value returned on any error or missing key
 * @returns {*}
 */
export function storageGet(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) {
      return fallback;
    }
    return JSON.parse(raw);
  } catch {
    // Covers SyntaxError (corrupt JSON) and SecurityError (storage blocked)
    return fallback;
  }
}

// ---------------------------------------------------------------------------
// storageSet
// ---------------------------------------------------------------------------

/**
 * Serialises `value` to JSON and writes it to localStorage.
 * Returns `true` on success, `false` when:
 *   - localStorage is full (QuotaExceededError / NS_ERROR_DOM_QUOTA_REACHED)
 *   - localStorage is inaccessible (SecurityError in private-browsing mode)
 *
 * @param {string} key
 * @param {*} value  will be serialised with JSON.stringify
 * @returns {boolean}
 */
export function storageSet(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    // Covers QuotaExceededError and SecurityError
    return false;
  }
}

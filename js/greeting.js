// js/greeting.js — greeting widget logic

import { storageGet, storageSet, KEY_NAME } from './storage.js';

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS   = ['January', 'February', 'March', 'April', 'May', 'June',
                  'July', 'August', 'September', 'October', 'November', 'December'];

// ---------------------------------------------------------------------------
// Module-level state
// ---------------------------------------------------------------------------

/** @type {string} */
let currentName = '';

/** @type {number|null} */
let intervalId = null;

// ---------------------------------------------------------------------------
// Pure helper functions
// ---------------------------------------------------------------------------

/**
 * Maps an hour value [0–23] to a time-based greeting phrase.
 * Returns "Hello" as a fallback for any unexpected input.
 *
 * @param {number} hour  integer in [0, 23]
 * @returns {string}
 */
export function getGreetingPhrase(hour) {
  if (typeof hour !== 'number' || !Number.isInteger(hour) || hour < 0 || hour > 23) {
    return 'Hello';
  }
  if (hour >= 5 && hour <= 11)  return 'Good Morning';
  if (hour >= 12 && hour <= 17) return 'Good Afternoon';
  if (hour >= 18 && hour <= 20) return 'Good Evening';
  // hour 21–23 or 0–4
  return 'Good Night';
}

/**
 * Formats a Date object as a zero-padded HH:MM:SS string.
 *
 * @param {Date} date
 * @returns {string}  e.g. "09:05:03"
 */
export function formatTime(date) {
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  const ss = String(date.getSeconds()).padStart(2, '0');
  return `${hh}:${mm}:${ss}`;
}

/**
 * Formats a Date object as "Weekday, DD Month YYYY" using locale-independent
 * weekday and month name arrays.
 *
 * @param {Date} date
 * @returns {string}  e.g. "Monday, 14 July 2025"
 */
export function formatDate(date) {
  const weekday = WEEKDAYS[date.getDay()];
  const day     = String(date.getDate()).padStart(2, '0');
  const month   = MONTHS[date.getMonth()];
  const year    = date.getFullYear();
  return `${weekday}, ${day} ${month} ${year}`;
}

// ---------------------------------------------------------------------------
// DOM rendering
// ---------------------------------------------------------------------------

/**
 * Renders the current greeting, time, and date into the DOM.
 * Safe to call when DOM elements are absent (e.g., during unit tests).
 */
function renderGreeting() {
  const now = new Date();

  const timeEl     = document.getElementById('clock-time');
  const dateEl     = document.getElementById('clock-date');
  const greetingEl = document.getElementById('greeting-text');

  if (timeEl)     timeEl.textContent     = formatTime(now);
  if (dateEl)     dateEl.textContent     = formatDate(now);
  if (greetingEl) {
    const phrase = getGreetingPhrase(now.getHours());
    greetingEl.textContent = currentName
      ? `${phrase}, ${currentName}!`
      : phrase;
  }
}

// ---------------------------------------------------------------------------
// tick — called every 1000 ms
// ---------------------------------------------------------------------------

/**
 * Updates the clock and greeting display. Invoked by setInterval every second.
 */
function tick() {
  renderGreeting();
}

// ---------------------------------------------------------------------------
// saveName
// ---------------------------------------------------------------------------

/**
 * Trims the provided name, validates it, persists it, and re-renders.
 *
 * Rules:
 *  - Empty / whitespace-only → rejected silently (no update)
 *  - > 50 chars after trim   → rejected silently
 *  - Otherwise               → persisted and greeting re-rendered
 *
 * @param {string} name
 */
export function saveName(name) {
  const trimmed = (name || '').trim();

  if (trimmed.length === 0) return;   // empty — do not update
  if (trimmed.length > 50)  return;   // exceeds max — reject

  currentName = trimmed;
  storageSet(KEY_NAME, trimmed);
  renderGreeting();
}

// ---------------------------------------------------------------------------
// initGreeting — public API
// ---------------------------------------------------------------------------

/**
 * Initialises the greeting widget:
 *  1. Loads saved name from localStorage
 *  2. Renders the initial state immediately
 *  3. Starts a 1-second interval to keep the clock updated
 *  4. Wires the #name-save button and #name-input Enter key
 */
export function initGreeting() {
  // 1. Load saved name
  currentName = storageGet(KEY_NAME, '');

  // 2. Render immediately (don't wait for first tick)
  renderGreeting();

  // 3. Start clock interval
  if (intervalId !== null) {
    clearInterval(intervalId);
  }
  intervalId = setInterval(tick, 1000);

  // 4. Wire up name input controls
  const nameInput = document.getElementById('name-input');
  const nameSave  = document.getElementById('name-save');

  if (nameSave) {
    nameSave.addEventListener('click', () => {
      saveName(nameInput ? nameInput.value : '');
    });
  }

  if (nameInput) {
    nameInput.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') {
        saveName(nameInput.value);
      }
    });
  }
}

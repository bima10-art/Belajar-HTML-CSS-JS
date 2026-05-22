// @vitest-environment jsdom
// js/timer.test.js — unit tests for timer.js pure functions
// Requirements: 4.1, 5.1, 5.5

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { formatMMSS, setDuration } from './timer.js';

// ---------------------------------------------------------------------------
// formatMMSS
// ---------------------------------------------------------------------------

describe('formatMMSS', () => {
  it('0 seconds → "00:00"', () => {
    expect(formatMMSS(0)).toBe('00:00');
  });

  it('1 second → "00:01"', () => {
    expect(formatMMSS(1)).toBe('00:01');
  });

  it('59 seconds → "00:59"', () => {
    expect(formatMMSS(59)).toBe('00:59');
  });

  it('60 seconds → "01:00"', () => {
    expect(formatMMSS(60)).toBe('01:00');
  });

  it('90 seconds → "01:30"', () => {
    expect(formatMMSS(90)).toBe('01:30');
  });

  it('3600 seconds → "60:00"', () => {
    expect(formatMMSS(3600)).toBe('60:00');
  });

  it('7199 seconds → "119:59"', () => {
    expect(formatMMSS(7199)).toBe('119:59');
  });
});

// ---------------------------------------------------------------------------
// setDuration — validation
// ---------------------------------------------------------------------------

describe('setDuration validation', () => {
  beforeEach(() => {
    // Set up a minimal DOM with the elements setDuration and renderTimer need
    document.body.innerHTML = `
      <span id="timer-error"></span>
      <span id="timer-display"></span>
      <button id="timer-start"></button>
      <button id="timer-stop"></button>
      <input id="timer-duration" type="number" />
    `;

    // Clear localStorage before each test
    localStorage.clear();
  });

  // --- Valid boundary values ---

  it('accepts 1 (lower boundary): clears error and writes to localStorage', () => {
    setDuration(1);
    const errorEl = document.getElementById('timer-error');
    expect(errorEl.textContent).toBe('');
    expect(localStorage.getItem('pomodoroDuration')).toBe('1');
  });

  it('accepts 120 (upper boundary): clears error and writes to localStorage', () => {
    setDuration(120);
    const errorEl = document.getElementById('timer-error');
    expect(errorEl.textContent).toBe('');
    expect(localStorage.getItem('pomodoroDuration')).toBe('120');
  });

  // --- Invalid values ---

  it('rejects 0: shows error and does NOT write 0 to localStorage', () => {
    setDuration(0);
    const errorEl = document.getElementById('timer-error');
    expect(errorEl.textContent).not.toBe('');
    expect(localStorage.getItem('pomodoroDuration')).toBeNull();
  });

  it('rejects 121: shows error and does NOT write 121 to localStorage', () => {
    setDuration(121);
    const errorEl = document.getElementById('timer-error');
    expect(errorEl.textContent).not.toBe('');
    expect(localStorage.getItem('pomodoroDuration')).toBeNull();
  });

  it('rejects -5: shows error and does NOT write -5 to localStorage', () => {
    setDuration(-5);
    const errorEl = document.getElementById('timer-error');
    expect(errorEl.textContent).not.toBe('');
    expect(localStorage.getItem('pomodoroDuration')).toBeNull();
  });

  it('rejects 1.5 (float): shows error and does NOT write 1.5 to localStorage', () => {
    setDuration(1.5);
    const errorEl = document.getElementById('timer-error');
    expect(errorEl.textContent).not.toBe('');
    expect(localStorage.getItem('pomodoroDuration')).toBeNull();
  });

  it('a previously valid value is NOT overwritten by a subsequent invalid value', () => {
    setDuration(25);
    expect(localStorage.getItem('pomodoroDuration')).toBe('25');

    setDuration(0);
    // localStorage should still hold the last valid value
    expect(localStorage.getItem('pomodoroDuration')).toBe('25');
  });
});

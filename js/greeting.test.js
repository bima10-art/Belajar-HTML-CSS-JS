// js/greeting.test.js — unit tests for greeting.js pure functions
// Requirements: 1.1, 1.2, 2.1, 2.2, 2.3, 2.4

import { describe, it, expect } from 'vitest';
import { getGreetingPhrase, formatTime, formatDate } from './greeting.js';

// ---------------------------------------------------------------------------
// getGreetingPhrase
// ---------------------------------------------------------------------------

describe('getGreetingPhrase', () => {
  // Hours 0–4 → "Good Night"
  it.each([0, 1, 2, 3, 4])('hour %i → "Good Night"', (hour) => {
    expect(getGreetingPhrase(hour)).toBe('Good Night');
  });

  // Hours 5–11 → "Good Morning"
  it.each([5, 6, 7, 8, 9, 10, 11])('hour %i → "Good Morning"', (hour) => {
    expect(getGreetingPhrase(hour)).toBe('Good Morning');
  });

  // Hours 12–17 → "Good Afternoon"
  it.each([12, 13, 14, 15, 16, 17])('hour %i → "Good Afternoon"', (hour) => {
    expect(getGreetingPhrase(hour)).toBe('Good Afternoon');
  });

  // Hours 18–20 → "Good Evening"
  it.each([18, 19, 20])('hour %i → "Good Evening"', (hour) => {
    expect(getGreetingPhrase(hour)).toBe('Good Evening');
  });

  // Hours 21–23 → "Good Night"
  it.each([21, 22, 23])('hour %i → "Good Night"', (hour) => {
    expect(getGreetingPhrase(hour)).toBe('Good Night');
  });

  // Invalid inputs → "Hello"
  it('returns "Hello" for -1 (below range)', () => {
    expect(getGreetingPhrase(-1)).toBe('Hello');
  });

  it('returns "Hello" for 24 (above range)', () => {
    expect(getGreetingPhrase(24)).toBe('Hello');
  });

  it('returns "Hello" for NaN', () => {
    expect(getGreetingPhrase(NaN)).toBe('Hello');
  });

  it('returns "Hello" for a string input ("noon")', () => {
    expect(getGreetingPhrase('noon')).toBe('Hello');
  });

  it('returns "Hello" for a float (12.5)', () => {
    expect(getGreetingPhrase(12.5)).toBe('Hello');
  });
});

// ---------------------------------------------------------------------------
// formatTime
// ---------------------------------------------------------------------------

describe('formatTime', () => {
  it('formats midnight (00:00:00) correctly', () => {
    const date = new Date(2025, 0, 1, 0, 0, 0);
    expect(formatTime(date)).toBe('00:00:00');
  });

  it('formats noon (12:00:00) correctly', () => {
    const date = new Date(2025, 0, 1, 12, 0, 0);
    expect(formatTime(date)).toBe('12:00:00');
  });

  it('formats 23:59:59 correctly', () => {
    const date = new Date(2025, 0, 1, 23, 59, 59);
    expect(formatTime(date)).toBe('23:59:59');
  });

  it('zero-pads single-digit hours, minutes, and seconds (09:05:03)', () => {
    const date = new Date(2025, 0, 1, 9, 5, 3);
    expect(formatTime(date)).toBe('09:05:03');
  });
});

// ---------------------------------------------------------------------------
// formatDate
// ---------------------------------------------------------------------------

describe('formatDate', () => {
  it('formats Monday, 14 July 2025 correctly', () => {
    // July 14, 2025 is a Monday
    const date = new Date(2025, 6, 14);
    expect(formatDate(date)).toBe('Monday, 14 July 2025');
  });

  it('formats Monday, 01 January 2024 correctly', () => {
    // January 1, 2024 is a Monday
    const date = new Date(2024, 0, 1);
    expect(formatDate(date)).toBe('Monday, 01 January 2024');
  });

  it('formats Thursday, 25 December 2025 correctly', () => {
    // December 25, 2025 is a Thursday
    const date = new Date(2025, 11, 25);
    expect(formatDate(date)).toBe('Thursday, 25 December 2025');
  });

  it('zero-pads single-digit day numbers', () => {
    // March 5, 2025 is a Wednesday
    const date = new Date(2025, 2, 5);
    expect(formatDate(date)).toBe('Wednesday, 05 March 2025');
  });
});

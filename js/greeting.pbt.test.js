// @vitest-environment jsdom
// js/greeting.pbt.test.js — property-based tests for greeting.js
// Feature: personal-dashboard
// Validates: Requirements 1.1, 1.2, 2.1, 2.2, 2.3, 2.4, 3.2, 3.3, 3.4

import { describe, it, expect, beforeEach } from 'vitest';
import * as fc from 'fast-check';
import { getGreetingPhrase, formatTime, formatDate, saveName } from './greeting.js';
import { storageGet, KEY_NAME } from './storage.js';

// ---------------------------------------------------------------------------
// P1: Greeting correctness
// ---------------------------------------------------------------------------

describe('P1: Greeting correctness', () => {
  // Feature: personal-dashboard, Property 1: For any integer in [0,23],
  // getGreetingPhrase(hour) returns exactly one of the four valid phrases,
  // and all 24 hours are covered (exhaustive, non-overlapping mapping).

  const VALID_PHRASES = ['Good Morning', 'Good Afternoon', 'Good Evening', 'Good Night'];

  it('returns one of the four valid phrases for every hour in [0, 23]', () => {
    // Validates: Requirements 2.1, 2.2, 2.3, 2.4
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 23 }), (hour) => {
        const result = getGreetingPhrase(hour);
        expect(VALID_PHRASES).toContain(result);
      }),
      { numRuns: 100 },
    );
  });

  it('all 24 hours are covered — each phrase is returned at least once', () => {
    // Validates: Requirements 2.1, 2.2, 2.3, 2.4
    const phrasesFound = new Set();
    for (let hour = 0; hour <= 23; hour++) {
      phrasesFound.add(getGreetingPhrase(hour));
    }
    // All four phrases must appear across the 24 hours
    for (const phrase of VALID_PHRASES) {
      expect(phrasesFound).toContain(phrase);
    }
  });
});

// ---------------------------------------------------------------------------
// P2: Name persistence round-trip
// ---------------------------------------------------------------------------

describe('P2: Name persistence round-trip', () => {
  // Feature: personal-dashboard, Property 2: For any non-empty, non-whitespace-only
  // string of 1–50 chars, after saveName(input), storageGet(KEY_NAME, '') equals
  // input.trim().

  beforeEach(() => {
    // Clear localStorage before each test run to avoid cross-test contamination
    localStorage.clear();
  });

  it('storageGet(KEY_NAME) equals input.trim() after saveName(input)', () => {
    // Validates: Requirements 3.2, 3.3, 3.4
    fc.assert(
      fc.property(
        fc.string({ minLength: 1, maxLength: 50 }).filter(s => s.trim().length > 0),
        (input) => {
          saveName(input);
          const stored = storageGet(KEY_NAME, '');
          expect(stored).toBe(input.trim());
        },
      ),
      { numRuns: 100 },
    );
  });
});

// ---------------------------------------------------------------------------
// P16: formatTime valid output
// ---------------------------------------------------------------------------

describe('P16: formatTime valid output', () => {
  // Feature: personal-dashboard, Property 16: For any Date object,
  // formatTime(date) returns a string matching /^\d{2}:\d{2}:\d{2}$/ where
  // HH ∈ [00,23], MM ∈ [00,59], SS ∈ [00,59].

  it('matches /^\\d{2}:\\d{2}:\\d{2}$/ for any Date', () => {
    // Validates: Requirements 1.1
    fc.assert(
      fc.property(fc.date(), (date) => {
        const result = formatTime(date);
        expect(result).toMatch(/^\d{2}:\d{2}:\d{2}$/);
      }),
      { numRuns: 100 },
    );
  });

  it('each component is within valid range (HH 00–23, MM 00–59, SS 00–59)', () => {
    // Validates: Requirements 1.1
    fc.assert(
      fc.property(fc.date(), (date) => {
        const result = formatTime(date);
        const [hh, mm, ss] = result.split(':').map(Number);
        expect(hh).toBeGreaterThanOrEqual(0);
        expect(hh).toBeLessThanOrEqual(23);
        expect(mm).toBeGreaterThanOrEqual(0);
        expect(mm).toBeLessThanOrEqual(59);
        expect(ss).toBeGreaterThanOrEqual(0);
        expect(ss).toBeLessThanOrEqual(59);
      }),
      { numRuns: 100 },
    );
  });
});

// ---------------------------------------------------------------------------
// P17: formatDate valid output
// ---------------------------------------------------------------------------

describe('P17: formatDate valid output', () => {
  // Feature: personal-dashboard, Property 17: For any Date object,
  // formatDate(date) returns a string in the format "Weekday, DD Month YYYY"
  // using the correct weekday name, zero-padded day, full month name, and
  // four-digit year.

  const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const MONTHS   = ['January', 'February', 'March', 'April', 'May', 'June',
                    'July', 'August', 'September', 'October', 'November', 'December'];

  // Pattern: "Weekday, DD Month YYYY"
  const DATE_PATTERN = /^[A-Za-z]+, \d{2} [A-Za-z]+ \d{4}$/;

  // Constrain to years 1000–9999 — the dashboard is a real-time clock and
  // getFullYear() returns fewer than 4 digits for years < 1000. The "four-digit
  // year" property is meaningful only for dates in the common era range.
  // The max is set to Dec 30 (not Dec 31) to avoid timezone-offset edge cases
  // where UTC Dec 31 23:xx rolls over to Jan 1 of the next year locally.
  const modernDate = fc.date({
    min: new Date('1000-01-02T00:00:00.000Z'),
    max: new Date('9999-12-30T00:00:00.000Z'),
  });

  it('matches the "Weekday, DD Month YYYY" pattern for any Date', () => {
    // Validates: Requirements 1.2
    fc.assert(
      fc.property(modernDate, (date) => {
        const result = formatDate(date);
        expect(result).toMatch(DATE_PATTERN);
      }),
      { numRuns: 100 },
    );
  });

  it('uses the correct weekday name, month name, zero-padded day, and 4-digit year', () => {
    // Validates: Requirements 1.2
    fc.assert(
      fc.property(modernDate, (date) => {
        const result = formatDate(date);
        const [weekdayPart, rest] = result.split(', ');
        const parts = rest.split(' ');
        const day   = parts[0];
        const month = parts[1];
        const year  = parts[2];

        // Weekday must be one of the 7 valid names
        expect(WEEKDAYS).toContain(weekdayPart);

        // Weekday must match the actual day of the week
        expect(weekdayPart).toBe(WEEKDAYS[date.getDay()]);

        // Day must be zero-padded (exactly 2 digits)
        expect(day).toMatch(/^\d{2}$/);
        expect(Number(day)).toBe(date.getDate());

        // Month must be one of the 12 valid names
        expect(MONTHS).toContain(month);

        // Month must match the actual month
        expect(month).toBe(MONTHS[date.getMonth()]);

        // Year must be a 4-digit number matching the actual year
        expect(year).toMatch(/^\d{4}$/);
        expect(Number(year)).toBe(date.getFullYear());
      }),
      { numRuns: 100 },
    );
  });
});

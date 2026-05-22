// @vitest-environment jsdom
// js/timer.pbt.test.js — property-based tests for timer.js
// Feature: personal-dashboard
// Validates: Requirements 4.1, 5.2, 5.3, 5.4, 5.5

import { describe, it, expect, beforeEach } from 'vitest';
import * as fc from 'fast-check';
import { formatMMSS, setDuration } from './timer.js';
import { storageGet, KEY_POMODORO } from './storage.js';

// ---------------------------------------------------------------------------
// Shared DOM setup helper
// ---------------------------------------------------------------------------

function setupTimerDOM() {
  document.body.innerHTML = `
    <span id="timer-error"></span>
    <span id="timer-display"></span>
    <button id="timer-start"></button>
    <button id="timer-stop"></button>
    <input id="timer-duration" type="number" />
  `;
}

// ---------------------------------------------------------------------------
// P3: Pomodoro duration persistence round-trip
// ---------------------------------------------------------------------------

describe('P3: Pomodoro duration persistence round-trip', () => {
  // Feature: personal-dashboard, Property 3: For any integer in [1,120],
  // after calling setDuration(minutes), storageGet(KEY_POMODORO, null) equals minutes.

  beforeEach(() => {
    setupTimerDOM();
    localStorage.clear();
  });

  it('storageGet(KEY_POMODORO) equals the saved duration for any valid integer in [1, 120]', () => {
    // Validates: Requirements 5.2, 5.3, 5.4
    fc.assert(
      fc.property(fc.integer({ min: 1, max: 120 }), (minutes) => {
        // Reset state for each run
        localStorage.clear();

        setDuration(minutes);

        const stored = storageGet(KEY_POMODORO, null);
        expect(stored).toBe(minutes);
      }),
      { numRuns: 100 },
    );
  });
});

// ---------------------------------------------------------------------------
// P4: Pomodoro duration rejects invalid values
// ---------------------------------------------------------------------------

describe('P4: Pomodoro duration rejects invalid values', () => {
  // Feature: personal-dashboard, Property 4: For any integer outside [1,120]
  // (≤0 or ≥121), calling setDuration(invalid) does NOT update localStorage.
  // A previously valid duration (25) remains unchanged.

  beforeEach(() => {
    setupTimerDOM();
    localStorage.clear();
  });

  it('does not update localStorage for any out-of-range integer (≤0 or ≥121)', () => {
    // Validates: Requirements 5.5
    fc.assert(
      fc.property(
        fc.oneof(fc.integer({ max: 0 }), fc.integer({ min: 121 })),
        (invalidMinutes) => {
          // Reset and set a known valid duration first
          localStorage.clear();
          setDuration(25);
          expect(storageGet(KEY_POMODORO, null)).toBe(25);

          // Attempt to set an invalid duration
          setDuration(invalidMinutes);

          // localStorage must still hold the previously valid value
          const stored = storageGet(KEY_POMODORO, null);
          expect(stored).toBe(25);
        },
      ),
      { numRuns: 100 },
    );
  });
});

// ---------------------------------------------------------------------------
// P18: formatMMSS produces valid MM:SS output
// ---------------------------------------------------------------------------

describe('P18: formatMMSS valid output', () => {
  // Feature: personal-dashboard, Property 18: For any non-negative integer in
  // [0, 7199], formatMMSS(n) matches /^\d{2,3}:\d{2}$/ AND decoding it back
  // (mm*60 + ss) equals the original input.
  //
  // Note: The MM part is zero-padded to at least 2 digits. For values ≥ 6000s
  // (100+ minutes) MM is 3 digits (e.g. 7199s → "119:59"), so the pattern
  // uses \d{2,3} to cover the full [0, 7199] range. The SS part is always
  // exactly 2 digits (zero-padded, range 00–59).

  it('matches /^\\d{2,3}:\\d{2}$/ and round-trips back to the original seconds', () => {
    // Validates: Requirements 4.1
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 7199 }), (totalSeconds) => {
        const result = formatMMSS(totalSeconds);

        // Must match the MM:SS pattern (2–3 digit minutes, colon, 2-digit seconds)
        expect(result).toMatch(/^\d{2,3}:\d{2}$/);

        // Decode back: mm*60 + ss must equal the original input
        const [mmStr, ssStr] = result.split(':');
        const mm = Number(mmStr);
        const ss = Number(ssStr);
        expect(mm * 60 + ss).toBe(totalSeconds);
      }),
      { numRuns: 100 },
    );
  });
});

// @vitest-environment jsdom
// js/theme.pbt.test.js — property-based tests for theme.js
// Feature: personal-dashboard, Property 15: Theme toggle is an involution
// Validates: Requirements 13.1, 13.2, 13.3

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import * as fc from 'fast-check';
import { toggleTheme } from './theme.js';
import { KEY_THEME } from './storage.js';

// ---------------------------------------------------------------------------
// P15: Theme toggle is an involution
// ---------------------------------------------------------------------------
// For any starting theme ('light' or 'dark'):
//   1. Set document.documentElement data-theme to initialTheme
//   2. Call toggleTheme() once → theme flips and is persisted
//   3. Call toggleTheme() again → theme is back to original and is persisted
// ---------------------------------------------------------------------------

describe('P15: Theme toggle is an involution', () => {
  // Feature: personal-dashboard, Property 15: Theme toggle is an involution

  beforeEach(() => {
    // Reset localStorage before each test run
    localStorage.clear();
  });

  afterEach(() => {
    // Clean up after each test run
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('two toggles restore the original theme and both states are persisted', () => {
    fc.assert(
      fc.property(
        fc.constantFrom('light', 'dark'),
        (initialTheme) => {
          // Step 1: Set the initial theme on the DOM
          document.documentElement.setAttribute('data-theme', initialTheme);
          localStorage.clear();

          // Step 2: First toggle — theme should flip
          toggleTheme();

          const expectedAfterFirst = initialTheme === 'dark' ? 'light' : 'dark';

          // Verify DOM was updated to the flipped theme
          const domAfterFirst = document.documentElement.getAttribute('data-theme');
          expect(domAfterFirst).toBe(expectedAfterFirst);

          // Verify the flipped theme was persisted to localStorage
          const storedAfterFirst = JSON.parse(localStorage.getItem(KEY_THEME));
          expect(storedAfterFirst).toBe(expectedAfterFirst);

          // Step 3: Second toggle — theme should return to original
          toggleTheme();

          // Verify DOM was restored to the original theme
          const domAfterSecond = document.documentElement.getAttribute('data-theme');
          expect(domAfterSecond).toBe(initialTheme);

          // Verify the restored theme was persisted to localStorage
          const storedAfterSecond = JSON.parse(localStorage.getItem(KEY_THEME));
          expect(storedAfterSecond).toBe(initialTheme);
        },
      ),
      { numRuns: 100 },
    );
  });
});

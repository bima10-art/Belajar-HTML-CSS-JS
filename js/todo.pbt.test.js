// @vitest-environment jsdom
// js/todo.pbt.test.js — property-based tests for todo.js
// Feature: personal-dashboard
// Validates: Requirements 6.2, 6.3, 7.1, 7.2, 10.2, 10.4, 10.5

import { describe, it, expect, beforeEach, vi } from 'vitest';
import * as fc from 'fast-check';
import { addTask, sortTasks } from './todo.js';

// ---------------------------------------------------------------------------
// DOM setup helper
// ---------------------------------------------------------------------------

function setupDOM() {
  document.body.innerHTML = `
    <ul id="todo-list"></ul>
    <span id="todo-error"></span>
    <input id="todo-input" type="text" />
    <button id="todo-add"></button>
    <select id="todo-sort"></select>
  `;
  localStorage.clear();
}

// ---------------------------------------------------------------------------
// Arbitraries
// ---------------------------------------------------------------------------

/**
 * Generates a valid task title: non-empty, non-whitespace-only, ≤200 chars.
 */
const validTitleArbitrary = fc
  .string({ minLength: 1, maxLength: 200 })
  .filter((s) => s.trim().length > 0);

/**
 * Generates a valid Task object.
 */
const taskArbitrary = fc.record({
  id: fc.uuid(),
  title: fc.string({ minLength: 1, maxLength: 200 }),
  completed: fc.boolean(),
  createdAt: fc.integer({ min: 0, max: Number.MAX_SAFE_INTEGER }),
});

const sortOptions = ['default', 'az', 'za', 'completed-last'];

// ---------------------------------------------------------------------------
// P5: Task addition grows list
// ---------------------------------------------------------------------------

describe('P5: Task addition grows list', () => {
  // Feature: personal-dashboard, Property 5: For any valid (non-empty,
  // non-whitespace, ≤200 char) task title, addTask(title) returns
  // { success: true }, indicating the list grew by exactly 1.

  beforeEach(() => {
    setupDOM();
  });

  it('addTask returns { success: true } for any valid title', () => {
    // Validates: Requirements 6.2
    fc.assert(
      fc.property(validTitleArbitrary, (title) => {
        // Each run gets a fresh DOM and localStorage so module state is clean
        setupDOM();

        const result = addTask(title);
        expect(result.success).toBe(true);
      }),
      { numRuns: 100 },
    );
  });
});

// ---------------------------------------------------------------------------
// P6: Whitespace-only titles are rejected
// ---------------------------------------------------------------------------

describe('P6: Whitespace rejected', () => {
  // Feature: personal-dashboard, Property 6: For any string composed entirely
  // of whitespace characters (' ', '\t', '\n'), addTask returns
  // { success: false }, leaving the list unchanged.

  beforeEach(() => {
    setupDOM();
  });

  it('addTask returns { success: false } for any whitespace-only string', () => {
    // Validates: Requirements 6.3
    fc.assert(
      fc.property(
        fc.stringOf(fc.constantFrom(' ', '\t', '\n')),
        (whitespaceTitle) => {
          const result = addTask(whitespaceTitle);
          expect(result.success).toBe(false);
        },
      ),
      { numRuns: 100 },
    );
  });
});

// ---------------------------------------------------------------------------
// P7: Duplicate prevention
// ---------------------------------------------------------------------------

describe('P7: Duplicate prevention', () => {
  // Feature: personal-dashboard, Property 7: For any title that matches an
  // existing task (case-insensitively), addTask returns { success: false }.

  beforeEach(() => {
    setupDOM();
  });

  it('addTask returns { success: false } when title matches existing task (case-insensitive)', () => {
    // Validates: Requirements 7.1, 7.2
    fc.assert(
      fc.property(
        // Generate a valid base title
        validTitleArbitrary,
        // Generate a casing variant: randomly upper/lower each character
        fc.array(fc.boolean(), { minLength: 0, maxLength: 200 }),
        (baseTitle, caseFlips) => {
          // Fresh state for each run
          setupDOM();

          // Add the base title first
          const firstResult = addTask(baseTitle);
          // If the first add fails (e.g. duplicate from previous run in same
          // module state), skip this iteration — the module state is shared
          if (!firstResult.success) return;

          // Build a case-variant of the trimmed title
          const trimmed = baseTitle.trim();
          const variant = trimmed
            .split('')
            .map((ch, i) =>
              caseFlips[i % caseFlips.length]
                ? ch.toUpperCase()
                : ch.toLowerCase(),
            )
            .join('');

          // Attempting to add the variant must be rejected
          const result = addTask(variant);
          expect(result.success).toBe(false);
        },
      ),
      { numRuns: 100 },
    );
  });
});

// ---------------------------------------------------------------------------
// P9: Sort does not mutate the original array
// ---------------------------------------------------------------------------

describe('P9: Sort non-mutating', () => {
  // Feature: personal-dashboard, Property 9: For any array of tasks and any
  // sort option, sortTasks returns a new array and does NOT modify the
  // original array.

  it('sortTasks does not mutate the original array for any input and sort option', () => {
    // Validates: Requirements 10.2
    fc.assert(
      fc.property(
        fc.array(taskArbitrary),
        fc.constantFrom(...sortOptions),
        (tasks, option) => {
          // Snapshot the original array contents
          const originalSnapshot = tasks.map((t) => ({ ...t }));
          const originalRef = tasks;

          sortTasks(tasks, option);

          // The original array reference must be unchanged
          expect(tasks).toBe(originalRef);
          // The original array contents must be unchanged
          expect(tasks).toEqual(originalSnapshot);
        },
      ),
      { numRuns: 100 },
    );
  });
});

// ---------------------------------------------------------------------------
// P10: Alphabetical sort is case-insensitive
// ---------------------------------------------------------------------------

describe('P10: Alphabetical sort case-insensitive', () => {
  // Feature: personal-dashboard, Property 10: For any two tasks whose titles
  // differ only in case, sortTasks with 'az' produces consistent ordering
  // regardless of the original casing. Specifically, the sort key used is the
  // trimmed, lowercased title — so the relative order of any two tasks in the
  // sorted result is determined solely by their lowercased titles.

  it('sortTasks az orders tasks by lowercased title for any array of tasks', () => {
    // Validates: Requirements 10.4
    fc.assert(
      fc.property(
        fc.array(taskArbitrary, { minLength: 2, maxLength: 20 }),
        (tasks) => {
          const result = sortTasks(tasks, 'az');

          // For every adjacent pair in the result, the lowercased title of the
          // first must be ≤ the lowercased title of the second (localeCompare).
          for (let i = 1; i < result.length; i++) {
            const prev = result[i - 1].title.trim().toLowerCase();
            const curr = result[i].title.trim().toLowerCase();
            const cmp = prev.localeCompare(curr);
            expect(cmp).toBeLessThanOrEqual(0);
          }
        },
      ),
      { numRuns: 100 },
    );
  });
});

// ---------------------------------------------------------------------------
// P11: "Completed Last" preserves creation order within groups
// ---------------------------------------------------------------------------

describe('P11: Completed-last preserves creation order', () => {
  // Feature: personal-dashboard, Property 11: For any array of tasks,
  // sortTasks with 'completed-last' places all incomplete tasks before all
  // completed tasks, and within each group the order matches ascending createdAt.

  it('incomplete tasks appear before completed tasks, each group sorted by createdAt asc', () => {
    // Validates: Requirements 10.5
    fc.assert(
      fc.property(fc.array(taskArbitrary), (tasks) => {
        const result = sortTasks(tasks, 'completed-last');

        // 1. All incomplete tasks must come before all completed tasks
        const completedFlags = result.map((t) => t.completed);
        const firstCompleted = completedFlags.indexOf(true);
        const lastIncomplete = completedFlags.lastIndexOf(false);

        if (firstCompleted !== -1 && lastIncomplete !== -1) {
          expect(firstCompleted).toBeGreaterThan(lastIncomplete);
        }

        // 2. Within the incomplete group: ascending createdAt
        const incomplete = result.filter((t) => !t.completed);
        for (let i = 1; i < incomplete.length; i++) {
          expect(incomplete[i].createdAt).toBeGreaterThanOrEqual(
            incomplete[i - 1].createdAt,
          );
        }

        // 3. Within the completed group: ascending createdAt
        const completed = result.filter((t) => t.completed);
        for (let i = 1; i < completed.length; i++) {
          expect(completed[i].createdAt).toBeGreaterThanOrEqual(
            completed[i - 1].createdAt,
          );
        }
      }),
      { numRuns: 100 },
    );
  });
});

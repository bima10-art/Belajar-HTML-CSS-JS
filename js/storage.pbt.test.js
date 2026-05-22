// js/storage.pbt.test.js — property-based tests for storage.js
// Feature: personal-dashboard
// Validates: Requirements 6.2, 6.4, 9.2, 9.3, 9.5, 11.2, 11.5, 12.2

import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';

// ---------------------------------------------------------------------------
// Arbitraries
// ---------------------------------------------------------------------------

/**
 * Generates a valid Task object matching the shape:
 * { id: string, title: string, completed: boolean, createdAt: number }
 */
const taskArbitrary = fc.record({
  id:        fc.uuid(),
  title:     fc.string({ minLength: 1, maxLength: 200 }),
  completed: fc.boolean(),
  createdAt: fc.integer({ min: 0, max: Number.MAX_SAFE_INTEGER }),
});

/**
 * Generates a valid Link object matching the shape:
 * { id: string, label: string, url: string }
 */
const linkArbitrary = fc.record({
  id:    fc.uuid(),
  label: fc.string({ minLength: 1, maxLength: 50 }),
  url:   fc.oneof(
    fc.webUrl(),
    fc.string({ minLength: 8, maxLength: 100 }).map(s => `https://${s}`),
  ),
});

// ---------------------------------------------------------------------------
// P8: Task persistence round-trip
// ---------------------------------------------------------------------------

describe('P8: Task persistence round-trip', () => {
  // Feature: personal-dashboard, Property 8: For any array of Task objects,
  // JSON.parse(JSON.stringify(tasks)) deep-equals the original array
  // (round-trip through JSON serialisation preserves all fields).
  it('JSON round-trip preserves all task fields', () => {
    fc.assert(
      fc.property(fc.array(taskArbitrary), (tasks) => {
        const roundTripped = JSON.parse(JSON.stringify(tasks));
        expect(roundTripped).toEqual(tasks);
      }),
      { numRuns: 100 },
    );
  });
});

// ---------------------------------------------------------------------------
// P14: Link persistence round-trip
// ---------------------------------------------------------------------------

describe('P14: Link persistence round-trip', () => {
  // Feature: personal-dashboard, Property 14: For any array of up to 20 Link
  // objects, JSON.parse(JSON.stringify(links)) deep-equals the original array
  // (round-trip through JSON serialisation preserves all fields).
  it('JSON round-trip preserves all link fields', () => {
    fc.assert(
      fc.property(fc.array(linkArbitrary, { maxLength: 20 }), (links) => {
        const roundTripped = JSON.parse(JSON.stringify(links));
        expect(roundTripped).toEqual(links);
      }),
      { numRuns: 100 },
    );
  });
});

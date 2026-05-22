// @vitest-environment jsdom
// js/todo.test.js — unit tests for todo.js pure functions
// Requirements: 7.1, 7.2, 10.1, 10.2, 10.3, 10.4, 10.5

import { describe, it, expect, beforeEach } from 'vitest';
import { isDuplicate, sortTasks, addTask, editTask } from './todo.js';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Creates a minimal Task object for testing.
 *
 * @param {string} id
 * @param {string} title
 * @param {boolean} completed
 * @param {number} createdAt
 * @returns {import('./todo.js').Task}
 */
function makeTask(id, title, completed = false, createdAt = 0) {
  return { id, title, completed, createdAt };
}

// ---------------------------------------------------------------------------
// isDuplicate
// ---------------------------------------------------------------------------

describe('isDuplicate', () => {
  const tasks = [
    makeTask('1', 'Buy milk'),
    makeTask('2', 'Walk the dog'),
    makeTask('3', '  Trimmed Title  '),
  ];

  it('returns false for an empty task list', () => {
    expect(isDuplicate('Buy milk', [])).toBe(false);
  });

  it('returns true for an exact title match', () => {
    expect(isDuplicate('Buy milk', tasks)).toBe(true);
  });

  it('returns true for a case-insensitive match (uppercase input)', () => {
    expect(isDuplicate('BUY MILK', tasks)).toBe(true);
  });

  it('returns true for a case-insensitive match (mixed case)', () => {
    expect(isDuplicate('bUy MiLk', tasks)).toBe(true);
  });

  it('returns true when input has leading/trailing whitespace matching a stored title', () => {
    expect(isDuplicate('  Buy milk  ', tasks)).toBe(true);
  });

  it('returns true when stored title has whitespace and input matches after trimming', () => {
    expect(isDuplicate('Trimmed Title', tasks)).toBe(true);
  });

  it('returns false when no task matches', () => {
    expect(isDuplicate('Read a book', tasks)).toBe(false);
  });

  it('returns false when excludeId matches the only duplicate', () => {
    // "Buy milk" exists with id '1'; excluding id '1' should return false
    expect(isDuplicate('Buy milk', tasks, '1')).toBe(false);
  });

  it('returns true when excludeId does NOT match the duplicate', () => {
    // "Buy milk" exists with id '1'; excluding id '2' should still find the duplicate
    expect(isDuplicate('Buy milk', tasks, '2')).toBe(true);
  });

  it('returns false when excludeId matches and title is case-insensitive duplicate', () => {
    expect(isDuplicate('BUY MILK', tasks, '1')).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// sortTasks
// ---------------------------------------------------------------------------

describe('sortTasks', () => {
  // Tasks with deliberate creation order and mixed completion
  const t1 = makeTask('a', 'Banana', false, 100);
  const t2 = makeTask('b', 'apple',  true,  200);
  const t3 = makeTask('c', 'Cherry', false, 300);
  const t4 = makeTask('d', 'date',   true,  400);
  const original = [t3, t1, t4, t2]; // shuffled

  it('does NOT mutate the original array', () => {
    const copy = [...original];
    sortTasks(original, 'default');
    expect(original).toEqual(copy);
  });

  it('returns a new array reference', () => {
    const result = sortTasks(original, 'default');
    expect(result).not.toBe(original);
  });

  describe('"default" — ascending createdAt', () => {
    it('sorts by createdAt ascending', () => {
      const result = sortTasks(original, 'default');
      expect(result.map((t) => t.id)).toEqual(['a', 'b', 'c', 'd']);
    });
  });

  describe('"az" — alphabetical ascending, case-insensitive', () => {
    it('sorts titles A→Z case-insensitively', () => {
      const result = sortTasks(original, 'az');
      // apple, Banana, Cherry, date  (case-insensitive)
      expect(result.map((t) => t.title.toLowerCase())).toEqual(
        ['apple', 'banana', 'cherry', 'date']
      );
    });
  });

  describe('"za" — alphabetical descending, case-insensitive', () => {
    it('sorts titles Z→A case-insensitively', () => {
      const result = sortTasks(original, 'za');
      expect(result.map((t) => t.title.toLowerCase())).toEqual(
        ['date', 'cherry', 'banana', 'apple']
      );
    });
  });

  describe('"completed-last" — incomplete first, then completed; createdAt within groups', () => {
    it('places incomplete tasks before completed tasks', () => {
      const result = sortTasks(original, 'completed-last');
      const completedFlags = result.map((t) => t.completed);
      // All false values must come before all true values
      const firstTrue = completedFlags.indexOf(true);
      const lastFalse = completedFlags.lastIndexOf(false);
      expect(firstTrue).toBeGreaterThan(lastFalse);
    });

    it('sorts incomplete tasks by createdAt ascending within the group', () => {
      const result = sortTasks(original, 'completed-last');
      const incomplete = result.filter((t) => !t.completed);
      // t1 (createdAt=100) before t3 (createdAt=300)
      expect(incomplete.map((t) => t.id)).toEqual(['a', 'c']);
    });

    it('sorts completed tasks by createdAt ascending within the group', () => {
      const result = sortTasks(original, 'completed-last');
      const completed = result.filter((t) => t.completed);
      // t2 (createdAt=200) before t4 (createdAt=400)
      expect(completed.map((t) => t.id)).toEqual(['b', 'd']);
    });
  });

  describe('edge cases', () => {
    it('returns an empty array when given an empty array', () => {
      expect(sortTasks([], 'default')).toEqual([]);
    });

    it('returns a single-element array unchanged', () => {
      const single = [makeTask('x', 'Only task', false, 1)];
      expect(sortTasks(single, 'az')).toEqual(single);
    });

    it('falls back to "default" sort for an unknown option', () => {
      const result = sortTasks(original, 'unknown');
      expect(result.map((t) => t.id)).toEqual(['a', 'b', 'c', 'd']);
    });
  });
});

// ---------------------------------------------------------------------------
// addTask — validation (uses module-level state; reset via DOM setup)
// ---------------------------------------------------------------------------

describe('addTask validation', () => {
  beforeEach(() => {
    // Provide a minimal DOM so persistTasks / renderList don't throw
    document.body.innerHTML = `
      <ul id="todo-list"></ul>
      <span id="todo-error"></span>
    `;
    localStorage.clear();

    // Reset the module's internal tasks array by re-importing is not possible
    // in Vitest without module isolation, so we test the pure validation paths
    // by checking the returned result objects.
  });

  it('rejects an empty string', () => {
    const result = addTask('');
    expect(result.success).toBe(false);
    expect(result.error).toBeTruthy();
  });

  it('rejects a whitespace-only string', () => {
    const result = addTask('   ');
    expect(result.success).toBe(false);
    expect(result.error).toBeTruthy();
  });

  it('rejects a title longer than 200 characters', () => {
    const longTitle = 'a'.repeat(201);
    const result = addTask(longTitle);
    expect(result.success).toBe(false);
    expect(result.error).toBeTruthy();
  });

  it('accepts a title of exactly 200 characters', () => {
    const title = 'a'.repeat(200);
    const result = addTask(title);
    expect(result.success).toBe(true);
  });

  it('accepts a valid non-empty title', () => {
    const result = addTask('Valid task title');
    expect(result.success).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// editTask — validation
// ---------------------------------------------------------------------------

describe('editTask validation', () => {
  beforeEach(() => {
    document.body.innerHTML = `
      <ul id="todo-list"></ul>
      <span id="todo-error"></span>
    `;
    localStorage.clear();
  });

  it('rejects an empty new title', () => {
    // First add a task to get a valid id
    addTask('Original title');
    // We cannot easily get the id without accessing internals, so test the
    // validation path with a dummy id — the empty-title check fires first
    const result = editTask('any-id', '');
    expect(result.success).toBe(false);
    expect(result.error).toBeTruthy();
  });

  it('rejects a whitespace-only new title', () => {
    const result = editTask('any-id', '   ');
    expect(result.success).toBe(false);
    expect(result.error).toBeTruthy();
  });

  it('rejects a new title longer than 200 characters', () => {
    const result = editTask('any-id', 'b'.repeat(201));
    expect(result.success).toBe(false);
    expect(result.error).toBeTruthy();
  });
});

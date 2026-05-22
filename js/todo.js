// js/todo.js — to-do list logic
// Requirements: 6.1–6.5, 7.1–7.3, 8.1–8.5, 9.1–9.6, 10.1–10.5

import { storageGet, storageSet, KEY_TASKS, KEY_SORT } from './storage.js';

// ---------------------------------------------------------------------------
// Module-level state
// ---------------------------------------------------------------------------

/** @type {Task[]} */
let tasks = [];

/** @type {SortOption} */
let currentSort = 'default';

// ---------------------------------------------------------------------------
// Pure helper functions
// ---------------------------------------------------------------------------

/**
 * Returns true if any task in `tasks` (excluding the one with `excludeId`)
 * has a trimmed, case-insensitive title matching the trimmed, case-insensitive `title`.
 *
 * @param {string} title
 * @param {Task[]} taskList
 * @param {string} [excludeId]
 * @returns {boolean}
 */
export function isDuplicate(title, taskList, excludeId) {
  const normalised = title.trim().toLowerCase();
  return taskList.some(
    (t) => t.id !== excludeId && t.title.trim().toLowerCase() === normalised
  );
}

/**
 * Returns a NEW sorted array — does not mutate the original.
 *
 * @param {Task[]} taskList
 * @param {SortOption} option
 * @returns {Task[]}
 */
export function sortTasks(taskList, option) {
  const copy = [...taskList];

  switch (option) {
    case 'az':
      copy.sort((a, b) =>
        a.title.trim().toLowerCase().localeCompare(b.title.trim().toLowerCase())
      );
      break;

    case 'za':
      copy.sort((a, b) =>
        b.title.trim().toLowerCase().localeCompare(a.title.trim().toLowerCase())
      );
      break;

    case 'completed-last':
      copy.sort((a, b) => {
        // Incomplete (false) before complete (true)
        if (a.completed !== b.completed) {
          return a.completed ? 1 : -1;
        }
        // Within each group: ascending createdAt
        return a.createdAt - b.createdAt;
      });
      break;

    case 'default':
    default:
      // Original creation order: ascending createdAt
      copy.sort((a, b) => a.createdAt - b.createdAt);
      break;
  }

  return copy;
}

// ---------------------------------------------------------------------------
// Persistence
// ---------------------------------------------------------------------------

/**
 * Serialises the in-memory tasks array to localStorage.
 * Returns true on success, false on failure.
 *
 * @returns {boolean}
 */
export function persistTasks() {
  return storageSet(KEY_TASKS, tasks);
}

// ---------------------------------------------------------------------------
// CRUD operations
// ---------------------------------------------------------------------------

/**
 * Validates and adds a new task.
 *
 * @param {string} title
 * @returns {{ success: true } | { success: false, error: string }}
 */
export function addTask(title) {
  const trimmed = title.trim();

  if (trimmed.length === 0) {
    return { success: false, error: 'Task title cannot be empty.' };
  }

  if (trimmed.length > 200) {
    return { success: false, error: 'Task title must be 200 characters or fewer.' };
  }

  if (isDuplicate(trimmed, tasks)) {
    return { success: false, error: 'A task with this title already exists.' };
  }

  /** @type {Task} */
  const task = {
    id: crypto.randomUUID(),
    title: trimmed,
    completed: false,
    createdAt: Date.now(),
  };

  tasks.push(task);
  persistTasks();

  return { success: true };
}

/**
 * Validates and updates an existing task's title.
 *
 * @param {string} id
 * @param {string} newTitle
 * @returns {{ success: true } | { success: false, error: string }}
 */
export function editTask(id, newTitle) {
  const trimmed = newTitle.trim();

  if (trimmed.length === 0) {
    return { success: false, error: 'Task title cannot be empty.' };
  }

  if (trimmed.length > 200) {
    return { success: false, error: 'Task title must be 200 characters or fewer.' };
  }

  if (isDuplicate(trimmed, tasks, id)) {
    return { success: false, error: 'A task with this title already exists.' };
  }

  const task = tasks.find((t) => t.id === id);
  if (!task) {
    return { success: false, error: 'Task not found.' };
  }

  task.title = trimmed;
  persistTasks();

  return { success: true };
}

/**
 * Flips the completed flag for a task.
 * Reverts the UI change if storage fails.
 *
 * @param {string} id
 */
export function toggleTask(id) {
  const task = tasks.find((t) => t.id === id);
  if (!task) return;

  task.completed = !task.completed;

  const ok = persistTasks();
  if (!ok) {
    // Revert
    task.completed = !task.completed;
    showStorageError();
  }

  renderList();
}

/**
 * Removes a task by id.
 * Reverts the UI change if storage fails.
 *
 * @param {string} id
 */
export function deleteTask(id) {
  const index = tasks.findIndex((t) => t.id === id);
  if (index === -1) return;

  const [removed] = tasks.splice(index, 1);

  const ok = persistTasks();
  if (!ok) {
    // Revert
    tasks.splice(index, 0, removed);
    showStorageError();
  }

  renderList();
}

// ---------------------------------------------------------------------------
// DOM rendering
// ---------------------------------------------------------------------------

/**
 * Displays a non-blocking storage error message.
 */
function showStorageError() {
  const errorEl = document.getElementById('todo-error');
  if (errorEl) {
    errorEl.textContent = 'Could not save changes — storage unavailable.';
  }
}

/**
 * Builds and returns a <li> DOM element for a single task.
 *
 * @param {Task} task
 * @returns {HTMLLIElement}
 */
export function renderTask(task) {
  const li = document.createElement('li');
  li.dataset.id = task.id;
  if (task.completed) {
    li.classList.add('task-completed');
  }

  // --- Checkbox ---
  const checkbox = document.createElement('input');
  checkbox.type = 'checkbox';
  checkbox.checked = task.completed;
  checkbox.setAttribute('aria-label', `Mark "${task.title}" as ${task.completed ? 'incomplete' : 'complete'}`);

  // --- Title span ---
  const titleSpan = document.createElement('span');
  titleSpan.className = 'task-title';
  titleSpan.textContent = task.title;

  // --- Edit input (hidden by default) ---
  const editInput = document.createElement('input');
  editInput.type = 'text';
  editInput.className = 'task-edit-input';
  editInput.value = task.title;
  editInput.setAttribute('aria-label', 'Edit task title');
  editInput.style.display = 'none';

  // --- Edit button ---
  const editBtn = document.createElement('button');
  editBtn.className = 'task-edit-btn';
  editBtn.textContent = 'Edit';
  editBtn.setAttribute('aria-label', `Edit task: ${task.title}`);

  // --- Save button (hidden by default) ---
  const saveBtn = document.createElement('button');
  saveBtn.className = 'task-save-btn';
  saveBtn.textContent = 'Save';
  saveBtn.setAttribute('aria-label', 'Save task edit');
  saveBtn.style.display = 'none';

  // --- Cancel button (hidden by default) ---
  const cancelBtn = document.createElement('button');
  cancelBtn.className = 'task-cancel-btn';
  cancelBtn.textContent = 'Cancel';
  cancelBtn.setAttribute('aria-label', 'Cancel task edit');
  cancelBtn.style.display = 'none';

  // --- Delete button ---
  const deleteBtn = document.createElement('button');
  deleteBtn.className = 'task-delete-btn';
  deleteBtn.textContent = 'Delete';
  deleteBtn.setAttribute('aria-label', `Delete task: ${task.title}`);

  // --- Edit mode helpers ---
  function enterEditMode() {
    titleSpan.style.display = 'none';
    editInput.style.display = '';
    editBtn.style.display = 'none';
    saveBtn.style.display = '';
    cancelBtn.style.display = '';
    editInput.focus();
    editInput.select();
  }

  function exitEditMode() {
    titleSpan.style.display = '';
    editInput.style.display = 'none';
    editBtn.style.display = '';
    saveBtn.style.display = 'none';
    cancelBtn.style.display = 'none';
  }

  function attemptSave() {
    const result = editTask(task.id, editInput.value);
    if (result.success) {
      // Update the span in place and exit edit mode
      titleSpan.textContent = editInput.value.trim();
      exitEditMode();
      // Re-render to keep list consistent
      renderList();
    } else {
      // Show error inline — reuse the global error element
      const errorEl = document.getElementById('todo-error');
      if (errorEl) errorEl.textContent = result.error;
    }
  }

  // --- Event listeners ---
  editBtn.addEventListener('click', enterEditMode);

  saveBtn.addEventListener('click', attemptSave);

  cancelBtn.addEventListener('click', () => {
    editInput.value = task.title; // restore original
    exitEditMode();
  });

  editInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      attemptSave();
    } else if (e.key === 'Escape') {
      editInput.value = task.title;
      exitEditMode();
    }
  });

  // Assemble
  li.appendChild(checkbox);
  li.appendChild(titleSpan);
  li.appendChild(editInput);
  li.appendChild(editBtn);
  li.appendChild(saveBtn);
  li.appendChild(cancelBtn);
  li.appendChild(deleteBtn);

  return li;
}

/**
 * Clears #todo-list, applies current sort, and appends rendered task items.
 */
export function renderList() {
  const listEl = document.getElementById('todo-list');
  if (!listEl) return;

  listEl.innerHTML = '';

  const sorted = sortTasks(tasks, currentSort);
  for (const task of sorted) {
    listEl.appendChild(renderTask(task));
  }
}

// ---------------------------------------------------------------------------
// Initialisation
// ---------------------------------------------------------------------------

/**
 * Validates a raw object from storage as a Task.
 * Returns the task if valid, null otherwise.
 *
 * @param {unknown} raw
 * @returns {Task|null}
 */
function validateTask(raw) {
  if (
    raw !== null &&
    typeof raw === 'object' &&
    typeof raw.id === 'string' &&
    typeof raw.title === 'string' &&
    typeof raw.completed === 'boolean' &&
    typeof raw.createdAt === 'number'
  ) {
    return /** @type {Task} */ (raw);
  }
  return null;
}

/**
 * Validates a raw sort option string.
 *
 * @param {unknown} raw
 * @returns {SortOption}
 */
function validateSortOption(raw) {
  const valid = ['default', 'az', 'za', 'completed-last'];
  return valid.includes(raw) ? /** @type {SortOption} */ (raw) : 'default';
}

/**
 * Initialises the to-do list widget.
 * Loads state from storage, renders, and wires all event listeners.
 */
export function initTodo() {
  // --- Load tasks ---
  const rawTasks = storageGet(KEY_TASKS, []);
  if (Array.isArray(rawTasks)) {
    tasks = rawTasks.map(validateTask).filter(Boolean);
  } else {
    tasks = [];
    // Non-blocking warning for corrupt data
    const errorEl = document.getElementById('todo-error');
    if (errorEl) {
      errorEl.textContent = 'Could not load saved tasks — storage data was unreadable.';
    }
  }

  // --- Load sort preference ---
  const rawSort = storageGet(KEY_SORT, 'default');
  currentSort = validateSortOption(rawSort);

  // Sync the <select> to the loaded sort option
  const sortEl = document.getElementById('todo-sort');
  if (sortEl) {
    sortEl.value = currentSort;
  }

  // --- Initial render ---
  renderList();

  // --- Wire: Add button ---
  const addBtn = document.getElementById('todo-add');
  const inputEl = document.getElementById('todo-input');
  const errorEl = document.getElementById('todo-error');

  function handleAdd() {
    const title = inputEl ? inputEl.value : '';
    if (errorEl) errorEl.textContent = '';

    const result = addTask(title);
    if (result.success) {
      if (inputEl) inputEl.value = '';
      renderList();
    } else {
      if (errorEl) errorEl.textContent = result.error;
    }
  }

  if (addBtn) {
    addBtn.addEventListener('click', handleAdd);
  }

  // --- Wire: Enter key on input ---
  if (inputEl) {
    inputEl.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        handleAdd();
      }
    });

    // Clear error when user modifies input
    inputEl.addEventListener('input', () => {
      if (errorEl) errorEl.textContent = '';
    });
  }

  // --- Wire: Sort select ---
  if (sortEl) {
    sortEl.addEventListener('change', () => {
      currentSort = validateSortOption(sortEl.value);
      storageSet(KEY_SORT, currentSort);
      renderList();
    });
  }

  // --- Wire: Delegated events on #todo-list ---
  const listEl = document.getElementById('todo-list');
  if (listEl) {
    listEl.addEventListener('change', (e) => {
      const target = /** @type {HTMLElement} */ (e.target);
      if (target.type === 'checkbox') {
        const li = target.closest('li[data-id]');
        if (li) toggleTask(li.dataset.id);
      }
    });

    listEl.addEventListener('click', (e) => {
      const target = /** @type {HTMLElement} */ (e.target);
      const li = target.closest('li[data-id]');
      if (!li) return;

      const id = li.dataset.id;

      if (target.classList.contains('task-delete-btn')) {
        if (errorEl) errorEl.textContent = '';
        deleteTask(id);
      }
    });
  }
}

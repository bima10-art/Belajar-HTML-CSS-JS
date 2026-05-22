// js/links.js — quick links logic
// Requirements: 11.1, 11.2, 11.3, 11.4, 11.5, 11.6, 12.1, 12.2, 12.3

import { storageGet, storageSet, KEY_LINKS } from './storage.js';

// ---------------------------------------------------------------------------
// Module-level state
// ---------------------------------------------------------------------------

/**
 * @typedef {Object} Link
 * @property {string} id    - UUID v4
 * @property {string} label - display label, max 50 chars
 * @property {string} url   - full URL starting with http:// or https://
 */

/** @type {Link[]} */
let links = [];

/** Maximum number of links allowed */
const MAX_LINKS = 20;

// ---------------------------------------------------------------------------
// Pure helper functions
// ---------------------------------------------------------------------------

/**
 * Returns true if the URL starts with 'http://' or 'https://'.
 * All other schemes (ftp://, //, relative paths, empty string) return false.
 *
 * @param {string} url
 * @returns {boolean}
 */
export function isValidUrl(url) {
  return typeof url === 'string' &&
    (url.startsWith('http://') || url.startsWith('https://'));
}

// ---------------------------------------------------------------------------
// Persistence
// ---------------------------------------------------------------------------

/**
 * Serialises the in-memory links array to localStorage.
 * Returns true on success, false on failure.
 *
 * @returns {boolean}
 */
export function persistLinks() {
  return storageSet(KEY_LINKS, links);
}

// ---------------------------------------------------------------------------
// CRUD operations
// ---------------------------------------------------------------------------

/**
 * Validates and adds a new link.
 *
 * @param {string} label
 * @param {string} url
 * @returns {{ success: true } | { success: false, error: string }}
 */
export function addLink(label, url) {
  const trimmedLabel = typeof label === 'string' ? label.trim() : '';

  if (trimmedLabel.length === 0) {
    return { success: false, error: 'Label cannot be empty.' };
  }

  if (trimmedLabel.length > 50) {
    return { success: false, error: 'Label must be 50 characters or fewer.' };
  }

  if (!isValidUrl(url)) {
    return { success: false, error: 'URL must start with http:// or https://.' };
  }

  if (links.length >= MAX_LINKS) {
    return { success: false, error: 'Maximum of 20 links reached.' };
  }

  /** @type {Link} */
  const link = {
    id: crypto.randomUUID(),
    label: trimmedLabel,
    url,
  };

  links.push(link);
  persistLinks();

  return { success: true };
}

/**
 * Removes a link by id, persists, and re-renders.
 *
 * @param {string} id
 */
export function deleteLink(id) {
  const index = links.findIndex((l) => l.id === id);
  if (index === -1) return;

  links.splice(index, 1);
  persistLinks();
  renderLinks();
}

// ---------------------------------------------------------------------------
// DOM rendering
// ---------------------------------------------------------------------------

/**
 * Builds and returns a <div class="link-item"> DOM element for a single link.
 *
 * @param {Link} link
 * @returns {HTMLDivElement}
 */
export function renderLink(link) {
  const div = document.createElement('div');
  div.className = 'link-item';
  div.dataset.id = link.id;

  // Anchor — opens in new tab, no opener/referrer leak
  const anchor = document.createElement('a');
  anchor.href = link.url;
  anchor.target = '_blank';
  anchor.rel = 'noopener noreferrer';
  anchor.textContent = link.label;

  // Delete button
  const deleteBtn = document.createElement('button');
  deleteBtn.className = 'link-delete-btn';
  deleteBtn.textContent = '✕';
  deleteBtn.setAttribute('aria-label', `Delete link: ${link.label}`);

  div.appendChild(anchor);
  div.appendChild(deleteBtn);

  return div;
}

/**
 * Clears #links-panel and appends rendered link items.
 */
export function renderLinks() {
  const panel = document.getElementById('links-panel');
  if (!panel) return;

  panel.innerHTML = '';

  for (const link of links) {
    panel.appendChild(renderLink(link));
  }
}

// ---------------------------------------------------------------------------
// Initialisation
// ---------------------------------------------------------------------------

/**
 * Validates a raw object from storage as a Link.
 * Returns the link if valid, null otherwise.
 *
 * @param {unknown} raw
 * @returns {Link|null}
 */
function validateLink(raw) {
  if (
    raw !== null &&
    typeof raw === 'object' &&
    typeof raw.id === 'string' &&
    typeof raw.label === 'string' &&
    typeof raw.url === 'string'
  ) {
    return /** @type {Link} */ (raw);
  }
  return null;
}

/**
 * Initialises the quick links widget.
 * Loads state from storage, renders, and wires all event listeners.
 */
export function initLinks() {
  const errorEl = document.getElementById('link-error');

  // --- Load links ---
  const rawLinks = storageGet(KEY_LINKS, []);
  if (Array.isArray(rawLinks)) {
    links = rawLinks.map(validateLink).filter(Boolean);
  } else {
    links = [];
    // Non-blocking warning for corrupt data
    if (errorEl) {
      errorEl.textContent = 'Could not load saved links — storage data was unreadable.';
    }
  }

  // --- Initial render ---
  renderLinks();

  // --- Wire: Add button ---
  const addBtn = document.getElementById('link-add');
  const labelInput = document.getElementById('link-label-input');
  const urlInput = document.getElementById('link-url-input');

  function handleAdd() {
    const label = labelInput ? labelInput.value : '';
    const url = urlInput ? urlInput.value : '';

    if (errorEl) errorEl.textContent = '';

    const result = addLink(label, url);
    if (result.success) {
      if (labelInput) labelInput.value = '';
      if (urlInput) urlInput.value = '';
      renderLinks();
    } else {
      if (errorEl) errorEl.textContent = result.error;
    }
  }

  if (addBtn) {
    addBtn.addEventListener('click', handleAdd);
  }

  // Clear error when user modifies inputs
  if (labelInput) {
    labelInput.addEventListener('input', () => {
      if (errorEl) errorEl.textContent = '';
    });
  }
  if (urlInput) {
    urlInput.addEventListener('input', () => {
      if (errorEl) errorEl.textContent = '';
    });
  }

  // --- Wire: Delegated delete events on #links-panel ---
  const panel = document.getElementById('links-panel');
  if (panel) {
    panel.addEventListener('click', (e) => {
      const target = /** @type {HTMLElement} */ (e.target);
      if (target.classList.contains('link-delete-btn')) {
        const item = target.closest('.link-item[data-id]');
        if (item) {
          deleteLink(item.dataset.id);
        }
      }
    });
  }
}

// @vitest-environment jsdom
// js/links.test.js — unit tests for links.js
// Requirements: 11.1, 11.2, 11.3, 11.4, 11.5, 11.6, 12.1, 12.2, 12.3

import { describe, it, expect, beforeEach } from 'vitest';
import { isValidUrl, addLink, deleteLink, renderLink, renderLinks, initLinks } from './links.js';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Resets the DOM to a minimal links panel structure.
 */
function setupDOM() {
  document.body.innerHTML = `
    <input id="link-label-input" type="text" />
    <input id="link-url-input" type="text" />
    <button id="link-add">Add</button>
    <span id="link-error"></span>
    <div id="links-panel"></div>
  `;
  localStorage.clear();
}

// ---------------------------------------------------------------------------
// isValidUrl
// ---------------------------------------------------------------------------

describe('isValidUrl', () => {
  it('returns true for http:// URLs', () => {
    expect(isValidUrl('http://example.com')).toBe(true);
  });

  it('returns true for https:// URLs', () => {
    expect(isValidUrl('https://example.com')).toBe(true);
  });

  it('returns true for https:// URL with path', () => {
    expect(isValidUrl('https://example.com/path?q=1')).toBe(true);
  });

  it('returns false for empty string', () => {
    expect(isValidUrl('')).toBe(false);
  });

  it('returns false for ftp:// URL', () => {
    expect(isValidUrl('ftp://example.com')).toBe(false);
  });

  it('returns false for protocol-relative URL', () => {
    expect(isValidUrl('//example.com')).toBe(false);
  });

  it('returns false for relative path', () => {
    expect(isValidUrl('/path/to/page')).toBe(false);
  });

  it('returns false for plain domain without scheme', () => {
    expect(isValidUrl('example.com')).toBe(false);
  });

  it('returns false for non-string input', () => {
    expect(isValidUrl(null)).toBe(false);
    expect(isValidUrl(undefined)).toBe(false);
    expect(isValidUrl(42)).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// addLink — validation
// ---------------------------------------------------------------------------

describe('addLink validation', () => {
  beforeEach(() => {
    setupDOM();
    // Re-init to reset module state
    initLinks();
  });

  it('rejects an empty label', () => {
    const result = addLink('', 'https://example.com');
    expect(result.success).toBe(false);
    expect(result.error).toBeTruthy();
  });

  it('rejects a whitespace-only label', () => {
    const result = addLink('   ', 'https://example.com');
    expect(result.success).toBe(false);
    expect(result.error).toBeTruthy();
  });

  it('rejects a label longer than 50 characters', () => {
    const result = addLink('a'.repeat(51), 'https://example.com');
    expect(result.success).toBe(false);
    expect(result.error).toBeTruthy();
  });

  it('accepts a label of exactly 50 characters', () => {
    const result = addLink('a'.repeat(50), 'https://example.com');
    expect(result.success).toBe(true);
  });

  it('rejects an invalid URL (no scheme)', () => {
    const result = addLink('My Site', 'example.com');
    expect(result.success).toBe(false);
    expect(result.error).toBeTruthy();
  });

  it('rejects an ftp:// URL', () => {
    const result = addLink('My Site', 'ftp://example.com');
    expect(result.success).toBe(false);
    expect(result.error).toBeTruthy();
  });

  it('accepts a valid label and http:// URL', () => {
    const result = addLink('My Site', 'http://example.com');
    expect(result.success).toBe(true);
  });

  it('accepts a valid label and https:// URL', () => {
    const result = addLink('My Site', 'https://example.com');
    expect(result.success).toBe(true);
  });

  it('trims the label before storing', () => {
    const result = addLink('  My Site  ', 'https://example.com');
    expect(result.success).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// addLink — 20-link cap
// ---------------------------------------------------------------------------

describe('addLink — 20-link cap', () => {
  beforeEach(() => {
    setupDOM();
    initLinks();
  });

  it('rejects a 21st link and returns an error', () => {
    // Add 20 links
    for (let i = 1; i <= 20; i++) {
      const result = addLink(`Link ${i}`, `https://example${i}.com`);
      expect(result.success).toBe(true);
    }
    // 21st should be rejected
    const result = addLink('One more', 'https://extra.com');
    expect(result.success).toBe(false);
    expect(result.error).toBeTruthy();
  });

  it('allows exactly 20 links', () => {
    for (let i = 1; i <= 20; i++) {
      const result = addLink(`Link ${i}`, `https://example${i}.com`);
      expect(result.success).toBe(true);
    }
    // Panel should have 20 items after render
    renderLinks();
    const panel = document.getElementById('links-panel');
    expect(panel.querySelectorAll('.link-item').length).toBe(20);
  });
});

// ---------------------------------------------------------------------------
// deleteLink
// ---------------------------------------------------------------------------

describe('deleteLink', () => {
  beforeEach(() => {
    setupDOM();
    initLinks();
  });

  it('removes a link from the panel', () => {
    addLink('Google', 'https://google.com');
    renderLinks();

    const panel = document.getElementById('links-panel');
    const item = panel.querySelector('.link-item');
    const id = item.dataset.id;

    deleteLink(id);

    expect(panel.querySelectorAll('.link-item').length).toBe(0);
  });

  it('does nothing for a non-existent id', () => {
    addLink('Google', 'https://google.com');
    renderLinks();

    const panel = document.getElementById('links-panel');
    deleteLink('non-existent-id');

    expect(panel.querySelectorAll('.link-item').length).toBe(1);
  });
});

// ---------------------------------------------------------------------------
// renderLink
// ---------------------------------------------------------------------------

describe('renderLink', () => {
  it('returns a div with class link-item', () => {
    const link = { id: 'test-id', label: 'Google', url: 'https://google.com' };
    const el = renderLink(link);
    expect(el.tagName).toBe('DIV');
    expect(el.classList.contains('link-item')).toBe(true);
  });

  it('contains an anchor with correct href, target, and rel', () => {
    const link = { id: 'test-id', label: 'Google', url: 'https://google.com' };
    const el = renderLink(link);
    const anchor = el.querySelector('a');
    expect(anchor).not.toBeNull();
    expect(anchor.href).toBe('https://google.com/');
    expect(anchor.target).toBe('_blank');
    expect(anchor.rel).toContain('noopener');
    expect(anchor.rel).toContain('noreferrer');
  });

  it('sets the anchor text to the link label', () => {
    const link = { id: 'test-id', label: 'My Favorite Site', url: 'https://example.com' };
    const el = renderLink(link);
    const anchor = el.querySelector('a');
    expect(anchor.textContent).toBe('My Favorite Site');
  });

  it('contains a delete button with class link-delete-btn', () => {
    const link = { id: 'test-id', label: 'Google', url: 'https://google.com' };
    const el = renderLink(link);
    const btn = el.querySelector('.link-delete-btn');
    expect(btn).not.toBeNull();
  });

  it('delete button has an aria-label', () => {
    const link = { id: 'test-id', label: 'Google', url: 'https://google.com' };
    const el = renderLink(link);
    const btn = el.querySelector('.link-delete-btn');
    expect(btn.getAttribute('aria-label')).toBeTruthy();
  });
});

// ---------------------------------------------------------------------------
// renderLinks
// ---------------------------------------------------------------------------

describe('renderLinks', () => {
  beforeEach(() => {
    setupDOM();
    initLinks();
  });

  it('clears the panel before rendering', () => {
    addLink('Google', 'https://google.com');
    renderLinks();
    renderLinks(); // second call should not duplicate
    const panel = document.getElementById('links-panel');
    expect(panel.querySelectorAll('.link-item').length).toBe(1);
  });

  it('renders all added links', () => {
    addLink('Google', 'https://google.com');
    addLink('GitHub', 'https://github.com');
    renderLinks();
    const panel = document.getElementById('links-panel');
    expect(panel.querySelectorAll('.link-item').length).toBe(2);
  });

  it('renders an empty panel when no links exist', () => {
    renderLinks();
    const panel = document.getElementById('links-panel');
    expect(panel.innerHTML).toBe('');
  });
});

// ---------------------------------------------------------------------------
// initLinks — storage loading
// ---------------------------------------------------------------------------

/**
 * Sets up DOM and localStorage together, then calls initLinks.
 * localStorage must be set BEFORE setupDOM() clears it, so we set it after.
 */
function setupDOMWithStorage(storageValue) {
  // Set up DOM first (clears localStorage)
  document.body.innerHTML = `
    <input id="link-label-input" type="text" />
    <input id="link-url-input" type="text" />
    <button id="link-add">Add</button>
    <span id="link-error"></span>
    <div id="links-panel"></div>
  `;
  localStorage.clear();
  // Then set the storage value we want to test
  if (storageValue !== undefined) {
    localStorage.setItem('quickLinks', JSON.stringify(storageValue));
  }
}

describe('initLinks — storage loading', () => {
  it('loads valid links from localStorage', () => {
    const stored = [
      { id: 'abc', label: 'Google', url: 'https://google.com' },
    ];
    setupDOMWithStorage(stored);
    initLinks();
    const panel = document.getElementById('links-panel');
    expect(panel.querySelectorAll('.link-item').length).toBe(1);
  });

  it('silently drops invalid items from stored array', () => {
    const stored = [
      { id: 'abc', label: 'Google', url: 'https://google.com' },
      { id: 123, label: null, url: 'https://bad.com' }, // invalid
    ];
    setupDOMWithStorage(stored);
    initLinks();
    const panel = document.getElementById('links-panel');
    expect(panel.querySelectorAll('.link-item').length).toBe(1);
  });

  it('shows a warning and renders empty panel when stored data is not an array', () => {
    setupDOMWithStorage({ not: 'an array' });
    initLinks();
    const panel = document.getElementById('links-panel');
    const errorEl = document.getElementById('link-error');
    expect(panel.querySelectorAll('.link-item').length).toBe(0);
    expect(errorEl.textContent).toBeTruthy();
  });

  it('renders empty panel when localStorage is empty', () => {
    setupDOMWithStorage(undefined);
    initLinks();
    const panel = document.getElementById('links-panel');
    expect(panel.querySelectorAll('.link-item').length).toBe(0);
  });
});

// ---------------------------------------------------------------------------
// initLinks — event wiring
// ---------------------------------------------------------------------------

describe('initLinks — event wiring', () => {
  beforeEach(() => {
    setupDOM();
    initLinks();
  });

  it('adds a link when Add button is clicked with valid inputs', () => {
    document.getElementById('link-label-input').value = 'Google';
    document.getElementById('link-url-input').value = 'https://google.com';
    document.getElementById('link-add').click();

    const panel = document.getElementById('links-panel');
    expect(panel.querySelectorAll('.link-item').length).toBe(1);
  });

  it('clears inputs on successful add', () => {
    document.getElementById('link-label-input').value = 'Google';
    document.getElementById('link-url-input').value = 'https://google.com';
    document.getElementById('link-add').click();

    expect(document.getElementById('link-label-input').value).toBe('');
    expect(document.getElementById('link-url-input').value).toBe('');
  });

  it('shows error message on invalid add (empty label)', () => {
    document.getElementById('link-label-input').value = '';
    document.getElementById('link-url-input').value = 'https://google.com';
    document.getElementById('link-add').click();

    const errorEl = document.getElementById('link-error');
    expect(errorEl.textContent).toBeTruthy();
  });

  it('shows error message on invalid add (bad URL)', () => {
    document.getElementById('link-label-input').value = 'Google';
    document.getElementById('link-url-input').value = 'not-a-url';
    document.getElementById('link-add').click();

    const errorEl = document.getElementById('link-error');
    expect(errorEl.textContent).toBeTruthy();
  });

  it('deletes a link when delete button is clicked', () => {
    document.getElementById('link-label-input').value = 'Google';
    document.getElementById('link-url-input').value = 'https://google.com';
    document.getElementById('link-add').click();

    const panel = document.getElementById('links-panel');
    const deleteBtn = panel.querySelector('.link-delete-btn');
    deleteBtn.click();

    expect(panel.querySelectorAll('.link-item').length).toBe(0);
  });
});

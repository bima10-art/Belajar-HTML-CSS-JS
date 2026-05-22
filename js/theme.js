// js/theme.js — theme toggle logic
// Feature: personal-dashboard

import { storageSet, KEY_THEME } from './storage.js';

// ---------------------------------------------------------------------------
// toggleTheme
// ---------------------------------------------------------------------------

/**
 * Reads the current `data-theme` attribute on `<html>`, flips it between
 * 'light' and 'dark', applies the new value to the DOM, and persists it to
 * localStorage via storageSet.
 *
 * Requirements: 13.1, 13.2, 13.3
 */
export function toggleTheme() {
  const root = document.documentElement;
  const current = root.getAttribute('data-theme');
  const next = current === 'dark' ? 'light' : 'dark';
  root.setAttribute('data-theme', next);
  storageSet(KEY_THEME, next);
}

// ---------------------------------------------------------------------------
// initTheme
// ---------------------------------------------------------------------------

/**
 * Reads the `data-theme` attribute already set by the inline <head> script
 * (which runs before body renders to prevent flash), then wires the
 * `#theme-toggle` button click handler to `toggleTheme`.
 *
 * If no `data-theme` attribute is present (inline script did not set one),
 * the light theme is used as the default — no attribute means light.
 *
 * Requirements: 13.1, 13.4, 13.5, 13.6
 */
export function initTheme() {
  const btn = document.getElementById('theme-toggle');
  if (btn) {
    btn.addEventListener('click', toggleTheme);
  }
}

# Implementation Plan: Personal Dashboard

## Overview

21 tasks covering the full implementation of the Personal Dashboard: project scaffolding, a localStorage abstraction layer, four widget modules (Greeting, Focus Timer, To-Do List, Quick Links), a theme toggle, the HTML entry point, CSS styles, and an integration smoke test. Unit tests and property-based tests (Vitest + fast-check) are written alongside each module.

## Notes

Tasks are ordered by dependency. Foundation layers (file structure, storage, theme) must be completed before widget modules. Property-based tests are written alongside the functions they validate. The testing framework is **Vitest** with **fast-check** for property-based tests, as specified in the design document.

## Task Dependency Graph

```json
{
  "waves": [
    {
      "wave": 1,
      "tasks": ["1"]
    },
    {
      "wave": 2,
      "tasks": ["2"]
    },
    {
      "wave": 3,
      "tasks": ["3", "4", "6", "9", "12", "15"]
    },
    {
      "wave": 4,
      "tasks": ["5", "7", "8", "10", "11", "13", "14", "16", "17"]
    },
    {
      "wave": 5,
      "tasks": ["18"]
    },
    {
      "wave": 6,
      "tasks": ["19"]
    },
    {
      "wave": 7,
      "tasks": ["20"]
    },
    {
      "wave": 8,
      "tasks": ["21"]
    }
  ]
}
```

## Tasks

- [x] 1. Set up project file structure
  - Create `index.html`, `css/style.css`, `js/storage.js`, `js/theme.js`, `js/greeting.js`, `js/timer.js`, `js/todo.js`, `js/links.js`, `js/main.js`, and `js/app.js` as empty stubs
  - Verify the directory layout matches the design spec: one HTML file, one CSS file in `css/`, JS modules in `js/`
  - **Requirements:** 14.1

- [x] 2. Implement `storage.js` — localStorage abstraction
  - Implement `storageGet(key, fallback)` with JSON parse error handling and `SecurityError` catch
  - Implement `storageSet(key, value)` with `QuotaExceededError` and `SecurityError` catch, returning `boolean`
  - Export all storage key constants: `KEY_THEME`, `KEY_NAME`, `KEY_POMODORO`, `KEY_TASKS`, `KEY_LINKS`, `KEY_SORT`
  - Write unit tests for: fallback on missing key, fallback on corrupt JSON, `false` return on simulated quota error
  - **Requirements:** 3.3, 5.3, 6.2, 9.5, 11.2, 13.3

- [x] 3. Write property-based tests for `storage.js`
  - P8: Task persistence round-trip — `fc.array(taskArbitrary)` → `JSON.parse(JSON.stringify(tasks))` deep-equals original
  - P14: Link persistence round-trip — `fc.array(linkArbitrary, {maxLength:20})` → round-trip equality
  - Run with minimum 100 iterations each
  - **Validates: Requirements 6.2, 6.4, 9.2, 9.3, 9.5, 11.2, 11.5, 12.2**

- [x] 4. Implement `theme.js` — theme toggle
  - Implement `initTheme()`: reads `data-theme` attribute already set by inline script, wires `#theme-toggle` click handler
  - Implement `toggleTheme()`: flips `data-theme` on `<html>`, persists to `localStorage` via `storageSet`
  - Add inline `<script>` in `index.html <head>` that reads `localStorage['theme']` and `prefers-color-scheme` and sets `data-theme` before body renders
  - **Requirements:** 13.1, 13.2, 13.3, 13.4, 13.5, 13.6

- [x] 5. Write property-based tests for `theme.js`
  - P15: Theme toggle is an involution — `fc.constantFrom('light','dark')` as initial state → two toggles restore original theme and both states are persisted correctly
  - Run with minimum 100 iterations
  - **Validates: Requirements 13.1, 13.2, 13.3**

- [x] 6. Implement `greeting.js` — greeting widget
  - Implement `getGreetingPhrase(hour)`: pure function mapping hour [0–23] to one of the four greeting strings; include fallback "Hello" for unexpected input
  - Implement `formatTime(date)`: pure function returning `HH:MM:SS` zero-padded string
  - Implement `formatDate(date)`: pure function returning `"Weekday, DD Month YYYY"` using locale-independent arrays for weekday and month names
  - Implement `tick()`: called every 1000 ms via `setInterval`, updates DOM elements `#clock-time`, `#clock-date`, `#greeting-text`
  - Implement `saveName(name)`: trims input, validates non-empty, enforces 50-char max, persists via `storageSet(KEY_NAME)`, re-renders greeting
  - Implement `initGreeting()`: loads saved name from `storageGet(KEY_NAME, '')`, starts `setInterval`, renders initial state, wires `#name-save` click and `#name-input` keydown (Enter)
  - **Requirements:** 1.1, 1.2, 1.3, 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7, 3.1, 3.2, 3.3, 3.4, 3.5

- [x] 7. Write unit tests for `greeting.js` pure functions
  - `getGreetingPhrase`: all 24 hour values produce the correct phrase
  - `formatTime`: midnight (00:00:00), noon (12:00:00), 23:59:59
  - `formatDate`: at least two known dates with correct weekday, zero-padded day, full month name, four-digit year
  - **Requirements:** 1.1, 1.2, 2.1, 2.2, 2.3, 2.4

- [x] 8. Write property-based tests for `greeting.js`
  - P1: Greeting correctness — `fc.integer({min:0, max:23})` → result is one of the four phrases; all 24 hours covered
  - P2: Name persistence round-trip — `fc.string({minLength:1, maxLength:50}).filter(s => s.trim().length > 0)` → `storageGet(KEY_NAME)` equals `input.trim()` after `saveName(input)`
  - P16: `formatTime` valid output — `fc.date()` → matches `/^\d{2}:\d{2}:\d{2}$/` with values in range
  - P17: `formatDate` valid output — `fc.date()` → matches expected pattern with correct weekday/month names
  - Run with minimum 100 iterations each
  - **Validates: Requirements 1.1, 1.2, 2.1, 2.2, 2.3, 2.4, 3.2, 3.3, 3.4**

- [x] 9. Implement `timer.js` — focus timer
  - Declare module-level state: `remainingSeconds`, `intervalId`, `isRunning`, `pomodoroDuration`
  - Implement `formatMMSS(totalSeconds)`: pure function returning zero-padded `MM:SS`
  - Implement `setDuration(minutes)`: validates range [1–120], rejects and shows error on invalid input, persists via `storageSet(KEY_POMODORO)`, updates display if timer is idle
  - Implement `startTimer()`, `stopTimer()`, `resetTimer()`: manage `intervalId` and `isRunning`, call `renderTimer()`
  - Implement `tick()`: decrements `remainingSeconds`, calls `renderTimer()`, calls `playAlarm()` and stops at 00:00
  - Implement `playAlarm()`: Web Audio API beep with silent catch on `AudioContext` unavailability
  - Implement `renderTimer()`: updates `#timer-display`, enables/disables `#timer-start`, `#timer-stop`, `#timer-duration` per running state
  - Implement `initTimer()`: loads duration from `storageGet(KEY_POMODORO, 25)` with range validation, renders, wires button and input events
  - **Requirements:** 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7, 4.8, 5.1, 5.2, 5.3, 5.4, 5.5, 5.6

- [x] 10. Write unit tests for `timer.js` pure functions
  - `formatMMSS`: 0 → "00:00", 59 → "00:59", 3600 → "60:00", 7199 → "119:59"
  - `setDuration` validation: boundary values 1 and 120 accepted; 0 and 121 rejected
  - **Requirements:** 4.1, 5.1, 5.5

- [x] 11. Write property-based tests for `timer.js`
  - P3: Pomodoro duration persistence round-trip — `fc.integer({min:1, max:120})` → loaded duration equals saved duration
  - P4: Pomodoro duration rejects invalid — `fc.oneof(fc.integer({max:0}), fc.integer({min:121}))` → duration unchanged, localStorage not updated
  - P18: `formatMMSS` valid output — `fc.integer({min:0, max:7199})` → matches `/^\d{2}:\d{2}$/`; decoded value equals input
  - Run with minimum 100 iterations each
  - **Validates: Requirements 4.1, 5.2, 5.3, 5.4, 5.5**

- [x] 12. Implement `todo.js` — to-do list
  - Define `Task` shape: `{ id, title, completed, createdAt }`
  - Implement `isDuplicate(title, tasks, excludeId?)`: pure function, trimmed case-insensitive comparison
  - Implement `sortTasks(tasks, option)`: pure function returning a new sorted array for all four `SortOption` values; "Completed Last" uses `createdAt` as secondary sort
  - Implement `addTask(title)`: trims, validates non-empty and ≤200 chars, checks duplicate, creates Task with `crypto.randomUUID()` and `Date.now()`, appends to in-memory array, calls `persistTasks()`
  - Implement `editTask(id, newTitle)`: trims, validates non-empty and ≤200 chars, checks duplicate (excluding self), updates Task, calls `persistTasks()`
  - Implement `toggleTask(id)`: flips `completed`, calls `persistTasks()`, reverts UI on storage failure
  - Implement `deleteTask(id)`: removes Task, calls `persistTasks()`, reverts UI on storage failure
  - Implement `persistTasks()`: calls `storageSet(KEY_TASKS, tasks)`, returns boolean, caller shows non-blocking alert on `false`
  - Implement `renderTask(task)`: returns `<li>` DOM element with checkbox, title span, edit input, Edit/Save/Cancel/Delete buttons
  - Implement `renderList()`: clears `#todo-list`, applies current sort, appends rendered task items
  - Implement `initTodo()`: loads tasks from `storageGet(KEY_TASKS, [])` with per-item validation, loads sort from `storageGet(KEY_SORT, 'default')`, renders, wires `#todo-add`, `#todo-input` (Enter), `#todo-sort` change, and delegated events on `#todo-list`
  - **Requirements:** 6.1, 6.2, 6.3, 6.4, 6.5, 7.1, 7.2, 7.3, 8.1, 8.2, 8.3, 8.4, 8.5, 9.1, 9.2, 9.3, 9.4, 9.5, 9.6, 10.1, 10.2, 10.3, 10.4, 10.5

- [x] 13. Write unit tests for `todo.js` pure functions
  - `isDuplicate`: exact match, case-insensitive match, whitespace-trimmed match, no match, excludeId exclusion
  - `sortTasks`: all four sort modes; "Completed Last" tie-breaking by `createdAt`; verify original array is not mutated
  - **Requirements:** 7.1, 7.2, 10.1, 10.2, 10.3, 10.4, 10.5

- [x] 14. Write property-based tests for `todo.js`
  - P5: Task addition grows list — valid task title added to arbitrary list → `tasks.length` increases by exactly 1
  - P6: Whitespace rejected — `fc.stringOf(fc.constantFrom(' ','\t','\n'))` → `addTask` returns error, list unchanged
  - P7: Duplicate prevention — generate list with ≥1 task, vary casing of existing title → `addTask` returns error, list unchanged
  - P9: Sort non-mutating — `fc.array(taskArbitrary)` + `fc.constantFrom(...sortOptions)` → original array reference unchanged after `sortTasks`
  - P10: Alphabetical sort case-insensitive — two tasks differing only in case → consistent ordering regardless of input casing
  - P11: Completed-last preserves creation order — mixed completed/incomplete tasks → incomplete before completed; `createdAt` order within groups
  - Run with minimum 100 iterations each
  - **Validates: Requirements 6.2, 6.3, 7.1, 7.2, 10.2, 10.4, 10.5**

- [x] 15. Implement `links.js` — quick links
  - Define `Link` shape: `{ id, label, url }`
  - Implement `isValidUrl(url)`: pure function returning `true` iff string starts with `http://` or `https://`
  - Implement `addLink(label, url)`: trims label, validates non-empty label (≤50 chars) and valid URL, checks 20-link cap, creates Link with `crypto.randomUUID()`, appends to in-memory array, calls `persistLinks()`
  - Implement `deleteLink(id)`: removes Link, calls `persistLinks()`
  - Implement `persistLinks()`: calls `storageSet(KEY_LINKS, links)`, returns boolean
  - Implement `renderLink(link)`: returns `<div class="link-item">` with `<a target="_blank" rel="noopener noreferrer">` and delete button
  - Implement `renderLinks()`: clears `#links-panel`, appends rendered link items
  - Implement `initLinks()`: loads links from `storageGet(KEY_LINKS, [])` with per-item validation, renders, wires `#link-add`, delegated delete events on `#links-panel`; shows non-blocking warning on corrupt data
  - **Requirements:** 11.1, 11.2, 11.3, 11.4, 11.5, 11.6, 12.1, 12.2, 12.3

- [x] 16. Write unit tests for `links.js` pure functions
  - `isValidUrl`: `http://` and `https://` accepted; `ftp://`, empty string, relative paths, `//example.com` rejected
  - **Requirements:** 11.2, 11.4

- [x] 17. Write property-based tests for `links.js`
  - P12: Quick link URL validation — `fc.webUrl()` for valid URLs → `isValidUrl` returns `true`; `fc.string().filter(s => !s.startsWith('http://') && !s.startsWith('https://'))` → returns `false`
  - P13: Quick links cap at 20 — build list of 20 links, attempt `addLink` with valid input → count stays at 20
  - Run with minimum 100 iterations each
  - **Validates: Requirements 11.2, 11.4, 11.6**

- [x] 18. Implement `main.js` / `app.js` — entry point
  - Import and call `initTheme`, `initGreeting`, `initTimer`, `initTodo`, `initLinks` inside a `DOMContentLoaded` listener
  - Ensure `app.js` is the single JS file referenced in `index.html` as `<script type="module" src="js/app.js">`
  - **Requirements:** 14.1, 14.4

- [x] 19. Build `index.html` — full markup
  - Add `<!DOCTYPE html>`, `<html lang="en">`, `<head>` with charset, viewport, title, and `<link>` to `css/style.css`
  - Add inline `<script>` in `<head>` for flash-free theme application (reads `localStorage['theme']` and `prefers-color-scheme`)
  - Add `<body>` with semantic sections for each widget: Greeting Widget, Focus Timer, To-Do List, Quick Links
  - Include all required DOM IDs and classes per the design's DOM contracts: `#greeting-text`, `#clock-time`, `#clock-date`, `#name-input`, `#name-save`, `#theme-toggle`, `#timer-display`, `#timer-start`, `#timer-stop`, `#timer-reset`, `#timer-duration`, `#todo-input`, `#todo-add`, `#todo-error`, `#todo-sort`, `#todo-list`, `#link-label-input`, `#link-url-input`, `#link-add`, `#link-error`, `#links-panel`
  - Add `<label>` elements for all inputs; add `aria-live="polite"` regions for timer state and error messages
  - Add `<script type="module" src="js/app.js">` at end of `<body>`
  - **Requirements:** 14.1, 14.3

- [x] 20. Implement `css/style.css` — full styles
  - Define CSS custom properties (variables) for all color tokens under `:root` (light theme defaults) and `[data-theme="dark"]` overrides
  - Style all four widget sections with a responsive grid or flexbox layout
  - Apply strikethrough and reduced opacity to `.task-completed` items (Requirement 9.2)
  - Style `.link-item` with visible delete control
  - Add transition for theme switch (≤100 ms per Requirement 13.2)
  - Ensure color contrast meets WCAG 2.1 AA in both themes
  - Style inline validation error messages adjacent to their inputs
  - **Requirements:** 9.2, 13.2, 14.2

- [x] 21. Integration smoke test
  - Open `index.html` in Chrome, Firefox, Edge, and Safari; verify all four widgets render and respond to interaction
  - Verify no flash of wrong theme on load (open in incognito with `localStorage` cleared)
  - Verify `localStorage` keys are written after each relevant interaction using DevTools Application panel
  - Verify the app loads with empty `localStorage` (incognito window) without console errors
  - Verify all interactive elements are reachable via keyboard (`Tab`, `Enter`, `Space`)
  - **Requirements:** 14.2, 14.3, 14.4

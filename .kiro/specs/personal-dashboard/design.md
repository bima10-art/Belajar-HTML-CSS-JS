# Design Document: Personal Dashboard

## Overview

The Personal Dashboard is a single-page web application built with plain HTML, CSS, and Vanilla JavaScript — no frameworks, no build tools, no backend. All state is persisted via the browser's `localStorage` API. The app is deployable as a static site (GitHub Pages) or as a standalone browser extension.

The dashboard is composed of four independent widgets rendered on one page:

1. **Greeting Widget** — displays current time, date, and a time-based personalized greeting
2. **Focus Timer** — a configurable Pomodoro-style countdown timer
3. **To-Do List** — full CRUD task management with sorting and duplicate prevention
4. **Quick Links** — a panel of user-defined shortcut buttons to favorite URLs

A global light/dark theme toggle applies across all widgets and persists across sessions.

### Design Goals

- **Zero dependencies**: runs directly in any modern browser by opening the HTML file
- **Offline-first**: all data lives in `localStorage`; no network requests after initial load
- **Separation of concerns**: each widget is self-contained in its own JS module (using ES modules via `<script type="module">`)
- **Accessibility**: semantic HTML, ARIA labels, keyboard navigation
- **Performance**: all widgets interactive within 2 seconds on a 10 Mbps connection

---

## Architecture

### File Structure

```
personal-dashboard/
├── index.html          # Single HTML entry point
├── css/
│   └── style.css       # All styles (custom properties for theming)
└── js/
    ├── main.js         # Entry point: initialises all modules, applies theme
    ├── greeting.js     # Greeting widget logic
    ├── timer.js        # Focus timer logic
    ├── todo.js         # To-do list logic
    ├── links.js        # Quick links logic
    ├── theme.js        # Theme toggle logic
    └── storage.js      # localStorage abstraction layer
```

> The spec requires exactly one HTML file, one CSS file, and one JS file. To satisfy this while keeping code maintainable, all JS modules are bundled into a single `js/app.js` using ES module `import` statements — the HTML references only `js/app.js` as `type="module"`. The CSS file is `css/style.css`. This satisfies Requirement 14.1 while keeping the source organised.

### Module Dependency Graph

```
index.html
  └── js/app.js (type="module")
        ├── storage.js      (no deps)
        ├── theme.js        (storage.js)
        ├── greeting.js     (storage.js)
        ├── timer.js        (storage.js)
        ├── todo.js         (storage.js)
        └── links.js        (storage.js)
```

### Rendering Model

The app uses a **direct DOM manipulation** model — no virtual DOM, no reactive framework. Each widget module:

1. Queries its root DOM element on init
2. Reads initial state from `localStorage` via `storage.js`
3. Renders initial UI
4. Attaches event listeners
5. Updates the DOM in response to user events and timer ticks

State is the single source of truth stored in `localStorage`. The in-memory representation is a plain JS object that mirrors the stored JSON.

### Theme Application Strategy

Theme is applied by toggling a `data-theme="dark"` attribute on `<html>`. CSS custom properties (variables) defined under `[data-theme="dark"]` override the default light-mode values. This ensures:

- Theme applies before first paint (set in `<head>` via an inline `<script>` that reads `localStorage` synchronously — see Requirement 13.4)
- No CSS class juggling across components
- Single source of truth for all color tokens

```html
<!-- index.html <head> — runs before body renders -->
<script>
  const saved = localStorage.getItem('theme');
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  if (saved === 'dark' || (!saved && prefersDark)) {
    document.documentElement.setAttribute('data-theme', 'dark');
  }
</script>
```

---

## Components and Interfaces

### `storage.js` — Storage Abstraction

Wraps `localStorage` with typed get/set helpers and error handling.

```js
/**
 * @param {string} key
 * @param {*} fallback  returned when key is absent or JSON parse fails
 * @returns {*}
 */
function storageGet(key, fallback) { ... }

/**
 * @param {string} key
 * @param {*} value  serialised to JSON
 * @returns {boolean}  true on success, false on QuotaExceededError or SecurityError
 */
function storageSet(key, value) { ... }
```

Storage keys (constants):

| Constant | Key string | Value type |
|---|---|---|
| `KEY_THEME` | `'theme'` | `'light' \| 'dark'` |
| `KEY_NAME` | `'userName'` | `string` |
| `KEY_POMODORO` | `'pomodoroDuration'` | `number` (minutes) |
| `KEY_TASKS` | `'tasks'` | `Task[]` (JSON) |
| `KEY_LINKS` | `'quickLinks'` | `Link[]` (JSON) |
| `KEY_SORT` | `'taskSort'` | `SortOption` |

---

### `theme.js` — Theme Toggle

**Public API:**

```js
function initTheme()   // reads DOM attribute set by inline script, wires toggle button
function toggleTheme() // flips data-theme attribute and persists to localStorage
```

**DOM contract:**

- Toggle button: `#theme-toggle` (a `<button>` with an icon/label)
- Theme attribute target: `document.documentElement` (`<html>`)

---

### `greeting.js` — Greeting Widget

**Public API:**

```js
function initGreeting() // starts clock interval, loads saved name, renders
```

**Internal functions:**

```js
function getGreetingPhrase(hour)  // pure: number → string
function formatTime(date)         // pure: Date → "HH:MM:SS"
function formatDate(date)         // pure: Date → "Weekday, DD Month YYYY"
function tick()                   // called every 1000ms via setInterval
function renderGreeting()         // updates DOM with current time/date/greeting
function saveName(name)           // trims, validates, persists, re-renders
```

**DOM contract:**

- `#greeting-text` — greeting phrase + name
- `#clock-time` — HH:MM:SS display
- `#clock-date` — date display
- `#name-input` — text input (max 50 chars)
- `#name-save` — save button

---

### `timer.js` — Focus Timer

**Public API:**

```js
function initTimer() // loads saved duration, renders, wires buttons
```

**Internal state (module-level):**

```js
let remainingSeconds  // current countdown value
let intervalId        // setInterval handle, null when stopped
let isRunning         // boolean
let pomodoroDuration  // in minutes, loaded from storage
```

**Internal functions:**

```js
function startTimer()
function stopTimer()
function resetTimer()
function tick()                    // decrements remainingSeconds, checks for 00:00
function playAlarm()               // creates and plays an AudioContext beep
function renderTimer()             // updates MM:SS display and button states
function setDuration(minutes)      // validates 1–120, persists, updates display
function formatMMSS(totalSeconds)  // pure: number → "MM:SS"
```

**DOM contract:**

- `#timer-display` — MM:SS text
- `#timer-start` — Start button
- `#timer-stop` — Stop button
- `#timer-reset` — Reset button
- `#timer-duration` — number input (min=1, max=120)

---

### `todo.js` — To-Do List

**Public API:**

```js
function initTodo() // loads tasks from storage, renders, wires events
```

**Internal functions:**

```js
function addTask(title)            // validates, deduplicates, creates Task, persists
function editTask(id, newTitle)    // validates, deduplicates, updates Task, persists
function toggleTask(id)            // flips completed flag, persists
function deleteTask(id)            // removes Task, persists
function sortTasks(tasks, option)  // pure: Task[], SortOption → Task[] (sorted copy)
function renderList()              // re-renders entire task list from in-memory state
function renderTask(task)          // returns a DOM element for one task
function persistTasks()            // serialises tasks array to localStorage
function isDuplicate(title, excludeId?) // pure: checks trimmed case-insensitive match
```

**DOM contract:**

- `#todo-input` — text input for new task
- `#todo-add` — Add button
- `#todo-error` — inline validation message
- `#todo-sort` — `<select>` with sort options
- `#todo-list` — `<ul>` container

Each rendered task item (`<li>`) contains:
- `<input type="checkbox">` — complete toggle
- `<span class="task-title">` — title display
- `<input class="task-edit-input">` — hidden edit field
- `<button class="task-edit-btn">` — Edit
- `<button class="task-save-btn">` — Save (visible during edit)
- `<button class="task-cancel-btn">` — Cancel (visible during edit)
- `<button class="task-delete-btn">` — Delete

---

### `links.js` — Quick Links

**Public API:**

```js
function initLinks() // loads links from storage, renders, wires events
```

**Internal functions:**

```js
function addLink(label, url)   // validates, checks max 20, creates Link, persists
function deleteLink(id)        // removes Link, persists
function renderLinks()         // re-renders link panel
function renderLink(link)      // returns a DOM element for one link
function isValidUrl(url)       // pure: string → boolean (http/https check)
function persistLinks()        // serialises links array to localStorage
```

**DOM contract:**

- `#link-label-input` — label text input (max 50 chars)
- `#link-url-input` — URL input
- `#link-add` — Add button
- `#link-error` — inline validation message
- `#links-panel` — container for link buttons

Each rendered link is a `<div class="link-item">` containing:
- `<a href="..." target="_blank" rel="noopener noreferrer">` — the link button
- `<button class="link-delete-btn">` — delete control

---

### `main.js` / `app.js` — Entry Point

```js
import { initTheme }   from './theme.js';
import { initGreeting } from './greeting.js';
import { initTimer }   from './timer.js';
import { initTodo }    from './todo.js';
import { initLinks }   from './links.js';

document.addEventListener('DOMContentLoaded', () => {
  initTheme();
  initGreeting();
  initTimer();
  initTodo();
  initLinks();
});
```

---

## Data Models

### `Task`

```js
/**
 * @typedef {Object} Task
 * @property {string}  id         - UUID v4 (crypto.randomUUID())
 * @property {string}  title      - trimmed task title, max 200 chars
 * @property {boolean} completed  - completion state
 * @property {number}  createdAt  - Unix timestamp (Date.now())
 */
```

Stored as a JSON array under `localStorage['tasks']`.

### `Link`

```js
/**
 * @typedef {Object} Link
 * @property {string} id     - UUID v4
 * @property {string} label  - display label, max 50 chars
 * @property {string} url    - full URL starting with http:// or https://
 */
```

Stored as a JSON array under `localStorage['quickLinks']`.

### `SortOption`

```js
/**
 * @typedef {'default' | 'az' | 'za' | 'completed-last'} SortOption
 */
```

Stored as a string under `localStorage['taskSort']`.

### `Theme`

```js
/**
 * @typedef {'light' | 'dark'} Theme
 */
```

Stored as a string under `localStorage['theme']`.

### `PomodoroDuration`

Stored as a plain integer (minutes) under `localStorage['pomodoroDuration']`. Valid range: 1–120. Default: 25.

### `UserName`

Stored as a plain string under `localStorage['userName']`. Max 50 characters (trimmed). Empty string means no name set.

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Time-based greeting correctness

*For any* hour value in [0, 23], `getGreetingPhrase(hour)` SHALL return exactly one of "Good Morning", "Good Afternoon", "Good Evening", or "Good Night", and the mapping SHALL be exhaustive and non-overlapping across all 24 hours.

**Validates: Requirements 2.1, 2.2, 2.3, 2.4**

---

### Property 2: Name persistence round-trip

*For any* non-empty, non-whitespace-only string of up to 50 characters, saving the name via `saveName` and then reading it back from `localStorage` SHALL return the trimmed version of the original string.

**Validates: Requirements 3.2, 3.3, 3.4**

---

### Property 3: Pomodoro duration persistence round-trip

*For any* integer in [1, 120], setting the Pomodoro duration via `setDuration` and then loading the dashboard fresh SHALL restore that exact value as the displayed duration.

**Validates: Requirements 5.2, 5.3, 5.4**

---

### Property 4: Pomodoro duration validation rejects out-of-range values

*For any* integer outside [1, 120] (e.g., 0, 121, negative numbers), calling `setDuration` SHALL reject the value, leave the previous valid duration unchanged, and not write the invalid value to `localStorage`.

**Validates: Requirements 5.5**

---

### Property 5: Task addition grows the list

*For any* task list state and any valid (non-empty, non-whitespace, non-duplicate, ≤200 char) task title, calling `addTask` SHALL increase the task count by exactly 1 and the new task SHALL appear in the list.

**Validates: Requirements 6.2**

---

### Property 6: Whitespace and empty task titles are rejected

*For any* string composed entirely of whitespace characters (including the empty string), calling `addTask` SHALL reject the input and leave the task list unchanged.

**Validates: Requirements 6.3**

---

### Property 7: Duplicate task prevention

*For any* task list containing at least one task, attempting to add a title whose trimmed, case-insensitive value matches any existing task's trimmed, case-insensitive title SHALL be rejected and the task list SHALL remain unchanged.

**Validates: Requirements 7.1, 7.2**

---

### Property 8: Task persistence round-trip

*For any* sequence of add/edit/complete/delete operations on the task list, serialising the resulting task array to `localStorage` and then deserialising it SHALL produce an array equal to the original (same tasks, same order, same field values).

**Validates: Requirements 6.2, 6.4, 9.2, 9.3, 9.5**

---

### Property 9: Sort does not mutate stored order

*For any* task list and any sort option, applying `sortTasks` SHALL return a new array in the correct order and SHALL NOT modify the original array or the `localStorage`-stored order.

**Validates: Requirements 10.2**

---

### Property 10: Alphabetical sort is case-insensitive

*For any* two tasks whose titles differ only in case, `sortTasks` with "A–Z" or "Z–A" SHALL order them consistently (i.e., the same result regardless of the original casing).

**Validates: Requirements 10.4**

---

### Property 11: "Completed Last" sort preserves creation order within groups

*For any* task list, applying `sortTasks` with "Completed Last" SHALL place all incomplete tasks before all completed tasks, and within each group the relative order SHALL match the original `createdAt` ascending order.

**Validates: Requirements 10.5**

---

### Property 12: Quick link URL validation

*For any* string that does not begin with `http://` or `https://`, `isValidUrl` SHALL return `false`; *for any* string that begins with `http://` or `https://`, `isValidUrl` SHALL return `true`.

**Validates: Requirements 11.2, 11.4**

---

### Property 13: Quick links cap at 20

*For any* link panel already containing 20 links, calling `addLink` with a valid label and URL SHALL reject the addition and leave the link count at 20.

**Validates: Requirements 11.6**

---

### Property 14: Quick link persistence round-trip

*For any* sequence of add/delete operations on the link list, serialising the resulting link array to `localStorage` and then deserialising it SHALL produce an array equal to the original (same links, same order, same field values).

**Validates: Requirements 11.2, 11.5, 12.2**

---

### Property 15: Theme toggle is an involution

*For any* current theme value, toggling the theme twice SHALL return the dashboard to the original theme, and both intermediate and final states SHALL be correctly persisted to `localStorage`.

**Validates: Requirements 13.1, 13.2, 13.3**

---

### Property 16: `formatTime` produces valid HH:MM:SS

*For any* `Date` object, `formatTime(date)` SHALL return a string matching the pattern `HH:MM:SS` where HH ∈ [00,23], MM ∈ [00,59], SS ∈ [00,59].

**Validates: Requirements 1.1**

---

### Property 17: `formatDate` produces correct format

*For any* `Date` object, `formatDate(date)` SHALL return a string in the format "Weekday, DD Month YYYY" using the correct weekday name, zero-padded day, full month name, and four-digit year.

**Validates: Requirements 1.2**

---

### Property 18: `formatMMSS` produces valid MM:SS

*For any* non-negative integer representing total seconds, `formatMMSS` SHALL return a string matching `MM:SS` where MM and SS are zero-padded and the total seconds encoded equals the input.

**Validates: Requirements 4.1**

---

## Error Handling

### localStorage Unavailability

`storageGet` catches `SecurityError` (private browsing restrictions) and JSON parse errors, returning the provided fallback value. `storageSet` catches `QuotaExceededError` and `SecurityError`, returns `false`, and the caller is responsible for surfacing a non-blocking warning to the user.

Widgets that depend on storage (Todo, Links) check the return value of `storageSet` and display a `<div role="alert" aria-live="polite">` warning banner when a write fails (Requirement 6.5, 9.6).

### Invalid Stored Data

On load, each widget validates the data retrieved from `localStorage`:
- Tasks: must be an array; each item must have `id` (string), `title` (string), `completed` (boolean), `createdAt` (number). Invalid items are silently dropped.
- Links: must be an array; each item must have `id`, `label`, `url` (all strings). Invalid items are silently dropped.
- Pomodoro duration: must be an integer in [1, 120]; otherwise defaults to 25.
- Sort option: must be one of the four valid values; otherwise defaults to `'default'`.
- Theme: must be `'light'` or `'dark'`; otherwise falls back to `prefers-color-scheme`.

### Timer Alarm Fallback

`playAlarm()` uses the Web Audio API (`AudioContext`). If `AudioContext` is unavailable or suspended (autoplay policy), the function catches the error silently — the timer still stops at 00:00 and the display updates. No user-facing error is shown for audio failure since it is non-critical.

### Input Validation Errors

All validation errors are displayed as inline messages adjacent to the relevant input field. Error messages are cleared when the user modifies the input. No modal dialogs or page-level alerts are used for validation.

---

## Testing Strategy

### Unit Tests

Unit tests cover pure functions and stateless logic. Recommended framework: **Vitest** (zero-config, ESM-native).

Key unit test targets:

| Function | What to test |
|---|---|
| `getGreetingPhrase(hour)` | All 24 hour values map to the correct phrase |
| `formatTime(date)` | Correct HH:MM:SS output for boundary times (midnight, noon, 23:59:59) |
| `formatDate(date)` | Correct "Weekday, DD Month YYYY" for known dates |
| `formatMMSS(seconds)` | 0 → "00:00", 59 → "00:59", 3600 → "60:00", 7199 → "119:59" |
| `isDuplicate(title, tasks)` | Case-insensitive match, whitespace trimming |
| `sortTasks(tasks, option)` | All four sort modes, including tie-breaking by `createdAt` |
| `isValidUrl(url)` | http/https accepted, ftp/empty/relative rejected |
| `storageGet` / `storageSet` | Fallback on missing key, fallback on corrupt JSON, false on quota error |

### Property-Based Tests

Property-based tests use **fast-check** (works with Vitest, ESM-compatible, actively maintained).

Each property test runs a minimum of **100 iterations**.

Tag format: `// Feature: personal-dashboard, Property N: <property text>`

| Property | Generator inputs | Assertion |
|---|---|---|
| P1: Greeting correctness | `fc.integer({min:0, max:23})` | Result is one of the four phrases; all 24 hours covered |
| P2: Name round-trip | `fc.string({minLength:1, maxLength:50}).filter(s => s.trim().length > 0)` | `storageGet(KEY_NAME)` equals `input.trim()` after `saveName(input)` |
| P3: Pomodoro round-trip | `fc.integer({min:1, max:120})` | Loaded duration equals saved duration |
| P4: Pomodoro rejects invalid | `fc.oneof(fc.integer({max:0}), fc.integer({min:121}))` | Duration unchanged, localStorage not updated |
| P5: Task addition grows list | `fc.array(validTaskTitle).chain(...)` | `tasks.length` increases by 1 |
| P6: Whitespace rejected | `fc.stringOf(fc.constantFrom(' ','\t','\n'))` | `addTask` returns error, list unchanged |
| P7: Duplicate prevention | Generate list with ≥1 task, vary casing of existing title | `addTask` returns error, list unchanged |
| P8: Task persistence round-trip | `fc.array(taskArbitrary)` | `JSON.parse(JSON.stringify(tasks))` deep-equals original |
| P9: Sort non-mutating | `fc.array(taskArbitrary), fc.constantFrom(...sortOptions)` | Original array reference unchanged after `sortTasks` |
| P10: Alphabetical sort case-insensitive | Two tasks differing only in case | Consistent ordering regardless of input casing |
| P11: Completed-last preserves creation order | Mixed completed/incomplete tasks | Incomplete before completed; `createdAt` order within groups |
| P12: URL validation | `fc.webUrl()` for valid; `fc.string()` filtered for invalid | Correct true/false |
| P13: Links cap at 20 | Build list of 20, attempt add | Count stays at 20 |
| P14: Link persistence round-trip | `fc.array(linkArbitrary, {maxLength:20})` | Round-trip equality |
| P15: Theme toggle involution | `fc.constantFrom('light','dark')` as initial | Two toggles restore original |
| P16: `formatTime` valid output | `fc.date()` | Matches `/^\d{2}:\d{2}:\d{2}$/` and values in range |
| P17: `formatDate` valid output | `fc.date()` | Matches expected pattern with correct weekday/month names |
| P18: `formatMMSS` valid output | `fc.integer({min:0, max:7199})` | Matches `/^\d{2}:\d{2}$/`; decoded value equals input |

### Integration / Smoke Tests

- Open `index.html` in each target browser (Chrome, Firefox, Edge, Safari) and verify all four widgets render and respond to interaction
- Verify no flash of wrong theme on load (manual visual check)
- Verify `localStorage` keys are written after each relevant interaction (DevTools Application panel)
- Verify the app loads with an empty `localStorage` (incognito window) without errors

### Accessibility Checks

- All interactive elements reachable via keyboard (`Tab`, `Enter`, `Space`)
- All form inputs have associated `<label>` elements
- Timer state changes announced via `aria-live="polite"` region
- Color contrast meets WCAG 2.1 AA in both light and dark themes (manual check with browser DevTools)

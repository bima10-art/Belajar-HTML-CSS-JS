// js/timer.js — focus timer logic

import { storageGet, storageSet, KEY_POMODORO } from './storage.js';

// ---------------------------------------------------------------------------
// Module-level state
// ---------------------------------------------------------------------------

let remainingSeconds;   // current countdown value in seconds
let intervalId = null;  // setInterval handle, null when stopped
let isRunning = false;  // whether the timer is actively counting down
let pomodoroDuration;   // in minutes, loaded from storage

// ---------------------------------------------------------------------------
// formatMMSS — pure function
// ---------------------------------------------------------------------------

/**
 * Converts a total number of seconds into a zero-padded "MM:SS" string.
 * Examples: 0 → "00:00", 59 → "00:59", 3600 → "60:00", 7199 → "119:59"
 *
 * @param {number} totalSeconds  non-negative integer
 * @returns {string}  "MM:SS"
 */
export function formatMMSS(totalSeconds) {
  const total = Math.max(0, Math.floor(totalSeconds));
  const mm = Math.floor(total / 60);
  const ss = total % 60;
  return String(mm).padStart(2, '0') + ':' + String(ss).padStart(2, '0');
}

// ---------------------------------------------------------------------------
// setDuration — validates, persists, updates display when idle
// ---------------------------------------------------------------------------

/**
 * Sets the Pomodoro duration.
 * Validates that `minutes` is an integer in [1, 120].
 * On invalid input: shows error in #timer-error, does NOT update state or storage.
 * On valid input: persists to localStorage, updates pomodoroDuration,
 *   and if the timer is idle also updates remainingSeconds and re-renders.
 *
 * @param {number} minutes
 */
export function setDuration(minutes) {
  const errorEl = document.getElementById('timer-error');

  // Validate: must be an integer in [1, 120]
  if (!Number.isInteger(minutes) || minutes < 1 || minutes > 120) {
    if (errorEl) {
      errorEl.textContent = 'Duration must be a whole number between 1 and 120 minutes.';
    }
    return;
  }

  // Clear any previous error
  if (errorEl) {
    errorEl.textContent = '';
  }

  pomodoroDuration = minutes;
  storageSet(KEY_POMODORO, minutes);

  // Only update the countdown display when the timer is idle
  if (!isRunning) {
    remainingSeconds = pomodoroDuration * 60;
    renderTimer();
  }
}

// ---------------------------------------------------------------------------
// Timer control functions
// ---------------------------------------------------------------------------

/**
 * Starts the countdown. Does nothing if already running.
 */
function startTimer() {
  if (isRunning) return;
  isRunning = true;
  intervalId = setInterval(tick, 1000);
  renderTimer();
}

/**
 * Pauses the countdown. Clears the interval and updates the display.
 */
function stopTimer() {
  clearInterval(intervalId);
  intervalId = null;
  isRunning = false;
  renderTimer();
}

/**
 * Stops any active countdown and resets the display to the full duration.
 */
function resetTimer() {
  clearInterval(intervalId);
  intervalId = null;
  isRunning = false;
  remainingSeconds = pomodoroDuration * 60;
  renderTimer();
}

// ---------------------------------------------------------------------------
// tick — called every second by setInterval
// ---------------------------------------------------------------------------

/**
 * Decrements remainingSeconds by 1, updates the display,
 * and stops + plays alarm when the countdown reaches zero.
 */
function tick() {
  remainingSeconds -= 1;
  renderTimer();
  if (remainingSeconds <= 0) {
    stopTimer();
    playAlarm();
  }
}

// ---------------------------------------------------------------------------
// playAlarm — Web Audio API beep
// ---------------------------------------------------------------------------

/**
 * Plays a short beep using the Web Audio API.
 * Silently ignores any error (e.g., AudioContext unavailable or suspended).
 */
function playAlarm() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const oscillator = ctx.createOscillator();
    const gainNode = ctx.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(ctx.destination);

    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(880, ctx.currentTime); // A5 note

    // Fade out to avoid a click at the end
    gainNode.gain.setValueAtTime(0.3, ctx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.8);

    oscillator.start(ctx.currentTime);
    oscillator.stop(ctx.currentTime + 0.8);

    // Close the context after the beep finishes to free resources
    oscillator.onended = () => {
      ctx.close().catch(() => {});
    };
  } catch {
    // Silently ignore AudioContext unavailability or autoplay policy errors
  }
}

// ---------------------------------------------------------------------------
// renderTimer — updates DOM to reflect current state
// ---------------------------------------------------------------------------

/**
 * Updates the timer display and enables/disables controls based on running state.
 */
function renderTimer() {
  const display = document.getElementById('timer-display');
  const startBtn = document.getElementById('timer-start');
  const stopBtn = document.getElementById('timer-stop');
  const durationInput = document.getElementById('timer-duration');

  if (display) {
    display.textContent = formatMMSS(remainingSeconds);
  }

  if (isRunning) {
    // Timer is counting down: disable Start and duration input, enable Stop
    if (startBtn) startBtn.disabled = true;
    if (stopBtn) stopBtn.disabled = false;
    if (durationInput) durationInput.disabled = true;
  } else {
    // Timer is stopped/paused: enable Start and duration input, disable Stop
    if (startBtn) startBtn.disabled = false;
    if (stopBtn) stopBtn.disabled = true;
    if (durationInput) durationInput.disabled = false;
  }
}

// ---------------------------------------------------------------------------
// initTimer — public entry point
// ---------------------------------------------------------------------------

/**
 * Initialises the focus timer widget:
 *  - Loads saved duration from localStorage (defaults to 25, validates [1,120])
 *  - Sets initial state and renders
 *  - Wires all button and input event listeners
 */
export function initTimer() {
  // Load and validate stored duration
  const stored = storageGet(KEY_POMODORO, 25);
  const parsed = Number(stored);
  pomodoroDuration = (Number.isInteger(parsed) && parsed >= 1 && parsed <= 120)
    ? parsed
    : 25;

  remainingSeconds = pomodoroDuration * 60;
  isRunning = false;
  intervalId = null;

  renderTimer();

  // Sync the duration input to the loaded value
  const durationInput = document.getElementById('timer-duration');
  if (durationInput) {
    durationInput.value = pomodoroDuration;
  }

  // Wire button events
  const startBtn = document.getElementById('timer-start');
  const stopBtn = document.getElementById('timer-stop');
  const resetBtn = document.getElementById('timer-reset');

  if (startBtn) startBtn.addEventListener('click', startTimer);
  if (stopBtn) stopBtn.addEventListener('click', stopTimer);
  if (resetBtn) resetBtn.addEventListener('click', resetTimer);

  // Wire duration input — update on both 'change' and 'input' events
  if (durationInput) {
    const handleDurationChange = () => {
      setDuration(parseInt(durationInput.value, 10));
    };
    durationInput.addEventListener('change', handleDurationChange);
    durationInput.addEventListener('input', handleDurationChange);
  }
}

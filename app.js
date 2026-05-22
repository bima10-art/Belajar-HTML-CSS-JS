// Personal Dashboard - app.js
// Single-file vanilla JS implementation with all widgets

// ============================================================
// StorageService
// ============================================================
const StorageService = (() => {
  const KEYS = {
    NAME: 'pd_name',
    SESSION_DURATION: 'pd_session_duration',
    TASKS: 'pd_tasks',
    LINKS: 'pd_links',
    THEME: 'pd_theme',
  };

  function get(key, defaultValue) {
    try {
      const raw = localStorage.getItem(key);
      if (raw === null) return defaultValue;
      return JSON.parse(raw);
    } catch (e) {
      return defaultValue;
    }
  }

  function set(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (e) {
      return false;
    }
  }

  function remove(key) {
    try {
      localStorage.removeItem(key);
      return true;
    } catch (e) {
      return false;
    }
  }

  function init() {
    // No-op: storage is always available via localStorage
  }

  return { get, set, remove, init, KEYS };
})();

// ============================================================
// ThemeManager
// ============================================================
const ThemeManager = (() => {
  let _current = 'light';

  function apply(theme) {
    _current = theme === 'dark' ? 'dark' : 'light';
    if (_current === 'dark') {
      document.body.classList.add('dark');
    } else {
      document.body.classList.remove('dark');
    }
    // Update toggle button icon if present
    const btn = document.getElementById('theme-toggle');
    if (btn) {
      btn.textContent = _current === 'dark' ? '☀️' : '🌙';
      btn.setAttribute('aria-label', _current === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
    }
  }

  function init() {
    const saved = StorageService.get(StorageService.KEYS.THEME, 'light');
    apply(saved);
  }

  function toggle() {
    const next = _current === 'dark' ? 'light' : 'dark';
    // Save to storage (ignore failure — retain active theme)
    StorageService.set(StorageService.KEYS.THEME, next);
    apply(next);
  }

  function current() {
    return _current;
  }

  return { init, toggle, apply, current };
})();

// ============================================================
// GreetingWidget
// ============================================================
const GreetingWidget = (() => {
  function getGreeting(hour) {
    if (hour >= 5 && hour <= 11) return 'Good Morning';
    if (hour >= 12 && hour <= 17) return 'Good Afternoon';
    if (hour >= 18 && hour <= 21) return 'Good Evening';
    return 'Good Night'; // 0-4 and 22-23
  }

  function formatDate(date) {
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const months = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December',
    ];
    const dayName = days[date.getDay()];
    const monthName = months[date.getMonth()];
    const day = date.getDate();
    const year = date.getFullYear();
    return `${dayName}, ${monthName} ${day}, ${year}`;
  }

  function composeGreeting(hour, name) {
    const phrase = getGreeting(hour);
    if (name && name.trim().length > 0) {
      return `${phrase}, ${name}`;
    }
    return phrase;
  }

  function update() {
    const now = new Date();
    const hour = now.getHours();
    const minutes = now.getMinutes().toString().padStart(2, '0');
    const timeStr = `${hour.toString().padStart(2, '0')}:${minutes}`;
    const dateStr = formatDate(now);
    const name = StorageService.get(StorageService.KEYS.NAME, '');
    const greeting = composeGreeting(hour, name);

    const timeEl = document.getElementById('greeting-time');
    const dateEl = document.getElementById('greeting-date');
    const greetEl = document.getElementById('greeting-text');

    if (timeEl) timeEl.textContent = timeStr;
    if (dateEl) dateEl.textContent = dateStr;
    if (greetEl) greetEl.textContent = greeting;
  }

  function scheduleNextTick() {
    const now = new Date();
    const msUntilNextMinute = (60 - now.getSeconds()) * 1000 - now.getMilliseconds();
    setTimeout(() => {
      update();
      scheduleNextTick();
    }, msUntilNextMinute);
  }

  function init() {
    update();
    scheduleNextTick();
  }

  return { init, update, getGreeting, formatDate, composeGreeting };
})();

// ============================================================
// NameSettingWidget
// ============================================================
const NameSettingWidget = (() => {
  function save(name) {
    if (typeof name !== 'string') return false;
    if (name.length > 100) return false;
    if (name.trim().length === 0) {
      // Empty name — clear
      StorageService.remove(StorageService.KEYS.NAME);
      GreetingWidget.update();
      return true;
    }
    const ok = StorageService.set(StorageService.KEYS.NAME, name);
    GreetingWidget.update();
    return ok;
  }

  function clear() {
    StorageService.remove(StorageService.KEYS.NAME);
    GreetingWidget.update();
    const input = document.getElementById('name-input');
    if (input) input.value = '';
  }

  function init() {
    const saved = StorageService.get(StorageService.KEYS.NAME, '');
    const input = document.getElementById('name-input');
    if (input && saved) input.value = saved;

    const saveBtn = document.getElementById('name-save-btn');
    const clearBtn = document.getElementById('name-clear-btn');

    if (saveBtn) {
      saveBtn.addEventListener('click', () => {
        const val = input ? input.value : '';
        save(val);
      });
    }

    if (input) {
      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          save(input.value);
        }
      });
    }

    if (clearBtn) {
      clearBtn.addEventListener('click', () => {
        clear();
      });
    }
  }

  return { init, save, clear };
})();

// ============================================================
// TimerWidget
// ============================================================
const TimerWidget = (() => {
  let _duration = 25; // minutes
  let _remaining = 25 * 60; // seconds
  let _interval = null;
  let _running = false;

  function formatTime(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }

  function _updateDisplay() {
    const display = document.getElementById('timer-display');
    if (display) display.textContent = formatTime(_remaining);
  }

  function _setInputEnabled(enabled) {
    const input = document.getElementById('timer-duration-input');
    if (input) input.disabled = !enabled;
  }

  function onComplete() {
    _running = false;
    clearInterval(_interval);
    _interval = null;
    _setInputEnabled(true);

    if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
      new Notification('Focus session complete!', {
        body: 'Time to take a break.',
        icon: '',
      });
    } else {
      const audio = document.getElementById('timer-audio');
      if (audio) {
        audio.play().catch(() => {});
      }
    }
  }

  function start() {
    if (_running) return;
    _running = true;
    _setInputEnabled(false);

    // Request notification permission on first start
    if (typeof Notification !== 'undefined' && Notification.permission === 'default') {
      Notification.requestPermission().catch(() => {});
    }

    _interval = setInterval(() => {
      _remaining--;
      _updateDisplay();
      if (_remaining <= 0) {
        onComplete();
      }
    }, 1000);
  }

  function stop() {
    if (!_running) return;
    _running = false;
    clearInterval(_interval);
    _interval = null;
    _setInputEnabled(true);
  }

  function reset() {
    stop();
    _remaining = _duration * 60;
    _running = false;
    _setInputEnabled(true);
    _updateDisplay();
  }

  function setDuration(minutes) {
    const val = parseInt(minutes, 10);
    if (isNaN(val) || val < 1 || val > 120) return false;
    _duration = val;
    StorageService.set(StorageService.KEYS.SESSION_DURATION, val);
    if (!_running) {
      _remaining = val * 60;
      _updateDisplay();
    }
    return true;
  }

  function init() {
    _duration = StorageService.get(StorageService.KEYS.SESSION_DURATION, 25);
    if (typeof _duration !== 'number' || _duration < 1 || _duration > 120) {
      _duration = 25;
    }
    _remaining = _duration * 60;
    _running = false;
    _updateDisplay();

    const startBtn = document.getElementById('timer-start-btn');
    const stopBtn = document.getElementById('timer-stop-btn');
    const resetBtn = document.getElementById('timer-reset-btn');
    const durationInput = document.getElementById('timer-duration-input');

    if (startBtn) startBtn.addEventListener('click', start);
    if (stopBtn) stopBtn.addEventListener('click', stop);
    if (resetBtn) resetBtn.addEventListener('click', reset);

    if (durationInput) {
      durationInput.value = _duration;
      durationInput.addEventListener('change', () => {
        setDuration(durationInput.value);
      });
      durationInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') setDuration(durationInput.value);
      });
    }
  }

  // Expose internal state for testing
  function _getState() {
    return { duration: _duration, remaining: _remaining, running: _running };
  }

  function _setState(state) {
    if (state.duration !== undefined) _duration = state.duration;
    if (state.remaining !== undefined) _remaining = state.remaining;
    if (state.running !== undefined) _running = state.running;
    if (state.interval !== undefined) _interval = state.interval;
  }

  return { init, start, stop, reset, setDuration, onComplete, formatTime, _getState, _setState };
})();

// ============================================================
// TodoWidget
// ============================================================
const TodoWidget = (() => {
  let _tasks = [];

  function _generateId() {
    if (typeof crypto !== 'undefined' && crypto.randomUUID) {
      return crypto.randomUUID();
    }
    return Date.now().toString() + Math.random().toString(36).slice(2);
  }

  function saveToStorage() {
    const ok = StorageService.set(StorageService.KEYS.TASKS, _tasks);
    if (!ok) {
      _showError('todo-error', 'Failed to save tasks.');
    } else {
      _clearError('todo-error');
    }
    return ok;
  }

  function _showError(id, msg) {
    const el = document.getElementById(id);
    if (el) {
      el.textContent = msg;
      el.style.display = 'inline';
    }
  }

  function _clearError(id) {
    const el = document.getElementById(id);
    if (el) {
      el.textContent = '';
      el.style.display = 'none';
    }
  }

  function render() {
    const list = document.getElementById('todo-list');
    if (!list) return;
    list.innerHTML = '';
    _tasks.forEach((task) => {
      const li = document.createElement('li');
      li.dataset.id = task.id;
      li.className = 'todo-item';

      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.checked = task.completed;
      checkbox.setAttribute('aria-label', `Mark "${task.description}" as ${task.completed ? 'incomplete' : 'complete'}`);
      checkbox.addEventListener('change', () => toggleTask(task.id));

      const span = document.createElement('span');
      span.className = 'todo-description' + (task.completed ? ' completed' : '');
      span.textContent = task.description;

      const editBtn = document.createElement('button');
      editBtn.className = 'todo-edit-btn';
      editBtn.textContent = 'Edit';
      editBtn.setAttribute('aria-label', `Edit task: ${task.description}`);
      editBtn.addEventListener('click', () => beginEdit(task.id));

      const delBtn = document.createElement('button');
      delBtn.className = 'todo-delete-btn';
      delBtn.textContent = 'Delete';
      delBtn.setAttribute('aria-label', `Delete task: ${task.description}`);
      delBtn.addEventListener('click', () => deleteTask(task.id));

      li.appendChild(checkbox);
      li.appendChild(span);
      li.appendChild(editBtn);
      li.appendChild(delBtn);
      list.appendChild(li);
    });
  }

  function addTask(description) {
    if (typeof description !== 'string') return false;
    if (description.trim().length === 0) return false;
    if (description.length > 500) return false;
    const task = {
      id: _generateId(),
      description: description,
      completed: false,
      createdAt: Date.now(),
    };
    _tasks.push(task);
    saveToStorage();
    render();
    return true;
  }

  function deleteTask(id) {
    _tasks = _tasks.filter((t) => t.id !== id);
    saveToStorage();
    render();
  }

  function toggleTask(id) {
    const task = _tasks.find((t) => t.id === id);
    if (!task) return;
    task.completed = !task.completed;
    saveToStorage();
    render();
  }

  function beginEdit(id) {
    const task = _tasks.find((t) => t.id === id);
    if (!task) return;
    const list = document.getElementById('todo-list');
    if (!list) return;
    const li = list.querySelector(`[data-id="${id}"]`);
    if (!li) return;

    li.innerHTML = '';

    const input = document.createElement('input');
    input.type = 'text';
    input.className = 'todo-edit-input';
    input.value = task.description;
    input.setAttribute('aria-label', 'Edit task description');

    const confirmBtn = document.createElement('button');
    confirmBtn.className = 'todo-confirm-btn';
    confirmBtn.textContent = 'Confirm';

    const cancelBtn = document.createElement('button');
    cancelBtn.className = 'todo-cancel-btn';
    cancelBtn.textContent = 'Cancel';

    const doConfirm = () => confirmEdit(id, input.value);
    const doCancel = () => cancelEdit(id);

    confirmBtn.addEventListener('click', doConfirm);
    cancelBtn.addEventListener('click', doCancel);
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') doConfirm();
      if (e.key === 'Escape') doCancel();
    });

    li.appendChild(input);
    li.appendChild(confirmBtn);
    li.appendChild(cancelBtn);
    input.focus();
  }

  function confirmEdit(id, newText) {
    if (typeof newText !== 'string' || newText.trim().length === 0) {
      cancelEdit(id);
      return;
    }
    if (newText.length > 500) {
      cancelEdit(id);
      return;
    }
    const task = _tasks.find((t) => t.id === id);
    if (!task) return;
    task.description = newText;
    saveToStorage();
    render();
  }

  function cancelEdit(id) {
    render();
  }

  function init() {
    const raw = StorageService.get(StorageService.KEYS.TASKS, null);
    if (raw === null) {
      _tasks = [];
    } else if (Array.isArray(raw)) {
      _tasks = raw;
    } else {
      // Parse error or unexpected type — render empty
      _tasks = [];
    }
    render();

    const addBtn = document.getElementById('todo-add-btn');
    const addInput = document.getElementById('todo-input');

    if (addBtn) {
      addBtn.addEventListener('click', () => {
        if (addInput) {
          addTask(addInput.value);
          addInput.value = '';
        }
      });
    }

    if (addInput) {
      addInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          addTask(addInput.value);
          addInput.value = '';
        }
      });
    }
  }

  // For testing
  function _getTasks() { return _tasks; }
  function _setTasks(tasks) { _tasks = tasks; }

  return {
    init, addTask, deleteTask, toggleTask, beginEdit, confirmEdit, cancelEdit,
    render, saveToStorage, _getTasks, _setTasks,
  };
})();

// ============================================================
// LinksWidget
// ============================================================
const LinksWidget = (() => {
  let _links = [];

  function normalizeUrl(url) {
    if (typeof url !== 'string') return 'https://';
    if (/^https?:\/\//i.test(url)) return url;
    return 'https://' + url;
  }

  function validateUrl(url) {
    if (typeof url !== 'string' || url.trim().length === 0) return false;
    try {
      const normalized = normalizeUrl(url);
      const parsed = new URL(normalized);
      return parsed.hostname.length > 0 && parsed.hostname.includes('.');
    } catch (e) {
      return false;
    }
  }

  function _generateId() {
    if (typeof crypto !== 'undefined' && crypto.randomUUID) {
      return crypto.randomUUID();
    }
    return Date.now().toString() + Math.random().toString(36).slice(2);
  }

  function saveToStorage() {
    const ok = StorageService.set(StorageService.KEYS.LINKS, _links);
    if (!ok) {
      _showError('links-error', 'Failed to save links.');
    } else {
      _clearError('links-error');
    }
    return ok;
  }

  function _showError(id, msg) {
    const el = document.getElementById(id);
    if (el) {
      el.textContent = msg;
      el.style.display = 'inline';
    }
  }

  function _clearError(id) {
    const el = document.getElementById(id);
    if (el) {
      el.textContent = '';
      el.style.display = 'none';
    }
  }

  function _showLimitMessage(show) {
    const el = document.getElementById('links-limit-msg');
    if (el) el.style.display = show ? 'block' : 'none';
  }

  function render() {
    const panel = document.getElementById('links-panel');
    if (!panel) return;
    panel.innerHTML = '';

    _showLimitMessage(_links.length >= 50);

    _links.forEach((link) => {
      const div = document.createElement('div');
      div.className = 'link-item';
      div.dataset.id = link.id;

      const btn = document.createElement('button');
      btn.className = 'link-btn';
      btn.textContent = link.label;
      btn.setAttribute('aria-label', `Open ${link.label}`);
      btn.addEventListener('click', () => {
        window.open(link.url, '_blank', 'noopener,noreferrer');
      });

      const delBtn = document.createElement('button');
      delBtn.className = 'link-delete-btn';
      delBtn.textContent = '×';
      delBtn.setAttribute('aria-label', `Delete link: ${link.label}`);
      delBtn.addEventListener('click', () => deleteLink(link.id));

      div.appendChild(btn);
      div.appendChild(delBtn);
      panel.appendChild(div);
    });
  }

  function addLink(label, url) {
    if (typeof label !== 'string' || label.trim().length === 0) return false;
    if (label.length > 100) return false;
    if (typeof url !== 'string' || url.trim().length === 0) return false;
    if (url.length > 2048) return false;
    if (!validateUrl(url)) return false;
    if (_links.length >= 50) return false;

    const normalizedUrl = normalizeUrl(url);
    const link = {
      id: _generateId(),
      label: label,
      url: normalizedUrl,
      createdAt: Date.now(),
    };
    _links.push(link);
    saveToStorage();
    render();
    return true;
  }

  function deleteLink(id) {
    _links = _links.filter((l) => l.id !== id);
    saveToStorage();
    render();
  }

  function init() {
    const raw = StorageService.get(StorageService.KEYS.LINKS, null);
    if (raw === null) {
      _links = [];
    } else if (Array.isArray(raw)) {
      _links = raw;
    } else {
      _links = [];
    }
    render();

    const addBtn = document.getElementById('links-add-btn');
    const labelInput = document.getElementById('links-label-input');
    const urlInput = document.getElementById('links-url-input');

    if (addBtn) {
      addBtn.addEventListener('click', () => {
        const label = labelInput ? labelInput.value : '';
        const url = urlInput ? urlInput.value : '';
        if (addLink(label, url)) {
          if (labelInput) labelInput.value = '';
          if (urlInput) urlInput.value = '';
        }
      });
    }
  }

  // For testing
  function _getLinks() { return _links; }
  function _setLinks(links) { _links = links; }

  return {
    init, addLink, deleteLink, normalizeUrl, validateUrl,
    render, saveToStorage, _getLinks, _setLinks,
  };
})();

// ============================================================
// DOMContentLoaded — Initialization sequence
// ============================================================
document.addEventListener('DOMContentLoaded', () => {
  StorageService.init();
  ThemeManager.init();       // Apply theme before any widget renders
  GreetingWidget.init();
  NameSettingWidget.init();
  TimerWidget.init();
  TodoWidget.init();
  LinksWidget.init();

  // Wire theme toggle button
  const themeToggle = document.getElementById('theme-toggle');
  if (themeToggle) {
    themeToggle.addEventListener('click', () => ThemeManager.toggle());
  }
});

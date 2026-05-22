// js/app.js — single JS entry point referenced by index.html
// Feature: personal-dashboard
// Requirements: 14.1, 14.4

import { initTheme }    from './theme.js';
import { initGreeting } from './greeting.js';
import { initTimer }    from './timer.js';
import { initTodo }     from './todo.js';
import { initLinks }    from './links.js';

document.addEventListener('DOMContentLoaded', () => {
  initTheme();
  initGreeting();
  initTimer();
  initTodo();
  initLinks();
});

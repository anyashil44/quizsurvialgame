/* ============================================================
   theme.js — Dark / Light Mode Toggle
   Saves preference to localStorage, applies smooth transitions
   ============================================================ */

(function() {
  'use strict';

  /* ---- THEME STATE ---- */
  const STORAGE_KEY = 'nexus-theme';
  let isDark = true; // Default: dark mode

  /* ---- INITIALIZE THEME ON LOAD ---- */
  function initTheme() {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'light') {
      isDark = false;
      document.body.classList.add('light-mode');
    } else {
      isDark = true;
      document.body.classList.remove('light-mode');
    }
  }

  /* ---- TOGGLE THEME ---- */
  function toggleTheme() {
    isDark = !isDark;

    if (isDark) {
      document.body.classList.remove('light-mode');
      localStorage.setItem(STORAGE_KEY, 'dark');
    } else {
      document.body.classList.add('light-mode');
      localStorage.setItem(STORAGE_KEY, 'light');
    }

    // Dispatch custom event so other modules can react
    window.dispatchEvent(new CustomEvent('nexus-theme-change', { detail: { isDark } }));
  }

  /* ---- BIND TOGGLE BUTTON ---- */
  function bindToggle() {
    const btn = document.getElementById('themeToggle');
    if (btn) {
      btn.addEventListener('click', toggleTheme);
    }
  }

  /* ---- INIT ---- */
  // Apply theme immediately (before DOM paint) to avoid flash
  const savedTheme = localStorage.getItem(STORAGE_KEY);
  if (savedTheme === 'light') {
    document.body.classList.add('light-mode');
    isDark = false;
  }

  // When DOM is ready, bind the button
  document.addEventListener('DOMContentLoaded', () => {
    initTheme();
    bindToggle();
  });

  // Expose for other modules
  window.NexusTheme = {
    isDark: () => isDark,
    toggle: toggleTheme,
  };
})();

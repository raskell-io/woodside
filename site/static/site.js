// Woodside site behaviour: the docs shell, the palette over every page, the theme button,
// copy buttons on code blocks. Built on the library's own exports.

import { init, listSource, crossfadeTheme, store, isApple } from '/packages/core/dist/woodside.js';

// The live demos run on this origin too; separate keys keep their state out of the site's shell.
export const SITE_KEYS = { sidebar: 'woodside-site.sidebar', rail: 'woodside-site.rail' };
const THEME_KEY = 'woodside.theme'; // shared on purpose: the demos follow the site's theme

const root = document.documentElement;

// --- shell and palette (docs pages) ---
if (document.querySelector('[data-ws-shell]')) {
  let entries = [];
  try {
    entries = JSON.parse(document.getElementById('site-index')?.textContent ?? '[]').filter(Boolean);
  } catch {
    /* index missing or malformed: the palette still has the page links */
  }
  window.woodside = init(document, {
    sidebar: { storageKey: SITE_KEYS.sidebar },
    rail: { storageKey: SITE_KEYS.rail },
    palette: { sources: [listSource(entries, { limit: 60 })] },
  });
}

// --- keyboard hint: ⌘K on Apple platforms, Ctrl K elsewhere ---
if (!isApple()) for (const kbd of document.querySelectorAll('[data-site-mod]')) kbd.textContent = 'Ctrl K';

// --- theme: system → light → dark ---
const THEMES = ['system', 'light', 'dark'];
const ICONS = { system: 'i-auto', light: 'i-sun', dark: 'i-moon' };
const current = () => root.getAttribute('data-theme') ?? 'system';

function paintThemeButtons() {
  const theme = current();
  for (const button of document.querySelectorAll('[data-site-theme]')) {
    const label = `Theme: ${theme}`;
    button.setAttribute('aria-label', label);
    button.setAttribute('data-tip', label);
    button.querySelector('use')?.setAttribute('href', `#${ICONS[theme]}`);
  }
}

function applyTheme(theme, doc) {
  if (theme === 'system') doc.documentElement.removeAttribute('data-theme');
  else doc.documentElement.setAttribute('data-theme', theme);
}

function setTheme(theme) {
  crossfadeTheme(() => {
    applyTheme(theme, document);
    // Same-origin demos follow along without a reload.
    for (const frame of document.querySelectorAll('iframe')) {
      try {
        if (frame.contentDocument) crossfadeTheme(() => applyTheme(theme, frame.contentDocument), frame.contentDocument.documentElement);
      } catch {
        /* cross-origin frame */
      }
    }
  });
  store.set(THEME_KEY, theme === 'system' ? null : theme);
  paintThemeButtons();
}

document.addEventListener('click', (event) => {
  if (!event.target.closest?.('[data-site-theme]')) return;
  setTheme(THEMES[(THEMES.indexOf(current()) + 1) % THEMES.length]);
});
paintThemeButtons();

// --- copy buttons on code blocks ---
for (const pre of document.querySelectorAll('.site-prose pre')) {
  const wrap = document.createElement('div');
  wrap.className = 'site-code';
  pre.replaceWith(wrap);
  wrap.append(pre);
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'ws-icon-button site-code__copy';
  button.setAttribute('aria-label', 'Copy code');
  button.innerHTML = '<svg class="ws-icon" aria-hidden="true"><use href="#i-copy"/></svg>';
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(pre.innerText.replace(/\n$/, ''));
      button.querySelector('use').setAttribute('href', '#i-check');
      button.setAttribute('aria-label', 'Copied');
      setTimeout(() => {
        button.querySelector('use').setAttribute('href', '#i-copy');
        button.setAttribute('aria-label', 'Copy code');
      }, 1400);
    } catch {
      /* clipboard unavailable */
    }
  });
  wrap.append(button);
}

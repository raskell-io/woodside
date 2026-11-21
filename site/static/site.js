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

// --- "On this page": built from the article's headings, with a marker that follows the reading ---
const toc = document.querySelector('[data-site-toc]');
const scroller = document.querySelector('.ws-page__main');
if (toc && scroller) {
  const headings = [...document.querySelectorAll('.site-doc__body :is(h2, h3)[id]')].filter((h) => !h.closest('.site-demo'));
  if (headings.length >= 2) {
    const links = new Map();
    for (const h of headings) {
      const li = document.createElement('li');
      li.className = `site-toc__item site-toc__item--${h.tagName.toLowerCase()}`;
      const a = document.createElement('a');
      a.href = `#${h.id}`;
      a.textContent = h.textContent.replace(/#\s*$/, '').trim();
      li.append(a);
      toc.append(li);
      links.set(h, a);
    }
    const marker = document.createElement('span');
    marker.className = 'site-toc__marker';
    marker.setAttribute('aria-hidden', 'true');
    toc.prepend(marker);
    toc.closest('.site-toc').hidden = false;

    let current = null;
    const update = () => {
      const top = scroller.getBoundingClientRect().top + 160;
      let active = headings[0];
      for (const h of headings) if (h.getBoundingClientRect().top <= top) active = h;
      // At the very bottom, the last heading wins even if it never reaches the top.
      if (scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 4) active = headings.at(-1);
      if (active === current) return;
      links.get(current)?.removeAttribute('aria-current');
      current = active;
      const link = links.get(active);
      link.setAttribute('aria-current', 'true');
      marker.style.transform = `translateY(${link.offsetTop}px)`;
      marker.style.height = `${link.offsetHeight}px`;
      marker.classList.add('is-visible');
    };
    let ticking = false;
    scroller.addEventListener('scroll', () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => { ticking = false; update(); });
    }, { passive: true });
    requestAnimationFrame(update);
  }
}

// --- tabs (Preview / Code) ---
for (const tabs of document.querySelectorAll('[data-site-tabs]')) {
  const list = tabs.querySelector('[role="tablist"]');
  const all = [...list.querySelectorAll('[role="tab"]')];
  const show = (tab, focus = false) => {
    for (const t of all) {
      const selected = t === tab;
      t.setAttribute('aria-selected', String(selected));
      t.tabIndex = selected ? 0 : -1;
      document.getElementById(t.getAttribute('aria-controls')).hidden = !selected;
    }
    if (focus) tab.focus();
  };
  list.addEventListener('click', (e) => {
    const tab = e.target.closest('[role="tab"]');
    if (tab) show(tab);
  });
  list.addEventListener('keydown', (e) => {
    const i = all.indexOf(document.activeElement);
    if (i === -1) return;
    const next = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (next) {
      e.preventDefault();
      show(all[(i + next + all.length) % all.length], true);
    } else if (e.key === 'Home' || e.key === 'End') {
      e.preventDefault();
      show(e.key === 'Home' ? all[0] : all.at(-1), true);
    }
  });
}

// --- copy buttons for one-line commands ---
for (const button of document.querySelectorAll('[data-site-copy]')) {
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(button.getAttribute('data-site-copy'));
      const use = button.querySelector('use');
      use?.setAttribute('href', '#i-check');
      button.classList.add('is-copied');
      setTimeout(() => {
        use?.setAttribute('href', '#i-copy');
        button.classList.remove('is-copied');
      }, 1400);
    } catch {
      /* clipboard unavailable */
    }
  });
}

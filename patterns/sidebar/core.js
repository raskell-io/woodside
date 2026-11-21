// Woodside sidebar behaviour.
// Desktop: collapse/expand. The state lives on the root element (data-sidebar="collapsed" | "expanded")
// and persists (localStorage + cookie). Narrow screens: the same toggle opens a transient overlay
// (data-sidebar-overlay="open"), which never touches the persisted desktop preference.

import { attachOnce, emit, store } from '../foundation/core.js';

const DEFAULTS = {
  storageKey: 'woodside.sidebar',
  breakpoint: 768, // keep in step with the @media queries in shell/sidebar/titlebar core.css
  root: null, // element that carries data-sidebar; defaults to <html>
};

export function attachSidebar(el, options = {}) {
  return attachOnce(el, 'sidebar', () => createSidebar(el, { ...DEFAULTS, ...options }));
}

function createSidebar(el, opts) {
  const root = opts.root ?? document.documentElement;
  const narrow = matchMedia(`(max-width: ${opts.breakpoint - 0.02}px)`);
  const toggles = () =>
    [...document.querySelectorAll('[data-ws-sidebar-toggle]')].filter((t) => {
      const target = t.getAttribute('aria-controls');
      return !target || target === el.id;
    });

  let scrim = el.parentElement?.querySelector(':scope > .ws-sidebar-scrim');
  if (!scrim) {
    scrim = document.createElement('div');
    scrim.className = 'ws-sidebar-scrim';
    scrim.setAttribute('aria-hidden', 'true');
    el.after(scrim);
  }

  if (!root.hasAttribute('data-sidebar')) {
    const saved = store.get(opts.storageKey);
    root.setAttribute('data-sidebar', saved === 'collapsed' ? 'collapsed' : 'expanded');
  }

  const isCollapsed = () => root.getAttribute('data-sidebar') === 'collapsed';
  const isOverlayOpen = () => root.getAttribute('data-sidebar-overlay') === 'open';
  const isVisible = () => (narrow.matches ? isOverlayOpen() : !isCollapsed());

  function sync() {
    const expanded = String(isVisible());
    for (const t of toggles()) {
      t.setAttribute('aria-expanded', expanded);
      if (el.id && !t.hasAttribute('aria-controls')) t.setAttribute('aria-controls', el.id);
    }
  }

  function setCollapsed(collapsed) {
    if (collapsed === isCollapsed()) return;
    const state = collapsed ? 'collapsed' : 'expanded';
    root.setAttribute('data-sidebar', state);
    store.set(opts.storageKey, state);
    sync();
    emit(el, 'sidebar-change', { state, overlay: false });
  }

  let returnFocus = null;
  function setOverlay(open) {
    if (open === isOverlayOpen()) return;
    if (open) {
      returnFocus = document.activeElement;
      root.setAttribute('data-sidebar-overlay', 'open');
      // Visibility flips at once when opening, so the first control can take focus now.
      el.querySelector('a[href], button:not([disabled]), input, [tabindex]:not([tabindex="-1"])')?.focus({ preventScroll: true });
    } else {
      root.removeAttribute('data-sidebar-overlay');
      if (el.contains(document.activeElement) || document.activeElement === document.body) {
        (returnFocus?.isConnected ? returnFocus : toggles()[0])?.focus({ preventScroll: true });
      }
      returnFocus = null;
    }
    sync();
    emit(el, 'sidebar-change', { state: open ? 'open' : 'closed', overlay: true });
  }

  const api = {
    isCollapsed,
    isOverlayOpen,
    collapse: () => (narrow.matches ? setOverlay(false) : setCollapsed(true)),
    expand: () => (narrow.matches ? setOverlay(true) : setCollapsed(false)),
    toggle: () => (narrow.matches ? setOverlay(!isOverlayOpen()) : setCollapsed(!isCollapsed())),
    destroy,
  };

  const onClick = (event) => {
    const toggle = event.target.closest?.('[data-ws-sidebar-toggle]');
    if (toggle && toggles().includes(toggle)) {
      event.preventDefault();
      api.toggle();
      return;
    }
    // In the overlay, following a link closes it.
    if (narrow.matches && isOverlayOpen() && el.contains(event.target) && event.target.closest('a[href]')) {
      setOverlay(false);
    }
  };
  const onScrim = () => setOverlay(false);
  const onKeydown = (event) => {
    if (event.key === 'Escape' && narrow.matches && isOverlayOpen() && !event.defaultPrevented) {
      event.preventDefault();
      setOverlay(false);
    }
  };
  const onMedia = () => {
    if (!narrow.matches) root.removeAttribute('data-sidebar-overlay');
    sync();
  };

  document.addEventListener('click', onClick);
  document.addEventListener('keydown', onKeydown);
  scrim.addEventListener('click', onScrim);
  narrow.addEventListener('change', onMedia);
  sync();

  function destroy() {
    document.removeEventListener('click', onClick);
    document.removeEventListener('keydown', onKeydown);
    scrim.removeEventListener('click', onScrim);
    narrow.removeEventListener('change', onMedia);
  }

  return api;
}

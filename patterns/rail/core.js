// Woodside rail behaviour: pinned apps and their order (a persisted user preference), the active app,
// badges, and arrow-key movement between rail controls.
//
// Markup contract: every app is rendered as <li data-ws-app="id"> inside .ws-rail__apps; unpinned
// apps carry `hidden`. The rail's data-ws-default-pinned="a,b,c" lists the defaults. Server-rendered
// pages read the woodside_rail cookie to render the user's order on first paint; on the client the
// stored order is applied on attach.

import { attachOnce, emit, store, prefersReducedMotion } from '../foundation/core.js';

const DEFAULTS = { storageKey: 'woodside.rail' };
const ID = /^[A-Za-z0-9_-]+$/;

export function attachRail(el, options = {}) {
  return attachOnce(el, 'rail', () => createRail(el, { ...DEFAULTS, ...options }));
}

const parse = (value) => (value ? value.split(',').map((s) => s.trim()).filter((s) => ID.test(s)) : null);

function createRail(el, opts) {
  const list = el.querySelector('.ws-rail__apps');
  const items = () => [...list.querySelectorAll(':scope > [data-ws-app]')];
  const ids = () => items().map((li) => li.dataset.wsApp);
  const defaults =
    parse(el.dataset.wsDefaultPinned) ?? items().filter((li) => !li.hidden).map((li) => li.dataset.wsApp);

  const getPinned = () => items().filter((li) => !li.hidden).map((li) => li.dataset.wsApp);

  function apply(pinned) {
    const known = new Set(ids());
    const order = pinned.filter((id) => known.has(id));
    const byId = new Map(items().map((li) => [li.dataset.wsApp, li]));
    // Pinned first in the chosen order, then the rest in their current relative order.
    const rest = ids().filter((id) => !order.includes(id));
    for (const id of [...order, ...rest]) {
      const li = byId.get(id);
      li.hidden = !order.includes(id);
      list.append(li);
    }
  }

  function setPinned(pinned, { persist = true } = {}) {
    const clean = [...new Set(pinned)].filter((id) => ID.test(id));
    apply(clean);
    if (persist) store.set(opts.storageKey, clean.join(','));
    emit(el, 'rail-change', { pinned: getPinned() });
  }

  function resetPinned() {
    store.set(opts.storageKey, null);
    apply(defaults);
    emit(el, 'rail-change', { pinned: getPinned(), reset: true });
  }

  /**
   * Make an app current. Where the browser has view transitions, the indicator glides from the old
   * app to the new one (the shell names the current app ws-rail-current). Returns a promise that
   * resolves once the DOM has changed.
   */
  function setActive(id) {
    const apply = () => {
      for (const li of items()) {
        const control = li.querySelector('.ws-rail__app');
        if (li.dataset.wsApp === id) control.setAttribute('aria-current', 'page');
        else control.removeAttribute('aria-current');
      }
    };
    const current = list.querySelector('.ws-rail__app[aria-current]')?.closest('[data-ws-app]')?.dataset.wsApp;
    if (current && current !== id && document.startViewTransition && !prefersReducedMotion()) {
      return document.startViewTransition(apply).updateCallbackDone;
    }
    apply();
    return Promise.resolve();
  }

  /** Show a count on an app; 0 or null removes it. The number is also spoken (", 3 new"). */
  function setBadge(id, count, { label = 'new' } = {}) {
    const control = list.querySelector(`:scope > [data-ws-app="${CSS.escape(id)}"] .ws-rail__app`);
    if (!control) return;
    let badge = control.querySelector('.ws-rail__badge');
    if (!count) {
      badge?.remove();
      return;
    }
    if (!badge) {
      badge = document.createElement('span');
      badge.className = 'ws-rail__badge';
      control.append(badge);
    }
    const shown = count > 99 ? '99+' : String(count);
    badge.replaceChildren();
    const visible = document.createElement('span');
    visible.setAttribute('aria-hidden', 'true');
    visible.textContent = shown;
    const spoken = document.createElement('span');
    spoken.className = 'ws-sr-only';
    spoken.textContent = `, ${count} ${label}`;
    badge.append(visible, spoken);
  }

  // Arrow keys move between the rail's controls (Tab still moves through them in order too).
  const focusables = () =>
    [...el.querySelectorAll('a[href], button:not([disabled])')].filter((n) => n.offsetParent !== null);
  const onKeydown = (event) => {
    const keys = { ArrowDown: 1, ArrowUp: -1, Home: -Infinity, End: Infinity };
    if (!(event.key in keys) || event.altKey || event.metaKey || event.ctrlKey) return;
    const all = focusables();
    const index = all.indexOf(document.activeElement);
    if (index === -1) return;
    event.preventDefault();
    const step = keys[event.key];
    const next =
      step === -Infinity ? 0 : step === Infinity ? all.length - 1 : (index + step + all.length) % all.length;
    all[next].focus();
  };
  el.addEventListener('keydown', onKeydown);

  const saved = parse(store.get(opts.storageKey));
  if (saved && saved.join(',') !== getPinned().join(',')) apply(saved);

  return {
    getPinned,
    getApps: ids,
    getDefaults: () => [...defaults],
    setPinned,
    resetPinned,
    setActive,
    setBadge,
    destroy: () => el.removeEventListener('keydown', onKeydown),
  };
}

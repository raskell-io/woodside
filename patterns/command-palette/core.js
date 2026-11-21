// Woodside command palette behaviour.
//
// A <dialog class="ws-palette" data-ws-palette> holding a combobox input and a listbox. The options
// in the listbox (role="option") are the single source of truth for selection, whoever rendered them:
//   - local mode: registered sources return items, the palette renders them;
//   - server mode (data-ws-palette-source="server"): the palette emits woodside:palette-query and the
//     server (or any code) replaces the listbox's children; the palette only handles selection.
// Any change to the listbox's children resets the selection to the first option.

import { attachOnce, emit, isModKey, uid, tokenNumber, afterMotion } from '../foundation/core.js';

const DEFAULTS = {
  hotkey: true, // Cmd/Ctrl+K opens and closes
  sources: [],
  emptyText: null, // falls back to the markup's .ws-palette__empty text
};

export function attachPalette(dialog, options = {}) {
  return attachOnce(dialog, 'palette', () => createPalette(dialog, { ...DEFAULTS, ...options }));
}

function createPalette(dialog, opts) {
  const input = dialog.querySelector('.ws-palette__input');
  const list = dialog.querySelector('.ws-palette__list');
  const empty = dialog.querySelector('.ws-palette__empty');
  const serverMode = dialog.dataset.wsPaletteSource === 'server';
  const sources = [...opts.sources];
  const items = new WeakMap(); // option element → item, for local results

  if (!list.id) list.id = uid('ws-palette-list');
  input.setAttribute('role', 'combobox');
  input.setAttribute('aria-expanded', 'true');
  input.setAttribute('aria-controls', list.id);
  input.setAttribute('aria-autocomplete', 'list');
  input.setAttribute('autocomplete', 'off');
  input.setAttribute('spellcheck', 'false');
  list.setAttribute('role', 'listbox');

  let returnFocus = null;
  let closing = false;
  let queryToken = 0;

  const options = () => [...list.querySelectorAll('[role="option"]:not([aria-disabled="true"])')];
  const selected = () => list.querySelector('[role="option"][aria-selected="true"]');
  const isOpen = () => dialog.open && !closing;

  function select(option, { scroll = true } = {}) {
    for (const o of list.querySelectorAll('[role="option"][aria-selected="true"]')) {
      if (o !== option) o.setAttribute('aria-selected', 'false');
    }
    if (!option) {
      input.removeAttribute('aria-activedescendant');
      return;
    }
    if (!option.id) option.id = uid('ws-palette-option');
    option.setAttribute('aria-selected', 'true');
    input.setAttribute('aria-activedescendant', option.id);
    if (scroll) option.scrollIntoView({ block: 'nearest' });
  }

  function move(step) {
    const all = options();
    if (!all.length) return;
    const index = all.indexOf(selected());
    if (index === -1) select(step > 0 ? all[0] : all[all.length - 1]);
    else select(all[(index + step + all.length) % all.length]);
  }

  function refreshEmpty() {
    const none = options().length === 0;
    if (empty) empty.hidden = !none || (serverMode && dialog.getAttribute('aria-busy') === 'true');
    input.setAttribute('aria-expanded', String(!none));
  }

  // A new result set (from any renderer) resets the selection to the first entry, without scrolling
  // the page; the list itself goes back to the top.
  const observer = new MutationObserver(() => {
    list.scrollTop = 0;
    for (const o of options()) if (!o.hasAttribute('aria-selected')) o.setAttribute('aria-selected', 'false');
    select(options()[0] ?? null, { scroll: false });
    refreshEmpty();
  });
  observer.observe(list, { childList: true, subtree: true });

  function render(results) {
    // Keep each group together, groups in order of first appearance, items in result order.
    const groups = new Map();
    for (const item of results) {
      const key = item.group ?? '';
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(item);
    }
    const nodes = [];
    let group = null;
    for (const item of [...groups.values()].flat()) {
      if (item.group && item.group !== group) {
        group = item.group;
        const heading = document.createElement('li');
        heading.className = 'ws-palette__group';
        heading.setAttribute('role', 'presentation');
        heading.textContent = group;
        nodes.push(heading);
      }
      const li = document.createElement('li');
      li.className = 'ws-palette__option';
      li.setAttribute('role', 'option');
      li.setAttribute('aria-selected', 'false');
      li.id = uid('ws-palette-option');
      if (item.id) li.dataset.value = item.id;
      if (item.href) li.dataset.href = item.href;
      if (item.icon instanceof Node) li.append(item.icon.cloneNode(true));
      const label = document.createElement('span');
      label.className = 'ws-palette__label';
      label.textContent = item.label;
      li.append(label);
      if (item.hint) {
        const hint = document.createElement('span');
        hint.className = 'ws-palette__hint';
        hint.textContent = item.hint;
        li.append(hint);
      }
      items.set(li, item);
      nodes.push(li);
    }
    list.replaceChildren(...nodes);
  }

  async function query(text) {
    const token = ++queryToken;
    const proceed = emit(dialog, 'palette-query', { query: text }, { cancelable: true });
    if (serverMode || !proceed) return;
    const batches = await Promise.all(
      sources.map((s) => Promise.resolve().then(() => s.search(text)).catch(() => [])),
    );
    if (token !== queryToken) return; // a newer query won
    render(batches.flat());
  }

  function activate(option) {
    if (!option) return;
    const item = items.get(option);
    const value = option.dataset.value ?? item?.id ?? option.textContent.trim();
    const proceed = emit(dialog, 'palette-select', { value, item, option }, { cancelable: true });
    if (!proceed) return;
    const keepOpen = option.hasAttribute('data-ws-keep-open');
    if (!keepOpen) close({ restoreFocus: !item?.href && !option.dataset.href && !option.querySelector('a[href]') });
    if (item?.run) item.run(item);
    else if (option.querySelector('a[href]')) option.querySelector('a[href]').click();
    else if (option.dataset.href) location.assign(option.dataset.href);
  }

  function open() {
    if (isOpen()) return;
    if (closing) finishClose();
    returnFocus = document.activeElement;
    dialog.showModal();
    input.value = '';
    input.focus();
    emit(dialog, 'palette-open');
    query('');
  }

  function finishClose() {
    closing = false;
    dialog.removeAttribute('data-closing');
    if (dialog.open) dialog.close();
  }

  async function close({ restoreFocus = true } = {}) {
    if (!isOpen()) return;
    closing = true;
    dialog.setAttribute('data-closing', '');
    emit(dialog, 'palette-close');
    const target = returnFocus;
    returnFocus = null;
    await afterMotion(dialog, (tokenNumber('motion-duration-fast') || 160) + 60);
    if (!closing) return; // reopened meanwhile
    finishClose();
    if (restoreFocus && target?.isConnected) target.focus({ preventScroll: true });
  }

  const toggle = () => (isOpen() ? close() : open());

  // --- events ---
  const onInput = () => query(input.value);
  const onKeydown = (event) => {
    if (event.isComposing) return;
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      move(1);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      move(-1);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      activate(selected());
    }
  };
  // Hover selects without scrolling. mousemove (not mouseover) so a list scrolling under a resting
  // pointer does not steal the keyboard's selection.
  const onPointerMove = (event) => {
    const option = event.target.closest('[role="option"]');
    if (option && option !== selected() && list.contains(option) && option.getAttribute('aria-disabled') !== 'true') {
      select(option, { scroll: false });
    }
  };
  const onListClick = (event) => {
    const option = event.target.closest('[role="option"]');
    if (!option || option.getAttribute('aria-disabled') === 'true') return;
    if (event.target.closest('a[href]')) {
      // Let the link navigate; just close.
      if (emit(dialog, 'palette-select', { value: option.dataset.value, option }, { cancelable: true })) {
        close({ restoreFocus: false });
      } else event.preventDefault();
      return;
    }
    activate(option);
  };
  const onClose = () => {
    // Closed natively (e.g. a second Escape the browser would not let us cancel).
    closing = false;
    dialog.removeAttribute('data-closing');
  };
  const onCancel = (event) => {
    event.preventDefault(); // animate out instead of closing at once
    close();
  };
  const onDialogClick = (event) => {
    if (event.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    const inside = event.clientX >= r.left && event.clientX <= r.right && event.clientY >= r.top && event.clientY <= r.bottom;
    if (!inside) close();
  };
  const onDocKeydown = (event) => {
    if (opts.hotkey && isModKey(event) && !event.altKey && !event.shiftKey && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      toggle();
    }
  };
  const onDocClick = (event) => {
    const opener = event.target.closest?.('[data-ws-palette-open]');
    if (!opener) return;
    const target = opener.getAttribute('aria-controls');
    if (target && target !== dialog.id) return;
    event.preventDefault();
    open();
  };

  input.addEventListener('input', onInput);
  input.addEventListener('keydown', onKeydown);
  list.addEventListener('mousemove', onPointerMove);
  list.addEventListener('click', onListClick);
  dialog.addEventListener('cancel', onCancel);
  dialog.addEventListener('close', onClose);
  dialog.addEventListener('click', onDialogClick);
  document.addEventListener('keydown', onDocKeydown);
  document.addEventListener('click', onDocClick);
  refreshEmpty();

  return {
    open,
    close,
    toggle,
    isOpen,
    query,
    move,
    addSource(source) {
      sources.push(source);
      if (isOpen()) query(input.value);
      return () => sources.splice(sources.indexOf(source), 1);
    },
    destroy() {
      observer.disconnect();
      input.removeEventListener('input', onInput);
      input.removeEventListener('keydown', onKeydown);
      list.removeEventListener('mousemove', onPointerMove);
      list.removeEventListener('click', onListClick);
      dialog.removeEventListener('cancel', onCancel);
      dialog.removeEventListener('close', onClose);
      dialog.removeEventListener('click', onDialogClick);
      document.removeEventListener('keydown', onDocKeydown);
      document.removeEventListener('click', onDocClick);
    },
  };
}

// --- sources ---

/** Case-insensitive match: every word of the query appears in the text. Returns a score or -1. */
export function matchScore(query, text) {
  const q = query.trim().toLowerCase();
  if (!q) return 0;
  const t = text.toLowerCase();
  let score = 0;
  for (const word of q.split(/\s+/)) {
    const at = t.indexOf(word);
    if (at === -1) return -1;
    score += at === 0 ? 3 : /\W/.test(t[at - 1]) ? 2 : 1;
  }
  return score;
}

/** A source over a fixed list of items ({ id, label, hint, group, href, run, keywords, icon }). */
export function listSource(list, { limit = 50 } = {}) {
  return {
    search(query) {
      if (!query.trim()) return list.slice(0, limit);
      return list
        .map((item, i) => ({ item, i, score: matchScore(query, `${item.label} ${item.keywords ?? ''}`) }))
        .filter((r) => r.score >= 0)
        .sort((a, b) => b.score - a.score || a.i - b.i)
        .slice(0, limit)
        .map((r) => r.item);
    },
  };
}

/**
 * A source over links already on the page: rail apps, sidebar links, and anything marked
 * data-ws-palette-entry. The label comes from data-palette-label, data-tip, aria-label or text.
 */
export function linkSource({ root = document, selector, group } = {}) {
  const sel = selector ?? '.ws-rail__app[href], .ws-sidebar__link[href], a[data-ws-palette-entry]';
  return {
    search(query) {
      const seen = new Set();
      const entries = [];
      for (const a of root.querySelectorAll(sel)) {
        if (a.closest('[hidden]')) continue;
        const label = (a.dataset.paletteLabel ?? a.dataset.tip ?? a.getAttribute('aria-label') ?? a.textContent).trim();
        const href = a.getAttribute('href');
        if (!label || seen.has(href)) continue;
        seen.add(href);
        const section = a.closest('.ws-rail') ? 'Apps' : a.closest('.ws-sidebar__section')?.querySelector('.ws-sidebar__heading')?.textContent.trim();
        entries.push({ id: href, label, href, group: group ?? section ?? 'Go to', icon: a.querySelector('.ws-icon') ?? undefined });
      }
      return listSource(entries).search(query);
    },
  };
}

// Woodside foundation: small helpers shared by every pattern. Dependency-free ES module.

/** Dispatch a woodside:* CustomEvent. Returns false when a listener called preventDefault(). */
export function emit(target, name, detail = {}, { cancelable = false } = {}) {
  return target.dispatchEvent(
    new CustomEvent(`woodside:${name}`, { bubbles: true, cancelable, detail }),
  );
}

let counter = 0;
/** A document-unique id, for ARIA references. */
export const uid = (prefix = 'ws') => `${prefix}-${(++counter).toString(36)}`;

export const prefersReducedMotion = () =>
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Cmd on Apple platforms, Ctrl elsewhere. Either is accepted so shortcuts work on any keyboard. */
export const isModKey = (event) => event.metaKey || event.ctrlKey;

export const isApple = () =>
  typeof navigator !== 'undefined' && /Mac|iPhone|iPad|iPod/.test(navigator.platform || navigator.userAgent);

/** True when the element takes text input, so global single-key shortcuts must stay quiet. */
export function isTypingTarget(el) {
  if (!el || !(el instanceof Element)) return false;
  if (el.isContentEditable) return true;
  if (el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement) return true;
  if (el instanceof HTMLInputElement) {
    return !['button', 'checkbox', 'radio', 'range', 'reset', 'submit', 'color', 'file', 'image'].includes(el.type);
  }
  return false;
}

/** Read a design token's resolved value (e.g. 'motion-duration-slow' → 420) as a number of ms or px. */
export function tokenNumber(name, el = document.documentElement) {
  const raw = getComputedStyle(el).getPropertyValue(`--ws-${name}`).trim();
  const n = parseFloat(raw);
  if (Number.isNaN(n)) return 0;
  return raw.endsWith('s') && !raw.endsWith('ms') ? n * 1000 : n;
}

/** Resolve after the element's animation or transition ends, or after `timeout` ms, whichever is first. */
export function afterMotion(el, timeout) {
  return new Promise((resolve) => {
    let done = false;
    const finish = (event) => {
      if (done || (event && event.target !== el)) return;
      done = true;
      el.removeEventListener('animationend', finish);
      el.removeEventListener('transitionend', finish);
      resolve();
    };
    el.addEventListener('animationend', finish);
    el.addEventListener('transitionend', finish);
    setTimeout(() => finish(), prefersReducedMotion() ? 0 : timeout);
  });
}

/** Run a callback after the next paint (two frames), e.g. to switch transitions on after first render. */
export const afterPaint = (fn) => requestAnimationFrame(() => requestAnimationFrame(fn));

/** Persistence: localStorage plus a cookie, so server-rendered pages can match on first paint. */
export const store = {
  get(key) {
    try {
      const value = localStorage.getItem(key);
      if (value !== null) return value;
    } catch {
      /* storage may be unavailable (private mode, sandboxed frames) */
    }
    const cookie = document.cookie.split('; ').find((c) => c.startsWith(`${cookieName(key)}=`));
    return cookie ? decodeURIComponent(cookie.slice(cookie.indexOf('=') + 1)) : null;
  },
  set(key, value, { cookie = true } = {}) {
    try {
      if (value === null) localStorage.removeItem(key);
      else localStorage.setItem(key, value);
    } catch {
      /* ignore */
    }
    if (cookie) {
      const name = cookieName(key);
      document.cookie =
        value === null
          ? `${name}=; path=/; max-age=0; samesite=lax`
          : `${name}=${encodeURIComponent(value)}; path=/; max-age=31536000; samesite=lax`;
    }
  },
};

/** Storage keys use dots (woodside.sidebar); cookie names use underscores (woodside_sidebar). */
export const cookieName = (key) => key.replace(/[^A-Za-z0-9_-]/g, '_');

/**
 * Cascade the children of a container: sets --ws-stagger on each (step ms apart, capped)
 * so .ws-rise-in / .ws-pop-in children arrive one after another.
 */
export function stagger(container, { step, max, selector = ':scope > *' } = {}) {
  const s = step ?? (tokenNumber('motion-duration-stagger-step') || 30);
  const m = max ?? (tokenNumber('motion-duration-stagger-max') || 190);
  container.querySelectorAll(selector).forEach((el, i) => {
    el.style.setProperty('--ws-stagger', `${Math.min(i * s, m)}ms`);
  });
}

/** Apply a theme change with a colour crossfade instead of a flash. */
export function crossfadeTheme(apply, root = document.documentElement) {
  if (prefersReducedMotion()) {
    apply();
    return;
  }
  root.classList.add('ws-theme-fading');
  apply();
  setTimeout(() => root.classList.remove('ws-theme-fading'), tokenNumber('motion-duration-theme') || 360);
}

/** Small registry so attach functions are idempotent: attaching twice returns the first controller. */
export function attachOnce(el, key, create) {
  const registry = (el.__woodside ??= {});
  if (!registry[key]) {
    const controller = create();
    const destroy = controller.destroy;
    controller.destroy = () => {
      destroy?.();
      delete registry[key];
    };
    registry[key] = controller;
  }
  return registry[key];
}

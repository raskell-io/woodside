// Woodside composer behaviour.
// Enter sends, Shift+Enter inserts a line, Enter during IME composition does nothing. Sending is
// blocked while the send button is disabled: it is disabled while the field is empty and while the
// form is busy (aria-busy="true", set by the app while a reply is pending).

import { attachOnce, emit, prefersReducedMotion, tokenNumber } from '../foundation/core.js';

export function attachComposer(form, options = {}) {
  return attachOnce(form, 'composer', () => createComposer(form, options));
}

function createComposer(form, { maxHeight } = {}) {
  const input = form.querySelector('.ws-composer__input');
  const send = form.querySelector('.ws-composer__send') ?? form.querySelector('[type="submit"]');
  const nativeSizing = typeof CSS !== 'undefined' && CSS.supports('field-sizing', 'content');
  let composing = false;

  const isBusy = () => form.getAttribute('aria-busy') === 'true';
  const isEmpty = () => input.value.trim() === '';

  function sync() {
    if (send) send.disabled = isBusy() || isEmpty();
  }

  // The field takes its new height at once (so the caret line is always in view); the form's own
  // height then glides from the old value to the new one, clipped at the top. Pinned to the bottom
  // of the page, that reads as the composer's top edge rising and settling smoothly.
  let lastHeight = form.getBoundingClientRect().height;
  let animation = null;
  function glide() {
    const running = animation?.playState === 'running';
    const from = running ? form.getBoundingClientRect().height : lastHeight;
    animation?.cancel();
    const to = form.getBoundingClientRect().height;
    lastHeight = to;
    if (Math.abs(from - to) < 1 || prefersReducedMotion()) return;
    form.style.overflow = 'clip';
    const easing = getComputedStyle(form).getPropertyValue('--ws-motion-ease-out').trim() || 'ease-out';
    animation = form.animate([{ height: `${from}px` }, { height: `${to}px` }], {
      duration: tokenNumber('motion-duration-fast') || 160,
      easing,
    });
    const done = () => {
      if (animation?.playState !== 'running') form.style.overflow = '';
    };
    animation.finished.then(done, done);
  }

  function resize() {
    if (!nativeSizing) {
      const max = maxHeight ?? (parseFloat(getComputedStyle(input).maxHeight) || 160);
      input.style.height = 'auto';
      input.style.height = `${Math.min(input.scrollHeight, max)}px`;
    }
    glide();
  }

  function clear() {
    input.value = '';
    resize();
    sync();
  }

  const onInput = () => {
    resize();
    sync();
  };
  const onCompositionStart = () => (composing = true);
  const onCompositionEnd = () => (composing = false);
  const onKeydown = (event) => {
    if (event.key !== 'Enter' || event.shiftKey || event.altKey) return;
    // keyCode 229: some browsers report the Enter that commits an IME candidate this way.
    if (event.isComposing || composing || event.keyCode === 229) return;
    event.preventDefault();
    if (send?.disabled) return;
    form.requestSubmit(send ?? undefined);
  };
  const onSubmit = (event) => {
    if (!send || send.disabled) {
      event.preventDefault();
      return;
    }
    const text = input.value;
    const proceed = emit(form, 'composer-send', { text, clear }, { cancelable: true });
    if (!form.hasAttribute('action') || !proceed) event.preventDefault();
    if (!proceed) return;
    if (form.hasAttribute('action')) {
      // A real form post: the page waits on the server, so say so at once.
      form.setAttribute('aria-busy', 'true');
      sync();
      return;
    }
    clear();
  };
  // Clicking the padding around the field focuses it.
  const onPointerDown = (event) => {
    if (event.target === form) {
      event.preventDefault();
      input.focus();
    }
  };
  const busyObserver = new MutationObserver(sync);
  busyObserver.observe(form, { attributes: true, attributeFilter: ['aria-busy'] });

  input.addEventListener('input', onInput);
  input.addEventListener('keydown', onKeydown);
  input.addEventListener('compositionstart', onCompositionStart);
  input.addEventListener('compositionend', onCompositionEnd);
  form.addEventListener('submit', onSubmit);
  form.addEventListener('pointerdown', onPointerDown);
  resize();
  sync();

  return {
    clear,
    focus: () => input.focus(),
    setBusy(busy) {
      if (busy) form.setAttribute('aria-busy', 'true');
      else form.removeAttribute('aria-busy');
    },
    destroy() {
      busyObserver.disconnect();
      input.removeEventListener('input', onInput);
      input.removeEventListener('keydown', onKeydown);
      input.removeEventListener('compositionstart', onCompositionStart);
      input.removeEventListener('compositionend', onCompositionEnd);
      form.removeEventListener('submit', onSubmit);
      form.removeEventListener('pointerdown', onPointerDown);
    },
  };
}

// Woodside shell behaviour: staggers the page content's children on entry (elements marked
// data-ws-stagger cascade with .ws-rise-in). The other patterns attach themselves via init().

import { attachOnce, stagger } from '../foundation/core.js';

export function attachShell(el) {
  return attachOnce(el, 'shell', () => {
    for (const container of el.querySelectorAll('[data-ws-stagger]')) stagger(container);
    return { destroy() {} };
  });
}

// Woodside core entry. Copied to dist/woodside.js by the build; pattern modules sit beside it in
// dist/patterns/<id>/core.js. Plain HTML pages use it directly:
//   <script type="module">import { init } from '…/woodside.js'; init();</script>

import { attachShell } from './patterns/shell/core.js';
import { attachSidebar } from './patterns/sidebar/core.js';
import { attachRail } from './patterns/rail/core.js';
import { attachPalette, linkSource } from './patterns/command-palette/core.js';
import { attachComposer } from './patterns/composer/core.js';

export * from './patterns/foundation/core.js';
export { attachShell } from './patterns/shell/core.js';
export { attachSidebar } from './patterns/sidebar/core.js';
export { attachRail } from './patterns/rail/core.js';
export { attachPalette, linkSource, listSource, matchScore } from './patterns/command-palette/core.js';
export { attachComposer } from './patterns/composer/core.js';

/**
 * Attach every Woodside behaviour found under `root` (by data-ws-* attributes). Safe to call again
 * after new markup arrives: elements already attached are skipped. Returns the controllers.
 */
export function init(root = document, options = {}) {
  const scope = root.querySelectorAll ? root : document;
  const all = (selector) => [...(scope.matches?.(selector) ? [scope] : []), ...scope.querySelectorAll(selector)];
  const controllers = {
    shell: all('[data-ws-shell]').map((el) => attachShell(el)),
    sidebar: all('[data-ws-sidebar]').map((el) => attachSidebar(el, options.sidebar)),
    rail: all('[data-ws-rail]').map((el) => attachRail(el, options.rail)),
    palette: all('[data-ws-palette]').map((el) =>
      attachPalette(el, {
        ...options.palette,
        sources: options.palette?.sources ?? (el.dataset.wsPaletteSource === 'server' ? [] : [linkSource()]),
      }),
    ),
    composer: all('[data-ws-composer]').map((el) => attachComposer(el, options.composer)),
  };
  return {
    ...controllers,
    destroy() {
      for (const list of Object.values(controllers)) for (const c of list) c.destroy();
    },
  };
}

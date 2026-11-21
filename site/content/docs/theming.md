+++
title = "Theming"
description = "Re-theme by editing tokens, not CSS. Light and dark follow the system unless the user picks one."
weight = 10
+++

## Tokens are the source of truth

All colour, type, size, radius and motion values live in `tokens/tokens.json`, in the [W3C Design Tokens](https://www.designtokens.org/) format. The build turns each token into a CSS custom property: `color.accent` becomes `--ws-color-accent`, `motion.duration.slow` becomes `--ws-motion-duration-slow`. Pattern CSS only ever reads these properties, so changing a token changes every pattern that uses it.

A token's dark value sits next to its light one:

```json
"accent": {
  "$type": "color",
  "$value": { "colorSpace": "oklch", "components": [0.66, 0.13, 148] },
  "$extensions": {
    "io.raskell.woodside": {
      "dark": { "colorSpace": "oklch", "components": [0.82, 0.13, 145] }
    }
  }
}
```

The full list, with previews, is on the [tokens page](/docs/tokens/).

## The palette

The default palette is **Live Oak**: sun-warmed near-neutral greys with a trace of warm hue, the coast live oak's leaf green as the accent, and a warm gold "sun" used sparingly for badges, progress and text selection. Colours are written in OKLCH, so lightness steps look even and a new hue keeps its weight.

Buttons on the accent use dark text (`accent-ink`), because white on the light green would be too faint. Links use the deeper `accent-text`.

## Contrast is checked on every build

The build composites translucent colours over their surfaces and checks the WCAG contrast of every pair that has to stay readable, in both modes: body text, muted text, text on the accent, links, badge numbers, the focus ring. If a change pushes a pair below its minimum, the build fails and says which pair, by how much, and what it is used for. The current ratios are on the [tokens page](/docs/tokens/#contrast).

## Light, dark and system

By default the page follows the operating system. Setting `data-theme="light"` or `data-theme="dark"` on `<html>` overrides it. The head script restores a saved choice before the first paint, and the foundation exports `crossfadeTheme()` so a switch fades colours over 360 ms instead of flashing:

```js
import { crossfadeTheme, store } from '/woodside/woodside.js';

function setTheme(theme) {            // 'light' | 'dark' | 'system'
  crossfadeTheme(() => {
    if (theme === 'system') document.documentElement.removeAttribute('data-theme');
    else document.documentElement.setAttribute('data-theme', theme);
  });
  store.set('woodside.theme', theme === 'system' ? null : theme);
}
```

A full theme-switch pattern arrives with milestone 3.

## Overriding without forking

Pattern styles live in cascade layers (`woodside.tokens`, `woodside.base`, `woodside.patterns`). Any CSS you write outside those layers wins over them, whatever its specificity, so small adjustments need no `!important` and no copied selectors:

```css
:root { --ws-size-sidebar: 320px; }       /* a wider sidebar */
.ws-composer { border-radius: 24px; }    /* a rounder composer */
```

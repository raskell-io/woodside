+++
title = "Title bar"
description = "A quiet 44 px bar. Its leading area is exactly as wide as the rail and sidebar and moves with them."
weight = 2
[extra]
a11y = ["Make the page title the page's <h1>.", "Icon-only actions need aria-label; the tooltip is visual only.", "The toggle's aria-expanded is kept in sync by the sidebar."]
status = "draft"
adapters = ["core"]
files = ["core.css"]
depends_on = ["shell", "sidebar"]
demo = "/patterns/shell/examples/app.html"
demo_height = 360
demo_hint = "Collapse the sidebar with the button in the title bar and watch the leading area follow the sidebar exactly."
[extra.api]
class = [
  { name = ".ws-titlebar", text = "The bar. Spans all shell columns and reuses them through subgrid." },
  { name = ".ws-titlebar__lead", text = "Leading area over rail + sidebar." },
  { name = ".ws-titlebar__brand", text = "Link holding the mark and the wordmark; fades out when collapsed." },
  { name = ".ws-titlebar__mark", text = "The brand mark, 24px." },
  { name = ".ws-titlebar__wordmark", text = "The product name." },
  { name = ".ws-titlebar__toggle", text = "The sidebar toggle, pinned to the lead's right edge." },
  { name = ".ws-titlebar__bar", text = "Holds the title and the actions, over the page column." },
  { name = ".ws-titlebar__title", text = "The page title; one line, truncated with an ellipsis." },
  { name = ".ws-titlebar__actions", text = "Icon buttons and the page menu, never squeezed." }
]
attribute = [
  ]
css_var = [
  { name = "--ws-size-titlebar", text = "Height. Default 44px." }
]
js = [
  ]
+++

## Why it looks like this

The title bar is chrome, so it stays quiet: one line, the frame's surface colour, a hairline below. Its leading area (brand mark, wordmark, sidebar toggle) is as wide as the rail and sidebar together, so the page title always starts exactly where the page starts.

When the sidebar collapses, the leading area shrinks with it. The toggle is pinned to the area's right edge, so it slides left and comes to rest centred over the rail, while the mark and wordmark fade out underneath. There is always exactly one place to click to bring the sidebar back.

## Anatomy

```html
<header class="ws-titlebar">
  <div class="ws-titlebar__lead">
    <a class="ws-titlebar__brand" href="/">
      <svg class="ws-titlebar__mark" aria-hidden="true">…</svg>
      <span class="ws-titlebar__wordmark">Acme</span>
    </a>
    <button class="ws-icon-button ws-titlebar__toggle" type="button"
            data-ws-sidebar-toggle aria-controls="sidebar" aria-label="Toggle sidebar"
            data-tip="Toggle sidebar" data-tip-side="bottom">…</button>
  </div>
  <div class="ws-titlebar__bar">
    <h1 class="ws-titlebar__title">Page title, truncated with an ellipsis</h1>
    <div class="ws-titlebar__actions">…icon buttons, the page menu…</div>
  </div>
</header>
```

The title bar has no script of its own. The sidebar sets `aria-expanded` on the toggle.

## Adapting it

- **Change** the brand, the actions and the height (`--ws-size-titlebar`).
- **Keep** the leading area on the shell's columns. Giving it a fixed width or animating it separately makes it drift from the sidebar during the transition, which reads as a glitch even when nobody can say why.

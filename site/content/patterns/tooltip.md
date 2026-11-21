+++
title = "Tooltip"
description = "Attribute-driven tips in CSS alone: a short pause before they show, none before they go."
weight = 7
[extra]
status = "draft"
adapters = ["core"]
files = ["core.css"]
demo = "/patterns/shell/examples/app.html"
demo_height = 360
demo_hint = "Hover the rail icons and the title bar buttons."
invariant_note = "Tested through the rail: `rail.tooltip-delay` checks the delay, the placement and that keyboard focus shows the tip too."
+++

## Why it looks like this

Icon-only controls need names, but tips that pop up the instant a pointer passes are noise. A tip shows after a 120 ms pause on hover or keyboard focus, and disappears at once when the pointer leaves. It is pure CSS: add an attribute, get a tip.

## Usage

```html
<button aria-label="Search" data-tip="Search">…</button>
<a href="/chat" data-tip="Chat" data-tip-side="right">…</a>
```

`data-tip-side` is `top` (the default), `right`, `bottom` or `left`.

The tip is visual only: screen readers do not see it. Every element with a tip needs its own accessible name, from its text or `aria-label`. A tip hides while its control has `aria-expanded="true"`, so it never covers the menu it opened.

This is the first-set tooltip from milestone 3, brought forward because the rail needs it.

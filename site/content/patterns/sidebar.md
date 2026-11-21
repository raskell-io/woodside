+++
title = "Sidebar"
description = "About 288 px of navigation that collapses without reflowing, remembers its state, and becomes an overlay on narrow screens."
weight = 4
[extra]
a11y = ["A collapsed sidebar is hidden from focus and from screen readers.", "Opening the overlay moves focus into it; Escape closes it and returns focus to the toggle."]
status = "draft"
adapters = ["core"]
files = ["core.css", "core.js"]
depends_on = ["shell"]
demo = "/patterns/shell/examples/app.html"
demo_height = 460
demo_hint = "Collapse and expand it with the toggle. Open the example in a new tab and make the window narrow to see the overlay."
[[extra.keyboard]]
keys = "Esc"
context = "Overlay open (narrow screens)"
effect = "Closes the overlay; focus returns to the toggle"
[[extra.events]]
name = "sidebar-change"
detail = "{ state, overlay }"
when = "Collapsed or expanded (`overlay: false`), or the overlay opened or closed (`overlay: true`)"
[extra.api]
class = [
  { name = ".ws-sidebar", text = "The sidebar column (or overlay on narrow screens)." },
  { name = ".ws-sidebar__inner", text = "Keeps its full width while the column animates." },
  { name = ".ws-sidebar__head", text = "Top area for the primary \"new\" action." },
  { name = ".ws-sidebar__body", text = "The scrolling list of sections." },
  { name = ".ws-sidebar__section · __heading · __list", text = "A titled group of links." },
  { name = ".ws-sidebar__link · __label", text = "A link; aria-current marks the current one; the label truncates." },
  { name = ".ws-sidebar__foot", text = "Optional footer." }
]
attribute = [
  { name = "data-ws-sidebar", text = "On .ws-sidebar: lets init() attach it." },
  { name = "data-ws-sidebar-toggle", text = "On any button that toggles it (with aria-controls)." },
  { name = "data-sidebar", text = "On <html>: \"collapsed\" or \"expanded\". Persisted." },
  { name = "data-sidebar-overlay", text = "On <html>: \"open\" while the narrow-screen overlay is open. Never persisted." }
]
css_var = [
  ]
js = [
  { name = "attachSidebar(element, { storageKey, breakpoint, root })", text = "Returns the controller below." },
  { name = "toggle() · collapse() · expand()", text = "Desktop: collapse or expand. Narrow: open or close the overlay." },
  { name = "isCollapsed() · isOverlayOpen()", text = "Read the state." }
]
+++

## Why it looks like this

The sidebar holds the things you come back to: a primary "new" action and recent items in sections. On a desktop it collapses to give the page room. The column animates to zero width over 420 ms while the contents keep their full width and slide out a little as they fade, so no line of text rewraps on the way. Once collapsed, it is hidden from focus and from screen readers.

The state lives on the root element (`<html data-sidebar="collapsed">`), so any CSS can react to it, and it persists in `localStorage` and the `woodside_sidebar` cookie.

Below 768 px there is no room for a column. The same toggle then opens the sidebar as an overlay beside the rail, over a scrim. That is a moment, not a preference: it is never saved, and it closes on Escape, on the scrim, or when you follow a link.

## Anatomy

```html
<aside class="ws-sidebar" id="sidebar" aria-label="Conversations" data-ws-sidebar>
  <div class="ws-sidebar__inner">
    <div class="ws-sidebar__head">
      <a class="ws-button ws-button--primary ws-sidebar__new" href="/new">New chat</a>
    </div>
    <nav class="ws-sidebar__body" aria-label="Recent conversations">
      <section class="ws-sidebar__section" aria-labelledby="today">
        <h2 class="ws-sidebar__heading" id="today">Today</h2>
        <ul class="ws-sidebar__list">
          <li><a class="ws-sidebar__link" href="/c/1" aria-current="page">
            <span class="ws-sidebar__label">A title that truncates</span></a></li>
        </ul>
      </section>
    </nav>
    <div class="ws-sidebar__foot">…optional…</div>
  </div>
</aside>
```

Any button with `data-ws-sidebar-toggle` (and `aria-controls` pointing at the sidebar) toggles it.

## Script

```js
const sidebar = init().sidebar[0];   // or attachSidebar(element, { breakpoint: 768 })
sidebar.toggle();                    // collapse/expand on desktop, open/close the overlay when narrow
sidebar.isCollapsed();
```

## Adapting it

- **Change** the width (`--ws-size-sidebar`), the sections and the breakpoint. The breakpoint appears in the CSS media queries and in the `breakpoint` option; change both.
- **Keep** the inner width fixed during the animation, and keep the overlay state out of storage.

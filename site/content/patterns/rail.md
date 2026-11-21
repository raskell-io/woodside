+++
title = "Rail"
description = "A narrow strip of app icons with a springy active indicator, tooltips, badges, and pinned apps the user arranges."
weight = 3
[extra]
a11y = ["Each app needs an accessible name (visually hidden text or aria-label).", "aria-current=\"page\" marks the active app for assistive tech, not only visually.", "Arrow keys, Home and End move between the rail's controls."]
status = "draft"
adapters = ["core"]
files = ["core.css", "core.js"]
depends_on = ["shell", "tooltip"]
demo = "/patterns/shell/examples/app.html"
demo_height = 420
demo_hint = "Hover an icon for its tooltip; Tab into the rail and use the arrow keys."
[[extra.keyboard]]
keys = "↓ ↑"
context = "Focus in the rail"
effect = "Next / previous control, wrapping around"
[[extra.keyboard]]
keys = "Home End"
context = "Focus in the rail"
effect = "First / last control"
[[extra.events]]
name = "rail-change"
detail = "{ pinned, reset? }"
when = "Pinned apps or their order changed"
[extra.api]
class = [
  { name = ".ws-rail", text = "The strip." },
  { name = ".ws-rail__apps", text = "The list of apps." },
  { name = ".ws-rail__app", text = "An app link or button. aria-current marks the active one." },
  { name = ".ws-rail__badge", text = "A count on an app; use setBadge() so it is spoken too." },
  { name = ".ws-rail__more", text = "The \"more apps\" button." },
  { name = ".ws-rail__end", text = "Bottom group: palette opener, profile." }
]
attribute = [
  { name = "data-ws-rail", text = "On .ws-rail: lets init() attach it." },
  { name = "data-ws-default-pinned", text = "Comma-separated app ids pinned by default." },
  { name = "data-ws-app", text = "On each <li>: the app id." },
  { name = "hidden", text = "On an app's <li>: not pinned." }
]
css_var = [
  { name = "--ws-size-rail-item", text = "App button size. Default 36px." }
]
js = [
  { name = "attachRail(element, { storageKey })", text = "Returns the controller below." },
  { name = "setActive(id)", text = "Makes an app current; the indicator glides there. Returns a promise." },
  { name = "setBadge(id, count, { label })", text = "Shows a count (0 removes it), spoken as \"Name, 3 new\"." },
  { name = "setPinned(ids) · resetPinned()", text = "Pins and orders apps, persisted; or back to the defaults." },
  { name = "getPinned() · getApps() · getDefaults()", text = "Read the current arrangement." }
]
+++

## Why it looks like this

The rail switches between apps, the way a dock does: icons only, 52 px wide, always visible. The active app gets a tinted background and a short bar on the rail's edge that grows into place with a slight spring, so a switch feels like a small physical click. A tooltip names each icon after a 120 ms pause: long enough not to flicker while the pointer passes, short enough to feel immediate when it stops.

Which apps appear, and in what order, belongs to the user. The rail stores that choice in `localStorage` and in the `woodside_rail` cookie, so a server can render the user's order on the first response and nothing jumps.

## Anatomy

```html
<nav class="ws-rail" aria-label="Apps" data-ws-rail data-ws-default-pinned="chat,projects,docs">
  <ul class="ws-rail__apps">
    <li data-ws-app="chat">
      <a class="ws-rail__app" href="/chat" aria-current="page" data-tip="Chat" data-tip-side="right">
        <svg class="ws-icon" aria-hidden="true">…</svg>
        <span class="ws-sr-only">Chat</span>
      </a>
    </li>
    <li data-ws-app="calendar" hidden>…an app that is not pinned…</li>
  </ul>
  <button class="ws-rail__app ws-rail__more" type="button" aria-label="More apps">…</button>
  <div class="ws-rail__end">…the palette opener, the profile button…</div>
</nav>
```

Every app is rendered; apps that are not pinned carry `hidden`. The tooltip is visual only, so each icon also has an accessible name (`ws-sr-only` text or `aria-label`).

## Script

```js
const rail = init().rail[0];        // or attachRail(element)
rail.setActive('docs');             // moves aria-current; the indicator glides there (view transition)
rail.setBadge('tasks', 3);          // shows "3", read out as "Tasks, 3 new"; 0 removes it
rail.setPinned(['chat', 'notes']);  // shows these, in this order; persists
rail.resetPinned();                 // back to data-ws-default-pinned
```

## Adapting it

- **Change** the apps, the icons, the badge wording (`setBadge(id, n, { label })`) and the defaults.
- **Keep** the badge count in the accessible name, and the user's arrangement as theirs: never reorder pinned apps on their behalf.

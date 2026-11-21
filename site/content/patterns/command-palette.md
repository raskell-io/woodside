+++
title = "Command palette"
description = "⌘K / Ctrl+K opens a centred search with a results list driven entirely from the keyboard. Results can come from local sources or from the server."
weight = 5
[extra]
a11y = ["A modal <dialog>: the rest of the page is inert while it is open.", "The field is a combobox; focus stays in it while aria-activedescendant follows the selection.", "Escape closes it and focus returns to where it was."]
status = "draft"
adapters = ["core"]
files = ["core.css", "core.js", "examples/local.html", "examples/server.html"]
demo = "/patterns/command-palette/examples/local.html"
demo_height = 520
demo_hint = "Click into the example, then press ⌘K or Ctrl+K. The [server-rendered example](/patterns/command-palette/examples/server.html) answers each query with HTML, the way LiveView or htmx would."
[[extra.keyboard]]
keys = "⌘/Ctrl K"
context = "Anywhere"
effect = "Opens the palette, or closes it when open"
[[extra.keyboard]]
keys = "↓ ↑"
context = "Palette open"
effect = "Moves the selection, wrapping at the ends; the selected entry scrolls into view"
[[extra.keyboard]]
keys = "Enter"
context = "Palette open"
effect = "Opens the selected entry"
[[extra.keyboard]]
keys = "Esc"
context = "Palette open"
effect = "Closes the palette; focus returns where it was"
[[extra.events]]
name = "palette-open"
detail = "{}"
when = "The palette opened"
[[extra.events]]
name = "palette-close"
detail = "{}"
when = "The palette started closing"
[[extra.events]]
name = "palette-query"
detail = "{ query }"
cancelable = true
when = "The query changed (also on open, with an empty query). In server mode, answer it by replacing the listbox's options"
[[extra.events]]
name = "palette-select"
detail = "{ value, item, option }"
cancelable = true
when = "An entry is about to open. Prevent it to handle the entry yourself"
[extra.api]
class = [
  { name = ".ws-palette", text = "The <dialog>." },
  { name = ".ws-palette__search · __input", text = "The search row and field." },
  { name = ".ws-palette__list", text = "The listbox." },
  { name = ".ws-palette__group", text = "A group heading (role=\"presentation\")." },
  { name = ".ws-palette__option · __label · __hint", text = "An entry (role=\"option\")." },
  { name = ".ws-palette__highlight", text = "The gliding selection highlight, added by the script." },
  { name = ".ws-palette__empty", text = "Shown when nothing matches." }
]
attribute = [
  { name = "data-ws-palette", text = "On the dialog: lets init() attach it." },
  { name = "data-ws-palette-source=\"server\"", text = "The palette only announces queries; the server renders the options." },
  { name = "data-ws-palette-open", text = "On any button that opens it (with aria-controls)." },
  { name = "data-value · data-href", text = "On an option: its value, and where Enter goes." },
  { name = "data-ws-keep-open", text = "On an option: activating it keeps the palette open." }
]
css_var = [
  { name = "--ws-size-palette", text = "Width. Default 580px." }
]
js = [
  { name = "attachPalette(dialog, { hotkey, sources })", text = "Returns the controller below." },
  { name = "open() · close() · toggle() · isOpen()", text = "Open and close it from code." },
  { name = "addSource(source)", text = "Adds a source; returns a function that removes it." },
  { name = "listSource(items) · linkSource(options)", text = "Ready-made sources over a list, or over links on the page." }
]
+++

## Why it looks like this

The palette is the fastest way to anywhere: one shortcut, type a few letters, Enter. It opens centred and a little high, pops in with the spring and leaves quickly. The field has focus the moment it opens.

Selection follows `aria-activedescendant`, so focus never leaves the field while the arrows move. The pointer selects too, but only when it actually moves: a list that scrolls under a resting pointer does not take the selection away from the keyboard. Each new query selects the first result again, because what you just typed is what you are most likely to want.

The selection is one highlight with a small accent bar that glides from entry to entry, so the eye follows it instead of hunting for the row that lit up. When the results change, the panel eases to its new height rather than snapping on every keystroke, and when it opens, the first entries cascade in.

## Anatomy

```html
<dialog class="ws-palette" id="palette" aria-label="Command palette" data-ws-palette>
  <div class="ws-palette__search">
    <svg class="ws-icon" aria-hidden="true">…</svg>
    <input class="ws-palette__input" type="text" placeholder="Search or jump to…" aria-label="Search">
    <kbd class="ws-kbd">esc</kbd>
  </div>
  <ul class="ws-palette__list" aria-label="Results"></ul>
  <p class="ws-palette__empty" hidden>Nothing matches.</p>
</dialog>

<button type="button" data-ws-palette-open aria-controls="palette">Search</button>
```

It is a native modal `<dialog>`, so the rest of the page is inert while it is open, and the browser handles the top layer. The script adds the combobox and listbox roles.

## Sources

The options in the listbox are the only truth. Whoever renders them, the palette handles selection and activation.

```js
import { attachPalette, listSource, linkSource } from '/woodside/woodside.js';

const commands = listSource([
  { id: 'new', label: 'New chat', hint: '⌘N', group: 'Commands', run: () => newChat() },
  { id: 'dark', label: 'Theme: dark', group: 'Commands', keywords: 'appearance', run: () => setTheme('dark') },
]);

attachPalette(dialog, { sources: [commands, linkSource()] });
```

`linkSource()` collects the rail's apps, the sidebar's links and any link marked `data-ws-palette-entry`; `init()` uses it by default. A source is any object with `search(query)` returning items or a promise of items.

**Server mode.** With `data-ws-palette-source="server"`, the palette renders nothing itself. It emits `woodside:palette-query`, and the server replaces the listbox's `<li role="option">` children. Each replacement selects the first option again. Set `aria-busy="true"` on the dialog while a query is in flight.

## Adapting it

- **Change** the sources, the placeholder, the width (`--ws-size-palette`), grouping and hints.
- **Keep** focus in the field, hover selection on `mousemove`, and the reset to the first result on every new query.

+++
title = "Getting started"
description = "Put a Woodside shell on a plain HTML page in a few minutes, then grow from there."
template = "docs-section.html"
page_template = "page.html"
sort_by = "weight"
+++

Woodside is at its first milestone: the core (CSS and a small ES module) and six patterns. Nothing is published to npm or Hex yet, so for now you take the built files from the repository. The adapters for Svelte, Phoenix LiveView and React come later and will render exactly the same DOM.

## Build the core

You need Node (the version is pinned in `mise.toml`).

```sh
npm install
npm run build
```

This writes `packages/core/dist/`:

| File | What it is |
|---|---|
| `woodside.css` | The design tokens as `--ws-*` custom properties for light and dark, the foundation styles and every pattern, in `@layer woodside.*` |
| `woodside.js` | An ES module: `init()` plus each pattern's attach function and the shared helpers |
| `patterns/<id>/core.js` | The pattern modules `woodside.js` imports |
| `woodside-head.js` | A tiny classic script that restores the sidebar state and the theme before the first paint |
| `tokens.css` | Only the custom properties, if you want the tokens without the patterns |

Copy the folder into your project's static files.

## Load it

```html
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <!-- Blocking, before the stylesheet: applies the saved sidebar and theme so nothing flashes. -->
  <script src="/woodside/woodside-head.js"></script>
  <link rel="stylesheet" href="/woodside/woodside.css">
  <script type="module">
    import { init } from '/woodside/woodside.js';
    init();
  </script>
</head>
```

`init()` looks for `data-ws-*` attributes and attaches the matching behaviour. Calling it again after new markup arrives is safe: elements it already knows are skipped. It returns the controllers, so you can drive them from code:

```js
const ws = init();
ws.sidebar[0].toggle();
ws.rail[0].setBadge('tasks', 3);
ws.palette[0].open();
```

## The shell

The [shell](/patterns/shell/) is the frame everything else sits in. Its columns are the rail, the sidebar and the page; the title bar spans all three.

```html
<div class="ws-shell" data-ws-shell>
  <header class="ws-titlebar">
    <div class="ws-titlebar__lead">
      <a class="ws-titlebar__brand" href="/">
        <svg class="ws-titlebar__mark">…</svg>
        <span class="ws-titlebar__wordmark">Acme</span>
      </a>
      <button class="ws-icon-button ws-titlebar__toggle" type="button"
              data-ws-sidebar-toggle aria-controls="sidebar" aria-label="Toggle sidebar">…</button>
    </div>
    <div class="ws-titlebar__bar">
      <h1 class="ws-titlebar__title">Page title</h1>
      <div class="ws-titlebar__actions">…</div>
    </div>
  </header>

  <nav class="ws-rail" aria-label="Apps" data-ws-rail>…</nav>

  <aside class="ws-sidebar" id="sidebar" aria-label="Conversations" data-ws-sidebar>
    <div class="ws-sidebar__inner">…</div>
  </aside>

  <main class="ws-page">
    <div class="ws-page__main"><div class="ws-page__content">…</div></div>
    <div class="ws-page__footer">…composer…</div>
  </main>
</div>
```

Each pattern page has the full markup, a live example, the keyboard contract, the events and the invariants. The quickest way in is the [shell example](/patterns/shell/examples/app.html): view its source, copy it, and cut away what you do not need.

## Server-rendered apps

Woodside keeps user preferences in `localStorage` and mirrors them into cookies (`woodside_sidebar`, `woodside_rail`, `woodside_theme`) so a server can render the right state on the first response:

- `woodside_sidebar=collapsed` → render `<html data-sidebar="collapsed">`.
- `woodside_rail=chat,docs,tasks` → render those apps in that order and the others with `hidden`.

With that in place you can drop the head script.

## Next

- [Theming](/docs/theming/): change colours, sizes and motion through the tokens.
- [Motion and feedback](/docs/motion/): what moves, how, and what reduced motion does.
- [For agents](/docs/agents/): how a coding agent should adapt a pattern.

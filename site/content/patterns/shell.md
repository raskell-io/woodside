+++
title = "Shell"
description = "The frame: title bar on top; rail, sidebar and page below. Full viewport height, and only the main area scrolls."
weight = 1
[extra]
a11y = ["Use landmarks: <header> for the title bar, <nav aria-label> for the rail, <aside aria-label> for the sidebar, <main> for the page.", "Only one region scrolls, so keyboard scrolling (Space, Page Down) always moves the content people are reading."]
status = "draft"
adapters = ["core"]
files = ["core.css", "core.js", "examples/app.html"]
demo = "/patterns/shell/examples/app.html"
demo_height = 560
demo_hint = "The complete shell. Everything on the pattern pages that follow lives in this one example."
[extra.api]
class = [
  { name = ".ws-shell", text = "The frame: a grid of rail, sidebar and page under the title bar, with the inset panel drawn around sidebar and page." },
  { name = ".ws-page", text = "The page column: main scroll area, optional note, optional footer." },
  { name = ".ws-page__main", text = "The only scroll area in the shell." },
  { name = ".ws-page__content", text = "The reading column, at most --ws-size-content wide. Rises in on entry." },
  { name = ".ws-page__note", text = "A small muted note above the footer." },
  { name = ".ws-page__footer", text = "Pinned to the bottom of the page; the composer goes here." }
]
attribute = [
  { name = "data-ws-shell", text = "On .ws-shell: lets init() attach the shell behaviour." },
  { name = "data-ws-stagger", text = "On a container inside the shell: its children cascade in." }
]
css_var = [
  { name = "--ws-size-rail", text = "Rail column width. Default 52px." },
  { name = "--ws-size-sidebar", text = "Sidebar column width on desktop. Default 288px." },
  { name = "--ws-size-content", text = "Maximum width of the reading column and composer. Default 760px." },
  { name = "--ws-radius-panel", text = "Corner radius of the inner panel. Default 12px." },
  { name = "--ws-size-panel-inset", text = "Gap between the panel and the window's right and bottom edges. Default 8px." }
]
js = [
  { name = "attachShell(element)", text = "Staggers [data-ws-stagger] children. Returns { destroy }." }
]
+++

## Why it looks like this

A chat application is a long, scrolling conversation inside a frame that must never move. The shell gives that frame a fixed shape: navigation on the left, a title bar across the top, a footer slot pinned to the bottom for the composer, and one scrolling area in the middle. Nothing else scrolls, so the title bar, the rail and the composer are always where the hand expects them.

The title bar and the rail are one frame: the same surface, no line between them. The sidebar and the page sit inside it as a single panel, inset a few pixels from the window's right and bottom edges, rounded at all four corners and edged with a hairline. That inset is what makes the window read as a calm desktop app rather than a web page with toolbars. The panel starts where the sidebar's column starts, so its corners stay exactly in place while the sidebar collapses.

## Anatomy

```html
<div class="ws-shell" data-ws-shell>
  <header class="ws-titlebar">…</header>          <!-- row 1, all columns -->
  <nav class="ws-rail" data-ws-rail>…</nav>       <!-- row 2, column 1 -->
  <aside class="ws-sidebar" data-ws-sidebar>…</aside>  <!-- row 2, column 2 -->
  <main class="ws-page">                           <!-- row 2, column 3 -->
    <div class="ws-page__main">                    <!-- the only scroll area -->
      <article class="ws-page__content" data-ws-stagger>…</article>
    </div>
    <p class="ws-page__note">A small note above the footer (optional)</p>
    <div class="ws-page__footer">The composer goes here (optional)</div>
  </main>
</div>
```

The grid has three columns: `--ws-size-rail`, the sidebar's current width, and the rest. The sidebar collapses by setting its column to zero; the title bar reuses the same columns through `subgrid`, so its leading area moves with them.

`.ws-page__content` is the reading column, at most `--ws-size-content` wide. It rises in when the page opens; with `data-ws-stagger`, its children cascade.

## Adapting it

- **Change** the column widths through `--ws-size-rail` and `--ws-size-sidebar`, the reading width through `--ws-size-content`, and leave out the note or the footer when a page has none.
- **Change** the corners through `--ws-radius-panel` and the gap through `--ws-size-panel-inset` (0 and 0 give a flush, square panel).
- **Keep** the frame as one surface. A line between the title bar and the rail, or a different colour for one of them, breaks the frame back into two toolbars.
- **Keep** a single scroll area. A second scrolling region (the whole document, or the page plus the main area) breaks the pinned footer and makes trackpads feel sticky.

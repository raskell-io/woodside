# Woodside: specification

Woodside is an agent-first UI library for application shells in the style of desktop AI chat clients: a quiet title bar, an app rail, a collapsible sidebar, a command palette and a chat-style composer, with smooth, organic motion. It ships the components **and** the reasoning behind them as structured metadata, so a coding agent (Claude Code, Codex and the like) can understand each pattern, adapt it to a project and check that the adaptation kept what matters.

Name: Woodside, the redwood hill town above Silicon Valley. Tree and place in one word.

This document is the brief for the first build. It describes patterns and behaviour, not code to copy. Everything here is to be written from scratch.

## Goals

1. **One look, many stacks.** A framework-agnostic core (CSS plus a small dependency-free JS module) and thin adapters for Svelte 5 / SvelteKit, React / Next.js and Phoenix LiveView.
2. **Metadata is a first-class citizen.** Every pattern has a machine-readable manifest and a prose intent document. The catalogue, `llms.txt` and agent instructions are generated from them. Metadata is reviewed like code and validated in CI.
3. **Built to be adapted.** Projects copy patterns in (source plus metadata) rather than depend on a black box, so their agent edits local code with the intent at hand.
4. **Layout conventions only.** The look follows the layout conventions of desktop chat clients; no borrowed branding, logos, names or colours from any company.

## Non-goals (for now)

- A general-purpose component kit (data tables, date pickers, charts).
- A Tailwind or daisyUI dependency in the core. An optional Tailwind preset can come later.
- Web fonts. The core uses the system font stack so it feels native.

## Repository layout

```
woodside/
  AGENTS.md              how an agent should read, adapt and verify Woodside (generated sections + hand-written)
  llms.txt               generated index for language models
  catalog.json           generated: every pattern, its relations, files per adapter
  schema/
    pattern.schema.json  JSON Schema for pattern manifests
    tokens.schema.json   (or reference the W3C DTCG format)
  tokens/
    tokens.json          design tokens, W3C Design Tokens Community Group format: the source of truth
  patterns/
    <pattern>/
      pattern.json       the manifest (see below)
      INTENT.md          why it exists, trade-offs, what to keep when adapting
      core.css           the pattern's styles (in @layer woodside)
      core.js            the pattern's behaviour, if any (dependency-free ES module)
      examples/          plain HTML examples, used by the gallery and the tests
  packages/
    core/                bundles tokens → CSS custom properties, all core.css and core.js
    svelte/              Svelte 5 components (runes)
    react/               React components (Next.js App Router compatible, "use client" only where needed)
    phoenix/             Hex package: HEEx function components + LiveView hooks wrapping core.js
    cli/                 `woodside add <pattern>`: copies source + metadata into a project
  site/                  Zola site: docs and a live gallery (Cloudflare Pages)
  tests/                 Playwright tests, one file per pattern, one test per invariant
  recipes/               task-shaped guides for agents: "add an app to the rail", "re-theme", "add a palette source"
```

Monorepo with npm workspaces; tools pinned with mise.

## Metadata model

### Pattern manifest (`patterns/<id>/pattern.json`)

Fields (all validated by `schema/pattern.schema.json`):

- `id`, `name`, `version`, `status` (`draft` | `stable` | `deprecated`)
- `intent`: one or two sentences, the problem the pattern solves
- `use_when` / `avoid_when`: lists
- `anatomy`: named parts, each with its role, element, required ARIA, and `data-*` attributes it reads or sets
- `slots`: named content areas and what belongs in them
- `state`: each piece of state, where it lives (attribute, storage key, server), default, whether it persists
- `events`: what the pattern emits and listens for (DOM CustomEvents, names prefixed `woodside:`)
- `keyboard`: the full keyboard contract (key, context, effect)
- `a11y`: roles, focus management, announcements
- `motion`: which motion tokens it uses, for what, and its reduced-motion behaviour
- `tokens`: the design tokens it consumes
- `invariants`: what must survive any adaptation; each has an `id`, a sentence, and a `test` reference into `tests/`
- `knobs`: what may safely change (with type and range), e.g. sidebar width, auto-dismiss delay
- `depends_on` / `composes`: relations to other patterns
- `implementations`: per adapter (`core`, `svelte`, `react`, `phoenix`) the files and the public API (props / attrs / slots)
- `examples`: paths to examples

### Intent document (`patterns/<id>/INTENT.md`)

Prose for an agent and a designer: the reasoning, the feel the pattern aims for, the trade-offs taken, the usual ways projects adapt it, and the mistakes that break it. Short, concrete, no marketing.

### Tokens

`tokens/tokens.json` in DTCG format is the source; the build emits CSS custom properties (`--ws-*`) for light and dark. An agent re-themes by editing tokens, not CSS.

### Generated artefacts

- `catalog.json`: all manifests in one file, plus a dependency graph.
- `llms.txt`: what Woodside is, the patterns with one-line intents, links to manifests and intent documents.
- `AGENTS.md`: how to read the catalogue, how to adapt a pattern (copy in, change knobs, keep invariants, run its tests), and the rule that metadata changes with the code.
- CI fails when a manifest does not validate, when an invariant has no test, or when generated files are stale.

Later: an MCP server serving the catalogue (list patterns, get manifest, get intent, get adapter source).

## Design foundations

- **Type:** system font stack (`-apple-system, BlinkMacSystemFont, system-ui, "Segoe UI", Roboto, sans-serif`), antialiased. Body around 14–15 px; titles medium weight.
- **Colour:** sun-warmed near-neutral greys in OKLCH for surfaces (a trace of warm hue, three surface levels plus content), a lively accent and a second warm "sun" colour used sparingly (badges, progress bar, selection), plus semantic colours for info, success, warning, error. Light and dark, following the system by default. The palette is **Live Oak** (chosen by the owner): the coast live oak's leaf green with warm gold sun, kept light and airy. Starting values (reference page: `design/accent-options.html`):

  | Token | Light | Dark |
  |---|---|---|
  | `accent` (fills: primary button, rail indicator, send) | `oklch(66% 0.13 148)` | `oklch(82% 0.13 145)` |
  | `accent-ink` (text on accent) | `oklch(22% 0.04 148)` | `oklch(20% 0.03 145)` |
  | `accent-text` (links, accent text on surfaces) | `oklch(52% 0.12 148)` | `oklch(82% 0.13 145)` |
  | `accent-soft` (active backgrounds) | accent at 16 % | accent at 14 % |
  | `sun` (badges, progress bar, selection) | `oklch(87% 0.12 85)` | `oklch(88% 0.11 85)` |

  Computed WCAG contrast: `accent-ink` on `accent` 5.8:1 (light) and 10.8:1 (dark); `accent-text` on the light surface 5.1:1; dark ink on `sun` 11.7:1. White text on the light accent is only 2.9:1, so buttons use `accent-ink`. Re-check with the real surface tokens when they are fixed.
- **Shape:** radius tokens for small controls, fields and boxes (roughly 4, 8 and 12 px).
- **Motion tokens:**
  - `ease-out` `cubic-bezier(0.22, 1, 0.36, 1)`: a soft landing for things that arrive
  - `ease-in` `cubic-bezier(0.55, 0, 1, 0.45)`: for things that leave
  - `ease-spring` `cubic-bezier(0.34, 1.4, 0.64, 1)`: a slight overshoot for things that pop
  - durations: fast 160 ms, base 280 ms, slow 420 ms
- **Motion primitives:** `rise-in` (fade + 8 px up), `pop-in` (fade + 6 px up + scale 0.97 with spring), `fade-in`, `grow-y`; a stagger helper (≈30 ms steps, capped near 190 ms); page content rises in on entry.
- **Feedback:** hover and focus changes glide (fast, ease-out); a pressed button scales to 0.97; anything that waits on a server shows it at once (muted, progress cursor); keyboard focus always visible (2 px ring, offset 2 px), mouse clicks draw no ring.
- **Reduced motion:** all animations and transitions collapse to ~1 ms.
- **Scrollbars:** thin and quiet in scrolling panes.
- **Theme change:** a temporary class crossfades background, text and border colours over ~360 ms instead of flashing.

## Patterns (first set)

1. **shell**: the frame. Title bar on top; below it the rail, the sidebar and the page (main scroll area plus an optional footer slot pinned at the bottom, and an optional small note above the footer). Full viewport height; only the main area scrolls. The title bar and the rail form one continuous frame (one surface, no line between them); the sidebar and the page sit inside it as one panel, inset from the window's right and bottom edges so the frame shows there too, rounded at all four corners; the corners stay in place while the sidebar collapses.
2. **titlebar**: about 44 px high. Its leading area is exactly as wide as rail + sidebar and animates with them, holding the brand mark, a wordmark that collapses with the sidebar, and the sidebar toggle. Then the page title (truncates) and an actions slot on the right, including a page menu.
3. **rail**: a narrow (about 52 px) vertical strip of app icons. The active app has an indicator that grows into place (spring). Tooltips appear beside the icon on hover/focus after ~120 ms. Supports a badge (count), a "more apps" button, and at the bottom the palette opener and the profile button. Pinned apps and their order are a user preference, persisted (localStorage plus a cookie so server-rendered pages match on first paint).
4. **sidebar**: about 288 px wide on desktop. Collapses by animating width to 0 (slow, ease-out) while its contents keep their width and slide out slightly, so nothing reflows. The state lives on the root element (`data-sidebar="collapsed"`) and persists. On narrow screens it becomes an overlay. Holds sections, nav links with an active state, and a primary "new" action.
5. **command-palette**: opened with Cmd/Ctrl+K (which also closes it), or a button. A centred panel with a search field and a results listbox. The field is focused on open; arrows move the selection (`aria-selected`, `aria-activedescendant`), Enter opens the selected entry, hover selects without scrolling, a new query resets the selection to the first entry, Escape closes. Results come from pluggable sources (local or server-rendered). The selected entry shows a small accent bar.
6. **composer**: a chat-style text area. Grows with its text up to a maximum (about 160 px), then scrolls. Enter sends, Shift+Enter inserts a line, Enter during IME composition does nothing; sending is blocked while the send button is disabled. Lives in the shell's footer slot.
7. **menu**: popover menus (profile, page menu) with items, separators, a header (name, email, role) and an optional list of keyboard shortcuts. Pops in with the spring.
8. **app-launcher**: an overlay grid of all apps, where users pin, unpin and reorder apps for the rail, and reset to defaults.
9. **toast**: notices stacked in a corner. Info notices dismiss themselves after about 4 s; errors stay until dismissed. Built-in notices for "connection lost, reconnecting".
10. **tooltip**: attribute-driven (`data-tip`), CSS only.
11. **theme-switch**: system / light / dark, persisted, with the crossfade.
12. **shortcuts**: a small global key map: Cmd/Ctrl+K palette, Cmd/Ctrl+S triggers the element marked `data-save`, "/" focuses the element marked as the primary input when the user is not typing. Configurable, and listed in the page menu.

Later, for agent-first applications:

- **conversation**: message list with streaming text, tool-call blocks and collapsible reasoning.
- **approval-card**: an agent's proposed change shown with a diff or summary and explicit approve / reject / comment actions; nothing applies without a person's action.
- **selection-comment**: select a passage, a small floating button offers to comment on it.

## Adapters

- **core**: works in plain HTML. Behaviours attach by `data-ws-*` attributes; `core.js` exports `init(root)` and per-pattern functions. No framework, no build step required to use it.
- **svelte**: Svelte 5 runes, SSR-safe, works with SvelteKit adapter-static.
- **react**: function components, SSR-safe for the Next.js App Router; client components only where behaviour needs them.
- **phoenix**: HEEx function components with stable DOM ids, LiveView hooks that call the core behaviours, and the shell as a layout component with slots (actions, footer, note).

All adapters render the same DOM, classes and data attributes, so the core CSS and the tests apply to every one of them.

## Milestones

1. Tokens, the core CSS and JS for shell, titlebar, rail, sidebar, palette, composer; plain HTML examples; Playwright tests for their invariants.
2. Metadata pipeline: schema, manifests and intent documents for those patterns, the validator, generated `catalog.json`, `llms.txt`, `AGENTS.md`; CI.
3. The remaining first-set patterns.
4. Svelte adapter. 5. Phoenix adapter. 6. React adapter.
7. Zola docs site with the live gallery.
8. The `woodside add` CLI.
9. Brand: two story-led concepts for the mark and wordmark, shown as an HTML page for review.

## Working rules for the build

- Write everything from scratch. Do not import code, identifiers, storage keys or comments from other projects.
- The repository is meant to be public under `raskell-io`. Creating it on GitHub, pushing, publishing to npm or Hex, and deploying the site each need the owner's explicit word.
- Keep absolute home paths and personal details out of committed files. Ignore `node_modules/`, build output and tool caches before the first commit.
- Free disk space is low on the build machine: check it before installing dependencies.
- Licence: MIT (`LICENSE`).

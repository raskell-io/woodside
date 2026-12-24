<p align="center">
  <a href="https://github.com/raskell-io/woodside/blob/main/SPEC.md">
    <img src=".github/assets/banner.png" alt="Woodside, UI patterns: Patterns for chat-style app shells." width="100%">
  </a>
</p>

Agent-first UI patterns for application shells in the style of desktop AI chat clients: a quiet title bar, an app rail, a collapsible sidebar, a command palette and a chat-style composer, with smooth, organic motion. Each pattern ships with the reasoning behind it as structured metadata, so a coding agent can adapt it to a project and check that the adaptation kept what matters.

The brief is [`SPEC.md`](SPEC.md).

## Status

Milestone 1 (in progress, not released): tokens, core CSS and JS for `shell`, `titlebar`, `rail`, `sidebar`, `command-palette` and `composer` (plus `foundation` and the CSS-only `tooltip` they rely on), plain HTML examples, and Playwright tests for their invariants. Manifests, intent documents and the generated catalogue come in milestone 2.

## Layout so far

```
tokens/tokens.json          design tokens (W3C DTCG format), the source of truth
patterns/<id>/core.css      styles, in @layer woodside.patterns
patterns/<id>/core.js       behaviour, a dependency-free ES module
patterns/<id>/examples/     plain HTML examples
packages/core/              build: tokens → --ws-* custom properties, bundles CSS, copies JS
tests/<id>.spec.js          one test per invariant; titles start with the invariant id
scripts/                    dev server, site preparation, token and contrast helpers
site/                       documentation site and live gallery (Zola)
```

## Use in plain HTML

```html
<script src="woodside-head.js"></script>          <!-- applies saved sidebar/theme before first paint -->
<link rel="stylesheet" href="woodside.css">
<script type="module">
  import { init } from './woodside.js';
  init();                                         // attaches every pattern found by data-ws-* attributes
</script>
```

`packages/core/dist/` holds these files after a build. `patterns/shell/examples/app.html` shows the full shell.

## Develop

Requires Node (version pinned in `mise.toml`).

```sh
npm install
npx playwright install chromium
npm run serve     # build, then serve the examples at http://127.0.0.1:4173/
npm test          # build, then run the invariant tests
npm run site      # the documentation site with live demos, at http://127.0.0.1:4180/ (needs Zola)
npm run site:build  # the static site in site/public
```

The site in `site/` (Zola) is built from the same sources: the token tables from `tokens/tokens.json`, the invariant lists from the test titles, and the live demos are the pattern examples. Its documentation pages run inside Woodside's own shell.

Re-theme by editing `tokens/tokens.json`. The build checks the contrast of every colour pair that must stay readable, in light and dark, and fails when one drops below its minimum.

## Licence

MIT

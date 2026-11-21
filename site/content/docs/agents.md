+++
title = "For agents"
description = "How a coding agent should read, adapt and verify a Woodside pattern. Written for agents; useful for the people who review them."
weight = 30
+++

Woodside is meant to be adapted by coding agents such as Claude Code or Codex, and to make their work checkable. This page is the contract.

## What you get for each pattern

| Piece | Where | Status |
|---|---|---|
| Styles | `patterns/<id>/core.css` | available |
| Behaviour | `patterns/<id>/core.js` (dependency-free ES module) | available |
| Examples | `patterns/<id>/examples/*.html` | available |
| Invariant tests | `tests/<id>.spec.js`, one test per invariant | available |
| Manifest | `patterns/<id>/pattern.json`: anatomy, state, events, keyboard, knobs, invariants | milestone 2 |
| Intent | `patterns/<id>/INTENT.md`: the reasoning, the feel, the trade-offs, the usual mistakes | milestone 2 |
| Catalogue | `catalog.json`, `llms.txt`, `AGENTS.md`, generated from the manifests | milestone 2 |

Until the manifests land, the pattern pages on this site are the reference: each lists its markup, keyboard contract, events and invariants.

## How to adapt a pattern

1. **Copy it in.** Take the pattern's source (and, from milestone 2, its manifest and intent) into the project. Do not wrap it in another abstraction; edit the local copy.
2. **Change knobs, not structure.** Widths, delays, colours and copy are meant to change. Do it through tokens (`--ws-*`) or unlayered CSS, so the pattern's own files stay close to upstream.
3. **Keep the invariants.** They are listed on each pattern page. If a requested change would break one, say so to the person instead of quietly doing it.
4. **Run the tests.** `npm test` runs every invariant against the examples. When you adapt a pattern into an app, point the same tests at the app's page.
5. **Change metadata with code.** A behaviour change that a manifest or intent document no longer describes is a bug, even if the tests pass.

## Reading a test

Every test title starts with the invariant id, then the sentence:

```js
test('sidebar.no-reflow: contents keep their width while the sidebar animates', async ({ page }) => {
  // samples the sidebar on every animation frame during the collapse
});
```

The id (`sidebar.no-reflow`) is stable: manifests, this site and review comments refer to it. The sentence is what you tell a person when you explain why something cannot change.

## Things that look harmless and are not

- **Animating the sidebar's own width** instead of its grid column. The contents reflow on every frame, and the title bar stops matching.
- **`mouseover` instead of `mousemove`** in the palette. A list scrolling under a resting pointer then steals the keyboard's selection.
- **Sending on every Enter** in the composer. People typing Japanese or Chinese confirm a candidate with Enter; that must never send.
- **Persisting the overlay state** on narrow screens. Opening the sidebar on a phone must not collapse or expand it on the desktop.
- **Removing the head script** without rendering the saved state on the server. The page then animates from the default to the saved state on every load.

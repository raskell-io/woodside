+++
title = "Roadmap"
description = "Where Woodside is, and the order in which the rest arrives."
weight = 40
+++

Woodside is built in milestones, in this order. Each one ends with its tests passing; nothing is published to a registry before the owner says so.

| # | Milestone | Status |
|---|---|---|
| 1 | Tokens, core CSS and JS for shell, title bar, rail, sidebar, command palette and composer; plain HTML examples; Playwright tests for their invariants | **Done** |
| 2 | Metadata pipeline: JSON Schema, a manifest and an intent document per pattern, the validator, generated `catalog.json`, `llms.txt` and `AGENTS.md`; CI | Next |
| 3 | The rest of the first set: menu, app launcher, toast, theme switch, shortcuts (the tooltip came early) | Planned |
| 4 | Svelte 5 adapter | Planned |
| 5 | Phoenix LiveView adapter | Planned |
| 6 | React adapter | Planned |
| 7 | Documentation site with the live gallery (this site) | In progress |
| 8 | `woodside add <pattern>`: copies a pattern's source and metadata into a project | Planned |
| 9 | Brand: the mark and wordmark (the current mark is a placeholder) | Planned |

## After the first set

Patterns for agent-first applications:

- **Conversation**: a message list with streaming text, tool-call blocks and collapsible reasoning.
- **Approval card**: a change an agent proposes, shown as a diff or a summary, with explicit approve, reject and comment actions. Nothing applies without a person's action.
- **Selection comment**: select a passage, and a small floating button offers to comment on it.

An MCP server that serves the catalogue (list patterns, get a manifest, get the intent, get an adapter's source) follows the metadata pipeline.

The full brief is the [specification](https://github.com/raskell-io/woodside/blob/main/SPEC.md).

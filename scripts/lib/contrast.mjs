// The colour pairs that must stay readable, checked in both modes on every build and in the tests.

import { resolveColor, contrast } from './color.mjs';
import { resolve } from './tokens.mjs';

// [foreground, background, minimum ratio, why]
export const PAIRS = [
  ['color.ink', 'color.surface.1', 7, 'body text on the page'],
  ['color.ink', 'color.surface.2', 7, 'text in the sidebar and composer'],
  ['color.ink', 'color.surface.3', 7, 'title bar text'],
  ['color.ink', 'color.surface.overlay', 7, 'palette text'],
  ['color.ink-muted', 'color.surface.1', 4.5, 'hints and headings on the page'],
  ['color.ink-muted', 'color.surface.2', 4.5, 'sidebar section headings'],
  ['color.ink-muted', 'color.surface.3', 4.5, 'inactive rail icons'],
  ['color.accent-ink', 'color.accent', 4.5, 'text on the primary button and send'],
  ['color.accent-text', 'color.surface.1', 4.5, 'links on the page'],
  ['color.accent-text', 'color.surface.2', 4.5, 'links in the sidebar'],
  ['color.sun-ink', 'color.sun', 4.5, 'badge numbers'],
  ['color.focus', 'color.surface.1', 3, 'focus ring on the page'],
  ['color.focus', 'color.surface.3', 3, 'focus ring on the frame'],
  ['color.accent', 'color.surface.3', 1.6, 'rail indicator against the rail (decorative, paired with a tinted background)'],
  ['color.info', 'color.surface.1', 4.5, 'info text'],
  ['color.success', 'color.surface.1', 4.5, 'success text'],
  ['color.warning', 'color.surface.1', 4.5, 'warning text'],
  ['color.error', 'color.surface.1', 4.5, 'error text'],
];

/** Returns { mode, fg, bg, ratio, min, why } for every pair in both modes. */
export function contrastReport(tokens) {
  const rows = [];
  for (const mode of ['light', 'dark']) {
    for (const [fg, bg, min, why] of PAIRS) {
      const ratio = contrast(resolveColor(resolve(tokens, fg, mode)), resolveColor(resolve(tokens, bg, mode)));
      rows.push({ mode, fg, bg, ratio, min, why });
    }
  }
  return rows;
}

export function checkContrast(tokens) {
  return contrastReport(tokens)
    .filter((r) => r.ratio < r.min)
    .map((r) => `${r.mode}: ${r.fg} on ${r.bg} is ${r.ratio.toFixed(2)}:1, needs ${r.min}:1 (${r.why})`);
}

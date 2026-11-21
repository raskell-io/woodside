// Builds packages/core/dist from the source of truth:
//   tokens/tokens.json        → dist/tokens.css (--ws-* custom properties, light and dark)
//   patterns/*/core.css       → dist/woodside.css (tokens + foundation + patterns, in @layer woodside.*)
//   patterns/*/core.js        → dist/patterns/<id>/core.js (unchanged, relative imports intact)
//   packages/core/src/*.js    → dist/woodside.js (entry with init())
//   patterns/foundation/head.js → dist/woodside-head.js (classic pre-paint script)
// Also checks the colour pairs that must stay readable and fails on a regression.

import { mkdir, readFile, readdir, rm, writeFile, copyFile, access } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { loadTokens, flatten, renderTokensCss } from '../../scripts/lib/tokens.mjs';
import { checkContrast } from '../../scripts/lib/contrast.mjs';

const here = (p) => fileURLToPath(new URL(p, import.meta.url));
const ROOT = here('../../');
const DIST = here('./dist/');
const PATTERNS = join(ROOT, 'patterns');

// Order matters for the cascade inside the layer: foundation first, then the frame, then the rest.
const CSS_ORDER = ['foundation', 'tooltip', 'shell', 'titlebar', 'rail', 'sidebar', 'command-palette', 'composer'];

const exists = (p) => access(p).then(() => true, () => false);

async function main() {
  const tokens = flatten(await loadTokens());

  const failures = checkContrast(tokens);
  if (failures.length) {
    for (const f of failures) console.error(`contrast: ${f}`);
    process.exitCode = 1;
    return;
  }

  await rm(DIST, { recursive: true, force: true });
  await mkdir(DIST, { recursive: true });

  const tokensCss = renderTokensCss(tokens);
  await writeFile(join(DIST, 'tokens.css'), `/* Generated from tokens/tokens.json. Do not edit. */\n${tokensCss}`);

  const ids = (await readdir(PATTERNS, { withFileTypes: true })).filter((d) => d.isDirectory()).map((d) => d.name);
  const ordered = [...CSS_ORDER.filter((id) => ids.includes(id)), ...ids.filter((id) => !CSS_ORDER.includes(id)).sort()];

  const parts = [
    '/* Woodside core stylesheet. Generated: edit tokens/tokens.json and the core.css of each pattern instead. */',
    '@layer woodside.tokens, woodside.base, woodside.patterns;',
    tokensCss,
  ];
  for (const id of ordered) {
    const css = join(PATTERNS, id, 'core.css');
    if (await exists(css)) parts.push(`/* --- ${id} --- */\n${(await readFile(css, 'utf8')).trim()}\n`);
    const js = join(PATTERNS, id, 'core.js');
    if (await exists(js)) {
      await mkdir(join(DIST, 'patterns', id), { recursive: true });
      await copyFile(js, join(DIST, 'patterns', id, 'core.js'));
    }
  }
  await writeFile(join(DIST, 'woodside.css'), parts.join('\n\n'));
  await copyFile(here('./src/woodside.js'), join(DIST, 'woodside.js'));
  await copyFile(join(PATTERNS, 'foundation', 'head.js'), join(DIST, 'woodside-head.js'));

  console.log(`woodside: built ${ordered.length} patterns, ${tokens.length} tokens → packages/core/dist`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});

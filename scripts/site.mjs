// Prepares and builds the Zola site in site/.
//   node scripts/site.mjs prepare   build the core, copy it and the examples into site/static, write site/data
//   node scripts/site.mjs build     prepare, then `zola build` into site/public
//   node scripts/site.mjs serve     prepare, then `zola serve` (live reload on content and templates)
//
// The site is generated from the same sources as the library: the token table from tokens/tokens.json,
// the invariant lists from the test titles in tests/*.spec.js, and the live demos are the pattern examples.

import { cp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { loadTokens, flatten, cssValue, varName } from './lib/tokens.mjs';
import { contrastReport } from './lib/contrast.mjs';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const SITE = join(ROOT, 'site');
const STATIC = join(SITE, 'static');
const DATA = join(SITE, 'data');

const run = (cmd, args, opts = {}) =>
  new Promise((resolve, reject) => {
    const child = spawn(cmd, args, { stdio: 'inherit', ...opts });
    child.on('exit', (code) => (code === 0 ? resolve() : reject(new Error(`${cmd} ${args.join(' ')} exited with ${code}`))));
  });

async function tokensData() {
  const tokens = flatten(await loadTokens());
  const rows = tokens.map((t) => ({
    name: t.path.join('.'),
    group: t.path[0],
    var: varName(t.path),
    type: t.type,
    light: cssValue(t.type, t.value),
    dark: t.dark === undefined ? null : cssValue(t.type, t.dark),
    description: t.description ?? '',
  }));
  const titles = { color: 'Colour', font: 'Type', radius: 'Radius', space: 'Space', size: 'Sizes', motion: 'Motion', shadow: 'Shadow' };
  const groups = Object.entries(titles).map(([id, title]) => ({ id, title, tokens: rows.filter((r) => r.group === id) }));
  const contrast = contrastReport(tokens).map((r) => ({ ...r, ratio: Math.round(r.ratio * 100) / 100, pass: r.ratio >= r.min }));
  return { tokens: rows, groups, contrast };
}

const sentence = (s) => s.charAt(0).toUpperCase() + s.slice(1);

async function invariantsData() {
  const dir = join(ROOT, 'tests');
  const out = {};
  let total = 0;
  for (const file of (await readdir(dir)).filter((f) => f.endsWith('.spec.js')).sort()) {
    const pattern = file.replace('.spec.js', '');
    const lines = (await readFile(join(dir, file), 'utf8')).split('\n');
    lines.forEach((line, i) => {
      const m = line.match(/^test\((['"])([a-z-]+)\.([a-z-]+): (.+?)\1,/);
      if (!m) return;
      (out[pattern] ??= []).push({ id: `${m[2]}.${m[3]}`, text: sentence(m[4].replace(/\\'/g, "'")), file: `tests/${file}`, line: i + 1 });
      total++;
    });
  }
  return { total, patterns: out };
}

/** Numbers for the landing page, measured from the build rather than typed in. */
async function statsData(tokens, invariants) {
  const dist = join(ROOT, 'packages/core/dist');
  let js = '';
  for (const id of await readdir(join(dist, 'patterns'))) js += await readFile(join(dist, 'patterns', id, 'core.js'), 'utf8');
  js += await readFile(join(dist, 'woodside.js'), 'utf8');
  const css = await readFile(join(dist, 'woodside.css'), 'utf8');
  const kb = (text) => Math.round((gzipSync(text).length / 1024) * 10) / 10;
  const pkg = JSON.parse(await readFile(join(ROOT, 'package.json'), 'utf8'));
  return {
    patterns: Object.keys(invariants.patterns).filter((p) => p !== 'foundation').length + 1, // + tooltip (tested via rail)
    invariants: invariants.total,
    tokens: tokens.tokens.length,
    css_kb: kb(css),
    js_kb: kb(js),
    total_kb: Math.round(kb(css) + kb(js)),
    dependencies: Object.keys(pkg.dependencies ?? {}).length,
  };
}

async function prepare() {
  await run('node', [join(ROOT, 'packages/core/build.mjs')]);

  // The examples use absolute paths (/packages/core/dist/…, /patterns/…), so mirror them under static/.
  await rm(join(STATIC, 'packages'), { recursive: true, force: true });
  await rm(join(STATIC, 'patterns'), { recursive: true, force: true });
  await cp(join(ROOT, 'packages/core/dist'), join(STATIC, 'packages/core/dist'), { recursive: true });
  for (const id of await readdir(join(ROOT, 'patterns'))) {
    const examples = join(ROOT, 'patterns', id, 'examples');
    await cp(examples, join(STATIC, 'patterns', id, 'examples'), { recursive: true }).catch((e) => {
      if (e.code !== 'ENOENT') throw e;
    });
  }

  await mkdir(DATA, { recursive: true });
  const tokens = await tokensData();
  await writeFile(join(DATA, 'tokens.json'), JSON.stringify(tokens, null, 2));
  const invariants = await invariantsData();
  await writeFile(join(DATA, 'invariants.json'), JSON.stringify(invariants, null, 2));
  await writeFile(join(DATA, 'stats.json'), JSON.stringify(await statsData(tokens, invariants), null, 2));
  console.log(`site: prepared (${invariants.total} invariants)`);
}

const mode = process.argv[2] ?? 'build';
await prepare();
if (mode === 'build') await run('zola', ['build'], { cwd: SITE });
else if (mode === 'serve') await run('zola', ['serve', '--port', process.env.PORT ?? '4180', '--interface', '127.0.0.1'], { cwd: SITE });

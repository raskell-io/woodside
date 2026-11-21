// Minimal static server for the examples and the tests. Serves the repository root; "/" lists the
// pattern examples. No dependencies. Usage: node scripts/serve.mjs [port]

import { createServer } from 'node:http';
import { readFile, readdir, stat } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { extname, join, normalize, sep } from 'node:path';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const PORT = Number(process.argv[2] ?? process.env.PORT ?? 4173);
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/plain; charset=utf-8',
};

async function index() {
  const rows = [];
  for (const id of (await readdir(join(ROOT, 'patterns'))).sort()) {
    const dir = join(ROOT, 'patterns', id, 'examples');
    const files = await readdir(dir).catch(() => []);
    for (const f of files.filter((f) => f.endsWith('.html')).sort()) {
      rows.push(`<li><a href="/patterns/${id}/examples/${f}">${id} / ${f.replace('.html', '')}</a></li>`);
    }
  }
  return `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Woodside examples</title><link rel="stylesheet" href="/packages/core/dist/woodside.css">
<main style="max-width:640px;margin:48px auto;padding:0 16px"><h1 style="font-weight:500">Woodside examples</h1><ul>${rows.join('')}</ul></main>`;
}

createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost');
    if (url.pathname === '/') {
      res.writeHead(200, { 'content-type': TYPES['.html'] });
      res.end(await index());
      return;
    }
    const path = normalize(join(ROOT, decodeURIComponent(url.pathname)));
    if (!path.startsWith(ROOT) || path.split(sep).includes('node_modules')) throw Object.assign(new Error(), { code: 'ENOENT' });
    const file = (await stat(path)).isDirectory() ? join(path, 'index.html') : path;
    const body = await readFile(file);
    res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream', 'cache-control': 'no-store' });
    res.end(body);
  } catch (error) {
    res.writeHead(error.code === 'ENOENT' ? 404 : 500, { 'content-type': 'text/plain' });
    res.end(error.code === 'ENOENT' ? 'not found' : 'error');
  }
}).listen(PORT, '127.0.0.1', () => console.log(`woodside: serving on http://127.0.0.1:${PORT}/`));

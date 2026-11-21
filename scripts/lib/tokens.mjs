// Reads tokens/tokens.json (DTCG format) into a flat list and renders CSS custom properties.

import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

export const TOKENS_PATH = fileURLToPath(new URL('../../tokens/tokens.json', import.meta.url));
export const MODE_KEY = 'io.raskell.woodside';
export const PREFIX = 'ws';

export async function loadTokens(path = TOKENS_PATH) {
  return JSON.parse(await readFile(path, 'utf8'));
}

/** Walk the tree and return [{ path: ['color','accent'], type, value, dark, description }]. */
export function flatten(tree) {
  const out = [];
  const walk = (node, path, inheritedType) => {
    const type = node.$type ?? inheritedType;
    if ('$value' in node) {
      if (!type) throw new Error(`token ${path.join('.')} has no $type`);
      out.push({
        path,
        type,
        value: node.$value,
        dark: node.$extensions?.[MODE_KEY]?.dark,
        description: node.$description,
      });
      return;
    }
    for (const [key, child] of Object.entries(node)) {
      if (key.startsWith('$')) continue;
      walk(child, [...path, key], type);
    }
  };
  walk(tree, [], undefined);
  return out;
}

export const varName = (path) => `--${PREFIX}-${path.join('-')}`;

const ALIAS = /^\{([^}]+)\}$/;
const num = (n) => String(Math.round(n * 10000) / 10000);

function aliasToVar(value) {
  const m = typeof value === 'string' && value.match(ALIAS);
  return m ? `var(${varName(m[1].split('.'))})` : null;
}

/** Render one DTCG value of the given type as a CSS value. */
export function cssValue(type, value) {
  const alias = aliasToVar(value);
  if (alias) return alias;
  switch (type) {
    case 'color': {
      const [l, c, h] = value.components;
      const alpha = value.alpha !== undefined && value.alpha < 1 ? ` / ${num(value.alpha)}` : '';
      return `oklch(${num(l * 100)}% ${num(c)} ${num(h)}${alpha})`;
    }
    case 'dimension':
    case 'duration':
      return `${num(value.value)}${value.unit}`;
    case 'cubicBezier':
      return `cubic-bezier(${value.map(num).join(', ')})`;
    case 'fontFamily':
      return (Array.isArray(value) ? value : [value])
        .map((f) => (/^[a-z-]+$/i.test(f) && !/\s/.test(f) ? f : `"${f}"`))
        .join(', ');
    case 'fontWeight':
    case 'number':
      return num(value);
    case 'shadow':
      return (Array.isArray(value) ? value : [value])
        .map((s) =>
          [
            s.inset ? 'inset' : '',
            cssValue('dimension', s.offsetX),
            cssValue('dimension', s.offsetY),
            cssValue('dimension', s.blur),
            cssValue('dimension', s.spread),
            cssValue('color', s.color),
          ]
            .filter(Boolean)
            .join(' '),
        )
        .join(', ');
    default:
      throw new Error(`unsupported token type ${type}`);
  }
}

/** Resolve a token's value in a mode, following aliases, for checks in Node. */
export function resolve(tokens, path, mode = 'light') {
  const byPath = new Map(tokens.map((t) => [t.path.join('.'), t]));
  let token = byPath.get(path);
  for (let guard = 0; token && guard < 10; guard++) {
    const value = mode === 'dark' && token.dark !== undefined ? token.dark : token.value;
    const m = typeof value === 'string' && value.match(ALIAS);
    if (!m) return value;
    token = byPath.get(m[1]);
  }
  throw new Error(`cannot resolve token ${path}`);
}

/** The tokens stylesheet: light values on :root, dark values for the system preference and data-theme. */
export function renderTokensCss(tokens) {
  const decl = (mode) =>
    tokens
      .filter((t) => mode === 'light' || t.dark !== undefined)
      .map((t) => `    ${varName(t.path)}: ${cssValue(t.type, mode === 'dark' ? t.dark : t.value)};`)
      .join('\n');
  // Aliases (var() references) resolve on :root, where the dark values also live, so they follow the mode.
  const dark = decl('dark');
  return `@layer woodside.tokens {
  :root {
    color-scheme: light dark;
${decl('light')}
  }
  :root[data-theme="light"] { color-scheme: light; }
  :root[data-theme="dark"] {
    color-scheme: dark;
${dark}
  }
  @media (prefers-color-scheme: dark) {
    :root:not([data-theme="light"]) {
${dark.replace(/^ {4}/gm, '      ')}
    }
  }
}
`;
}

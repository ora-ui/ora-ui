import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { hexToOklab, hexToRgb, oklchToHex } from '../../scripts/scales/ramp.mjs';
import config from './scales.config.json';

const css = fs.readFileSync(path.join(__dirname, 'scales.css'), 'utf-8');
const baseline: string[] = JSON.parse(
  fs.readFileSync(path.join(__dirname, 'contrast.baseline.json'), 'utf-8')
);

const MIN_RATIO = 4.5;
const roles = Object.keys(config.roles);

/*
 * Each context lists the selector blocks of scales.css that apply, in cascade
 * order. The prefers-contrast media block repeats the high-contrast
 * declarations, so it is not a context of its own.
 */
const HIGH = /^\[data-contrast=['"]high['"]\]/;
const blocks = {
  base: (s: string) => s === ':root',
  dark: (s: string) => s === '.dark',
  high: (s: string) => HIGH.test(s),
};
const contexts = {
  light: [blocks.base],
  dark: [blocks.base, blocks.dark],
  'light-high': [blocks.base, blocks.high],
  'dark-high': [blocks.base, blocks.dark, blocks.high],
};

/* One row per text/background relation. {r} expands to each role. */
const PAIRS: { fg: string[]; bg: string[] }[] = [
  {
    fg: ['{r}-11', '{r}-12'],
    bg: [
      'background',
      'panel',
      '{r}-1',
      '{r}-2',
      '{r}-3',
      '{r}-4',
      '{r}-5',
      '{r}-a3',
      '{r}-a4',
      '{r}-a5',
    ],
  },
  { fg: ['{r}-contrast'], bg: ['{r}-9', '{r}-10'] },
];

type Decls = Map<string, string>;

function parseBlocks(source: string) {
  const out: { selector: string; decls: Decls }[] = [];
  const text = source.replace(/\/\*[\s\S]*?\*\//g, '');
  let depth = 0;
  let start = 0;
  let selector = '';
  for (let i = 0; i < text.length; i++) {
    if (text[i] === '{') {
      if (depth === 0) selector = text.slice(start, i).trim().replace(/\s+/g, ' ');
      depth++;
      if (depth === 1) start = i + 1;
    } else if (text[i] === '}') {
      depth--;
      if (depth === 0) {
        if (!selector.startsWith('@')) {
          const decls: Decls = new Map();
          for (const m of text.slice(start, i).matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g))
            decls.set(m[1], m[2].trim());
          out.push({ selector, decls });
        }
        start = i + 1;
      }
    }
  }
  return out;
}

const parsed = parseBlocks(css);

function mergeContext(matchers: ((s: string) => boolean)[]): Decls {
  const merged: Decls = new Map();
  for (const match of matchers)
    for (const block of parsed)
      if (match(block.selector)) for (const [k, v] of block.decls) merged.set(k, v);
  return merged;
}

function splitArgs(s: string) {
  const parts: string[] = [];
  let depth = 0;
  let cur = '';
  for (const ch of s) {
    if (ch === '(') depth++;
    if (ch === ')') depth--;
    if (ch === ',' && depth === 0) {
      parts.push(cur.trim());
      cur = '';
    } else cur += ch;
  }
  parts.push(cur.trim());
  return parts;
}

type Rgba = { rgb: number[]; alpha: number };

function resolve(value: string, decls: Decls, trail: string[] = []): Rgba {
  const v = value.trim();
  const ref = v.match(/^var\((--[\w-]+)\)$/);
  if (ref) {
    const next = decls.get(ref[1]);
    if (next === undefined) throw new Error(`${ref[1]} is not declared (via ${trail.join(' > ')})`);
    if (trail.includes(ref[1])) throw new Error(`cycle: ${[...trail, ref[1]].join(' > ')}`);
    return resolve(next, decls, [...trail, ref[1]]);
  }
  const hex = v.match(/^#([0-9a-f]{6})([0-9a-f]{2})?$/i);
  if (hex)
    return {
      rgb: hexToRgb(`#${hex[1]}`),
      alpha: hex[2] ? parseInt(hex[2], 16) / 255 : 1,
    };
  const oklch = v.match(
    /^oklch\(\s*([\d.]+)(%?)\s+([\d.]+)\s+([\d.]+)(?:deg)?\s*(?:\/\s*([\d.]+)(%?))?\s*\)$/i
  );
  if (oklch)
    return {
      rgb: hexToRgb(
        oklchToHex({
          l: Number(oklch[1]) / (oklch[2] ? 100 : 1),
          c: Number(oklch[3]),
          h: Number(oklch[4]),
        })
      ),
      alpha: oklch[5] === undefined ? 1 : Number(oklch[5]) / (oklch[6] ? 100 : 1),
    };
  const mix = v.match(/^color-mix\(\s*in oklab\s*,([\s\S]+)\)$/i);
  if (mix) {
    const [a, b] = splitArgs(mix[1]).map((c) => hexToOklab(rgbHex(resolve(c, decls, trail))));
    const [l, x, y] = [(a.l + b.l) / 2, (a.a + b.a) / 2, (a.b + b.b) / 2];
    const h = (Math.atan2(y, x) * 180) / Math.PI;
    return {
      rgb: hexToRgb(oklchToHex({ l, c: Math.hypot(x, y), h: (h + 360) % 360 })),
      alpha: 1,
    };
  }
  throw new Error(`cannot resolve "${v}" (via ${trail.join(' > ')})`);
}

const rgbHex = ({ rgb }: Rgba) =>
  `#${rgb.map((c) => Math.round(c).toString(16).padStart(2, '0')).join('')}`;

function opaque(token: string, decls: Decls, surface = 'background') {
  const { rgb, alpha } = resolve(`var(--${token})`, decls);
  if (alpha === 1) return rgb;
  const under = resolve(`var(--${surface})`, decls).rgb;
  return rgb.map((c, i) => c * alpha + under[i] * (1 - alpha));
}

/* Alpha fills sit on the page and inside popovers and cards, so each is checked over both. */
const SURFACES = ['background', 'panel'];
const isAlpha = (token: string) => /-a\d+$/.test(token);

function luminance(rgb: number[]) {
  const [r, g, b] = rgb.map((c) => {
    const s = c / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function ratio(a: number[], b: number[]) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const expand = (names: string[], role: string) => names.map((n) => n.replace('{r}', role));

/*
 * Components render through --theme-*, which each [data-theme] block points
 * at a role, and which some roles remap to their high-contrast steps by
 * default. So --theme-* is checked under every [data-theme] block as well as
 * each role's own tokens.
 */
const themeNames = parsed.flatMap(
  ({ selector }) => selector.match(/^\[data-theme=['"]([\w-]+)['"]\]$/)?.[1] ?? []
);
const subjects = [
  ...roles.map((role) => ({ role, label: '', extra: [] as ((s: string) => boolean)[] })),
  ...themeNames.map((name) => ({
    role: 'theme',
    label: `[data-theme=${name}] `,
    extra: [(s: string) => s.replace(/"/g, "'") === `[data-theme='${name}']`],
  })),
];

const results = Object.entries(contexts).flatMap(([name, [base, ...rest]]) =>
  subjects.flatMap(({ role, label, extra }) => {
    const decls = mergeContext([
      base,
      ...rest.filter((m) => m === blocks.dark),
      ...extra,
      ...rest.filter((m) => m === blocks.high),
    ]);
    return PAIRS.flatMap((row) =>
      expand(row.fg, role).flatMap((fg) =>
        expand(row.bg, role).flatMap((bg) =>
          (isAlpha(bg) ? SURFACES : [undefined]).map((surface) => ({
            id: `${name}/${label}${fg} on ${bg}${surface ? ` over ${surface}` : ''}`,
            ratio: ratio(opaque(fg, decls), opaque(bg, decls, surface)),
          }))
        )
      )
    );
  })
);

describe('token contrast', () => {
  it('checks every pair in every context', () => {
    expect(themeNames.length).toBeGreaterThan(0);
    expect(results.length).toBeGreaterThan(0);
    expect(new Set(results.map((r) => r.id)).size).toBe(results.length);
  });

  it(`meets ${MIN_RATIO}:1 except for the baselined pairs`, () => {
    const failing = results.filter((r) => r.ratio < MIN_RATIO);
    const ids = new Set(failing.map((r) => r.id));
    const fresh = failing
      .filter((r) => !baseline.includes(r.id))
      .map((r) => `  ${r.id}: ${r.ratio.toFixed(2)}:1`);
    const fixed = baseline.filter((id) => !ids.has(id)).map((id) => `  ${id}`);
    expect(
      { fresh, fixed },
      `fresh: pairs below ${MIN_RATIO}:1 missing from contrast.baseline.json. fixed: baselined pairs that now pass or no longer exist`
    ).toEqual({ fresh: [], fixed: [] });
  });
});

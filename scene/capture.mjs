// Measures the real Ora components on /lab/specimen into scene/specimen.json for build.py.
// Run from apps/www (needs @playwright/test): node ../../scene/capture.mjs [light|dark] [url]
// Writes scene/specimen.json (light) or scene/specimen-dark.json.
import { writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';

// Resolve Playwright from the working directory (apps/www), not from this file.
const { chromium } = createRequire(process.cwd() + '/')('@playwright/test');

const theme = process.argv[2] ?? 'light';
const url = process.argv[3] ?? 'http://localhost:3871/lab/specimen';
const suffix = theme === 'dark' ? '-dark' : '';
const out = new URL(`./specimen${suffix}.json`, import.meta.url);
const shot = new URL(`./specimen${suffix}.png`, import.meta.url);

const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 800, height: 1400 }, deviceScaleFactor: 4 });
await p.addInitScript((t) => localStorage.setItem('theme', t), theme);
await p.goto(url, { waitUntil: 'load' });
await p.waitForTimeout(1500);
await p.evaluate((t) => document.documentElement.classList.toggle('dark', t === 'dark'), theme);
await p.waitForTimeout(300);

const data = await p.evaluate(() => {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 1;
  const ctx = cv.getContext('2d', { willReadFrequently: true });
  const rgba = (c) => {
    if (!c || c === 'transparent') return null;
    ctx.clearRect(0, 0, 1, 1);
    ctx.fillStyle = '#000';
    ctx.fillStyle = c;
    ctx.fillRect(0, 0, 1, 1);
    const [r, g, b2, a] = ctx.getImageData(0, 0, 1, 1).data;
    return a === 0 ? null : [r, g, b2, +(a / 255).toFixed(3)];
  };
  const px = (v) => parseFloat(v) || 0;

  return [...document.querySelectorAll('[data-specimen]')].map((root) => {
    const o = root.getBoundingClientRect();
    const layers = [];
    const texts = [];
    const icons = [];
    const walk = (el, depth) => {
      const cs = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      const box = { x: r.left - o.left, y: r.top - o.top, w: r.width, h: r.height };
      if (el.tagName.toLowerCase() === 'svg') {
        // One-path icons only: the path, its viewBox, its box and its ink colour.
        const d = [...el.querySelectorAll('path')].map((q) => q.getAttribute('d')).join(' ');
        icons.push({ ...box, d, viewBox: el.getAttribute('viewBox'), color: rgba(cs.color) });
        return;
      }
      const radius = Math.min(px(cs.borderTopLeftRadius), box.w / 2, box.h / 2);
      const bg = rgba(cs.backgroundColor);
      const bw = px(cs.borderTopWidth);
      const border =
        bw && cs.borderTopStyle !== 'none' ? { width: bw, color: rgba(cs.borderTopColor) } : null;
      if ((bg || border) && box.w && box.h) {
        layers.push({
          slot: el.dataset.slot ?? el.tagName.toLowerCase(),
          depth,
          ...box,
          radius,
          bg,
          border,
          shadow: cs.boxShadow !== 'none' ? cs.boxShadow : null,
        });
      }
      // Form controls hide a native input for submission: it is not part of the look.
      if (
        el.tagName === 'INPUT' &&
        (el.type === 'checkbox' || el.type === 'hidden' || box.w <= 1 || box.x < 0 || box.y < 0)
      )
        return;
      if (el.tagName === 'INPUT') {
        const ph = !el.value;
        const color = rgba(ph ? getComputedStyle(el, '::placeholder').color : cs.color);
        texts.push({
          text: el.value || el.placeholder,
          x: box.x + px(cs.borderLeftWidth) + px(cs.paddingLeft),
          cy: box.y + box.h / 2,
          size: px(cs.fontSize),
          weight: +cs.fontWeight,
          color,
          placeholder: ph,
        });
      }
      for (const n of el.childNodes) {
        if (n.nodeType === 3 && n.textContent.trim() && cs.position !== 'absolute') {
          const range = document.createRange();
          range.selectNodeContents(n);
          const t = range.getBoundingClientRect();
          texts.push({
            text: n.textContent.trim(),
            x: t.left - o.left,
            cy: t.top - o.top + t.height / 2,
            w: t.width,
            size: px(cs.fontSize),
            weight: +cs.fontWeight,
            color: rgba(cs.color),
            letterSpacing: cs.letterSpacing,
          });
        } else if (n.nodeType === 1) walk(n, depth + 1);
      }
    };
    walk(root, 0);
    return { name: root.dataset.specimen, w: o.width, h: o.height, layers, texts, icons };
  });
});

writeFileSync(out, JSON.stringify({ unit: 'px', components: data }, null, 2));
await p.screenshot({ path: shot.pathname, clip: { x: 40, y: 40, width: 360, height: 460 } });
console.log(JSON.stringify(data, null, 1).slice(0, 4000));
await b.close();

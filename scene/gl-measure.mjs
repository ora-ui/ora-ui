// Measures /lab/landing against /lab/landing-gl on a production build with NEXT_PUBLIC_ORA_E2E=1.
//   node scene/gl-measure.mjs load|frames [port] [runs]
// load    throttled first visits, one at a time: first and largest paint, first WebGL frame, bytes by kind.
// frames  the time between frames while the switch slides and the theme changes, plain and with a 4x slower CPU.
// The CPU slows down but the GPU does not, so a phone's GPU still has to be measured on a phone.
import { createRequire } from 'node:module';

const require = createRequire(new URL('../apps/www/package.json', import.meta.url));
const { chromium } = require('@playwright/test');
const [mode = 'load', port = '3000', runs = '5'] = process.argv.slice(2);
const args = ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'];
const PHONE = {
  viewport: { width: 412, height: 823 },
  deviceScaleFactor: 1.75,
  isMobile: true,
  hasTouch: true,
};
const DESKTOP = { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 };
const median = (v) => [...v].sort((a, b) => a - b)[Math.floor(v.length / 2)];
const quantile = (v, q) =>
  [...v].sort((a, b) => a - b)[Math.min(v.length - 1, Math.floor(v.length * q))];

async function open(browser, view, theme) {
  const ctx = await browser.newContext(view);
  await ctx.addInitScript((t) => {
    localStorage.theme ??= t;
    new PerformanceObserver((l) => (window.lcp = l.getEntries().at(-1).startTime)).observe({
      type: 'largest-contentful-paint',
      buffered: true,
    });
  }, theme);
  const page = await ctx.newPage();
  return { ctx, page, cdp: await ctx.newCDPSession(page) };
}

async function load(browser, path, theme) {
  const { ctx, page, cdp } = await open(browser, PHONE, theme);
  await cdp.send('Network.enable');
  await cdp.send('Network.emulateNetworkConditions', {
    offline: false,
    latency: 150,
    downloadThroughput: (1.6 * 1024 * 1024) / 8,
    uploadThroughput: (750 * 1024) / 8,
  });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  const urls = new Map();
  const bytes = { art: 0, js: 0, other: 0 };
  cdp.on('Network.responseReceived', (e) => urls.set(e.requestId, e.response.url));
  cdp.on('Network.loadingFinished', (e) => {
    const url = urls.get(e.requestId) ?? '';
    const kind = /\/landing(-gl)?\/.*\.\w+$/.test(new URL(url || 'http://x').pathname)
      ? 'art'
      : /\.js/.test(url)
        ? 'js'
        : 'other';
    bytes[kind] += e.encodedDataLength;
  });
  await page.goto(`http://localhost:${port}/lab/${path}`, {
    waitUntil: 'networkidle',
    timeout: 120000,
  });
  if (path === 'landing-gl')
    await page.waitForSelector('[data-live]', { state: 'attached', timeout: 60000 });
  await page.waitForTimeout(500);
  const t = await page.evaluate(() => ({
    fcp: performance.getEntriesByName('first-contentful-paint')[0]?.startTime,
    lcp: window.lcp,
    gl: performance.getEntriesByName('landing-gl:first-frame')[0]?.startTime,
  }));
  await ctx.close();
  return { ...t, ...bytes };
}

async function frames(browser, path, view, rate) {
  const { ctx, page, cdp } = await open(browser, view, 'light');
  await page.goto(`http://localhost:${port}/lab/${path}`, { waitUntil: 'networkidle' });
  if (path === 'landing-gl') await page.waitForSelector('[data-live]', { state: 'attached' });
  await page.waitForTimeout(500);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate });
  const gaps = await page.evaluate(async () => {
    const all = [];
    const sw = [...document.querySelectorAll('[role=switch]')].find(
      (s) => s.getAttribute('aria-label') === 'Dark mode'
    );
    for (let i = 0; i < 6; i++) {
      const end = performance.now() + 700;
      let last;
      sw.click();
      while (performance.now() < end) {
        const t = await new Promise(requestAnimationFrame);
        if (last !== undefined) all.push(t - last);
        last = t;
      }
      await new Promise((r) => setTimeout(r, 300));
    }
    return all;
  });
  await ctx.close();
  return gaps;
}

const browser = await chromium.launch({ channel: 'chromium', args });
if (mode === 'load') {
  for (const theme of ['light', 'dark'])
    for (const path of ['landing', 'landing-gl']) {
      const all = [];
      for (let i = 0; i < +runs; i++) all.push(await load(browser, path, theme));
      const m = (k) =>
        all.every((r) => r[k] === undefined) ? '-' : Math.round(median(all.map((r) => r[k])));
      console.log(
        theme,
        path,
        `fcp ${m('fcp')} lcp ${m('lcp')} [${all.map((r) => Math.round(r.lcp)).join(' ')}] gl ${m('gl')} ms | bytes: art ${m('art')} js ${m('js')} other ${m('other')}`
      );
    }
} else {
  for (const [name, view, rate] of [
    ['desktop 2x', DESKTOP, 1],
    ['phone, 4x slower CPU', PHONE, 4],
  ])
    for (const path of ['landing', 'landing-gl']) {
      const g = await frames(browser, path, view, rate);
      console.log(
        name,
        path,
        `${g.length} frames, median ${median(g).toFixed(1)} p95 ${quantile(g, 0.95).toFixed(1)} max ${Math.max(...g).toFixed(1)} ms, over 20 ms: ${g.filter((v) => v > 20).length}`
      );
    }
}
await browser.close();

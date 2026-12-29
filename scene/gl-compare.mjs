// Shoots /lab/landing and /lab/landing-gl side by side. node scene/gl-compare.mjs [port] [name,name] [light,dark]
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(new URL('../apps/www/package.json', import.meta.url));
const { chromium } = require('@playwright/test');
const [port = '3000', only, themes = 'light'] = process.argv.slice(2);
const out = new URL('./renders/shots/', import.meta.url);
mkdirSync(out, { recursive: true });
const VIEWS = {
  '1x': { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 },
  '2x': { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 },
  phone: {
    viewport: { width: 412, height: 823 },
    deviceScaleFactor: 1.75,
    isMobile: true,
    hasTouch: true,
  },
};
const browser = await chromium.launch({
  channel: 'chromium',
  args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'],
});
for (const [name, view] of Object.entries(VIEWS)) {
  if (only && !only.split(',').includes(name)) continue;
  for (const theme of themes.split(',')) {
    await Promise.all(
      ['landing', 'landing-gl'].map(async (page) => {
        const ctx = await browser.newContext({ ...view, reducedMotion: 'reduce' });
        await ctx.addInitScript((t) => localStorage.setItem('theme', t), theme);
        const p = await ctx.newPage();
        p.on(
          'console',
          (m) =>
            ['error', 'warning'].includes(m.type()) && console.log(page, m.text().slice(0, 1500))
        );
        p.on('pageerror', (e) => console.log(page, 'pageerror', e.message.slice(0, 1500)));
        await p.goto(`http://localhost:${port}/lab/${page}`, {
          waitUntil: 'networkidle',
          timeout: 90000,
        });
        if (page === 'landing-gl') {
          await p
            .waitForSelector('[data-live]', { state: 'attached', timeout: 30000 })
            .catch(() => console.log('never went live'));
          console.log(
            await p.evaluate(() => {
              const gl = document.createElement('canvas').getContext('webgl2');
              const e = gl?.getExtension('WEBGL_debug_renderer_info');
              return gl ? gl.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : gl.RENDERER) : 'no webgl';
            })
          );
        }
        await p.addStyleTag({ content: 'nextjs-portal{display:none}' });
        await p.waitForTimeout(600);
        await p.screenshot({
          path: new URL(`${name}-${theme}-${page}.png`, out).pathname.slice(
            process.platform === 'win32' ? 1 : 0
          ),
        });
        await ctx.close();
      })
    );
  }
}
await browser.close();

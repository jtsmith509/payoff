/**
 * The pictures the game's name travels as (I150, I526), every one drawn from the ticket in `src/logo.ts`:
 *
 * - The link preview, a 1200×630 card, once for each site: the painted title (BACKLOG 76), its ring under the lights, with
 *   the ticket and the tagline in the painting's empty right half. The beta's says Beta. `public/og.png` and `og-demo.png`,
 *   which the build copies into the site as og.png.
 * - The home-screen picture, 180×180 (`public/apple-touch-icon.png`), and a 32-pixel tab picture for a browser that can't
 *   show a drawn one (`public/icon-32.png`).
 *
 * Run it after `pnpm build:web`, which it takes the painting and the page's own typefaces from.
 *
 *   node packages/web/scripts/og-image.cjs
 */
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const { buildSync } = require('esbuild');

const compiled = { exports: {} };
new Function('module', 'exports', buildSync({ entryPoints: [path.join(__dirname, '..', 'src', 'logo.ts')], bundle: true, format: 'cjs', write: false }).outputFiles[0].text)(compiled, compiled.exports);
const { ticketMain, ticketSquare, ticketTab } = compiled.exports;

/** The painting's own night blue, sampled from its empty right half, so the card and the painting are one ground. */
const NIGHT = '#0f2038';

(async () => {
  const site = fs.readFileSync(path.join(__dirname, '..', 'dist', 'site', 'index.html'), 'utf8');
  const browser = await chromium.launch();
  for (const mode of ['beta', 'demo']) {
    const out = path.join(__dirname, '..', 'public', mode === 'demo' ? 'og-demo.png' : 'og.png');
    const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1, colorScheme: 'light' });
    await page.setContent(site.replace(/<meta name="payoff-site" content="[a-z]+">/, `<meta name="payoff-site" content="${mode}">`), { waitUntil: 'load' });
    const ok = await page.evaluate(({ mode, NIGHT, ticket }) => {
      const title = JSON.parse(document.getElementById('scene-data').textContent).scenes.find((s) => s.id === 'title');
      if (!title) return false;
      // keep the page's styles (its typefaces are inlined in the body), drop everything else
      for (const el of [...document.body.children]) if (el.tagName !== 'STYLE') el.remove();
      document.body.style.cssText = `margin:0;width:1200px;height:630px;overflow:hidden;background:${NIGHT};position:relative`;
      const img = document.createElement('img');
      img.src = title.base;
      img.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:6% 50%';
      const over = document.createElement('div');
      over.style.cssText = `position:absolute;inset:0;background:linear-gradient(90deg,${NIGHT}00 34%,${NIGHT} 78%)`;
      over.innerHTML = `<div style="position:absolute;right:5%;top:19%;width:52%;transform:rotate(-4deg);filter:drop-shadow(0 12px 14px #000a)">${ticket}</div>`
        + (mode === 'demo' ? '' : '<p style="position:absolute;right:5%;top:7%;margin:0;font:700 26px \'Public Sans\',sans-serif;letter-spacing:.3em;color:#d8b86a">BETA</p>')
        + '<p style="position:absolute;right:5%;bottom:11%;margin:0;font:700 45px/1.25 \'Public Sans\',sans-serif;color:#f4e8cf;text-shadow:0 1px 10px #0f2038">Every feud. Every card. Every crowd.</p>';
      over.querySelector('svg').style.cssText = 'display:block;width:100%;height:auto';
      document.body.append(img, over);
      return true;
    }, { mode, NIGHT, ticket: ticketMain() });
    if (!ok) throw new Error('the built page carries no painted title: run pnpm art:scenes and pnpm build:web first');
    await page.evaluate(() => Promise.all(['700 26px "Public Sans"', '700 45px "Public Sans"'].map((f) => document.fonts.load(f))).then(() => document.fonts.ready));
    await page.waitForFunction(() => [...document.images].every((i) => i.complete));
    await page.waitForTimeout(150);
    await page.screenshot({ path: out, clip: { x: 0, y: 0, width: 1200, height: 630 } });
    await page.close();
    console.log(`wrote ${path.relative(process.cwd(), out)} (${Math.round(fs.statSync(out).size / 1024)} KB)`);
  }
  for (const [file, size, art] of [['apple-touch-icon.png', 180, ticketSquare()], ['icon-32.png', 32, ticketTab()]]) {
    const out = path.join(__dirname, '..', 'public', file), page = await browser.newPage({ viewport: { width: size, height: size }, deviceScaleFactor: 1 });
    await page.setContent(`<body style="margin:0">${art.replace('<svg ', `<svg style="display:block" width="${size}" height="${size}" `)}`);
    await page.screenshot({ path: out, omitBackground: true });
    await page.close();
    console.log(`wrote ${path.relative(process.cwd(), out)} (${fs.statSync(out).size} bytes)`);
  }
  await browser.close();
})();

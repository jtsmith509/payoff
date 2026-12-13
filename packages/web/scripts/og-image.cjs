/**
 * The link-preview images (I150): a 1200×630 card composed from the built site, once for each site. The painted title
 * (BACKLOG 76, scenes) sits on the left, its ring under the lights, and the wordmark, the kicker (Beta or Demo) and the
 * tagline are set in the page's own faces in the painting's empty right half. Run after `pnpm build:web`; writes
 * packages/web/public/og.png (the beta) and og-demo.png (the public demo), which the build copies into the site as og.png.
 *
 *   node packages/web/scripts/og-image.cjs
 */
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

/** The painting's own night blue, sampled from its empty right half, so the card and the painting are one ground. */
const NIGHT = '#141f37';

(async () => {
  const site = fs.readFileSync(path.join(__dirname, '..', 'dist', 'site', 'index.html'), 'utf8');
  const browser = await chromium.launch();
  for (const mode of ['beta', 'demo']) {
    const out = path.join(__dirname, '..', 'public', mode === 'demo' ? 'og-demo.png' : 'og.png');
    const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1, colorScheme: 'light' });
    await page.setContent(site.replace(/<meta name="payoff-site" content="[a-z]+">/, `<meta name="payoff-site" content="${mode}">`), { waitUntil: 'load' });
    const ok = await page.evaluate(({ mode, NIGHT }) => {
      const title = JSON.parse(document.getElementById('scene-data').textContent).scenes.find((s) => s.id === 'title');
      if (!title) return false;
      // keep the page's styles (its typefaces are inlined in the body), drop everything else
      for (const el of [...document.body.children]) if (el.tagName !== 'STYLE') el.remove();
      document.body.style.cssText = `margin:0;width:1200px;height:630px;overflow:hidden;background:${NIGHT};position:relative`;
      const img = document.createElement('img');
      img.src = title.base;
      img.style.cssText = 'position:absolute;left:-104px;bottom:-4px;height:452px;'
        + '-webkit-mask-image:linear-gradient(to bottom,transparent 0,#000 16%);mask-image:linear-gradient(to bottom,transparent 0,#000 16%)';
      const col = document.createElement('div');
      col.style.cssText = 'position:absolute;right:56px;top:0;bottom:0;width:420px;display:flex;flex-direction:column;justify-content:center;align-items:flex-end;text-align:right;gap:14px';
      col.innerHTML = `<p style="margin:0;font-family:'Public Sans',sans-serif;font-weight:700;font-size:19px;letter-spacing:.3em;text-transform:uppercase;color:#d8b86a">Official program · ${mode === 'demo' ? 'Demo' : 'Beta'}</p>`
        + '<h1 style="margin:0;font-family:\'Big Shoulders Display\',sans-serif;font-weight:800;font-size:176px;line-height:.8;letter-spacing:-.01em;text-transform:uppercase;color:#f1e6cf">Payoff</h1>'
        + '<div style="width:300px;height:0;border-top:2px solid #d8b86a;border-bottom:1px solid #d8b86a;padding-top:3px"></div>'
        + '<p style="margin:0;font-family:\'Public Sans\',sans-serif;font-size:31px;line-height:1.25;color:#f1e6cf">Every feud. Every card.<br>Every crowd.</p>';
      document.body.append(img, col);
      return true;
    }, { mode, NIGHT });
    if (!ok) throw new Error('the built page carries no painted title: run pnpm art:scenes and pnpm build:web first');
    await page.evaluate(() => Promise.all(['800 176px "Big Shoulders Display"', '700 19px "Public Sans"', '400 31px "Public Sans"'].map((f) => document.fonts.load(f))).then(() => document.fonts.ready));
    await page.waitForFunction(() => [...document.images].every((i) => i.complete));
    await page.waitForTimeout(150);
    await page.screenshot({ path: out, clip: { x: 0, y: 0, width: 1200, height: 630 } });
    await page.close();
    console.log(`wrote ${path.relative(process.cwd(), out)} (${Math.round(fs.statSync(out).size / 1024)} KB)`);
  }
  await browser.close();
})();

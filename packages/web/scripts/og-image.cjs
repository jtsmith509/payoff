/**
 * The link-preview image (I150): the title screen at 1200×630 with the menu and footer hidden, rendered from the built
 * site. Run after `pnpm build:web`; writes packages/web/public/og.png, which the build copies into the site.
 *
 *   node packages/web/scripts/og-image.cjs
 */
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

(async () => {
  const site = path.join(__dirname, '..', 'dist', 'site', 'index.html');
  const out = path.join(__dirname, '..', 'public', 'og.png');
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1, colorScheme: 'light' });
  await page.setContent(fs.readFileSync(site, 'utf8'), { waitUntil: 'load' });
  await page.addStyleTag({ content: `
    .menu, .title-foot, [role="alert"] { display: none !important; }
    body { margin: 0; overflow: hidden; }
    #app { max-width: none !important; padding: 0 !important; }
    .title-screen { min-height: 630px !important; height: 630px; padding: 36px 0 0 !important; gap: 10px !important; align-content: start !important; }
    .title-word { font-size: 190px !important; line-height: .9 !important; }
    .tagline { font-size: 34px !important; }
    .kicker { font-size: 20px !important; }
  ` });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(200);
  await page.screenshot({ path: out, clip: { x: 0, y: 0, width: 1200, height: 630 } });
  await browser.close();
  console.log(`wrote ${path.relative(process.cwd(), out)} (${Math.round(fs.statSync(out).size / 1024)} KB)`);
})();

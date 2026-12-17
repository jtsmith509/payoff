/**
 * A one-off measurement (Promotion Mode, Task 5), not part of the suite. Drives the built page through a promotion's eight
 * seasons by Play ahead, logging the promotion's autosave size (characters in its storage key, description line included; packed since fix round 1, so these are the stored sizes)
 * at the end of each year, and writes the save at Week 415 to test-browser/fixtures/promo-w415.json (Task 9 loads it).
 *
 *   node packages/web/test-browser/measure-promotion.cjs packages/web/dist/payoff.html
 *
 * It takes many minutes. If it cannot reach Week 415 it says where it stopped and why (the page's own words) and exits 1.
 */
const { chromium } = require('playwright');
const http = require('http');
const fs = require('fs');
const path = require('path');

const html = process.argv[2];
if (!html) { console.error('usage: node measure-promotion.cjs <path to payoff.html>'); process.exit(2); }
const FIXTURE = path.join(__dirname, 'fixtures', 'promo-w415.json');
const TARGET_WEEK = 415;

const sizes = [];
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);

(async () => {
  const server = http.createServer((req, res) => {
    if (req.url === '/' || req.url.startsWith('/payoff')) { res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); res.end(fs.readFileSync(html)); return; }
    res.writeHead(404); res.end();
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const url = `http://127.0.0.1:${server.address().port}/payoff.html`;
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1100, height: 900 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(url);
  await page.evaluate(() => { for (const k of ['payoff-guide-done', 'payoff-seen-blowoff', 'payoff-seen-range']) localStorage.setItem(k, '1'); localStorage.setItem('payoff-match-show', 'off'); });
  await page.reload();

  const state = () => page.evaluate(() => {
    const last = localStorage.getItem('payoff-last');
    const raw = last ? localStorage.getItem(last) : null;
    if (!raw) return null;
    const nl = raw.indexOf('\n');
    let week = null;
    try { week = JSON.parse(window.__payoffUnpack(raw.slice(nl + 1))).world.week; } catch { /* unreadable */ }
    return { key: last, chars: raw.length, week };
  });
  const stop = async (why) => {
    const text = await page.evaluate(() => (document.querySelector('main, #app')?.innerText ?? document.body.innerText).replace(/\s+/g, ' ').slice(0, 1200));
    const ids = await page.evaluate(() => [...document.querySelectorAll('[id]')].filter((x) => x.offsetParent).map((x) => x.id).slice(0, 80).join(' '));
    log('STOPPED:', why, JSON.stringify(await state()));
    log('page says:', text);
    log('visible ids:', ids);
    log('sizes so far:', JSON.stringify(sizes));
    if (errors.length) log('page errors:', JSON.stringify(errors));
    await browser.close(); server.close();
    process.exit(1);
  };

  await page.click('#new-game');
  await page.click('#start-promotion');
  await page.waitForSelector('#draft-start', { timeout: 60000 });
  await page.click('#draft-start');
  await page.waitForSelector('#home-title', { timeout: 60000 });
  if (await page.$('#intro-close')) await page.click('#intro-close');
  log('started', JSON.stringify(await state()));

  let stalls = 0, lastWeek = -1;
  for (let loop = 0; loop < 4000; loop++) {
    const st = await state();
    if (st && st.week === lastWeek) stalls++; else { stalls = 0; lastWeek = st ? st.week : -1; }
    if (stalls > 12) await stop('the week stopped advancing');
    if (st && st.week >= TARGET_WEEK - 1 && !(await page.$('#year-review'))) {
      // Week 415 is the last week's desk (week index 414 played): the save as it stands is the one Task 9 loads.
      // The stored body is packed (src/packText.ts): the fixture is written as plain JSON.
      const raw = await page.evaluate((k) => localStorage.getItem(k), st.key);
      const data = await page.evaluate((r) => window.__payoffUnpack(r.slice(r.indexOf('\n') + 1)), raw);
      fs.mkdirSync(path.dirname(FIXTURE), { recursive: true });
      fs.writeFileSync(FIXTURE, data);
      sizes.push({ at: `Week ${st.week + 1} (the year 8 stop)`, chars: raw.length });
      log('reached Week 415:', JSON.stringify(st), 'fixture written,', data.length, 'characters of save');
      break;
    }
    if (await page.$('#year-review')) {
      const s = await state();
      sizes.push({ at: `year review after week ${s.week}`, chars: s.chars });
      log('year end', sizes.length, JSON.stringify(s));
      await page.click('[data-week-button]');
      await page.waitForSelector('#home-title, #recap, #results-screen', { timeout: 60000 });
      continue;
    }
    if (await page.$('#results-continue')) { await page.click('#results-continue'); await page.waitForTimeout(300); continue; }
    if (await page.$('#renewal-accept')) { await page.click('#renewal-accept'); await page.waitForTimeout(300); continue; }
    if (await page.$('#tv-decline')) { await page.click('#tv-decline'); await page.waitForTimeout(300); continue; }
    if (await page.$('#recap-decline')) { await page.click('#recap-decline'); await page.waitForTimeout(300); continue; }
    if (await page.$('#intro-close')) { await page.click('#intro-close'); continue; }
    if (await page.$('#sf-continue')) { await page.click('#sf-continue'); await page.waitForTimeout(300); continue; }
    // Play ahead lives in the week's desk (the Delegate… menu): open the desk by the week button, as a player does.
    if (!(await page.isVisible('#delegate-summary').catch(() => false)) && (await page.$('[data-week-button]'))) { await page.click('[data-week-button]'); await page.waitForSelector('#delegate-summary', { state: 'visible', timeout: 30000 }).catch(() => null); }
    if (await page.isVisible('#delegate-summary').catch(() => false)) {
      if (!(await page.$('#delegate-menu[open]'))) await page.click('#delegate-menu > summary');
      if (!(await page.$('#play-ahead[open]')) && (await page.$('#play-ahead summary'))) await page.click('#play-ahead summary');
      const near = st && st.week >= 52 * 7;
      const target = (await page.$('#play-target')) ? await page.$$eval('#play-target option', (os, want) => (want ? os.find((o) => o.value === want) : null)?.value ?? os.at(-1)?.value ?? null, near ? String(TARGET_WEEK) : null) : null;
      if (target !== null) {
        await page.selectOption('#play-target', target);
        log('play ahead to', target, 'from', JSON.stringify(st));
        await page.click('#play-go');
        await page.waitForSelector('#year-review, #recap, #results-screen, #renewal-accept, #tv-decline, #recap-decline', { timeout: 120000 }).catch(() => log('no stop within 2 minutes'));
        continue;
      }
    }
    // Anything else needs the player: take the office as proposed and run the week by delegation.
    if (await page.$('#recap')) { log('recap:', (await page.textContent('#recap')).replace(/\s+/g, ' ').slice(0, 160)); }
    if (await page.$('#delegate-run')) { await page.click('#delegate-run'); await page.waitForTimeout(500); continue; }
    if (await page.$('#confirm-owner')) { await page.click('#confirm-owner'); await page.waitForTimeout(500); continue; }
    await page.waitForTimeout(500);
  }
  const last = await state();
  if (!last || last.week < TARGET_WEEK - 1) await stop('did not reach Week 415');
  console.log('SIZES', JSON.stringify(sizes));
  if (errors.length) console.log('page errors:', JSON.stringify(errors));
  await browser.close();
  server.close();
})().catch((e) => { console.error(e); process.exit(1); });

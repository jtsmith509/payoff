/** Q66. Build web first, then pnpm exec tsx packages/cli/src/market-saves.ts */
import { fileURLToPath } from 'node:url';
import type { Browser, Page } from 'playwright';
import { unpackText } from '../../web/src/packText';

type Entries = Record<string, string>;
const promo = 'payoff-promo-', backup = 'payoff-save-backup-';
const body = (value: string) => value.slice(value.indexOf('\n') + 1);
const stores = (entries: Entries) => Object.entries(entries).filter(([k]) => k.startsWith(promo) || k.startsWith(backup));
export function measure(entries: Entries) {
  const items = stores(entries);
  const autos = items.filter(([key]) => key.startsWith(promo));
  if (autos.length !== 1 || items.some(([, v]) => !/^~z1:\d+:/.test(body(v)))) throw Error('Expected one packed career and its backups');
  const packed = body(autos[0]![1]);
  return {
    deflated: Number(packed.split(':')[1]), packed: packed.length, backups: items.length - 1,
    units: items.reduce((n, [key, value]) => n + key.length + value.length, 0),
  };
}

export function triples(sizes: number[]): number[] {
  const sums: number[] = [];
  sizes.forEach((a, i) => sizes.slice(i + 1).forEach((b, j) => {
    for (const c of sizes.slice(i + j + 2)) sums.push(a + b + c);
  }));
  return sums.sort((a, b) => a - b);
}

const origin = 'http://127.0.0.1:8466/';
const html = fileURLToPath(new URL('../../web/dist/payoff.html', import.meta.url));
async function open(browser: Browser) {
  const ctx = await browser.newContext({ serviceWorkers: 'block' });
  await ctx.route('**/*', r => r.request().url() === origin ? r.fulfill({ path: html }) : r.abort());
  await ctx.addInitScript(`
    for (const k of ['intro','motion','match-show']) localStorage.setItem('payoff-'+k,'off');
    localStorage.setItem('payoff-guide-done','1');
  `);
  const page = await ctx.newPage();
  page.setDefaultTimeout(15000);
  await page.goto(origin);
  return page;
}

async function playYear(page: Page) {
  const click = (s: string) => page.locator(s).first().click({ timeout: 120000 });
  for (let stops = 0; stops < 50; stops++) {
    if (await page.isVisible('#year-review')) return;
    if (await page.isVisible('#recap-decline')) {
      await click('#recap-decline');
    } else {
      if (await page.isVisible('#recap-close')) await click('#recap-close');
      if (!await page.isVisible('#delegate-summary')) await click('[data-week-button]');
      if (!await page.isVisible('#play-ahead summary')) await click('#delegate-summary');
      if (!await page.isVisible('#play-target')) await click('#play-ahead summary');
      await page.selectOption('#play-target', await page.locator('#play-target option').last().getAttribute('value') ?? '');
      await click('#play-go:visible, #play-office:visible');
    }
    await page.waitForSelector('#year-review, #recap, #replay', { timeout: 120000 });
    if (await page.isVisible('#replay') && !await page.isVisible('#year-review')) throw Error('Career closed early');
  }
  throw Error('Too many stops');
}

async function career(browser: Browser, seed: number) {
  const page = await open(browser);
  const rows = [];
  try {
    await page.click('#new-game');
    await page.click('#advanced summary');
    await page.fill('#seed', String(seed));
    await page.click('#start-promotion');
    await page.click('#draft-booker');
    await page.click('#draft-start');
    await page.click('#intro-close');
    for (let year = 1; year <= 8; year++) {
      await playYear(page);
      if ([1, 4, 8].includes(year)) {
        const saved = await page.evaluate<Entries>('Object.fromEntries(Object.entries(localStorage))');
        const data = body(stores(saved).find(([k]) => k.startsWith(promo))![1]);
        const { world } = JSON.parse(unpackText(data));
        if (world.week !== 52 * year || world.career.market !== 'living-v1' || world.identity.seed !== seed) throw Error('Wrong career');
        const loadMs: number[] = [];
        // Fresh tab for each read, same origin and unmodified storage. Exclude boot and the title screen.
        for (let trial = 0; trial < 3; trial++) {
          const tab = await page.context().newPage();
          await tab.goto(origin);
          await tab.waitForSelector('#continue');
          const start = performance.now();
          await tab.dispatchEvent('#continue', 'click');
          await tab.waitForSelector('#year-review');
          loadMs.push(Math.round(performance.now() - start));
          await tab.close();
        }
        rows.push({ seed, week: world.week, ...measure(saved), loadMs });
        console.error(JSON.stringify(rows.at(-1)));
        if (year === 8) return { rows, entries: Object.fromEntries(stores(saved)) };
      }
      await page.click('#review-continue');
    }
    throw Error('No final review');
  } catch (error) {
    console.error(seed, (await page.innerText('body')).slice(0, 780));
    throw error;
  } finally { await page.context().close(); }
}

async function main() {
  const { chromium } = await import('playwright');
  const browser = await chromium.launch();
  try {
    const results = [];
    for (const seed of [1, 2, 3, 4, 5]) results.push(await career(browser, seed));
    const page = await open(browser);
    // Probe only a fresh, private browser context. Leave real settings in place and write the largest actual three.
    const capacity = await page.evaluate<number>(`(() => {
      let lo = 0, hi = 16777216;
      while (lo + 1 < hi) {
        const n = Math.floor((lo + hi) / 2);
        try { localStorage.setItem('', 'x'.repeat(n)); lo = n; }
        catch (e) { if (e.name !== 'QuotaExceededError') throw e; hi = n; }
      }
      localStorage.removeItem('');
      return lo;
    })()`);
    for (const week of [52, 208, 416]) {
      const rows = results.map(r => r.rows.find(x => x.week === week)!);
      const sizes = triples(rows.map(r => r.units));
      console.log(JSON.stringify({ version: browser.version(), week, rows, capacity, sizes }));
    }
    const largest = results.sort((a, b) => measure(b.entries).units - measure(a.entries).units).slice(0, 3);
    const keys = largest.flatMap(x => Object.entries(x.entries));
    const fit = await page.evaluate((items: [string, string][]) => {
      for (const [k, v] of items) localStorage.setItem(k, v);
      return items.every(([k, v]) => localStorage.getItem(k) === v);
    }, keys);
    if (!fit || new Set(keys.map(([k]) => k)).size !== keys.length) throw Error('Combined snapshot mismatch');
    console.log(JSON.stringify({ storedTogether: largest.map(r => r.rows[0]!.seed), keys: keys.length }));
  } finally { await browser.close(); }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) void main();

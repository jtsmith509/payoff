/**
 * Browser regressions for the playable owner (Codex review, D114). Run after `pnpm build:web`:
 *   pnpm test:web
 * Uses the preinstalled Playwright and Chromium. Checks: the territory 2 win with a $3,000 production budget (and a
 * single click on Confirm after typing), the territory 172 setup failure, a refresh mid-decision, and blocked storage.
 */
const { chromium } = require('playwright');
const path = require('path');

const PAGE = 'file://' + path.join(__dirname, '..', 'dist', 'payoff-preview.html');
const failures = [];
const check = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) failures.push(what); };

async function fresh(browser, init) {
  const ctx = await browser.newContext({ viewport: { width: 1100, height: 900 } });
  if (init) await ctx.addInitScript(init);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(PAGE);
  return { ctx, page, errors };
}
const title = (page) => page.textContent('#desk-title');

(async () => {
  const browser = await chromium.launch();

  // 1. Territory 2: $3,000 production, then let the office decide every week. One click on Confirm must do it.
  {
    const { ctx, page, errors } = await fresh(browser);
    await page.click('#start-challenge');
    await page.waitForSelector('#desk-title', { timeout: 60000 });
    check(/budget/.test(await title(page)), 'week 40 opens with the office and the December budget');
    await page.fill('#prod', '3000');
    await page.fill('#promo', '0');
    await page.click('#confirm-owner');
    check(/cards/.test(await title(page)), 'a single click on Confirm after typing the budget moves on to the cards');
    for (let k = 0; k < 40 && !(await page.$('.verdict')); k++) {
      if (await page.$('#run-week')) await page.click('#run-week');
      else if (await page.$('#accept-rest')) await page.click('#accept-rest');
      else break;
    }
    const verdict = await page.textContent('.verdict').catch(() => '');
    check(/made it to December/.test(verdict), `territory 2 wins with $3,000 of production (${verdict.trim()})`);
    check(errors.length === 0, `no page errors (${errors.join('; ')})`);
    await ctx.close();
  }

  // 2. Territory 172 folds before the handover: back to the picker with an explanation.
  {
    const { ctx, page } = await fresh(browser);
    await page.fill('#seed', '172');
    await page.click('#start-seed');
    await page.waitForSelector('[role="alert"]', { timeout: 60000 });
    check(/out of business/.test(await page.textContent('[role="alert"]')), 'a territory that folds before the handover returns to the picker with a reason');
    await ctx.close();
  }

  // 3. A refresh mid-decision keeps the unsubmitted card edit.
  {
    const { ctx, page } = await fresh(browser);
    await page.click('#start-challenge');
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    await page.click('#confirm-owner');
    await page.waitForSelector('#loop-0-minutes');
    await page.fill('#loop-0-minutes', '11');
    await page.reload(); // the page resumes the saved game on load
    await page.waitForSelector('#loop-0-minutes');
    check((await page.inputValue('#loop-0-minutes')) === '11', 'an unsubmitted card edit survives a refresh');
    await ctx.close();
  }

  // 4. Blocked storage: the game runs, and the warning stays on screen.
  {
    const { ctx, page } = await fresh(browser, () => { Storage.prototype.setItem = () => { throw new Error('blocked'); }; });
    await page.click('#start-challenge');
    await page.waitForSelector('#desk-title', { timeout: 60000 });
    const alert = await page.textContent('[role="alert"]').catch(() => '');
    check(/isn't keeping a save/.test(alert), 'blocked storage shows a lasting warning on the play screen');
    await ctx.close();
  }

  await browser.close();
  if (failures.length) { console.error(`${failures.length} browser check(s) failed`); process.exit(1); }
  console.log('all browser checks passed');
})();

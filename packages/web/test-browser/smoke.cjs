/**
 * Browser regressions for the playable owner (Codex review, D114). Run after `pnpm build:web`:
 *   pnpm test:web
 * Uses the workspace's pinned Playwright. Checks: the territory 2 win with a $3,000 production budget (and a single click
 * on Confirm after typing), the territory 172 setup failure, a refresh mid-decision, blocked storage, several edits that
 * must all reach the approved card, a cross-bout trade, the Feuds file at weeks 47 and 51, a damaged nested save, and
 * the newly focused heading in view on a phone (D114, I111).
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
const saved = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('payoff-road-to-december')));
async function toCards(page) {
  await page.click('#start-challenge');
  await page.waitForSelector('#confirm-owner', { timeout: 60000 });
  await page.click('#confirm-owner');
  await page.waitForSelector('#approve-cards');
}
/** Play on the office's proposals until the desk shows `week` of the year. */
async function playTo(page, week) {
  for (let k = 0; k < 200; k++) {
    const w = await page.textContent('.ticker b');
    if (Number(w) >= week && !(await page.$('#run-week'))) return;
    if (await page.$('#run-week')) await page.click('#run-week'); else await page.click('#accept-rest');
  }
}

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
    await page.waitForSelector('[id$="-minutes"]');
    const minutesId = await page.$eval('[id^="loop-"][id$="-minutes"]', (el) => el.id);
    await page.fill(`#${minutesId}`, '11');
    await page.reload(); // the page resumes the saved game on load
    await page.waitForSelector(`#${minutesId}`);
    check((await page.inputValue(`#${minutesId}`)) === '11', 'an unsubmitted card edit survives a refresh');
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

  // 5. Several edits across the card all reach the saved draft, survive a refresh, and are what gets approved.
  {
    const { ctx, page } = await fresh(browser);
    await toCards(page);
    const ids = await page.$$eval('[id$="-minutes"]', (els) => els.map((e) => e.id));
    await page.fill(`#${ids[ids.length - 1]}`, '11'); // the loop opener (the editor lists the main event first)
    await page.fill(`#${ids[ids.length - 2]}`, '13');
    const finishId = ids[ids.length - 2].replace('-minutes', '-finish');
    await page.selectOption(`#${finishId}`, 'dq');
    await page.reload();
    await page.waitForSelector('#approve-cards');
    const v1 = await page.inputValue(`#${ids[ids.length - 1]}`), v2 = await page.inputValue(`#${ids[ids.length - 2]}`);
    await page.click('#approve-cards');
    const sv = await saved(page);
    const ms = sv.answers.cards.loop.matches;
    check(v1 === '11' && v2 === '13' && ms[0].minutes === 11 && ms[1].minutes === 13 && ms[1].finish === 'dq', `two lengths and a finish survive a refresh and are approved (${v1}, ${v2}; approved ${ms[0].minutes}, ${ms[1].minutes}, ${ms[1].finish})`);
    await ctx.close();
  }

  // 6. A cross-bout trade: both bouts change hands, and their winners follow the wrestlers.
  {
    const { ctx, page } = await fresh(browser);
    await toCards(page);
    const before = (await saved(page)).draft?.value ?? null;
    const swapIds = await page.$$eval('[id$="-swap0"]', (els) => els.map((e) => e.id));
    const opener = swapIds[swapIds.length - 1], second = swapIds[swapIds.length - 2];
    const target = await page.$eval(`#${second}`, (el) => el.value);
    await page.selectOption(`#${opener}`, target);
    const after = (await saved(page)).draft.value.loop.matches;
    const [m0, m1] = after;
    const ok = m0.wrestlers.includes(target) && !m1.wrestlers.includes(target) && m0.wrestlers.includes(m0.plannedWinner) && m1.wrestlers.includes(m1.plannedWinner);
    check(ok && before === null, 'a cross-bout trade moves the wrestler and both winners follow');
    const opts = await page.$$eval(`#${opener} option`, (os) => os.map((o) => o.value));
    check(!opts.includes(m0.wrestlers[1]), 'a swap menu never offers the bout\'s own opponent');
    await ctx.close();
  }

  // 7. The Feuds file at weeks 47 and 51 uses the engine's blowoff rule.
  {
    const { ctx, page } = await fresh(browser);
    await page.click('#start-challenge');
    await page.waitForSelector('#desk-title', { timeout: 60000 });
    await playTo(page, 47);
    const at47 = await page.textContent('aside');
    check(/Can be blown off (now|by December)/.test(at47), 'week 47: the Feuds file shows which feuds can reach December');
    await playTo(page, 51);
    const at51 = await page.textContent('aside');
    check(!/Won't be ready by December \(\d+ weeks by the tentpole; needs 4\)/.test(at51) || /Can be blown off now/.test(at51), 'week 51: a feud with four completed weeks shows as ready now');
    await ctx.close();
  }

  // 8. A damaged report inside a current save is turned away with a reason and a Discard button.
  {
    const { ctx, page } = await fresh(browser);
    await page.click('#start-challenge');
    await page.waitForSelector('#desk-title', { timeout: 60000 });
    await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('payoff-road-to-december')); s.reports = [{}]; localStorage.setItem('payoff-road-to-december', JSON.stringify(s)); });
    await page.reload();
    await page.waitForSelector('#discard-save', { timeout: 30000 }).catch(() => null);
    check(!!(await page.$('#discard-save')), 'a save with a damaged report shows why, with a Discard button');
    await ctx.close();
  }

  // 10. The running time: a card past its show's limit can't be approved, and says how much to cut (D116).
  {
    const { ctx, page } = await fresh(browser);
    await toCards(page);
    const ids = await page.$$eval('[id^="loop-"][id$="-minutes"]', (els) => els.map((e) => e.id));
    await page.fill(`#${ids[0]}`, '45');
    const text = await page.textContent('#loop-time');
    const disabled = await page.$eval('#approve-cards', (b) => b.disabled);
    await page.fill(`#${ids[0]}`, '20');
    const enabled = !(await page.$eval('#approve-cards', (b) => b.disabled));
    check(/Cut \d+ minute/.test(text) && disabled && enabled, `an overlong card can't be approved until it fits (${text.trim()})`);
    await ctx.close();
  }

  // 9. On a phone, approving the card brings the next decision's heading into view.
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await ctx.newPage();
    await page.goto(PAGE);
    await toCards(page);
    await page.click('#approve-cards');
    const box = await page.$eval('#desk-title', (el) => { const r = el.getBoundingClientRect(); return { top: r.top, bottom: r.bottom, h: window.innerHeight, focused: document.activeElement === el }; });
    check(box.focused && box.top >= -1 && box.bottom <= box.h, `the new heading is focused and in view on a phone (${JSON.stringify(box)})`);
    await ctx.close();
  }

  await browser.close();
  if (failures.length) { console.error(`${failures.length} browser check(s) failed`); process.exit(1); }
  console.log('all browser checks passed');
})();

// From the root, node docs/queue/reports/Q109/play.mjs [parent directory for transcripts]
// Play the local build. Never inspect the save, application state or network responses.
/* global document */
import console from 'node:console';
import process from 'node:process';
import { URL } from 'node:url';
import { compare } from './compare.mjs';
import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const out = mkdtempSync(join(process.argv[2] || tmpdir(), 'payoff-'));

console.log('Transcripts in', out);
execFileSync('pnpm', ['build:web'], { stdio: 'inherit' });
const url = 'http://127.0.0.1/';
const root = resolve('packages/web/dist/site');
const trips = {
  P: [306, 'standard', 390, 844, 1, 30, ''],
  R: [333, 'easy', 1280, 800, 40, 51, 'road-to-december'],
  C: [339, 'hard', 320, 568, 1, 38, 'channel-6'],
  B: [331, 'standard', 390, 844, 14, 25, 'first-champion'],
};
// The digit selects the winner in screen order. Use a draw at the start,
// a full card next, then call every main event, rotating later finishes.
const calls = {
  P: '0draw full 2dq 1clean 1dirty 2clean 1clean 2clean 0draw 1dq 1dirty 1clean',
  R: '0draw full 2clean 1dq 1dirty 1clean 2clean 2dirty 2clean 1dirty 2clean 1clean',
  C: '0draw full 1dirty 2dq 1clean 2dirty 2dirty 1clean 2dirty 1clean 1dirty 1clean',
};
const browser = await chromium.launch({ args: ['--mute-audio'] });
async function play(k) {
  const [seed, difficulty, width, height, first, last, story] = trips[k];
  const keys = k === 'R';
  const ctx = await browser.newContext({
    viewport: { width, height },
    hasTouch: !keys,
    isMobile: !keys,
    reducedMotion: 'reduce',
    serviceWorkers: 'block',
  });
  const p = await ctx.newPage();
  p.setDefaultTimeout(10000);
  p.on('pageerror', (e) => {
    console.error(k, e.message);
    process.exitCode = 1;
  });
  await p.route(/^https?:/, (route) => {
    const ref = route.request().url();
    if (!ref.startsWith(url)) return route.abort();
    const f = resolve(root, ref === url ? 'index.html' : new URL(ref).pathname.slice(1));
    if (!f.startsWith(root + '/') || !existsSync(f)) return route.abort();
    return route.fulfill({ path: f });
  });
  const loc = (id) =>
    p.locator((id.startsWith('[') || id.startsWith('summary') ? id : '#' + id) + ':visible').first();
  const has = (id) => loc(id).isVisible();
  const text = () => p.locator('body').innerText();
  const wait = (ms) => p.waitForTimeout(ms);
  let w = first,
    data = {},
    moves = [];
  const path = (suffix) => join(out, k + w + suffix);
  async function read(name) {
    data[name] = await text();
    if (['after', 'archive', 'books', 'stopped', 'home'].includes(name))
      writeFileSync(path('.json'), JSON.stringify({ ...data, moves }, null, 2));
  }
  const options = () =>
    p
      .locator('button:enabled:visible,input:visible,summary:visible')
      .evaluateAll((es) =>
        es
          .filter((e) => !document.querySelector('dialog[open]') || e.closest('dialog[open]'))
          .map((e) => e.id || e.innerText.slice(0, 30)),
      );
  async function hit(...ids) {
    for (const id of ids) {
      const el = typeof id === 'string' ? loc(id) : id;
      const label = await el.evaluate((e) => e.id + ' ' + e.innerText.replace(/\s+/g, ' ').slice(0, 72));
      if (/feedback/i.test(label)) throw Error('Unexpected control');
      moves.push(label);
      if (
        /^(tab-|more-open|goals-open|campaign-close|feud-toggle-|feud-sheet-close|roster-board-|talent-|dialog-close)/.test(
          label,
        )
      )
        await el.evaluate((e) => e.click());
      else if (keys && !/^(match-|scenario-|plan-kind-)/.test(label)) await el.press('Enter');
      else if (keys) await el.click();
      else if (/^(results-continue)/.test(label)) await el.tap();
      else await el.evaluate((e) => e.click());
    }
  }
  async function maybe(id) {
    if (await has(id)) {
      await hit(id);
      return true;
    }
    return false;
  }
  async function tab(id) {
    if (!(await has('tab-' + id))) await hit('more-open');
    await hit('tab-' + id);
  }
  async function menu() {
    await p.locator('#intro-press:visible,#intro-skip:visible,#new-game:visible').first().waitFor();
    if (await maybe('intro-press')) await wait(620);
    await p.locator('#intro-skip:visible,#new-game:visible').first().waitFor();
    if (await maybe('intro-skip')) await wait(640);
    await loc('new-game').waitFor();
    await wait(240);
  }
  async function transfer() {
    await hit('finish-draw');
    await wait(260);
    if (!(await has('call-lock:enabled'))) await hit('finish-draw');
    await p.setViewportSize({ width: height, height: width });
    await wait(120);
    await p.setViewportSize({ width, height });
    await read('draw');
    await p.reload();
    await menu();
    await hit('load-game');
    const file = p.waitForEvent('download');
    await hit('[id^=export-]');
    await p.locator('#import-file').setInputFiles(await (await file).path());
    await hit('[id^=pick-slot-]', '[id^=load-slot-]');
    await wait(350);
    await maybe('intro-close');
    if (!(await has('call-lock'))) await hit('week-call');
    await wait(130);
    await read('restored');
  }
  async function full() {
    const [pair, winner, finish, minutes] = {
      R: ['C0005-C0017', 'C0005', 'dirty', 24],
      P: ['C0016-C0019', 'C0019', 'dirty', 20],
      C: ['C0007-C0014', 'C0014', 'dirty', 19],
    }[k];
    await hit(
      'call-change',
      'change-feud',
      'match-' + pair,
      'mu-book',
      'winner-' + winner,
      'finish-' + finish,
      'minutes-' + minutes,
    );
    await read('weak');
    await hit('lock-bout');
    for (const pick of keys
      ? ['2dq', '1clean', '2dirty', '2clean']
      : ['1dirty', '2clean', '1clean', '2clean', '1clean']) {
      await maybe('book-next');
      await maybe('mu-book');
      await hit(p.locator('[id^=winner-]:visible').nth(+pick[0] - 1), 'finish-' + pick.slice(1));
      if (await has('feud-continue')) await loc('feud-continue').check();
      const lengths = (await options()).filter((x) => x.startsWith('minutes-'));
      const ideal = p.locator('[id^=minutes-]:visible').filter({ hasText: /ideal/i }).first();
      if (await ideal.isVisible()) await hit(ideal);
      else if (lengths.length) await hit(lengths[1] || lengths[0]);
      await hit('lock-bout');
    }
  }
  async function office() {
    if (!(await has('confirm-owner'))) {
      if (!(await maybe('week-answer'))) await tab('office');
      await maybe('office-reopen');
    }
  }
  async function rivalry() {
    await office();
    for (let i = 0; i < { P: 5, R: 3, C: 4 }[k]; i++) await hit('price-down');
    await read('lower');
    await hit('confirm-owner');
    await wait(100);
    await maybe('panel-close');
    await office();
    await maybe('panel-close');
    await tab('roster');
    const [turn, pair, route] = {
      P: ['C0019', 'C0014-C0023', 'trade'],
      R: ['C0017', 'C0014-C0032', 'hold'],
      C: ['C0014', 'C0004-C0015', 'escape'],
    }[k];
    await hit('roster-board-' + (keys ? 'tr' : 'row') + '-' + turn, 'turn-' + turn);
    await maybe('talent-sheet-close');
    await tab('feuds');
    await hit('feud-start', 'feud-start-pick-' + pair, 'feud-route-' + pair + '-' + route);
    await wait(100);
    await read('proposal');
    await hit('feud-start-go');
    await read('plan');
    await maybe('feud-sheet-close');
    await tab('home');
    await hit('week-answer');
    await read('changes');
    await hit('confirm-owner');
    await wait(180);
    await maybe('confirm-owner');
    await wait(180);
  }
  async function survey() {
    await read('home');
    if (await maybe('report-home')) {
      await read('report');
      await p.keyboard.press('Escape');
    }
    if (await maybe('goals-open')) {
      await read('goals');
      await hit('campaign-close');
    }
    await tab('office');
    await read('desk');
    await maybe('panel-close');
    await tab('circuit');
    await read('circuit');
    await tab('roster');
    await read('roster');
    const names = await p
      .locator('[id^=roster-board-row-]:visible,[id^=roster-board-tr-]:visible')
      .evaluateAll((es) => es.map((e) => [e.id, e.innerText]));
    data.names = names;
    const files = names.filter(
      ([id, s], i) =>
        !i ||
        /away|injur|out until|out for|hurt|Kincaid|Champion/i.test(s) ||
        moves.some((m) => m.includes('turn-' + id.split('-').at(-1))),
    );
    for (const [id] of files) {
      await hit(id);
      const who = id.split('-').at(-1);
      await read('card' + who);
      await hit('talent-open-file');
      await read('file' + who);
      await hit('dialog-close');
      await maybe('talent-sheet-close');
    }
    await tab('feuds');
    await read('feuds');
    const pairs = await p
      .locator('[id^=feud-toggle-]:visible')
      .evaluateAll((es) =>
        es.map((e) => [e.id, e.innerText, (e.closest('tr,li') || e.parentElement.parentElement).innerText]),
      );
    data.pairs = pairs;
    for (const [id] of pairs.filter(([id], i) => !i || /C0014-C0032|C0014-C0023|C0004-C0015/.test(id))) {
      if ((await loc(id).getAttribute('aria-expanded')) !== 'true') await hit(id);
      await read(id);
      if (k === 'C' && (await maybe('[id^=feud-last-]'))) {
        await read('last-' + id);
        await hit('dialog-close');
      }
      await maybe('feud-sheet-close');
    }
    await tab('home');
  }
  async function call() {
    await hit('week-call');
    await read('call');
    if (w === first && k !== 'B') await transfer();
    const pick =
      (k === 'B' && (w === 21 || w === 25) ? '1clean' : null) ||
      calls[k]?.split(' ')[w - first] ||
      (w % 4 === 2 ? '2dirty' : w % 4 === 1 ? '2dq' : '1clean');
    if (pick === 'full') return full();
    if ((k === 'P' && w === 4) || (!keys && w === 8)) await maybe('[id^=plan-fix-]');
    if (keys && w === 43) await maybe('call-keep');
    const winners = p.locator('[id^=winner-]:visible');
    if (+pick[0] && (await winners.count()) === 2) await hit(winners.nth(+pick[0] - 1));
    const finish = 'finish-' + pick.slice(1);
    if (pick === '0draw' && w === first) {
      if (!/Time-limit draw\n.*\n✓ Selected/.test(data.restored)) throw Error('Draw lost on import');
    } else if (await has(finish + ':enabled')) await hit(finish);
    else await hit('finish-clean');
    await loc('call-lock:enabled').waitFor();
    await read('choice');
    await hit('call-lock');
    await wait(100);
  }
  async function run() {
    for (let i = 0; i < 32; i++) {
      const ids = await options();
      if (ids.includes('results-continue')) return;
      if (ids.includes('tv-accept') && !(await loc('tv-accept').isChecked())) {
        await hit('tv-accept');
        continue;
      }
      const action = [
        'plan-anyway',
        'moment-safe',
        'refusal-pay',
        'renewal-accept',
        'confirm-owner',
        'ms-skip',
        'sf-continue',
        'approve-run',
        'run-week',
        'broadcast-air',
        'week-answer',
        'week-call',
      ].find((id) => ids.includes(id));
      if (!action) {
        await wait(135);
        continue;
      }
      if (action === 'week-call') {
        await call();
        continue;
      }
      if (action === 'broadcast-air') {
        const pitch = w % 3 === 0 ? 'audience' : w % 3 === 1 ? 'show' : 'feud';
        await maybe('air-pick-' + pitch + ':enabled');
      }

      if (action === 'renewal-accept' && keys) {
        await hit('renewal-counter');
        continue;
      }
      if (action === 'renewal-accept' && k === 'P' && w === 11) {
        await hit('renewal-let-go');
        continue;
      }
      await read(action);
      await hit(action);
      await wait(55);
    }
    throw Error('No way forward');
  }
  try {
    await p.goto(url);
    await menu();
    await hit('new-game');
    if (story) await hit('scenario-' + story);
    await loc('difficulty-' + difficulty).evaluate((e) => e.click());
    await hit('summary:has-text("Advanced")');
    await loc('seed').fill(String(seed));
    await hit(story ? 'start-scenario' : 'start-promotion');
    if (!story) await hit('draft-start');
    await wait(410);
    await maybe('intro-close');
    for (; w <= last; w++) {
      if (w !== first) {
        data = {};
        moves = [];
      }
      await maybe('intro-close');
      await survey();
      if (w === first) {
        await office();
        if (k === 'B') await hit('commission-on');
        else for (let i = 0; i < { P: 5, R: 3, C: 4 }[k]; i++) await hit('price-up');
        await read('office');
        await hit('confirm-owner');
        await wait(350);
      }
      if (w === first + 2 && k !== 'B') await rivalry();
      await run();
      await read('paper');
      if (await maybe('[id^=open-bout-p]')) {
        await read('bout');
        await hit('dialog-close');
      }
      await p.evaluate(() => document.querySelectorAll('details:not([open])>summary').forEach((e) => e.click()));
      await read('nights');
      console.log(k, w, data.paper.match(/.*paid .* gate .* net/)?.[0]);
      await hit('results-continue');
      await wait(175);
      await read('after');
      if (w !== last || k === 'P') {
        await tab('books');
        await read('books');
        if (await maybe('books-week-' + w)) {
          await read('archive');
          await hit('dialog-close');
        }
        await tab('home');
      }
    }
  } catch (err) {
    await read('stopped');
    console.error(k, w, err.message.slice(0, 230), moves.slice(-4), (await options()).slice(-28));
    process.exitCode = 1;
  } finally {
    await ctx.close();
  }
}
try {
  await Promise.all(Object.keys(trips).map(play));
} finally {
  await browser.close();
}
if (!process.exitCode) compare(out, trips);

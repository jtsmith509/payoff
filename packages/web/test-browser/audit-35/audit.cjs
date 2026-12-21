/**
 * Reproduce the phone audit against the local web build. See the audit for the evidence and limitations.
 *   pnpm build:web
 *   node packages/web/test-browser/audit-35/audit.cjs
 * ONLY=road-320 or EXTRAS=drafts filters to matching cases. CHROMIUM overrides the executable.
 * PNGs are replaced on rerun. A completed probe can demonstrate a defect, see its measurements.
 */
const { URL } = require('node:url');
const { chromium } = require('playwright');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const assert = require('node:assert/strict');
const { parseHeaders } = require('../../scripts/site-server.cjs');
const site = path.resolve(__dirname, '../../dist/site');
const output = path.resolve(__dirname, '../../../../design/phone-audit-35');
const sizes = [
  [320, 568],
  [360, 800],
  [390, 844],
  [430, 932],
  [667, 375],
  [844, 390],
  [768, 1024],
  [1024, 768],
];
const viewport = ([width, height]) => ({ width, height });

async function serve() {
  const headers = parseHeaders(fs.readFileSync(path.join(site, '_headers'), 'utf8'));
  const html = fs.readFileSync(path.join(site, 'index.html'), 'utf8');
  const server = http.createServer((req, res) => {
    const route = new URL(req.url, 'http://localhost').pathname;
    if (route === '/' || route === '/demo') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', ...headers['/*'] });
      return res.end(
        route === '/' ? html : html.replace('name="payoff-site" content="beta"', 'name="payoff-site" content="demo"'),
      );
    }
    const asset = /^\/(finishes|flashes|sounds)\/[\w.-]+$/.exec(route);
    if (asset && fs.existsSync(path.join(site, route))) {
      res.writeHead(200, {
        'Content-Type': asset[1] === 'sounds' ? 'audio/mpeg' : 'image/webp',
        ...headers['/' + asset[1] + '/*'],
      });
      return fs.createReadStream(path.join(site, route)).pipe(res);
    }
    res.writeHead(404).end();
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  return server;
}
const chromiumPath =
  process.env.CHROMIUM || (fs.existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : chromium.executablePath());
const only = process.env.EXTRAS;
let url, browser;
async function fresh(size, demo = false) {
  const ctx = await browser.newContext({ viewport: viewport(size), isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
  ctx.setDefaultTimeout(12000);
  const p = await ctx.newPage();
  ctx.on('weberror', (e) => {
    console.error('PAGE ERROR', e.error());
    process.exitCode = 1;
  });
  await p.goto(url + (demo ? 'demo' : ''));
  return p;
}
const fixture = (file) => path.join(__dirname, '../fixtures', file);
const first = (p, s) => p.locator(s).first();
async function tap(p, ...actions) {
  for (const s of actions) {
    if (typeof s === 'number')
      await p.waitForTimeout(s); // UI's guard against double taps
    else if (p.run === 'lifecycle') await first(p, s).click();
    else await first(p, s).tap();
  }
}
async function settle(p) {
  await p.evaluate(async () => {
    await document.fonts.ready;
    await new Promise((r) => window.requestAnimationFrame(() => window.requestAnimationFrame(r)));
  });
}
async function shot(p, file) {
  await settle(p);
  await p.screenshot({ path: path.join(output, file + '.png') });
}
async function saved(p) {
  return p.evaluate(() => {
    const k = localStorage.getItem('payoff-last') || 'payoff-road-to-december';
    const raw = localStorage.getItem(k);
    const g = JSON.parse(k.startsWith('payoff-promo-') ? window.__payoffUnpack(raw.slice(raw.indexOf('\n') + 1)) : raw);
    return { week: g.world.week, reports: g.reports.length, size: raw.length, scenario: g.scenario.id };
  });
}
async function scan(p, screen) {
  await settle(p);
  // Dimensions only flag candidates. Labels and CSS pseudo-elements can enlarge a real target.
  const info = await p.evaluate(() => {
    const h = (sel) => Math.round(document.querySelector(sel)?.getBoundingClientRect().height || 0);
    const small = new Set();
    const root = document.querySelector('dialog[open]') || document;
    for (const e of root.querySelectorAll('button,summary,input,select,a[href],textarea')) {
      const r = e.getBoundingClientRect();
      if (!r.width || !r.height || e.disabled || (e.closest('details:not([open])') && !e.matches('summary'))) continue;
      if (r.width < 44 || r.height < 44)
        small.add(
          (e.id || e.className || e.tagName).replace(/-C\d+/g, '') + '@' + Math.round(r.width) + 'x' + Math.round(r.height),
        );
    }
    const clipped = [...document.querySelectorAll('table')]
      .filter((e) => e.offsetWidth && e.offsetWidth > e.parentElement.clientWidth + 1)
      .map((e) => [e.className, e.offsetWidth, e.parentElement.clientWidth]);
    const action = root.querySelector('[data-week-button]');
    const r = action?.getBoundingClientRect();
    const hit = r && action.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
    return {
      focus: document.activeElement.id,
      overflow: document.documentElement.scrollWidth - window.innerWidth,
      clipped,
      action: action && [action.id, hit],
      room: window.innerHeight - h('.week-dock') - h('header.topbar'),
      small: [...small].slice(0, 28),
    };
  });
  console.log(JSON.stringify({ case: p.run, screen, ...info }));
}
async function tab(p, name) {
  if (['books', 'inbox'].includes(name) && (await p.isVisible('#more-open'))) await tap(p, '#more-open');
  await tap(p, '#tab-' + name);
  await scan(p, name);
}
async function start(p, mode) {
  if (mode === 'sandbox') {
    // Retired "A Year from Scratch" is still playable. Use the same unmodified save as sandboxRun in smoke.
    await p.evaluate(
      (raw) => localStorage.setItem('payoff-road-to-december', raw),
      fs.readFileSync(fixture('sandbox-week1-0.68.0.json'), 'utf8'),
    );
    await p.reload();
    await tap(p, '#continue');
  } else {
    await tap(p, '#new-game');
    if (mode === 'road') await tap(p, '#scenario-road-to-december', '#start-scenario');
    else {
      await tap(p, '#start-promotion');
      await p.waitForSelector('#draft-start', { timeout: 30000 });
      await scan(p, 'draft');
      await tap(p, '#draft-start');
    }
  }
  await p.waitForSelector('#home-title', { state: 'attached', timeout: 30000 });
  await scan(p, 'home');
  if (await p.isVisible('#intro-close')) await tap(p, '#intro-close');
}
async function call(p) {
  await tap(p, '#week-answer', 670);
  await scan(p, 'office');
  if (p.run.startsWith('road-')) await hits(p, '#price-up');
  await tap(p, '#confirm-owner', '#week-call', 670);
  await scan(p, 'call');
  await tap(p, '#step-winner .step-opt', '#finish-clean');
}
async function visit(p) {
  await tab(p, 'roster');
  await tap(p, 'button.name[data-wrestler]');
  await scan(p, 'file');
  await tap(p, '#dialog-close');
  await tab(p, 'inbox');
  await tab(p, 'feuds');
  await tab(p, 'books');
  await tap(p, '#jump-books-records');
  await p.reload();
  await tap(p, '#load-game');
  await scan(p, 'load');
  await tap(p, '#load-back', '#title-info');
  await scan(p, 'settings');
  await tap(p, '#settings-back', '#continue');
  await p.waitForSelector('#home-title', { state: 'attached' });
}
async function route(p, size, mode) {
  p.run = mode + '-' + size.join('x');
  await start(p, mode);
  const before = await saved(p);
  await call(p);
  await tap(p, 670, '#call-lock');
  await p.waitForSelector('#approve-run');
  await scan(p, 'approval');
  if (mode === 'road') await hits(p, '#approve-run');
  await tap(p, 670, '#approve-run');
  await p.waitForSelector('#results-continue', { timeout: 30000 });
  const after = await saved(p);
  assert.equal(after.week, before.week + 1);
  assert.equal(after.reports, before.reports + 1);
  await scan(p, 'paper');
  if (mode === 'road') await shot(p, 'courier-' + size.join('x'));
  await tap(p, 670, '#results-continue');
  await p.waitForSelector('#home-title', { state: 'attached' });
  if (mode === 'road') await visit(p);
  assert.equal((await saved(p)).week, after.week);
  console.log('FINISHED', p.run, before, after);
}
async function run() {
  fs.mkdirSync(output, { recursive: true });
  const server = await serve();
  url = 'http://127.0.0.1:' + server.address().port + '/';
  browser = await chromium.launch({ executablePath: chromiumPath });
  console.log(
    'Chromium',
    browser.version(),
    'build',
    fs.readFileSync(path.join(site, 'index.html'), 'utf8').match(/payoff-build" content="([^"]+)/)?.[1],
  );
  try {
    const cases = only
      ? []
      : sizes
          .flatMap((size) => ['road', 'sandbox', 'promotion'].map((mode) => [size, mode]))
          .filter(([size, mode]) => new RegExp(process.env.ONLY || '.').test(mode + '-' + size[0]));
    async function worker() {
      while (cases.length) {
        const [size, mode] = cases.shift();
        const p = await fresh(size);
        try {
          await route(p, size, mode);
        } catch (e) {
          console.error('ERROR', p.run, e.message);
          await shot(p, 'error-' + p.run);
          process.exitCode = 1;
        } finally {
          await p.context().close();
        }
      }
    }
    await Promise.all([worker(), worker()]);
    if (only || !process.env.ONLY) await extras();
  } finally {
    await browser.close();
    server.close();
  }
}

// Additional evidence. Reproduce current defects, don't mask them with a click forced through an overlay.
async function extras() {
  for (const [test, index] of [
    [navigation, 2],
    [manual, 0],
    [drafts, 2],
    [keyboard, 4],
    [bookmarks, 4],
    [tablet, 6],
    [cover, 0],
    [late, 1],
    [pause, 2],
  ]) {
    if (only && !new RegExp(only).test(test.name)) continue;
    const p = test === pause ? null : await fresh(sizes[index], test === cover);
    if (p) p.run = test.name;
    try {
      await test(p);
      console.log('DONE', test.name);
    } catch (e) {
      console.error('ERROR', test.name, e);
      if (p) await shot(p, 'error-' + test.name);
      process.exitCode = 1;
    } finally {
      if (p) await p.context().close();
    }
  }
}
async function drafts(p) {
  const picks = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('payoff-roster-draft'))?.picks);
  const resume = async (page) => {
    await page.reload();
    await tap(page, '#resume-draft');
    await page.waitForSelector('#draft-start');
  };
  await tap(p, '#new-game', '#start-promotion');
  await p.waitForSelector('#draft-start');
  const q = await p.context().newPage();
  await q.goto(url);
  await tap(q, '#resume-draft');
  await q.waitForSelector('#draft-start');
  await p.bringToFront();
  await tap(p, '#draft-pick-C0004');
  const edited = await picks(p);
  assert(edited.includes('C0004'));
  await first(p, '#draft-pick-C0004').evaluate((e) => e.scrollIntoView({ block: 'center' }));
  await shot(p, 'draft-added');
  await q.bringToFront();
  await tap(q, '#draft-pick-C0028');
  await resume(q);
  await first(q, '#draft-pick-C0004').evaluate((e) => e.scrollIntoView({ block: 'center' }));
  await shot(q, 'draft-stale');
  const stale = await picks(q);
  assert(!stale.includes('C0004'));
  console.log(
    'Other tab replaced',
    edited.filter((id) => !stale.includes(id)),
    stale,
  );
  await q.close();
  await p.bringToFront();
  await tap(p, '#draft-clear', '#draft-pick-C0028');
  await resume(p);
  assert.deepEqual(await picks(p), ['C0028']);
  await shot(p, 'draft-resumed');
  await tap(p, '#draft-back');
  console.log('Back left', await picks(p));
  await p.reload();
  await shot(p, 'draft-gone');
  assert(!(await p.isVisible('#resume-draft')));
  await tap(p, '#new-game', '#start-promotion', '#draft-clear', '#draft-pick-C0028');
  await p.reload();
  await tap(p, '#new-game', '#start-promotion');
  await p.waitForSelector('#draft-start');
  await resume(p);
  assert.equal((await picks(p)).length, 14);
  console.log('New promotion replaced picks', await picks(p));
  await shot(p, 'draft-replaced');
  // A failure isolated to this key, after a successful write, in a disposable origin.
  await p.evaluate(() => {
    const set = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k, v) {
      if (k === 'payoff-roster-draft') throw new window.DOMException('Test quota', 'QuotaExceededError');
      return set.call(this, k, v);
    };
  });
  await tap(p, '#draft-clear', '#draft-pick-C0004');
  console.log('Failed write', await picks(p), await p.locator('[role=alert]:visible').allTextContents());
  await shot(p, 'draft-quota');
  await resume(p);
  assert.equal((await picks(p)).length, 14);
  await shot(p, 'draft-rollback');
}
async function keyboard(p) {
  await start(p, 'road');
  await tap(p, '#tab-roster', '#roster-board-search');
  // Model a browser which resizes its layout viewport. No OS keyboard in headless Chromium.
  await p.setViewportSize({ width: 667, height: 145 });
  await p.keyboard.type('Logan');
  await p.waitForTimeout(250);
  const measure = () =>
    p.evaluate(() => {
      const active = document.activeElement,
        r = active.getBoundingClientRect();
      const dock = document.querySelector('.week-dock').getBoundingClientRect();
      return {
        id: active.id,
        field: [r.top, r.bottom],
        dock: dock.top,
        hit: document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)?.className,
      };
    });
  console.log('Keyboard', await measure());
  await shot(p, 'keyboard');
  await p.setViewportSize({ width: 667, height: 175 });
  await p.evaluate(() => (document.body.style.zoom = '1.5'));
  await p.keyboard.press('Backspace');
  await p.waitForTimeout(250);
  console.log('Keyboard enlarged', await measure());
  await shot(p, 'keyboard-large');
}
async function bookmarks(p) {
  await start(p, 'road');
  await call(p);
  await tap(p, 670, '#call-lock', 670, '#approve-run', 800, '#results-continue');
  await tab(p, 'books');
  await tap(p, '#jump-books-records');
  await shot(p, 'records');
  for (let i = 0; i < 10; i++) {
    await p.keyboard.press('Tab');
    await settle(p);
  }
  for (let i = 0; i < 10; i++) {
    await p.keyboard.press('Shift+Tab');
    await settle(p);
    const state = await p.evaluate(() => {
      const e = document.activeElement,
        r = e.getBoundingClientRect();
      return [e.id, r.top, document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)?.closest('button,nav')?.id];
    });
    console.log('Reverse', state);
    if (state[0] !== state[2]) {
      await shot(p, 'records-hidden');
      return;
    }
  }
  throw new Error('No hidden focus in the Records sequence');
}
async function hits(p, selector) {
  const e = first(p, selector);
  await e.evaluate((x) => x.scrollIntoView({ block: 'center', inline: 'nearest' }));
  await settle(p);
  const res = await e.evaluate((x) => {
    const r = x.getBoundingClientRect(),
      offsets = [-21, -10, 0, 10, 21];
    const hit = (a, b) => x.contains(document.elementFromPoint(r.x + r.width / 2 + a, r.y + r.height / 2 + b));
    return {
      width: r.width,
      height: r.height,
      center: hit(0, 0),
      points: offsets.flatMap((a) => offsets.map((b) => hit(a, b))).filter(Boolean).length,
    };
  });
  console.log('Target', p.viewportSize().width, selector, JSON.stringify(res));
}
async function tablet(p) {
  await start(p, 'road');
  await hits(p, '#tab-inbox');
  await tap(p, '#week-answer', 670);
  await hits(p, '#price-up');
  await shot(p, 'office');
  await tap(p, '#confirm-owner', '#week-call', 670, '#step-winner .step-opt', '#finish-clean');
  for (const i of [7, 6]) {
    await p.setViewportSize(viewport(sizes[i]));
    await p.waitForTimeout(320);
    console.log(
      'Rotated',
      sizes[i],
      await p.evaluate(() => [document.activeElement.id, document.querySelector('#finish-clean')?.getAttribute('aria-pressed')]),
    );
    if (!(await p.isVisible('#call-lock'))) await tap(p, '#week-call', 670);
    assert.equal(await p.getAttribute('#finish-clean', 'aria-pressed'), 'true');
  }
  await tap(p, 670, '#call-lock', 670, '#approve-run', 800, '#results-continue');
  await tab(p, 'feuds');
  await shot(p, 'feuds');
  await first(p, 'table.sim-table').evaluate((x) => (x.parentElement.scrollLeft = x.offsetWidth));
  await shot(p, 'feuds-right');
  await tab(p, 'books');
  await shot(p, 'books');
  await hits(p, '#jump-books-records');
  await hits(p, '#visit-40-Mon-Port-Quinlan');
  await tap(p, '#tab-roster');
  await first(p, '#roster-board-search').fill('Logan');
  await tap(p, 'button.name[data-wrestler]');
  await hits(p, '#card-view-feud');
  await shot(p, 'talent');
  await p.keyboard.press('Escape');
  console.log(
    'File return',
    await p.evaluate(() => [
      document.activeElement.textContent.slice(0, 30),
      document.querySelector('#roster-board-search')?.value,
    ]),
  );
}
async function cover(p) {
  for (const colorScheme of ['dark', 'light']) {
    await p.emulateMedia({ colorScheme });
    for (const size of sizes) {
      await p.setViewportSize(viewport(size));
      await settle(p);
      const result = await p.evaluate(() => [
        window.innerWidth,
        document.documentElement.scrollWidth,
        document.documentElement.scrollHeight,
        ...['#play-demo', '#new-game', '#title-info'].map((s) => document.querySelector(s).getBoundingClientRect().bottom),
      ]);
      console.log('Cover', colorScheme, result);
    }
  }
  await p.setViewportSize(viewport(sizes[2]));
  if (!(await p.isChecked('#guide-on'))) await tap(p, '.guide-setting');
  await tap(p, '#play-demo');
  await p.waitForSelector('#call-lock', { timeout: 30000 });
  await tap(p, 670, '#step-winner .step-opt', '#finish-dirty');
  await p.reload();
  await tap(p, '#load-game', '#load-auto');
  await p.waitForSelector('#finish-dirty[aria-pressed=true]');
  await tap(p, 670, '#call-lock');
  assert.equal(await p.locator('#demo-review li').count(), 6);
  await tap(p, 670, '#approve-run', 800, '#results-continue');
  console.log('Guide', await saved(p));
}
async function manual(p) {
  await start(p, 'promotion');
  await tap(p, '#week-answer', 670, '#confirm-owner', '#week-call', 670, '#call-book-all');
  await p.waitForSelector('#bout-title');
  await tap(p, '#suggest-bout', 670, '#lock-bout');
  await p.reload();
  await tap(p, '#continue');
  await p.waitForSelector('#week-card');
  await tap(p, '#week-card', 670, '#complete-card');
  await p.waitForSelector('#approve-run');
  await shot(p, 'top-star');
  await scan(p, 'manual');
  await tap(p, 670, '#approve-run');
  await p.waitForSelector('#results-continue');
  assert.equal((await saved(p)).week, 1);
  await tap(p, '#fp-night-Tue');
  await settle(p);
  console.log(
    'Night table',
    await p.evaluate(() =>
      [...document.querySelectorAll('table')]
        .filter((t) => t.checkVisibility())
        .map((t) => [t.offsetWidth, t.parentElement.clientWidth, t.innerText.slice(0, 95)]),
    ),
  );
  await shot(p, 'night');
  await first(p, 'details.night[open] table:visible').evaluate((t) => (t.parentElement.scrollLeft = t.offsetWidth));
  await shot(p, 'night-right');
}
async function late(p) {
  await tap(p, '#load-game');
  await p.setInputFiles('#import-file', fixture('promo-w415.json'));
  await p.waitForSelector('#load-notice', { timeout: 60000 });
  const slot = await first(p, '#slot-list .save-row').getAttribute('id');
  const id = slot.slice('slot-'.length);
  await tap(p, '#pick-' + id, '#load-' + id);
  await p.waitForSelector('#home-title', { state: 'attached', timeout: 60000 });
  console.log('Late', await saved(p));
  await tab(p, 'books');
  await tap(p, '#jump-books-records', '#rec-match-0-show');
  await p.waitForSelector('#file-dialog');
  console.log('Archive close', await p.locator('#dialog-close').boundingBox(), await p.innerText('#dialog-close'));
  await shot(p, 'archive');
  await p.keyboard.press('Escape');
  console.log('Archive return', await p.evaluate(() => [document.activeElement.id, window.scrollY]));
  await tab(p, 'home');
  await lastWeeks(p);
  console.log('Close', await saved(p));
}
// Playwright's normal focus emulation keeps background documents "visible".
// Connect without that override to a temporary, isolated Chromium profile.
async function pause() {
  const { spawn } = require('node:child_process');
  const { once } = require('node:events');
  const profile = fs.mkdtempSync(path.join(site, '../audit-profile-'));

  const proc = spawn(
    chromiumPath,
    [
      '--headless',
      '--no-first-run',
      '--no-default-browser-check',
      '--remote-debugging-port=0',
      '--user-data-dir=' + profile,
      'about:blank',
    ],
    { stdio: ['ignore', 'ignore', 'pipe'] },
  );
  let br;
  try {
    const endpoint = await new Promise((resolve, reject) => {
      proc.stderr.on('data', (buf) => {
        const ws = buf.toString().match(/DevTools listening on (ws:\/\/[^\s]+)/);
        if (ws) resolve(ws[1]);
      });
      proc.on('error', reject);
      proc.on('exit', (code) => reject(new Error('Chromium exited ' + code)));
    });
    br = await chromium.connectOverCDP(endpoint, { noDefaults: true });
    const ctx = br.contexts()[0],
      p = ctx.pages()[0] || (await ctx.newPage());
    ctx.setDefaultTimeout(12000);
    p.run = 'lifecycle';
    const c = await ctx.newCDPSession(p);
    await c.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, mobile: true, deviceScaleFactor: 1 });
    await c.send('Emulation.setTouchEmulationEnabled', { enabled: true });
    await p.goto(url);
    await p.emulateMedia({ reducedMotion: 'reduce' });
    await start(p, 'road');
    await call(p);
    await p.reload();
    await tap(p, '#continue', '#week-call', 670);
    assert.equal(await p.getAttribute('#finish-clean', 'aria-pressed'), 'true');
    await tap(p, '#call-lock');
    await p.waitForSelector('#approve-run');
    await p.evaluate(() => {
      window.auditEvents = [];
      for (const e of ['visibilitychange', 'freeze', 'resume'])
        document.addEventListener(e, () => window.auditEvents.push(e + '/' + document.visibilityState));
    });
    const other = await ctx.newPage();
    async function cycle() {
      await other.bringToFront();
      await p.waitForFunction(() => document.hidden, null, { polling: 100, timeout: 4000 });
      await c.send('Page.setWebLifecycleState', { state: 'frozen' });
      await other.waitForTimeout(1000);
      await c.send('Page.setWebLifecycleState', { state: 'active' });
      await p.bringToFront();
      await p.waitForFunction(() => !document.hidden);
      console.log('Cycle', await p.evaluate(() => window.auditEvents));
    }
    await cycle();
    assert.equal((await saved(p)).week, 39);
    await ctx.setOffline(true);
    const r = await p.locator('#approve-run').boundingBox();
    for (let i = 0; i < 2; i++) {
      await c.send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: [{ x: r.x + r.width / 2, y: r.y + r.height / 2 }],
      });
      await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await p.waitForTimeout(120);
    }
    await p.waitForSelector('#results-continue');
    await ctx.setOffline(false);
    await cycle();
    await p.reload();
    await tap(p, '#continue');
    console.log('After offline double tap', await saved(p), await p.isVisible('#results-continue'));
    assert.equal((await saved(p)).week, 40);
    assert.equal((await saved(p)).reports, 1);
    if (await p.isVisible('#results-continue')) await tap(p, '#results-continue');
    other.run = 'lifecycle';
    await other.bringToFront();
    await other.goto(url);
    await tap(other, '#continue');
    await p.bringToFront();
    await tap(p, '#week-call', 670, '#step-winner .step-opt', '#finish-dirty');
    await other.bringToFront();
    await other.waitForSelector('#stale-title');
    console.log('Career guard', await other.innerText('#stale-title'));
  } finally {
    if (br) await br.close();
    if (proc.exitCode === null) {
      const closed = once(proc, 'exit');
      proc.kill();
      await closed;
    }
    fs.rmSync(profile, { recursive: true, force: true, maxRetries: 3 });
  }
}
async function lastWeeks(p) {
  for (let i = 0; i < 26; i++) {
    await settle(p);
    const action = await p.evaluate(() => {
      const selectors = [
        '#promotion-close',
        '#sf-continue',
        '#review-continue',
        '#results-continue',
        '#renewal-accept',
        '#decide-recovery #take-advice',
        '.suggested[id^=refusal-]',
        '#broadcast-air',
        '#run-week',
        '#confirm-owner',
        '#call-lock',
        '[data-week-button]',
      ];
      for (const s of selectors) {
        const el = document.querySelector(s);
        if (el?.getBoundingClientRect().height) return el.id;
      }
    });
    console.log('Last weeks', action);
    if (action === 'promotion-close') return;
    if (action === 'call-lock') {
      for (const step of ['winner', 'finish']) {
        if (!(await p.locator('#step-' + step + ' [aria-pressed=true]').count()))
          await tap(p, '#step-' + step + ' .step-opt:has(.booker-call)');
      }
    }
    if (action === 'confirm-owner' && (await p.isDisabled('#confirm-owner')) && (await p.isVisible('#tv-decline')))
      await tap(p, '#tv-decline');
    if (action) await tap(p, 670, '#' + action);
    await p.waitForTimeout(500);
  }
  throw new Error('Did not reach career close');
}
async function navigation(p) {
  await p.emulateMedia({ colorScheme: 'dark' });
  await p.goto(url + 'demo');
  await p.goto(url);
  await tap(p, '#title-info');
  for (const key of ['ArrowRight', 'End', 'Home']) {
    await p.keyboard.press(key);
    console.log('Settings', key, await p.evaluate(() => document.activeElement.id));
  }
  await tap(p, '#sound-toggle');
  const setting = await p.getAttribute('#sound-toggle', 'aria-checked');
  await p.reload();
  await tap(p, '#title-info');
  assert.equal(await p.getAttribute('#sound-toggle', 'aria-checked'), setting);
  await tap(p, '#settings-back');
  await start(p, 'road');
  await tap(p, '#week-answer', 670);
  await p.keyboard.press('Escape');
  const order = [];
  for (let i = 0; i < 24; i++) {
    await p.keyboard.press('Tab');
    order.push(await p.evaluate(() => document.activeElement.id));
    if (order.at(-1) === 'week-answer') break;
  }
  console.log('Tab path', order);
  assert.equal(order.at(-1), 'week-answer');
  await shot(p, 'office-opener');
  await p.keyboard.press('Enter');
  await p.waitForSelector('#panel-title');
  await p.keyboard.press('Escape');
  await settle(p);
  console.log('Escape from keyboard', await p.evaluate(() => document.activeElement.id));
  await shot(p, 'office-return');
  await tap(p, '#week-answer', 670);
  await first(p, '#prod').fill('3000');
  await p.keyboard.press('Escape');
  await p.reload();
  await tap(p, '#continue', '#week-answer', 670);
  assert.equal(await p.inputValue('#prod'), '3000');
  await p.keyboard.press('Escape');
  await settle(p);
  console.log('Office returned', await p.evaluate(() => document.activeElement.id));
  await tap(p, '#more-open', '#save-as');
  await p.fill('#save-name', 'Audit before cards');
  await tap(p, '#save-confirm');
  await p.reload();
  await tap(p, '#load-game');
  const slot = await p.locator('#slot-list .save-row').filter({ hasText: 'Audit before cards' }).first().getAttribute('id');
  await tap(p, '#pick-' + slot.slice(5), '#load-' + slot.slice(5));
  await p.waitForSelector('#home-title', { state: 'attached' });
  await tab(p, 'roster');
  await first(p, '#roster-board-search').fill('Logan');
  await tap(p, 'button.name[data-wrestler]');
  await shot(p, 'file-before-back');
  await p.goBack();
  await settle(p);
  console.log('Back', p.url(), await p.isVisible('#file-dialog'));
  await shot(p, 'file-after-back');
}

run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});

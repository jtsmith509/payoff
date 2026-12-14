/**
 * Browser regressions for the playable owner (Codex review, D114). Run after `pnpm build:web`:
 *   pnpm test:web
 * Uses the workspace's pinned Playwright. Checks: the territory 2 win with a $3,000 production budget (and a single click
 * on Confirm after typing), the territory 172 setup failure, a refresh mid-decision, blocked storage, several edits that
 * must all reach the approved card, a cross-bout trade, the Feuds file at weeks 47 and 51, a damaged nested save, and
 * the newly focused heading in view on a phone (D114, I111); flagged invalid lengths, answers from another week, a second
 * campaign in the same tab, and territory 24's long feud (D117, I114).
 */
const { chromium } = require('playwright');
const path = require('path');

const http = require('http');
const fs = require('fs');
/**
 * The page is served from a local HTTP origin (Codex, I141): browser storage for file:// pages is undefined behaviour,
 * and reloads and two tabs must be tested where the game really runs. Set once the server is listening.
 */
let PAGE = '';
/**
 * The hosted site exactly as Cloudflare Pages serves it (I147): `dist/site/index.html` with the headers in its
 * `_headers` file, including the content policy, so a check fails if the policy would block anything the game does.
 */
/**
 * The beta's API (D176), standing in for the Worker when a check turns it on: off (404, as on any site without the
 * Worker) unless `betaApi` is set. Requests are recorded; `failNext` makes the next report fail as the Worker would.
 */
let betaApi = null;
/** Serve the page as the public demo's build (D176 B4): the same build, its document saying it's the demo. */
let demoSite = false;
function answerApi(req, res) {
  const api = betaApi;
  if (!api) { res.writeHead(404); res.end(); return; }
  let raw = '';
  req.on('data', (c) => { raw += c; });
  req.on('end', () => {
    const body = raw ? JSON.parse(raw) : null;
    api.requests.push({ method: req.method, path: req.url, body, type: req.headers['content-type'] ?? '' });
    const json = (status, o) => { res.writeHead(status, { 'content-type': 'application/json' }); res.end(JSON.stringify(o)); };
    if (req.url === '/api/me') return json(200, api.me);
    if (req.url === '/api/progress' || req.url === '/api/seen' || req.url === '/api/admin/reply' || req.url === '/api/admin/tester') return json(200, { ok: true });
    if (req.url === '/api/admin/reports') return json(200, { reports: api.reports ?? [] });
    if (req.url === '/api/admin/testers') return json(200, { testers: api.testers ?? [] });
    const save = /^\/api\/admin\/reports\/(\d+)\/save$/.exec(req.url);
    if (save) { res.writeHead(200, { 'content-type': 'application/json' }); res.end(api.saves?.[save[1]] ?? '{}'); return; }
    if (req.url === '/api/feedback') {
      if (api.failNext) { api.failNext = false; return json(500, { error: 'The database is resting.' }); }
      return json(200, { id: api.requests.length });
    }
    json(404, { error: 'Not found.' });
  });
}
function serve() {
  const site = path.join(__dirname, '..', 'dist', 'site');
  const headers = {};
  for (const line of fs.readFileSync(path.join(site, '_headers'), 'utf8').split('\n').slice(1)) {
    const m = line.match(/^\s+([^:]+):\s*(.+)$/);
    if (m) headers[m[1]] = m[2];
  }
  const server = http.createServer((req, res) => {
    if (req.url.startsWith('/api/')) { answerApi(req, res); return; }
    if (req.url === '/' || req.url.startsWith('/payoff')) { res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', ...headers }); const html = fs.readFileSync(path.join(site, 'index.html'), 'utf8'); res.end(demoSite ? html.replace('<meta name="payoff-site" content="beta">', '<meta name="payoff-site" content="demo">') : html); return; }
    res.writeHead(404); res.end();
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => { PAGE = `http://127.0.0.1:${server.address().port}/payoff.html`; resolve(server); }));
}
const failures = [];
const check = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) failures.push(what); };

/**
 * The week's results screen (D140) comes between a week run by hand and the next week's Office. A check that waits for
 * or clicks something past it reads the results and presses Continue first, as a player would; a check about the
 * results themselves (their ids below) finds them on the screen.
 */
// The finale and the year's review come after the last paper (Codex R12), so waiting for them reads the paper first.
const RESULTS_IDS = /#(week-review|week-headline|decision-lines|plan-results|title-lines|results-|front-page|fp-|see-results|recap)/;
function shimResults(page) {
  const wfs = page.waitForSelector.bind(page), click = page.click.bind(page);
  const $ = page.$.bind(page);
  const past = async (sel) => !RESULTS_IDS.test(sel) && !!(await $('#results-continue')) && !(await $(sel));
  // The Show File that opens by itself after a big show (I225) is closed onto the results before anything behind it is
  // used, as a player would; a check reading the Show File itself (#sf-…, the dialog) leaves it open.
  const inFile = (sel) => /^(#sf-|#dialog-|#file-dialog|#card-tab|\.sf|dialog)/.test(sel);
  const pastFile = async (sel) => { if (typeof sel === 'string' && !inFile(sel) && (await $('#sf-continue'))) { await click('#sf-continue'); await wfs('#file-dialog', { state: 'detached' }); } };
  // On personal deals (D175) any week can open on a contract renewal before the Office: a check waiting for or clicking
  // the Office takes each at the ask (the renewal checks wait for #renewal itself).
  // A broken finish (the owner's incident) can open a week the same way: it is answered with the booker's plan, as the
  // harness's owner does, unless the check is about the incident (#decide-recovery in what it waits for).
  // The week's desk is in the panels and the Card tab (hub T5): a check using a step's control opens it as a player
  // would, by the week button (Answer… or Call the main event: the step's panel, the call's panel), or, at the cards,
  // the Card tab, where the builder and the cards are. A check about Home, the results or another tab leaves it shut.
  // HOSTED: a selector for a control of the week's desk, which lives in a step's panel (the Office's, a renewal's, the
  // call's): reading or using one opens that panel by pressing the week button, as a player would. CARDED: one that lives
  // on the Card tab (the builder, the cards, their bar): the shim switches to the Card tab, or presses the week button
  // where it reads Finish the card. Either way a presence read through the shim (`page.$`, a wait) can press the week
  // button or switch tabs; a check about Home itself reads with `page.raw`. Home's own copies (hub T6: the big panel's
  // Delegate…, the Ready desk) are found where they are, before anything is pressed.
  const HOSTED = /^(\.show-head|#confirm-owner|#call\b|#call-|#desk-title|#renewal|#decide-recovery|#take-advice|#recovery|#refusal|#broadcast|#tv-|#step-|\.step-opt|#winner-|#finish-|#minutes-|#stip-|#office-(?!change-tab)|#change-office|#change-decision|#price|#sat-|#hire|#talent-summary|#open-talent|#raise-office|#budget|#owner-|#underpaid|#delegate|#accept-rest|#keep-delegate|#complete-delegate|#play-|#counter-|#deal-|#lock-why|#plan-|#plans-strip|#manager-reply|#premise|#payroll|#visitor|#bids|#commission|#event-budget|#booker-|#cards-fault|#pilot|#station|#deck|#guide-coach|#steps-|\.bar|#action-bar|#desk)/;
  const CARDED = /^(#view-bill|\.attraction-line|#week-choice|\.sb-|#event-poster|\[id\^="loop-"\]|\[id\^="big-"\]|#loop-|#big-|#week-choice|#approve-cards|#reset-cards|#cards-|#revise-cards|#book-main|#build-|#bout-|#lock-bout|#complete-card|#suggest-bout|#slot-|#card-tab-|#card-status|#use-proposal|#choose-another|#pick-wrestlers|#match-|#quick-book|#back-to-call|#order-|#feud-call|#feud-continue|#feud-end|#promo|#seg-|\.lineup|\.slots|\.bout|#export-|#crowd|#planned|#keep-going|#sat-plan|#book-pair|#minutes|#bout)/;
  // This week's own panels are Home's (the headliner, the belt, the goals): a check using one from another tab goes Home,
  // and there (hub T6) opens them from the big date's tile, or the goal's, as a player would.
  const IN_GOALS = /^(#headliner|#champion|#cand-|#headline-|#book-title-|#december-early|#goals|#belt-|#visitor-panel|#station\b|#classic-|#three-questions|#week-feuds|#feud-(route|premise|book)-|#open-feud-|#book-pair-|#tcand-|#tbooked-|#year-so-far|#tv-goals|#sat-goal|#bids-(panel|title|status|classic|given|face|listings|goal)|\.goals\b|\[id\^="(open-feud|cand|headline|book-title)-"\])/;
  const HOME_ONLY = new RegExp(`${IN_GOALS.source}|^#week-turn`);
  const wbId = () => page.evaluate(() => document.querySelector('[data-week-button]')?.id ?? null);
  const shut = async () => { if (await $('dialog.panel[open]')) { await click('#panel-close'); await wfs('dialog.panel[open]', { state: 'detached' }).catch(() => {}); } };
  // What a step's panel was last opened for: the takeover's Dismiss sits on Home under it, and the panel comes back after.
  let opened = null;
  const toStep = async (sel, wait = true) => {
    if (typeof sel !== 'string' || (await $(sel).catch(() => null)) || (await $('dialog[open]:not(.panel)'))) return;
    const parts = sel.split(',').map((x) => x.trim());
    if (parts.some((x) => HOME_ONLY.test(x))) {
      if (await $('[id^="tab-"][aria-pressed="true"]:not(#tab-home)')) { await shut(); await click('#tab-home'); if (await $(sel).catch(() => null)) return; }
      if (!parts.some((x) => IN_GOALS.test(x))) return;
      const tile = (await $('#tile-date')) ? '#tile-date' : (await $('#tile-goal')) ? '#tile-goal' : null;
      if (tile) { await shut(); await click(tile); await wfs('dialog.panel[open]', { timeout: 10000 }).catch(() => {}); }
      return;
    }
    const hosted = parts.some((x) => HOSTED.test(x)), carded = parts.some((x) => CARDED.test(x));
    if (!hosted && !carded) return;
    // A game still starting (New Game, a reload's Continue): the frame first.
    let wb = await wbId();
    if (!wb && wait) { await wfs(`[data-week-button], ${sel}`, { timeout: 60000 }).catch(() => {}); if (await $(sel).catch(() => null)) return; wb = await wbId(); }
    const cards = wb === 'week-call' || wb === 'week-card' || wb === 'approve-run';
    // A step's panel already open is the step's: what isn't in it yet is still to come.
    // (Not Home's own: a goals or headliner panel open from a tile (hub T6) is shut for the step's.)
    if (hosted && !carded && (await $('dialog.panel[open]:not([data-kind="goals"]):not([data-kind="headliner"])'))) return;
    opened = sel;
    // On a touch screen the panel ignores taps for its first 600 ms (A3c): a check's next tap waits that out.
    // ...and a check measuring what it shows waits for its slide (180 ms) to end.
    const press = async () => { await shut(); await click('[data-week-button]'); await wfs('dialog.panel[open], #view-card', { timeout: 10000 }).catch(() => {});
      await page.waitForFunction(() => !document.querySelector('dialog.panel[open]')?.getAnimations().some((a) => a.playState === 'running'), null, { timeout: 2000 }).catch(() => {}); if (await page.evaluate(() => window.navigator.maxTouchPoints > 0)) await page.waitForTimeout(650); };
    if (wb === 'week-answer' && hosted) { await press(); return; }
    if (wb === 'week-call' && hosted && !carded && !(await $('#tab-card[aria-pressed="true"]'))) { await press(); return; }
    // Finish the card goes to the bout being built (A2); the call and a card to approve are on the Card tab.
    if (cards && (carded || hosted) && !(await $('#tab-card[aria-pressed="true"]'))) { await shut(); await click(wb === 'week-card' ? '[data-week-button]' : '#tab-card'); await wfs('#view-card', { timeout: 10000 }).catch(() => {}); }
  };
  // A panel is modal (spec §3): a check pressing something outside it closes it first, as a player would.
  const panelLast = async (sel) => {
    if (typeof sel !== 'string' || !(await $('dialog.panel[open]'))) return;
    const where = await page.evaluate((s) => { try { const e = document.querySelector(s); if (!e) return 'none'; if (e.closest('dialog.panel')) return 'panel'; return e.closest('dialog[open]') ? 'dialog' : 'out'; } catch { return 'none'; } }, sel);
    if (where === 'out') await shut();
  };
  const renewalsFirst = async (sel, opts = {}) => {
    if (typeof sel !== 'string' || !/#confirm-owner/.test(sel) || /#renewal|#decide-recovery/.test(sel)) return;
    for (let k = 0; k < 8; k++) {
      await toStep(`${sel}, #renewal-accept, #decide-recovery, #call`);
      await wfs(`${sel}, #results-continue, #renewal-accept, #decide-recovery, #call`, opts);
      if (await $(sel) || await $('#call')) break;
      if (await $('#renewal-accept')) { await click('#renewal-accept'); continue; }
      if (!(await $('#decide-recovery'))) break;
      if (await $('#take-advice')) await click('#take-advice');
      await click('#decide-recovery');
    }
  };
  // Continue past the results, closing a Show File that opened over them first (I225).
  const cont = async () => { await pastFile('#results-continue'); return click('#results-continue'); };
  // The hand-off choices sit in the bar's Delegate… (D180): a check using one opens the menu first, as a player would.
  const IN_MENU = /^#(delegate-run|accept-rest|keep-delegate|complete-delegate|play-keep|play-office|play-go|play-target|play-pause|play-ahead summary)$/;
  const isVis = page.isVisible.bind(page);
  // Review changes and Restore the booker's card live under More… (D191).
  const IN_MORE = /^#(approve-cards|reset-cards)$/;
  // The frame's menu (☰) and, on a phone, More (hub T4): what a closed sheet holds is there, unseen until it opens.
  const IN_SHEET = /^#(save-as|feedback-open|to-menu|mast-level|mast-style|next-show|next-bill|tab-circuit|tab-books|tab-inbox|tab-office)$/;
  const openMenu = async (sel) => {
    // On a phone the big panel folds its other ways, Delegate… among them, into Other ways (hub T6, B5): opened first.
    if (typeof sel === 'string' && (await $('#home-other:not([open])')) && (await page.evaluate((s) => { try { return !!document.querySelector(s)?.closest('#home-other:not([open])'); } catch { return false; } }, sel))) await click('#home-other > summary');
    if (typeof sel === 'string' && IN_MENU.test(sel) && (await $('#delegate-menu:not([open])')) && (await $(sel)) && !(await isVis(sel))) await click('#delegate-menu > summary');
    if (typeof sel === 'string' && IN_MORE.test(sel) && (await $('#cards-more:not([open])')) && (await $(sel)) && !(await isVis(sel))) await click('#cards-more > summary');
    // The frame's menu (☰) on a desktop and More on a phone (hub T4) hold the save, feedback and main-menu actions, the
    // next big show and, on a phone, the last four tabs: a check using one opens its sheet first, as a player would.
    if (typeof sel === 'string' && /^#[\w-]+$/.test(sel) && (await $(sel)) && !(await isVis(sel))) {
      const sheet = await page.evaluate((s) => document.querySelector(s)?.closest('details.frame-sheet:not([open])')?.querySelector('summary')?.id ?? null, sel);
      if (sheet) await click('#' + sheet);
    }
  };
  // The call of the main event (BACKLOG 78): a week with nothing owed takes the Office as it stands and opens on the call,
  // so a wait for the Office also ends at the call, and a click on it there is nothing to do; "Run the booker's card" left
  // the Cards bar, so a check using it takes Stan's call and approves the run.
  const CALL_RUN = '#call-lock, #approve-run:not([hidden])';
  const widen = (sel) => {
    if (typeof sel !== 'string') return sel;
    let w = sel.split(',').map((x) => (x.trim() === '#run-booker' ? CALL_RUN : x.trim() === '#book-main' ? '#book-main, #call-book-all' : x)).join(',');
    if (w.split(',').some((x) => x.trim() === '#confirm-owner') && !/#call\b/.test(w)) w += ', #call';
    return w;
  };
  // A check written for the old opening that reads something the call stands in front of (BACKLOG 78): the Office's
  // own contents are reached through the Office line's Change, as a player would, and the booker's card by taking his
  // call (Lock writes his own pick onto his card, so the card is his as proposed). Only while the call is on screen.
  const CARD_SCREEN = /^(#loop-card|#big-card|#week-choice|#approve-cards|#reset-cards|#cards-more|#revise-cards|#loop-C|#big-C|\.lineup|\.slots)/;
  const OWN = /#call|#office-|#step-|\.step-opt|#delegate|#play-|#card-tab|#results|#renewal|#decide-|#sf-|#file-|#intro|dialog|#tab-|#mast-|\.topbar|\.tb-|#confirm-owner|#run-booker|#book-main|#approve-run/;
  // The roster's own Office actions (sign, release, raise) show only while the Office is open: from another tab, reopen
  // it through the week's Office line, then come back.
  const ROSTER_ACT = /^#(release|sign|raise|turn)-/;
  const onCall = async (sel) => {
    if (typeof sel === 'string' && ROSTER_ACT.test(sel.split(',')[0].trim()) && !(await $(sel)) && !(await $('#call'))) {
      const tab = await page.evaluate(() => document.querySelector('[id^="tab-"][aria-pressed="true"]')?.id ?? null);
      if (tab && tab !== 'tab-home' && tab !== 'tab-office') {
        // The Office tab's Change (hub T5): the Office reopened there, then back to the tab.
        await openMenu('#tab-office'); await click('#tab-office');
        if (await $('#office-change-tab')) { await click('#office-change-tab'); await wfs('#confirm-owner', { timeout: 60000 }); }
        await openMenu('#' + tab); await click('#' + tab);
      }
      return;
    }
    if (typeof sel !== 'string' || OWN.test(sel) || (await $(sel))) return;
    // The call is on the Card tab (hub T5): a check that would read past it goes there first.
    if (!(await $('#call')) && (await wbId()) === 'week-call') { await shut(); await click('#tab-card'); await wfs('#view-card', { timeout: 10000 }).catch(() => {}); }
    if (!(await $('#call'))) return;
    const first = sel.split(',')[0].trim();
    if (!CARD_SCREEN.test(first) && (await $('#office-change'))) {
      await click('#office-change');
      await wfs('#confirm-owner', { timeout: 60000 });
      if (await $(sel)) return;
      await click('#confirm-owner');
      await toStep('#call');
      await wfs('#call, #approve-run:not([hidden])', { timeout: 60000 });
    }
    if (await $('#call-lock')) await takeCall(page);
  };
  page.waitForSelector = async (sel, opts = {}) => {
    if (opts.state !== 'detached' && opts.state !== 'hidden') sel = widen(sel);
    if (opts.state !== 'detached' && opts.state !== 'hidden' && typeof sel === 'string') await toStep(sel);
    if (opts.state !== 'detached' && opts.state !== 'hidden' && typeof sel === 'string' && !OWN.test(sel) && !RESULTS_IDS.test(sel)) {
      await wfs(`${sel}, #call, #results-continue, [data-week-button]`, opts).catch(() => {});
      await onCall(sel);
      await toStep(sel);
    }
    if (opts.state !== 'detached' && opts.state !== 'hidden') await pastFile(sel);
    if (RESULTS_IDS.test(sel) || opts.state === 'detached' || opts.state === 'hidden') return wfs(sel, opts);
    await renewalsFirst(sel, opts);
    if (typeof sel === 'string' && sel.split(',').some((x) => IN_MENU.test(x.trim()) || IN_MORE.test(x.trim()) || IN_SHEET.test(x.trim())) && !opts.state) opts = { ...opts, state: 'attached' };
    await wfs(`${sel}, #results-continue`, opts);
    if (await past(sel)) {
      await cont();
      await toStep(sel);
      // Past the results, the next week can open on the call (BACKLOG 78).
      if (typeof sel === 'string' && !OWN.test(sel)) { await wfs(`${sel}, #call, [data-week-button]`, opts).catch(() => {}); await onCall(sel); await toStep(sel); }
    }
    return wfs(sel, opts);
  };
  // The page's own methods, for the hub's checks that press exactly what a player would (hub T5).
  page.raw = { waitForSelector: wfs, click, $ };
  // A check reading the week's desk with page.evaluate opens it first, as the shim's own methods do.
  page.toStep = (sel) => toStep(sel);
  page.click = async (sel, opts) => {
    await pastFile(sel); await renewalsFirst(sel, { timeout: 60000 });
    if (sel !== '#results-continue' && await past(sel)) await cont();
    await toStep(sel);
    await onCall(sel);
    await toStep(sel);
    if (sel === '#confirm-owner' && !(await $(sel)) && (await $('#call') || await $('#approve-run:not([hidden])'))) return;
    // "Book the main event" started a build of the whole card; on the call that is "Book every bout myself".
    if (sel === '#book-main' && !(await $(sel)) && (await $('#call-book-all'))) return click('#call-book-all', opts);
    if (sel === '#run-booker' && !(await $(sel))) {
      await wfs(CALL_RUN, { timeout: 60000 });
      if (await $('#call-lock')) await takeCall(page);
      return click('#approve-run', opts);
    }
    if (sel === '#intro-close' && opened && (await $('dialog.panel[open]'))) { const was = opened; await shut(); await click(sel, opts); await toStep(was); return; }
    await panelLast(sel); await openMenu(sel); return click(sel, opts);
  };
  // A tap on a panel's control waits out the panel's first 600 ms, when it ignores taps (A3c), however it came to be open.
  const tap = page.tap.bind(page);
  page.tap = async (sel, opts) => {
    await toStep(sel); await panelLast(sel);
    await page.waitForFunction(() => { const d = document.querySelector('dialog.panel[open]'); return !d || window.performance.now() - Number(d.dataset.opened) >= 650; }, null, { timeout: 3000 }).catch(() => {});
    return tap(sel, opts);
  };
  // Reads of one element past the screen, presence checks included, continue first too.
  // Lists of a step's controls are read where the step is, as one element is (hub T5).
  for (const m of ['$$', '$$eval']) {
    const orig = page[m].bind(page);
    page[m] = async (sel, ...rest) => { await toStep(sel, false); return orig(sel, ...rest); };
  }
  for (const m of ['$', '$eval', 'textContent', 'isVisible', 'fill', 'selectOption', 'getAttribute', 'inputValue']) {
    const orig = page[m].bind(page);
    page[m] = async (sel, ...rest) => { if (m === 'fill' || m === 'selectOption') { await pastFile(sel); await openMenu(sel); } if (typeof sel === 'string' && sel !== '#results-continue' && await past(sel)) await cont(); if (m !== 'isVisible') await toStep(sel, m !== '$'); if (m !== '$' && m !== 'isVisible') { await onCall(sel); await toStep(sel); } if (m === 'fill' || m === 'selectOption') await panelLast(sel); return orig(sel, ...rest); };
  }
  return page;
}
async function fresh(browser, init, opts = {}) {
  // opts.touch: a 390px phone with touch, for checks that tap (the UI polish pass).
  const ctx = await browser.newContext(opts.touch ? { viewport: { width: 390, height: 844 }, hasTouch: true } : { viewport: { width: 1100, height: 900 } });
  // A returning player: the first-week guide and the blowoff note are already done (D132 K2), unless a check asks for a newcomer.
  if (init) await ctx.addInitScript(init);
  const page = shimResults(await ctx.newPage());
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  // Anything the site's content policy blocks counts as an error in every check (I147).
  page.on('console', (m) => { if (m.type() === 'error' && /Content Security Policy/i.test(m.text())) errors.push(m.text()); });
  await page.goto(PAGE);
  // A returning player: the first-week guide and the blowoff note are already done (D132 K2), unless a check asks for a
  // newcomer. Set after the first load, then reloaded, so no init script touches storage at document start.
  if (!opts.newcomer) {
    const set = await page.evaluate(() => { try { localStorage.setItem('payoff-guide-done', '1'); localStorage.setItem('payoff-seen-blowoff', '1'); localStorage.setItem('payoff-seen-range', '1'); return true; } catch { return false; } });
    if (set && !opts.opening) await page.reload();
  }
  // Checks built on a territory as opening 2 left it (territory 24's long feud to the Classic) start a new Road run there
  // (the page's development opening, D164 step 5); every other check plays the current opening.
  if (opts.opening) {
    await page.evaluate((n) => { try { localStorage.setItem('payoff-opening', String(n)); } catch { /* none */ } }, opts.opening);
    await page.reload();
  }
  return { ctx, page, errors };
}
const title = (page) => page.textContent('#desk-title');
/**
 * Whether Run the week is held (hub T4): the week button carries #approve-run only while the cards can be approved, so
 * a build still open (it reads Finish the card) or a card the rules refuse (it reads Fix the card, hub T4a) both
 * count, as the old bar's disabled Run the week did. The week button itself is never disabled.
 */
const runHeld = (page) => page.evaluate(() => { const b = document.querySelector('#approve-run'); return !b || b.disabled; });
/** The week button as it reads (hub T4a): its id, its label and the smaller line under it (null when it has none). */
const weekButton = (page) => page.evaluate(() => {
  const b = document.querySelector('[data-week-button]'), t = (e) => (e ? e.textContent.replace(/\s+/g, ' ').trim() : null);
  return b ? { id: b.id, label: t(b.querySelector('.week-label')), sub: t(b.querySelector('.week-sub')) } : null;
});
/**
 * Press the week button from the top of the page and say where the focus went (hub T4, spec §6: the one primary does
 * the step): the focused control's id, the step or bar it sits in, and whether it is on screen, clear of a sticky top
 * bar and of the phone's dock.
 */
async function pressWeek(page) {
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(150);
  await page.click('[data-week-button]');
  await page.waitForTimeout(300);
  return page.evaluate(() => {
    const el = document.activeElement, r = el?.getBoundingClientRect();
    const bar = document.querySelector('header.topbar'), dock = document.querySelector('.week-dock');
    const top = bar && window.getComputedStyle(bar).position === 'sticky' ? bar.getBoundingClientRect().bottom : 0;
    const bottom = dock && window.getComputedStyle(dock).display !== 'none' ? dock.getBoundingClientRect().top : window.innerHeight;
    return { id: el?.id || null, in: el?.closest('fieldset[id], #action-bar')?.id ?? null, onScreen: !!r && r.width > 0 && r.top >= top && r.bottom <= bottom && r.left >= 0 && r.right <= window.innerWidth };
  });
}
/**
 * Home's calls (hub T5, spec §2): each card's kind, stamp, title, line, stamp text and Open button; the Home tab's due
 * count; the ids on the page twice; and, with a panel open, its body's overflow at the right edge (A2), descendants in
 * a scrolling box of their own aside.
 */
const callCards = (page) => page.$$eval('.call-card', (cs) => cs.map((c) => ({ kind: c.dataset.kind, stamp: (c.className.match(/stamp-(\w+)/) ?? [])[1] ?? null,
  title: c.querySelector('.call-name')?.textContent.trim() ?? null, line: c.querySelector('.call-line')?.textContent.trim() ?? null,
  says: c.querySelector('.call-stamp')?.textContent.replace(/\s+/g, ' ').trim() ?? null, disabled: c.getAttribute('aria-disabled'), open: c.querySelector('button')?.id ?? null })));
const homeBadge = (page) => page.evaluate(() => document.querySelector('#tab-home .mark-due .mark-word')?.textContent.trim() ?? null);
const dupIds = (page) => page.evaluate(() => { const ids = [...document.querySelectorAll('[id]')].map((e) => e.id); return [...new Set(ids.filter((x, i) => ids.indexOf(x) !== i))]; });
const panelFit = (page) => page.evaluate(() => {
  const b = document.querySelector('dialog.panel[open] .panel-body');
  if (!b) return null;
  const r = b.getBoundingClientRect();
  const boxed = (e) => { for (let a = e.parentElement; a && a !== b; a = a.parentElement) if (window.getComputedStyle(a).overflowX !== 'visible') return true; return false; };
  const over = [...b.querySelectorAll('*')].filter((e) => { const q = e.getBoundingClientRect(); return q.width > 0 && q.height > 0 && q.right > r.right + 1 && !boxed(e); })
    .map((e) => e.id || `${e.tagName.toLowerCase()}.${e.className}`).slice(0, 6);
  return { kind: b.closest('dialog').dataset.kind, sw: b.scrollWidth, cw: b.clientWidth, over, fits: b.scrollWidth <= b.clientWidth && over.length === 0 };
});
/** The tabs across the top (D134 M1): open a view and read its text, or go back to This week's desk. */
async function viewText(page, v) { await page.click(`#tab-${v}`); return page.textContent(`#view-${v}`); }
/** On personal deals (D175) a week can open on a contract renewal before the Office: each taken at the ask. */
async function takeRenewals(page) {
  for (let k = 0; k < 6 && (await page.$('#renewal-accept')); k++) {
    await page.click('#renewal-accept');
    await page.waitForSelector('#renewal-accept, #confirm-owner', { timeout: 60000 });
  }
}
async function toWeek(page) { if (await page.$('#tab-home[aria-pressed="false"]')) await page.click('#tab-home'); else if (await page.raw.$('dialog.panel[open]')) await page.raw.click('#panel-close'); }
/** The week's desk, opened where it is (hub T5): the step's panel, the call's, or the Card tab. */
const deskOpen = (page) => page.toStep('#desk-title');
// Home's goals sit in a panel opened from a tile (hub T6): a check that read them beside the week's step panel reads
// them there first, then waits for the step's panel again, which reopens it.
const goalsRead = async (page, fn, sel) => { await page.toStep(sel); const r = await page.evaluate(fn); await page.waitForSelector('#confirm-owner', { timeout: 60000 }); return r; };
/**
 * Play ahead to a week picked by its label's start ('' = the last option: through the year's end), carrying on past the
 * stops for December's budget (Codex R10), for a new champion or a vacancy (Codex R11), and for the sandbox station's
 * offer (declined at the Office, D174), as a player would. Returns when `until` shows, or a recap that isn't that stop.
 */
async function playAheadTo(page, label = '', until = '#year-review') {
  for (let k = 0; k < 24; k++) {
    if (!(await page.$('#play-ahead[open]'))) await page.click('#play-ahead summary');
    // The target week is no longer offered once the run has reached it (a pause can land on it).
    const target = await page.$$eval('#play-target option', (os, l) => (l ? os.find((o) => o.textContent.startsWith(l)) : os.at(-1))?.value ?? null, label);
    // None left: close Delegate… as a player would, with Escape (D180).
    if (target === null) { if (await page.$('#delegate-menu[open]')) await page.keyboard.press('Escape'); return; }
    await page.selectOption('#play-target', target);
    await page.click('#play-go');
    await page.waitForSelector(`${until}, #recap`, { timeout: 120000 });
    if (await page.$(until) && until !== '#recap') return;
    const recap = await page.textContent('#recap');
    // The sandbox's station (D174): its offer is answered at the Office; decline it and play on.
    if (/Channel 6's offer (is in the Inbox|needs your answer)/.test(recap)) { await toWeek(page); await takeRenewals(page); await page.click('#tv-decline'); await page.click('#confirm-owner'); continue; }
    if (!/December's budget is committed|is the new champion|is vacant/.test(recap)) return;
  }
}
/** The Cards' bar keeps Review changes and Restore the booker's card under More… (D191): open it first. */
async function more(page) { if (await page.$('#cards-more:not([open])')) await page.click('#cards-more > summary'); }
/** The start flow (D120): New Game, then Start scenario; territory 2 by default, or a number under Customize. */
async function newRun(page, territory) {
  await page.click('#new-game');
  if (territory !== undefined) { await page.click('#customize summary'); await page.fill('#seed', String(territory)); }
  await page.click('#start-scenario');
}
/** A reload opens the title screen; Continue resumes the saved game. */
async function continueRun(page) {
  await page.waitForSelector('#continue', { timeout: 30000 });
  await page.click('#continue');
}
/** A week that opens on the call (BACKLOG 78) folds the Office to one line: its Change reopens the Office. */
async function openOffice(page) {
  if (await page.$('#office-change')) { await page.click('#office-change'); await page.waitForSelector('#confirm-owner', { timeout: 60000 }); }
}
const saved = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('payoff-road-to-december')));
/** Tests of the lineup editor start from the booker's proposal (the week opens on it, D131 J1; a loop builder is left). */
/** The week opens on the call of its main event (BACKLOG 78): take Stan's winner and finish and lock, leaving his card. */
async function takeCall(page) {
  for (const st of ['winner', 'finish']) if (!(await page.$(`#step-${st} .step-opt[aria-pressed="true"]`))) await page.click(`#step-${st} .step-opt:has(.booker-call)`);
  await page.click('#call-lock');
  await page.waitForSelector('#approve-run:not([hidden])');
}
async function lineup(page) {
  await page.waitForSelector('#use-proposal, [id^="loop-"][id$="-minutes"], #call-lock', { timeout: 60000 });
  if (await page.$('#call-lock')) await takeCall(page);
  if (await page.$('#loop-card.builder #use-proposal')) await page.click('#use-proposal');
}
/** Open the loop card's builder: the week's "Book the main event" on an ordinary week, or the loop card's own button (D131 J1). */
/**
 * The price steppers (the UI polish pass, spec §3): the value and the list of prices, as the dropdowns' value and options
 * were ('office' and '' for Saturday's two toggles); pickPrice steps there by the arrow keys, or presses a toggle.
 */
const priceOf = (page, sel) => page.$eval(sel, (e) => e.getAttribute('data-value'));
const priceListOf = (page, sel) => page.$eval(sel, (e) => (e.getAttribute('data-options') || '').split(',').filter(Boolean));
const priceText = (c) => `$${(Number(c) / 100).toFixed(2)}`;
async function pickPrice(page, sel, value) {
  value = String(value);
  if (sel === '#sat-price' && (value === 'office' || value === '')) { await page.click(value === 'office' ? '#sat-by-office' : '#sat-by-road'); return; }
  for (let k = 0; k < 80; k++) {
    if ((await priceOf(page, sel)) === value) return;
    const cur = Number(await page.$eval(sel, (e) => e.getAttribute('aria-valuenow')));
    await page.focus(sel);
    await page.keyboard.press(Number(value) > cur ? 'ArrowUp' : 'ArrowDown');
    if (Number(await page.$eval(sel, (e) => e.getAttribute('aria-valuenow'))) === cur) throw new Error(`pickPrice: ${sel} stuck at ${cur} short of ${value}`);
  }
  throw new Error(`pickPrice: ${sel} never reached ${value}`);
}
async function buildLoop(page) {
  await page.waitForSelector('#build-loop, #book-main, #loop-card.builder, #call-book-all', { timeout: 60000 });
  // A week that opens on the call (BACKLOG 78): "Book every bout myself" starts the build, as "Book the main event" did.
  if (await page.$('#call-book-all')) { await page.click('#call-book-all'); await page.waitForSelector('#bout-title'); }
  if (await page.$('#loop-card.builder')) return openList(page);
  if (await page.$('#build-loop')) await page.click('#build-loop');
  else await page.click('#book-main');
  await page.waitForSelector('#loop-card.builder');
  await openList(page);
}
/** A bout opens on a few choices (D133 L2); checks of the full matchups table open it with Choose another matchup. */
async function openList(page) {
  if (await page.$('#choose-another')) await page.click('#choose-another');
}
/** Run the week's cards: the week's own Run button while the booker's card stands, else the bar's Approve and run (D131 J1). */
async function runCards(page) {
  // Saturday's call held open from the loop tab shows only its way back (the week button reads Call the main event).
  await page.waitForSelector('#run-booker, #approve-run, #call-lock, #back-to-call');
  // The week opens on the call of its main event (BACKLOG 78): take Stan's call, then run. From the loop card's tab on a
  // big week, Saturday's open call holds the week (the final review): back to it first.
  if (await page.$('#back-to-call')) { await page.click('#back-to-call'); await page.waitForSelector('#call-lock'); }
  if (await page.$('#call-lock')) await takeCall(page);
  if (await page.isVisible('#run-booker').catch(() => false)) await page.click('#run-booker');
  else await page.click('#approve-run');
}
/**
 * A week played as the office books it (the 0.54.0 review's checks 137–139): the station's broadcast as the booker picks
 * it, a refusal answered with the booker's advice, the Ready receipt, the Show File closed, renewals taken. Returns the
 * receipt's text, or null when the run reached its finale.
 */
async function playOfficeWeek(page) {
  // A station's offer needs an answer before the cards (D208): the office's run declines it, as silence once did.
  if (await page.$('#tv-decline') && await page.$('#confirm-owner[disabled]')) await page.click('#tv-decline');
  await page.click('#confirm-owner');
  return finishWeek(page);
}
/** The rest of a week already past the Office (cards made or being made), played as playOfficeWeek plays it. */
async function finishWeek(page) {
  let receipt = '';
  for (let k = 0; k < 14; k++) {
    await page.waitForSelector('#refusal-card, #broadcast-air, #run-booker, #approve-run, #call-lock, #run-week, #results-continue, #end-goals', { timeout: 120000 });
    if (await page.$('#results-continue, #end-goals')) break;
    if (await page.$('#refusal-card')) { await page.click('button[id^="refusal-"].suggested'); continue; }
    if (await page.$('#broadcast-air')) { await page.click('#broadcast-air'); continue; }
    if (await page.$('#run-week')) { receipt = ((await page.textContent('#receipt').catch(() => '')) ?? '').replace(/\s+/g, ' '); await page.click('#run-week'); continue; }
    await runCards(page);
  }
  await page.waitForSelector('#results-continue, #end-goals', { timeout: 120000 });
  // The page's shim closes a Show File onto the results and continues past them (`page.$` of #end-goals would too).
  if (!(await page.$('#results-continue'))) return null;
  await page.click('#results-continue');
  await page.waitForSelector('#confirm-owner, #end-goals', { timeout: 120000 });
  if (await page.$('#end-goals')) return null;
  await takeRenewals(page);
  if (await page.$('#intro-close')) await page.click('#intro-close');
  await toWeek(page);
  await page.waitForSelector('#confirm-owner', { timeout: 120000 });
  // A week that opens on the call (BACKLOG 78) folds the Office to one line: reopen it, so the week ends at the Office.
  if (await page.$('#office-change')) { await page.click('#office-change'); await page.waitForSelector('#confirm-owner', { timeout: 60000 }); }
  return receipt;
}
/** A week's prices from a save: its Saturday shows (town, price, rent, seats) and the loop's prices. */
function pricesOf(s, wk) { const shows = s.world.history.find((x) => x.week === wk)?.shows ?? [];
  return { big: shows.filter((x) => x.kind !== 'loop').map((x) => ({ town: x.townId, price: x.price, rent: x.rent, capacity: x.capacity })), loop: [...new Set(shows.filter((x) => x.kind === 'loop').map((x) => x.price))] };
}
/** D129: a bout's winner and finish are chosen step by step; take the booker's call on each that isn't chosen yet. */
async function pickDetails(page) {
  for (const st of ['winner', 'finish']) {
    if (await page.$(`#step-${st}.done`) || await page.$(`#step-${st} .step-opt[aria-pressed="true"]`)) continue;
    const btn = (await page.$(`#step-${st} .step-opt:has(.booker-call)`)) ?? (await page.$(`#step-${st} .step-opt`));
    await btn.click();
  }
}
async function toCards(page) {
  await newRun(page);
  await page.waitForSelector('#confirm-owner', { timeout: 60000 });
  await page.click('#confirm-owner');
  await lineup(page);
  await page.waitForSelector('#approve-cards');
}
/** On a big-show week, open Saturday's builder: the week's "Book Saturday's main event", or the card's own button (D131 J1). */
async function openBig(page) {
  await page.click('#card-tab-big');
  // A week that opens on the call (BACKLOG 78): booking every bout opens the builder.
  if (await page.$('#call-book-all')) await page.click('#call-book-all');
  if (!(await page.$('#big-card.builder'))) {
    if (await page.$('#build-big')) await page.click('#build-big');
    else if (await page.$('#book-main')) await page.click('#book-main');
  }
  await page.waitForSelector('#bout-title');
  await openList(page);
}
/** An eligible feud needs the owner's call before Lock (D126 F5): continue it unless told otherwise. */
async function callFeud(page, end = false) {
  if (await page.$('#feud-call')) await page.click(end ? '#feud-end' : '#feud-continue');
}
// Falls, draws and stipulations (D207). The helpers: a new game's first big show (play ahead to it, the Office
// confirmed); the first pairing on Saturday's main event that has a feud to call, its winner chosen; a week's cards
// run through to the results, returning the receipt; and a length at or past a stipulation's floor.
async function toFirstBig(page) {
  await page.waitForSelector('#confirm-owner', { timeout: 60000 });
  if (await page.$('#intro-close')) await page.$eval('#intro-close', (b) => b.click());
  await page.click('#play-ahead summary');
  await page.click('#play-go');
  await page.waitForSelector('#recap', { timeout: 120000 });
  await page.click('#confirm-owner');
  await page.waitForSelector('#card-tab-big', { timeout: 60000 });
  await openBig(page);
}
async function feudMain(page) {
  const ids = await page.$$eval('#matchups tbody tr button[id^="match-"]', (els) => els.map((e) => e.id));
  for (const id of ids) {
    if (!(await page.$('#matchups'))) { await page.click('#change-feud'); await openList(page); }
    await page.click('#' + id);
    await page.click('#step-winner .step-opt');
    if (await page.$('#feud-call')) return id;
  }
  return null;
}
async function untilResults(page) {
  let receipt = '';
  for (let k = 0; k < 14; k++) {
    await page.waitForSelector('#refusal-card, #broadcast-air, #run-booker, #approve-run, #call-lock, #run-week, #results-continue', { timeout: 120000 });
    if (await page.$('#results-continue')) break;
    if (await page.$('#refusal-card')) { await page.click('button[id^="refusal-"].suggested'); continue; }
    if (await page.$('#broadcast-air')) { await page.click('#broadcast-air'); continue; }
    if (await page.$('#run-week')) { receipt = ((await page.textContent('#receipt').catch(() => '')) ?? '').replace(/\s+/g, ' '); await page.click('#run-week'); continue; }
    await runCards(page);
  }
  return receipt;
}
async function lengthAtLeast(page, floor) {
  const on = await page.$eval('#step-minutes .step-opt[aria-pressed="true"]', (b) => Number(b.id.replace('minutes-', ''))).catch(() => 0);
  if (on >= floor) return on;
  const ms = await page.$$eval('#step-minutes .step-opt', (os) => os.map((o) => Number(o.id.replace('minutes-', ''))));
  const m = ms.find((x) => x >= floor) ?? ms.at(-1);
  await page.click(`#minutes-${m}`);
  return m;
}
/** Play on the office's proposals until the desk shows `week` of the year; throws if it never gets there. */
async function playTo(page, week) {
  for (let k = 0; k < 200; k++) {
    const w = await page.textContent('#mast-week');
    if (Number(w) >= week && !(await page.$('#run-week'))) return;
    if (await page.$('.verdict')) break;
    if (await page.$('#run-week')) await page.click('#run-week');
    else if (await page.$('#accept-rest')) await page.click('#accept-rest');
    else break;
  }
  throw new Error(`playTo: never reached week ${week}`);
}
/** The loop card's bouts in running order (opener first), by stable match ID, from the editor's minutes fields. */
/**
 * Book the loop's main event by hand: `winner` over `loser` with `finish`, the booker filling the rest. The booker's own
 * judgment (D165) no longer books Road's week 43 with Calder losing to The Weasel, so the checks of his refusal book it.
 */
async function bookLoopMain(page, winner, loser, finish) {
  if (await page.$('#card-tab-loop')) await page.click('#card-tab-loop');
  await buildLoop(page);
  await page.click(`#match-${winner}-${loser}, #match-${loser}-${winner}`);
  await page.click(`#winner-${winner}`);
  if (await page.$('#change-finish')) await page.click('#change-finish');
  await page.click(`#finish-${finish}`);
  if (!(await page.$('#step-minutes .step-opt[aria-pressed="true"]'))) await page.click('#step-minutes .step-opt:has(.booker-call), #step-minutes .step-opt');
  await callFeud(page);
  await page.click('#lock-bout');
  await page.click('#complete-card');
  await page.waitForSelector('#loop-card:not(.builder)', { timeout: 60000 });
}
/** The loop's bouts with no draw or stipulation (D207), in running order: a length under 20 minutes is theirs to take. */
async function plainBouts(page) {
  const ids = await loopBouts(page), out = [];
  for (const id of ids) {
    const row = await page.$eval(`#loop-${id}-minutes`, (e) => ({ fin: document.getElementById(e.id.replace(/-minutes$/, '-finish'))?.value ?? '', text: e.closest('li, tr, .bout')?.textContent ?? '' }));
    if (row.fin !== 'draw' && !/falls|cage|disqualification|leaves town/i.test(row.text)) out.push(id);
  }
  return out;
}
const loopBouts = async (page) => (await lineup(page), await page.$$eval('[id^="loop-"][id$="-minutes"]', (els) => els.map((e) => e.id))).reverse().map((id) => id.replace(/^loop-/, '').replace(/-minutes$/, ''));

(async () => {
  const server = await serve();
  const browser = await chromium.launch();

  // 1. Territory 1: $3,000 production, then let the office decide every week. One click on Confirm must do it. (It was
  // territory 2 until the touring giant joined Road, opening 3; territory 2's blowoff now rates 3.75★, a quarter short.)
  {
    const { ctx, page, errors } = await fresh(browser);
    await newRun(page, 1);
    await page.waitForSelector('#desk-title', { timeout: 60000 });
    check(/budget/.test(await title(page)), 'week 40 opens with the office and the December budget');
    // D128 H1: the takeover introduces the promotion; the top bar carries its crest and name.
    const intro = await page.textContent('#intro');
    const head = await page.textContent('header.topbar .tb-brand');
    check(/You've taken over Harbor City Wrestling/.test(intro) && /since 1946/.test(intro) && /Lamplight Classic/.test(intro) && /HCW/.test(head) && /Harbor City Wrestling/.test(head),
      `the takeover introduces Harbor City Wrestling and the Lamplight Classic; the masthead shows HCW (${head.trim()})`);
    await page.click('#intro-close');
    check(!(await page.$('#intro')), 'the introduction can be dismissed');
    // D128 H2: the Office keeps a one-line talent summary; signing and releasing happen on the Talent screen.
    await toWeek(page);
    const none0 = (await page.textContent('#talent-summary')) ?? '';
    await page.click('#open-talent');
    await page.waitForSelector('#free-agents');
    const firstAgent = await page.$eval('#free-agents tbody tr:first-child button[id^="sign-"]', (b) => b.id);
    await page.click('#' + firstAgent);
    const week = await page.textContent('#talent-week');
    await page.click('#talent-tab-other');
    const locked = await page.textContent('.locked-tab');
    await page.keyboard.press('Escape');
    const summary = await page.textContent('#talent-summary');
    const signed = week.match(/sign (.+?)(?: ·|\.$)/)?.[1] ?? '?';
    const counts0 = /^No roster changes · (\d+ on the roster, \d+ free agents?)$/.exec(none0)?.[1];
    check(!!counts0 && firstAgent.startsWith('sign-') && summary.startsWith(`Signing ${signed}`) && !/Releasing/.test(summary) && summary.endsWith(` · ${counts0}`) && /scouts/.test(locked) && !(await page.$('#hire-list')),
      `signing on the Talent screen shows in the Office's summary; other promotions are locked (${none0.trim()} | ${summary.trim()})`);
    await toWeek(page);
    await page.click('#' + 'open-talent');
    await page.click('#' + firstAgent);
    await page.keyboard.press('Escape');
    check((await page.textContent('#talent-summary')) === none0, 'a second click on Signing ✓ takes it back');
    await page.fill('#prod', '3000');
    await page.fill('#promo', '0');
    await page.click('#confirm-owner');
    check(!!(await page.$('.show-head #desk-title')), 'a single click on Confirm after typing the budget moves on to the cards');
    // The Feuds table's Heat column gives the booker's estimate and its change since last week's cards (D209); the change
    // and the Last result come from the campaign's own weeks, so a second campaign must start without them (I114).
    const carried = () => page.evaluate(() => ({
      change: document.querySelectorAll('#feuds-board-body [title^="Change since last week"]').length,
      last: document.querySelectorAll('#feuds-board-body .stars').length,
      rows: document.querySelectorAll('#feuds-board-body button[id^="feud-toggle-"]').length,
    }));
    let estimates = null;
    for (let k = 0; k < 60 && !(await page.$('.verdict')); k++) {
      // Confirm the office each week so the booker's cards (and his heat estimates) are seen before delegating the rest;
      // week 40 runs on his cards as proposed, so week 41's table has a week behind it to change from.
      if (await page.$('#run-week')) await page.click('#run-week');
      else if (await page.$('#results-continue')) await page.click('#results-continue');
      else if (await page.$('#confirm-owner')) await page.click('#confirm-owner');
      else if (await page.$('#accept-rest')) {
        if (Number(await page.textContent('#mast-week')) === 40) { await runCards(page); await page.waitForSelector('#run-week, #results-continue', { timeout: 120000 }); continue; }
        if (!estimates) { await page.click('#tab-feuds'); estimates = { week: Number(await page.textContent('#mast-week')), ...(await carried()) }; }
        await toWeek(page);
        await page.click('#accept-rest');
      } else break;
    }
    check(!!estimates && estimates.change > 0 && estimates.last > 0, `the first campaign's Feuds table showed heat changes since last week and last results (so the next check means something) (${JSON.stringify(estimates)})`);
    const verdict = await page.textContent('.verdict').catch(() => '');
    check(/made it to December/.test(verdict), `territory 1 wins with $3,000 of production (${verdict.trim()})`);
    // The headline sums up the season (the 0.64.0 playtest): a won run's names only good news, in the headline's words.
    const seasonHead = await page.textContent('#season-head').catch(() => '');
    check(/^(A record night|A full house|A strong house|The score settled|Money in the bank)( and (a full house|a strong house|the score settled|money in the bank))?\.$/.test(seasonHead ?? ''),
      `a won Road run's season headline leads with what went right and names no miss (${seasonHead})`);
    check(errors.length === 0, `no page errors (${errors.join('; ')})`);
    // A second campaign in the same tab carries nothing over from the first (I114).
    await page.click('#main-menu');
    await newRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    await page.click('#tab-feuds');
    const second = await carried();
    check(second.change === 0 && second.last === 0, `a second campaign in the same tab shows no heat changes or last results from the first (${JSON.stringify(second)})`);
    await ctx.close();
  }
  // 2. Territory 172 folds before the handover: back to the picker with an explanation. It folds under the legacy pay
  // (?legacy); under personal deals no territory from 1 to 3,000 folds before the handover (D175), so the check keeps it.
  {
    const { ctx, page } = await fresh(browser);
    await page.goto(PAGE + '?legacy');
    await newRun(page, 172);
    await page.waitForSelector('#seed-error:not([hidden])', { timeout: 60000 });
    check(/out of business/.test(await page.textContent('#seed-error')), 'a territory that folds before the handover returns to New Game with the reason beside the field');
    const kept = await page.inputValue('#seed'), focused = await page.evaluate(() => document.activeElement?.id), invalid = await page.getAttribute('#seed', 'aria-invalid');
    check(kept === '172' && focused === 'seed' && invalid === 'true', `a failed takeover keeps the number and focuses the field (D120: ${kept}, ${focused}, ${invalid})`);
    await ctx.close();
  }

  // 3. A refresh mid-decision keeps the unsubmitted card edit.
  {
    const { ctx, page } = await fresh(browser);
    await newRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    await page.click('#confirm-owner');
    await lineup(page);
    await page.waitForSelector('[id$="-minutes"]');
    // A plain bout: a falls bout or a draw runs at least 20, and 11 would be refused (D207).
    const minutesId = `loop-${(await plainBouts(page))[0]}-minutes`;
    await page.fill(`#${minutesId}`, '11');
    await page.reload(); // the title screen opens; Continue resumes the saved game (D120)
    await continueRun(page);
    await page.waitForSelector(`#${minutesId}`);
    check((await page.inputValue(`#${minutesId}`)) === '11', 'an unsubmitted card edit survives a refresh');
    await ctx.close();
  }

  // 4. Blocked storage: the game runs, and the warning stays on screen.
  {
    const { ctx, page } = await fresh(browser, () => { Storage.prototype.setItem = () => { throw new Error('blocked'); }; });
    await newRun(page);
    await page.waitForSelector('#desk-title', { timeout: 60000 });
    const alert = await page.textContent('[role="alert"]').catch(() => '');
    check(/isn't keeping a save/.test(alert), 'blocked storage shows a lasting warning on the play screen');
    await ctx.close();
  }

  // 5. Several edits across the card all reach the saved draft, survive a refresh, and are what gets approved.
  {
    const { ctx, page } = await fresh(browser);
    await toCards(page);
    // Two bouts with no draw or stipulation: under the finishes rules (D207) those run 20 minutes or more. The booker's
    // card can fill the night to the minute, so both edits shorten a bout.
    const [opener, second] = await plainBouts(page);
    await page.fill(`#loop-${opener}-minutes`, '5');
    await page.fill(`#loop-${second}-minutes`, '6');
    await page.selectOption(`#loop-${second}-finish`, 'dq');
    await page.reload();
    await continueRun(page);
    await page.waitForSelector('#approve-cards');
    const v1 = await page.inputValue(`#loop-${opener}-minutes`), v2 = await page.inputValue(`#loop-${second}-minutes`);
    await more(page); await page.click('#approve-cards');
    const ms = (await saved(page)).answers.cards.loop.matches;
    const a = ms.find((m) => m.id === opener), b = ms.find((m) => m.id === second);
    check(v1 === '5' && v2 === '6' && a.minutes === 5 && b.minutes === 6 && b.finish === 'dq', `two lengths and a finish survive a refresh and are approved (${v1}, ${v2}; approved ${a.minutes}, ${b.minutes}, ${b.finish})`);
    await ctx.close();
  }

  // 6. Moves and trades keep each bout's length and send the winners with the wrestlers (by match ID).
  {
    const { ctx, page } = await fresh(browser);
    await toCards(page);
    const [opener, second] = await loopBouts(page);
    await page.fill(`#loop-${opener}-minutes`, '9');
    const target = await page.$eval(`#loop-${second}-swap0`, (el) => el.value);
    const before = (await saved(page)).draft.value.loop.matches;
    const o0 = before.find((m) => m.id === opener), s0 = before.find((m) => m.id === second);
    const openerWinnerTraded = o0.plannedWinner === o0.wrestlers[0];
    await page.click(`#loop-${opener}-more`); // the compact lineup opens one bout at a time (D119)
    await page.selectOption(`#loop-${opener}-swap0`, target);
    await page.click(`#loop-${opener}-up`);
    const after = (await saved(page)).draft.value.loop.matches;
    const o1 = after.find((m) => m.id === opener), s1 = after.find((m) => m.id === second);
    const ok = o1.minutes === 9 && s1.minutes === s0.minutes
      && o1.wrestlers[0] === target && s1.wrestlers.includes(o0.wrestlers[0]) && !s1.wrestlers.includes(target)
      && o1.plannedWinner === (openerWinnerTraded ? target : o0.plannedWinner)
      && s1.plannedWinner === (s0.plannedWinner === target ? o0.wrestlers[0] : s0.plannedWinner)
      && after.indexOf(o1) === 1 && after.indexOf(s1) === 0;
    check(ok, 'a trade and a move keep both lengths, swap the right wrestlers, and send the winners with them');
    const opts = await page.$$eval(`#loop-${opener}-swap0 option`, (os) => os.map((o) => o.value));
    check(!opts.includes(o1.wrestlers[1]), 'a swap menu never offers the bout\'s own opponent');
    await ctx.close();
  }

  // 11. Lengths must be whole minutes from 1 to 60: anything else stays on screen, flagged, and holds approval (D117).
  {
    const { ctx, page } = await fresh(browser);
    await toCards(page);
    const [opener] = await loopBouts(page);
    const field = `#loop-${opener}-minutes`;
    const results = [];
    const booked = await page.inputValue(field);
    for (const bad of ['61', '12.5', '']) {
      await page.fill(field, bad);
      results.push({ bad, shown: await page.inputValue(field), disabled: await page.$eval('#approve-cards', (b) => b.disabled), flagged: await page.$eval(`#loop-${opener}-minutes-error`, (e) => !e.hidden) });
    }
    await page.fill(field, booked);
    const okAgain = !(await page.$eval('#approve-cards', (b) => b.disabled));
    check(results.every((r) => r.shown === r.bad && r.disabled && r.flagged) && okAgain, `an invalid length is shown as typed, flagged, and blocks approval until fixed (${JSON.stringify(results)})`);
    // "Back to the booker's version" clears flagged text too, and approval comes back with the running time (I116).
    const [, second] = await loopBouts(page);
    const original = await page.inputValue(`#loop-${second}-minutes`);
    await page.fill(`#loop-${second}-minutes`, '13');
    await page.fill(field, '61');
    await more(page); await page.click('#reset-cards');
    const after = { opener: await page.inputValue(field), second: await page.inputValue(`#loop-${second}-minutes`), disabled: await page.$eval('#approve-cards', (b) => b.disabled), flagged: await page.$eval(`#loop-${opener}-minutes-error`, (e) => !e.hidden), time: await page.textContent('#loop-time') };
    check(after.opener !== '61' && after.second === original && !after.disabled && !after.flagged && !/Fix the flagged/.test(after.time), `the booker's version clears invalid lengths and enables approval (${JSON.stringify(after)})`);
    await ctx.close();
  }

  // 12. Answers and a draft saved for another week are not replayed: the current week's proposal opens, with a note (I114).
  {
    const { ctx, page } = await fresh(browser);
    await toCards(page);
    const [opener] = await loopBouts(page);
    await page.fill(`#loop-${opener}-minutes`, '9');
    await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('payoff-road-to-december')); s.answersWeek -= 1; s.draft.week -= 1; localStorage.setItem('payoff-road-to-december', JSON.stringify(s)); });
    await page.reload();
    await continueRun(page);
    await page.waitForSelector('#desk-title');
    const t = await title(page), text = await page.textContent('#app');
    check(/office/i.test(t) && /belonged to another week/.test(text), `a save's answers from another week are dropped, not replayed (${t.trim()})`);
    await ctx.close();
  }
  {
    const { ctx, page } = await fresh(browser);
    await toCards(page);
    const [opener] = await loopBouts(page);
    await page.fill(`#loop-${opener}-minutes`, '9');
    await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('payoff-road-to-december')); s.draft.week -= 1; localStorage.setItem('payoff-road-to-december', JSON.stringify(s)); });
    await page.reload();
    await continueRun(page);
    await page.waitForSelector('#desk-title');
    const t = await title(page), text = await page.textContent('#app');
    check(!!(await page.$(".show-head")) && /unsaved edit .*dropped; the decisions you made this week are kept/.test(text) && (await page.inputValue(`#loop-${opener}-minutes`)) !== '9', `a stale draft is dropped with a notice, keeping this week's answers (${t.trim()})`);
    await ctx.close();
  }

  // 7. The Feuds file: which feuds can reach December at week 47, and territory 24's long feud ready at week 51.
  // Under the feud rules (D209) This week carries the Classic strip, each feud's row opens on the booker's call, and a
  // feud started at week 47 is laid out to the Classic in its row. Territory 24's long feud at the Classic is Bob Zane vs
  // Mikhail Sobolev: the opening's programs stay feuds, so the booker blows The Grim Spectre vs Mike Zeller off at week 43.
  {
    const { ctx, page } = await fresh(browser);
    await newRun(page);
    await page.waitForSelector('#desk-title', { timeout: 60000 });
    await playTo(page, 47);
    // D134: the Feuds view lays a feud out to the Classic: its weeks dated, the blowoff at the Classic. Under D209 it's
    // Start a feud: the ending is a dated show, and the started feud's row lists its weeks to the payoff at the Classic.
    // Retired (D209): the open week's night (Saturday in Harbor City) beside the territory map went with the planner's
    // week detail.
    await page.click('#tab-feuds');
    await page.click('#feud-start');
    await page.waitForSelector('#feud-start-table');
    const pick = await page.$eval('#feud-start-table button[id^="feud-start-pick-"]', (x) => x.id);
    const [a, b] = pick.replace('feud-start-pick-', '').split('-');
    await page.click('#' + pick);
    const ends = await page.$$eval(`#feud-end-${a}-${b} option`, (os) => os.map((o) => o.textContent));
    await page.selectOption(`#feud-end-${a}-${b}`, { index: ends.length - 1 });
    await page.click('#feud-start-go');
    await page.waitForSelector(`#feud-toggle-${a}-${b}`);
    if (!(await page.$(`#feud-fold-${a}-${b}`))) await page.click(`#feud-toggle-${a}-${b}`);
    const lines = (await page.textContent(`#feud-lines-${a}-${b}`)).split(' · ');
    check(/Lamplight Classic \(Dec\. 20\)/.test(ends.at(-1)) && /^Wk 47 .+ (wins|draw)/.test(lines[0]) && lines.at(-1) === 'Wk 51 payoff' && lines.length === 5,
      `week 47: a feud started from the Feuds tab ends at the dated Classic, and its row lists each week to the payoff there (${ends.join(' | ')}; ${lines.join(' · ')})`);
    await page.click(`#feud-undo-${a}-${b}`);
    // The running feuds' rows each open on the booker's call; the Classic strip leads This week.
    const toggles = await page.$$eval('#feuds-board-body button[id^="feud-toggle-"]', (bs) => bs.map((x) => x.id));
    const calls = [];
    for (const id of toggles) {
      if (!(await page.$('#' + id.replace('toggle', 'fold')))) await page.click('#' + id);
      calls.push(await page.textContent('#' + id.replace('toggle', 'fold')));
    }
    await toWeek(page);
    const strip = await page.textContent('#classic-strip');
    check(/Harbor City Lamplight Classic · week 51/.test(strip) && toggles.length > 0 && calls.every((x) => /The booker's call: /.test(x) && !/No read yet/.test(x)),
      `week 47: This week leads with the Lamplight Classic's candidates, and each feud's row opens on the booker's call (${strip.slice(0, 160)}; ${toggles.length} feuds)`);
    await ctx.close();
  }
  {
    const { ctx, page } = await fresh(browser, undefined, { opening: 2 });
    await newRun(page, 24);
    await page.waitForSelector('#desk-title', { timeout: 60000 });
    await playTo(page, 51);
    await page.click('#tab-feuds');
    const toggle = await page.$$eval('#feuds-board-body button[id^="feud-toggle-"]', (bs) => bs.find((x) => /^(Bob Zane vs Mikhail Sobolev|Mikhail Sobolev vs Bob Zane)$/.test(x.textContent))?.id ?? null);
    const row = toggle ? (await page.$eval('#' + toggle, (x) => x.closest('tr').textContent)).replace(/\s+/g, ' ') : '';
    if (toggle && !(await page.$('#' + toggle.replace('toggle', 'fold')))) await page.click('#' + toggle);
    const call = toggle ? await page.textContent('#' + toggle.replace('toggle', 'fold')) : '';
    check(/\d+ wk/.test(row) && /Next payoff date · this Saturday/.test(row) && /The booker's call: Eligible for a payoff tonight at the Lamplight Classic/.test(call), `week 51, territory 24: Bob Zane vs Mikhail Sobolev is ready for this Saturday (${row.slice(0, 160)} | ${call.slice(0, 120)})`);
    await page.click('#tab-roster');
    const roster = (await page.$$eval('#roster-board tbody tr', (els) => els.map((e) => e.textContent))).find((t) => /^The Grim Spectre/.test(t.trim())) ?? '';
    check(/Otis Jansen/.test(roster), `week 51, territory 24: the Roster bills The Grim Spectre and gives his real name (${roster.slice(0, 120)})`);
    await ctx.close();
  }
  // 13. Roster and Feuds read one decision-stage roster: a man released this week leaves both (I116).
  {
    const { ctx, page } = await fresh(browser);
    await newRun(page);
    await page.waitForSelector('#desk-title', { timeout: 60000 });
    await playTo(page, 51);
    await toWeek(page);
    await page.click('#open-talent');
    await page.click('#talent-tab-roster');
    const options = await page.$$eval('#roster-board tbody tr', (rs) => rs.map((r) => ({ v: r.querySelector('button[id^="release-"]')?.id, t: r.querySelector('button.name')?.textContent ?? '' })));
    const feudsBefore = await viewText(page, 'feuds');
    // Release someone who is in a running feud, so both files have something to drop.
    const target = options.find((o) => o.v && feudsBefore.includes(o.t.split(' (')[0].split(' · ')[0])) ?? options.find((o) => o.v);
    await toWeek(page);
    await page.click('#open-talent');
    await page.click('#talent-tab-roster');
    await page.click('#' + target.v);
    const name = (await page.textContent('#talent-week')).match(/release (.+?)\./)[1];
    await page.keyboard.press('Escape');
    await page.click('#confirm-owner');
    await page.waitForSelector('#approve-cards');
    const feuds = await viewText(page, 'feuds');
    await page.click('#tab-roster');
    const roster = await page.$$eval('#roster-board tbody tr', (els) => els.map((e) => e.textContent));
    check(!feuds.includes(`${name} vs`) && !feuds.includes(`vs ${name}`) && !roster.some((t) => t.includes(name)), `a wrestler released this week (${name}) is gone from both the Feuds and Roster views`);
    await ctx.close();
  }

  // 8. A damaged report inside a current save is turned away with a reason and a Discard button.
  {
    const { ctx, page } = await fresh(browser);
    await newRun(page);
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

  // 14. Phase A of the UI/UX pass (D119): the phone Office fits, delegation keeps a valid edit and says so, Approve and
  // run runs the week, and Play ahead lands on week 51's first decision with a recap; the week button reading Finish the
  // card reaches the builder bar's primary.
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = shimResults(await ctx.newPage());
    await page.goto(PAGE);
    await newRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    const widths = [await page.evaluate(() => document.documentElement.scrollWidth)];
    await page.click('#confirm-owner');
    await runCards(page);
    await page.waitForSelector('#desk-title');
    const ran = await page.textContent('#mast-week');
    widths.push(await page.evaluate(() => document.documentElement.scrollWidth));
    check(widths.every((x) => x <= 390), `the Office fits a 390 px phone in weeks 40 and 41 (${widths.join(', ')} px)`);
    check(Number(ran) === 41 && !!(await page.$('#week-review')), `Approve and run plays the week and opens the Office step on the week in review (week ${ran})`);
    if (await page.$('#price')) {
      const cur0 = await priceOf(page, '#price');
      const options = (await priceListOf(page, '#price')).map((v) => ({ v, t: priceText(v), s: v === cur0 }));
      const pick = options.find((o) => !o.s);
      await pickPrice(page, '#price', pick.v);
      // The row says the change beside the price (the text pilot): "$1.75 → $2.00".
      const changed = (await page.textContent('#price-change').catch(() => '')) ?? '';
      const from = options.find((o) => o.s)?.t;
      const two = !!(await page.$('#keep-delegate')) && /Use the office/.test(await page.textContent('#accept-rest'));
      await page.click('#keep-delegate');
      const receipt = await page.textContent('#receipt');
      await page.click('#run-week');
      await page.waitForSelector('#price-now');
      const now = await priceOf(page, '#price');
      const noChange = !(await page.$('#price-change'));
      check(two && /yours/.test(receipt) && receipt.includes(pick.t) && changed.startsWith(`${from} → ${pick.t}`) && now === pick.v && noChange, `delegating keeps an edited price, the row and the receipt mark it, and it is next week's price, unchanged there (${pick.t}; ${changed}; ${now})`);
    } else check(false, 'week 41 opened on the office');
    await page.click('#play-ahead summary');
    const last = await page.$$eval('#play-target option', (os) => os.at(-1).value);
    await page.selectOption('#play-target', last);
    await page.click('#play-go');
    await page.waitForSelector('#recap');
    // ...the Office, or the call of the main event with the Office folded above it (BACKLOG 78).
    const week = await page.textContent('#mast-week'), t = await title(page), onCall = !!(await page.$('#call'));
    check(Number(week) === 51 && (/office/i.test(t) || onCall) && /Played \d+ weeks/.test(await page.textContent('#recap')), `Play ahead lands on week 51's first decision with a recap (week ${week}: ${t.trim()})`);
    // Phase B (D119 items 6, 12, 13): phone views, the Calendar from the header, tabs for the two cards and a sticky bar.
    await page.click('#next-show');
    const filesShown = await page.isVisible('#view-feuds') && !(await page.isVisible('#desk-title')) && (await page.getAttribute('#tab-feuds', 'aria-pressed')) === 'true';
    await page.click('#tab-home');
    await page.click('#confirm-owner');
    await page.waitForSelector('#card-tab-big');
    const tabText = await page.textContent('#card-tab-big');
    // On the call (BACKLOG 78) Saturday's tab shows the call in place of its card until the call is taken.
    const bigShown = async () => await page.isVisible('#big-card') || await page.isVisible('#call');
    const bigFirst = await bigShown() && !(await page.isVisible('#loop-card'));
    await page.click('#card-tab-loop');
    const loopVisible = await page.isVisible('#loop-card'), bigHidden = !(await bigShown());
    await page.click('#card-tab-big');
    const swapped = await bigShown() && !(await page.isVisible('#loop-card'));
    // The Classic week opens on the call of Saturday's main event (BACKLOG 78), Lock & fill both cards its primary.
    const bookPrimary = await page.$eval('#call-lock', (b) => b.classList.contains('primary') && /both cards/.test(b.textContent));
    await openBig(page);
    await page.waitForTimeout(400); // let the desk's entrance animation finish
    // With the builder showing, the shared action bar (D146) carries the builder's actions in the page, and the week
    // button (hub T4) is the one kept in reach, docked above the phone's bottom bar.
    const bar = await page.$eval('#action-bar', (el) => { const w = document.querySelector('[data-week-button]'), r = w?.getBoundingClientRect(); return { pos: w ? window.getComputedStyle(w.closest('.week-dock') ?? w).position : null, top: r ? Math.round(r.top) : null, bottom: r ? Math.round(r.bottom) : null, bars: document.querySelectorAll('.action-bar').length, builder: !!el.querySelector('#complete-card') }; });
    check(bar.bars === 1 && bar.builder && bookPrimary && filesShown && /Lamplight Classic (\d+\/130|building)/.test(tabText) && bigFirst && loopVisible && bigHidden && swapped && bar.pos === 'fixed' && bar.top >= 0 && bar.bottom <= 844,
      `phone: the header's next show opens the Feuds view; the tentpole card has its own tab; Approve stays in reach (${tabText.trim()}, ${JSON.stringify({ ...bar, bookPrimary, filesShown, bigFirst, loopVisible, bigHidden, swapped })})`);
    // The week button reads Finish the card and reaches the builder's own primary (hub T4 fix round 1, spec §6): from
    // the top of the page, the bar's primary comes into view with the focus, on a phone and on a desktop. A bout locked
    // makes the card the player's own build.
    await page.click('#suggest-bout');
    await callFeud(page);
    await page.click('#lock-bout');
    await page.waitForTimeout(400);
    const reach = [];
    for (const [w, hgt] of [[360, 800], [1280, 800]]) {
      await page.setViewportSize({ width: w, height: hgt });
      await page.waitForTimeout(300);
      const wb = await weekButton(page), to = await pressWeek(page);
      const primary = to.id ? await page.$eval(`#${to.id}`, (b) => b.classList.contains('primary') && !b.hidden && !b.disabled) : false;
      reach.push({ w, label: wb?.label, ...to, primary });
    }
    check(reach.every((x) => x.label === 'Finish the card' && x.in === 'action-bar' && x.primary && x.onScreen),
      `the week button reading Finish the card brings the builder bar's primary into view with the focus, at 360 and 1280 px (${JSON.stringify(reach)})`);
    await ctx.close();
  }

  // 15. Phase C (D119 items 11, 14): Roster search, a wrestler's file from his name, a past week from the Books, and the
  // end screen's headline and Replay.
  {
    const { ctx, page, errors } = await fresh(browser);
    await newRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    await page.click('#tab-roster');
    const names = await page.$$eval('#roster-board tbody tr button.name', (els) => els.map((e) => e.textContent));
    await page.fill('#roster-board-search', names[1].slice(0, 5).toLowerCase());
    const shown = await page.$$eval('#roster-board tbody tr', (els) => els.map((e) => e.textContent));
    check(shown.length >= 1 && shown.length < names.length && shown.some((t) => t.includes(names[1])), `the Roster search narrows the list (${names[1]}: ${shown.length} of ${names.length})`);
    await page.click('#roster-board tbody tr button.name');
    await page.waitForSelector('#file-dialog[open]');
    const file = await page.textContent('#file-dialog');
    const scout = await page.textContent('#card-scouting');
    await page.keyboard.press('Escape');
    const closed = !(await page.$('#file-dialog[open]'));
    check(/Ring[A-F][+-−]?/.test(scout) && /Talk[A-F]/.test(scout) && /Recent results/i.test(file) && closed, 'a name opens the wrestler\'s file, and Escape closes it');
    await toWeek(page);
    await page.click('#delegate-run');
    await page.waitForSelector('#confirm-owner');
    await page.click('#tab-books');
    await page.click('[id^="books-week-"]');
    await page.waitForSelector('#file-dialog[open]');
    check(/Night by night/.test(await page.textContent('#file-dialog')), 'a week in the Books opens its night-by-night report');
    await page.click('#dialog-close');
    await toWeek(page);
    await page.click('#play-ahead summary');
    await page.selectOption('#play-target', await page.$$eval('#play-target option', (os) => os.at(-1).value));
    await page.click('#play-go');
    await page.waitForSelector('#recap');
    await page.click('#delegate-run');
    await page.waitForSelector('.verdict', { timeout: 60000 });
    const end = await page.textContent('.panel.desk');
    check(/The (best blowoff|blowoff|main event)/.test(end) && /The house/.test(end) && /Cash/.test(end) && !!(await page.$('#replay')) && !!(await page.$('#main-menu')), 'the end leads with the deciding match, the house and the cash, and offers Replay');
    // The featured match is the one the goal judged, by its official grade, with how close it came (D126 F3). Road's
    // blowoff bar is 3.25★ under the feud rules every new game has (D209; 4★ before).
    const judged = await page.textContent('#judged-match');
    const goal = (await page.textContent('.goals')).match(/best blowoff: ([\d.]+)★/);
    check(!goal || (new RegExp(`${goal[1].replace('.', '\\.')}★ official`).test(judged) && /(short of|over|Right on) the 3\.25★ target/.test(judged)), `the end features the match the goal judged, and how close it came (${judged.trim()} | ${goal?.[0]})`);
    await page.click('#replay');
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    check(Number(await page.textContent('#mast-week')) === 40 && errors.length === 0, `Replay starts the same territory over at week 40 (${errors.join('; ')})`);
    await ctx.close();
  }
  // 16. The title screen and New Game (D120), on a phone in both themes: a fresh launch, setup defaults, Back keeping the
  // choices, focus after navigation, Continue from a mid-decision save, and asking before a new run replaces it.
  for (const scheme of ['light', 'dark']) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, colorScheme: scheme });
    const page = shimResults(await ctx.newPage());
    const errors = []; page.on('pageerror', (e) => errors.push(String(e)));
    await page.goto(PAGE);
    await page.waitForSelector('#new-game');
    const fresh0 = { cont: !!(await page.$('#continue')), primary: await page.getAttribute('#new-game', 'class'), text: await page.textContent('.title-screen'),
      inView: await page.$eval('#new-game', (b) => b.getBoundingClientRect().bottom <= window.innerHeight), width: await page.evaluate(() => document.documentElement.scrollWidth) };
    check(!fresh0.cont && /primary/.test(fresh0.primary) && /Every feud\. Every card\. Every crowd\./.test(fresh0.text) && !/1950/.test(fresh0.text) && fresh0.inView && fresh0.width <= 390,
      `${scheme}: a fresh launch shows PAYOFF, the line, and New Game as the primary action within the first screen (${JSON.stringify({ ...fresh0, text: undefined })})`);
    await page.click('#new-game');
    const setup = { focus: await page.evaluate(() => document.activeElement?.id), checked: await page.isChecked('#scenario-road-to-december'), territory: await page.textContent('#territory-choice'),
      badge: await page.textContent('#scenario-badge'), difficulty: await page.textContent('#difficulty'), width: await page.evaluate(() => document.documentElement.scrollWidth) };
    await page.click('.victory summary');
    const victory = await page.$$eval('.victory li', (els) => els.length);
    check(setup.focus === 'setup-title' && setup.checked && /Territory 2 · the guided challenge/.test(setup.territory) && /Beta scenario/.test(setup.badge) && /Easy/.test(setup.difficulty) && /Normal/.test(setup.difficulty) && /Hard/.test(setup.difficulty) && (await page.isChecked('#difficulty-standard')) && /The 1950s/.test(await page.textContent('#scenario-badge')) && victory === 3 && setup.width <= 390,
      `${scheme}: New Game focuses its heading, preselects Road to December (Beta scenario) with territory 2 and Normal of three levels, and lists three victory conditions (${JSON.stringify(setup)})`);
    await page.click('#customize summary');
    await page.fill('#seed', '9');
    await page.click('#back-to-title');
    const backFocus = await page.evaluate(() => document.activeElement?.id);
    await page.click('#new-game');
    const keptSeed = await page.inputValue('#seed'), keptLine = await page.textContent('#territory-choice');
    check(backFocus === 'new-game' && keptSeed === '9' && /Territory 9/.test(keptLine), `${scheme}: Back returns focus to New Game and keeps the setup for the session (${backFocus}, ${keptSeed})`);
    await page.click('#seed-clear');
    await page.click('#start-scenario');
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    const startedAt = await page.textContent('#mast-week');
    await page.click('#confirm-owner');
    await page.waitForSelector('#run-booker, #approve-run');
    await page.reload();
    await page.waitForSelector('#new-game');
    const cont = { primary: await page.getAttribute('#continue', 'class'), detail: await page.textContent('#continue-detail'), newGame: await page.getAttribute('#new-game', 'class') };
    await page.click('#continue');
    // Continue lands on Home (hub T6): the call waits behind its card's Open, a build behind the big panel's Continue.
    await page.raw.waitForSelector('#call-open-call, #home-continue', { timeout: 60000 });
    await page.raw.click((await page.raw.$('#home-continue')) ? '#home-continue' : '#call-open-call');
    await page.waitForSelector('#run-booker, #approve-run');
    const resumedFocus = await page.evaluate(() => document.activeElement?.id);
    check(Number(startedAt) === 40 && /primary/.test(cont.primary) && !/primary/.test(cont.newGame) && /^Harbor City Wrestling · Road to December · Normal · Week 40, 1952 · (At the Office|Office done|Cards approved|Calling the main event) · Territory 2$/.test(cont.detail) && ['desk-title', 'bout-title', 'call-title'].includes(resumedFocus),
      `${scheme}: Continue leads with the scenario, territory and week, and resumes the cards with focus on the heading (${JSON.stringify(cont)}, ${resumedFocus})`);
    await page.click('#to-menu');
    await page.click('#new-game');
    await page.click('#customize summary');
    await page.fill('#seed', '5');
    await page.click('#start-scenario');
    const asked = await page.isVisible('#replace-dialog') && /Week 40, 1952 · (.+ · )?Territory 2/.test(await page.textContent("#replace-dialog")) && /kept as a backup/.test(await page.textContent('#replace-dialog'));
    await page.click('#cancel-replace');
    const keptSave = (await page.evaluate(() => JSON.parse(localStorage.getItem('payoff-road-to-december')).world.identity.seed)) === 2;
    const backOnStart = await page.evaluate(() => document.activeElement?.id);
    await page.click('#start-scenario');
    await page.click('#confirm-replace');
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    const replaced = (await page.evaluate(() => JSON.parse(localStorage.getItem('payoff-road-to-december')).world.identity.seed)) === 5;
    check(asked && keptSave && backOnStart === 'start-scenario' && replaced && errors.length === 0, `${scheme}: replacing a saved game asks first; Keep leaves it, Replace starts territory 5 (${errors.join('; ')})`);
    await ctx.close();
  }

  // 17. Building a card bout by bout (D122), territory 24's tentpole: Bob Zane vs Mikhail Sobolev from Feuds as a
  // 16-minute blowoff main event, lock, a suggested semi-main, lock, then the booker completes the card for approval.
  // Under the feud rules (D209) the opening's programs stay feuds, so The Grim Spectre vs Mike Zeller is one of the
  // booker's three hottest at week 43's big show, due and too old to save, and he blows it off there; the long feud
  // eligible at the Classic is Bob Zane vs Mikhail Sobolev, booked at 16 minutes (they tire after about 17), and Road's
  // blowoff goal is 3.25★ (4★ before).
  {
    const { ctx, page, errors } = await fresh(browser, undefined, { opening: 2 });
    await newRun(page, 24);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    await page.click('#play-ahead summary');
    await page.selectOption('#play-target', await page.$$eval('#play-target option', (os) => os.at(-1).value));
    await page.click('#play-go');
    await page.waitForSelector('#recap');
    // The Office is taken as it stands on a week with nothing owed (BACKLOG 78).
    if (await page.$('#confirm-owner')) await page.click('#confirm-owner');
    await page.waitForSelector('#card-tab-big');
    await openBig(page);
    const atMain = (await page.textContent('#bout-title')) === 'Main event';
    const grades = await page.$$eval('#matchups tbody tr', (els) => els.map((e) => e.textContent));
    const PAIR = /Bob Zane\s*vs\s*Mikhail Sobolev|Mikhail Sobolev\s*vs\s*Bob Zane/;
    const findFeud = () => page.$$eval('#matchups tbody tr', (els) => els.find((e) => /Bob Zane/.test(e.textContent) && /Mikhail Sobolev/.test(e.textContent))?.querySelector('button[id^="match-"]')?.id);
    // The table shows the best pairings by projected stars; its search finds the rest.
    let feud = await findFeud();
    if (!feud) { await page.fill('#matchups-search', 'Sobolev'); feud = await findFeud(); }
    await page.click('#' + feud);
    // D126: a tap folds the feud list and brings the bout into view; the feud call is the owner's, and Lock waits for it;
    // the booker's forecast and recommended length sit with the fields, and a long bout gets a plain warning.
    // D133 L2: focus goes to the next unanswered decision, the winner step's first option.
    const folded = { list: !(await page.$('#matchups')), change: !!(await page.$('#change-feud')), focus: await page.evaluate(() => (document.activeElement?.closest('#step-winner') ? 'step-winner' : document.activeElement?.id)) };
    const firstWhy = await page.textContent('#lock-why');
    // D146: Time is a direct control, open from the start beside Winner and Finish.
    const minutesOpen = (await page.$$('#step-minutes .step-opt:not([disabled])')).length >= 3;
    await pickDetails(page);
    await page.fill('#bout-minutes', '45');
    const longAdvice = await page.textContent('#length-advice').catch(() => '');
    await page.fill('#bout-minutes', '16');
    const calmAgain = !(await page.$('#length-advice'));
    const callWhy = await page.textContent('#lock-why');
    const lockWaits = await page.$eval('#lock-bout', (b) => b.disabled);
    await callFeud(page, true);
    const forecast = await page.textContent('#bout-forecast');
    const summary = await page.textContent('#bout-summary');
    check(folded.list && folded.change && folded.focus === 'step-winner' && /Choose the winner/.test(firstWhy) && minutesOpen && /Choose whether the feud continues/.test(callWhy) && lockWaits
      && /Long for this pair: they'll tire after about \d+ minutes/.test(longAdvice) && /The booker's forecast: [\d.–]+★ · heat [\d.]+ → [\d.]+ · ends the feud/.test(forecast) && /ideal length is about \d+ minutes/.test(forecast) && calmAgain
      && /wins · .* · 16 min · ends the feud/.test(summary),
      `picking a feud folds the list; the feud call is required; the forecast, the booker's length and a long-bout warning show (${JSON.stringify(folded)} | ${forecast.trim()} | ${longAdvice.trim().slice(0, 70)} | ${summary.trim()})`);
    const time = await page.textContent('#big-time');
    const call = { end: await page.textContent('#feud-cost-end'), cont: await page.textContent('#feud-cost-continue'), advice: await page.$eval('#feud-end', (e) => e.closest('label').textContent) };
    check(/Ends it tonight\. At about [\d.]+★ expected, it's (short of the 3.25★ goal|on course for the 3.25★ goal|able to clear the 3.25★ goal: the range [\d.]+–[\d.]+★ crosses it)\. Heat [\d.]+ → [\d.]+ as it's paid off/.test(call.end) && /Tonight is the tentpole/.test(call.cont)
      && /Booker's advice: the 3.25★ goal needs a blowoff tonight/.test(call.advice),
      `the feud call says what ending costs against the goal, and the booker advises ending it at the tentpole (${call.end.trim()} | ${call.advice.trim()})`);
    await page.click('#lock-bout');
    const atSemi = await page.evaluate(() => document.activeElement?.textContent);
    const lineup = await page.textContent('.slots');
    const preview = await page.$$eval('#handoff-preview li', (els) => els.map((e) => e.textContent));
    check(preview.length === 6 && /^Main event · .*(Bob Zane vs Mikhail Sobolev|Mikhail Sobolev vs Bob Zane) · .* wins, \w+ · 16 min · ends the feud · yours$/.test(preview[0]) && preview.slice(1).every((t) => /· booker$/.test(t)),
      `before a hand-off, the delegation box shows exactly what the booker will book, bout by bout (${preview[0]} | ${preview[1]})`);
    check(atMain && grades.length > 0 && grades.every((t) => /[\d.]+(–[\d.]+)?★/.test(t)) && grades.some((t) => /\d+ wk/.test(t)) && /^16 of \d+ min booked/.test(time) && atSemi === 'Semi-main' && /(Bob Zane vs Mikhail Sobolev|Mikhail Sobolev vs Bob Zane).*16 min.*Blowoff/.test(lineup),
      `the main event is booked from Feuds, locked as a 16-minute blowoff, and the editor moves to the semi-main (${time}; ${atSemi})`);
    await page.click('#suggest-bout');
    await callFeud(page);
    // O106: a continuing feud's heat forecast depends on the finish: a clean one settles it, a DQ builds it.
    if (await page.$('#change-finish')) await page.click('#change-finish');
    const finishWas = await page.$eval('#step-finish .step-opt[aria-pressed="true"]', (b) => b.id);
    const heatOf = async (fin) => { if (await page.$('#change-finish')) await page.click('#change-finish'); await page.click(`#finish-${fin}`); return Number(((await page.textContent('#bout-forecast')).match(/heat [\d.]+ → ([\d.]+)/) || [])[1]); };
    const [clean, dq] = [await heatOf('clean'), await heatOf('dq')];
    if (await page.$('#change-finish')) await page.click('#change-finish');
    await page.click('#' + finishWas);
    // A feud near the end of its run builds little either way, and the two can round alike (D165: the booker's semi-main
    // here is such a feud); a DQ never forecasts less.
    check(clean > 0 && dq >= clean, `the semi-main's continuing feud forecasts no less heat after a DQ than after a clean finish (clean ${clean}, DQ ${dq})`);
    const semi = await page.textContent('.bout-editor .versus');
    await page.click('#lock-bout');
    const nextStep = await page.textContent('#next-step');
    const primary = await page.getAttribute('#complete-card', 'class');
    await page.click('#book-next');
    await openList(page);
    const offered = await page.$$eval('#matchups tbody tr', (els) => els.map((e) => e.textContent));
    const busy = offered.filter((t) => /Bob Zane/.test(t) || /Mikhail Sobolev/.test(t)).length === 0 && offered.length > 0 ? ['is in the main event'] : [];
    check(/Keeps your \d+ locked bouts?\. .+ fills the other \d+\./.test(nextStep) && busy.some((t) => /is in the (main event|semi-main)/.test(t)) && /primary/.test(primary) && !(await runHeld(page).then((x) => !x)),
      `the matchups leave out wrestlers already booked; on a big show, Booker completes the card is the primary action; approval waits (${semi.trim()})`);
    await page.click('#complete-card');
    await page.waitForSelector('#big-card .bout');
    const rows = await page.$$eval('#big-card .bout .versus', (els) => els.map((e) => e.textContent));
    const after = await page.textContent('#big-time');
    const mins = await page.$$eval('[id^="big-"][id$="-minutes"]', (els) => els.map((e) => e.value));
    check(PAIR.test(rows[0]) && mins[0] === '16' && /\d+ (?:\/|of) \d+ min/.test(after) && !/Cut/.test(after) && !(await runHeld(page)),
      `the booker completes the card around the locked bouts, within the time, ready to approve (${after.trim()})`);
    const mainField = (await page.$$eval('[id^="big-"][id$="-minutes"]', (els) => els.map((e) => e.id)))[0];
    await page.fill('#' + mainField, '9');
    const warned = await page.$$eval('.booking-warn', (els) => els.map((e) => e.textContent));
    await page.fill('#' + mainField, '16');
    const cleared = await page.$$eval('.booking-warn', (els) => els.map((e) => e.textContent));
    check(warned.some((t) => /The main event \(9 min\) is short for .+: their work suits \d+–\d+ minutes/.test(t)) && !cleared.some((t) => /is short for/.test(t)),
      `a main event below its pair's range is flagged while it can be fixed, and clears when fixed (${warned.find((t) => /short/.test(t))?.trim()})`);
    await more(page); await page.click('#approve-cards');
    await page.waitForSelector('#desk-title');
    check(!/won't work/.test(await title(page)) && errors.length === 0, `the built card is accepted by the engine (${(await title(page)).trim()})`);
    await ctx.close();
  }
  // 19. The fourth review of the builder (I120): an invalid length or a lone wrestler can't slip through Complete; a
  // resize can't drop or move a locked bout; only one builder is on the page; a build survives a reload and hands off.
  {
    const { ctx, page } = await fresh(browser);
    await toCards(page);
    await buildLoop(page);
    await page.click('#suggest-bout');
    const results = [];
    for (const bad of ['61', '12.5']) {
      await page.fill('#bout-minutes', bad);
      await page.click('#complete-card');
      results.push({ bad, stayed: !!(await page.$('#build-problems')), msg: (await page.textContent('#build-problems').catch(() => '')).slice(0, 60), approve: await runHeld(page) });
    }
    check(results.every((r) => r.stayed && /needs a length/.test(r.msg) && r.approve), `Complete keeps the builder open on an invalid length (${JSON.stringify(results)})`);
    await page.fill('#bout-minutes', '');
    await page.click('#complete-card');
    await page.waitForSelector('#loop-card .bout');
    const cleared = !(await runHeld(page)) && !/Cut/.test(await page.textContent('#loop-time'));
    const focus1 = await page.evaluate(() => document.activeElement?.id);
    check(cleared && focus1 === 'loop-card-title', `an empty length is the booker's to set; completion lands on the card's heading (${focus1})`);
    // One wrestler picked: the booker finds his opponent.
    await buildLoop(page);
    await page.click('#pick-wrestlers');
    const first = await page.$$eval('#bout-a option', (os) => os.find((o) => o.value && !o.disabled).value);
    await page.selectOption('#bout-a', first);
    const why = await page.textContent('#lock-why');
    await page.click('#complete-card');
    await page.waitForSelector('#loop-card .bout');
    const draft = (await saved(page)).draft.value.loop.matches;
    check(/Pick an opponent/.test(why) && draft.every((m) => m.wrestlers.every((w) => w)) && draft.at(-1).wrestlers.includes(first), 'a lone chosen wrestler gets an opponent from the booker, never an empty one');
    // Resize can't drop or move a locked bout.
    await buildLoop(page);
    for (let k = 0; k < 5; k++) { await page.click('#suggest-bout'); await page.click('#lock-bout'); }
    await page.click('#slot-0-edit');
    const opts = await page.$$eval('#bout-count option', (os) => os.map((o) => ({ v: o.value, d: o.disabled })));
    const note = await page.textContent('#bout-count-why').catch(() => '');
    check(opts.filter((o) => o.v !== '6').every((o) => o.d) && /would drop or move/.test(note), `with locked bouts at the bottom, smaller cards are held back until they're cleared (${note.trim()})`);
    // The build survives a reload and Continue; handing off completes it.
    // One minute off, or on where a falls bout or a draw sits at its 20-minute floor (D207).
    const cur = Number(await page.inputValue('#bout-minutes')), floor = /falls|draw/i.test(await page.textContent('#bout-summary').catch(() => '')) ? 20 : 1;
    const mine = cur - 1 >= floor ? cur - 1 : cur + 1;
    await page.fill('#bout-minutes', String(mine));
    await page.click('#lock-bout');
    await page.reload();
    await continueRun(page);
    await page.waitForSelector('.slots');
    const kept = await page.textContent('.slots');
    await page.click('#complete-delegate');
    await page.waitForSelector('#run-week');
    const answers = (await saved(page)).answers.cards.loop.matches;
    check(new RegExp(`${mine} min`).test(kept) && answers.at(-1).minutes === mine, `a main event locked at the owner's ${mine} minutes survives a reload and is kept when the rest is delegated (${answers.at(-1).minutes})`);
    await ctx.close();
  }
  {
    const { ctx, page } = await fresh(browser);
    await newRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    await page.click('#play-ahead summary');
    await page.selectOption('#play-target', { index: 2 });
    await page.click('#play-go');
    await page.waitForSelector('#recap');
    // The Office is taken as it stands on a week with nothing owed (BACKLOG 78).
    if (await page.$('#confirm-owner')) await page.click('#confirm-owner');
    await page.waitForSelector('#card-tab-big');
    await page.click('#card-tab-loop');
    await buildLoop(page);
    await openBig(page);
    await page.click('#suggest-bout');
    await callFeud(page);
    await page.fill('#bout-minutes', '61');
    const one = (await page.$$('#bout-minutes')).length === 1 && (await page.$$('#lock-bout')).length === 1;
    const visibleWhy = await page.textContent('#lock-why');
    const lockOff = await page.$eval('#lock-bout', (b) => b.disabled);
    await page.fill('#bout-minutes', '20');
    await page.click('#lock-bout');
    const focus = await page.evaluate(() => document.activeElement?.id + ':' + document.activeElement?.textContent);
    // The keyboard books a matchup: Enter on its Book button.
    if (await page.$('#book-next')) await page.click('#book-next');
    await openList(page);
    const books = await page.$$eval('#matchups button[id^="match-"]', (els) => els.map((e) => e.id));
    await page.focus('#' + books[0]);
    await page.keyboard.press('Enter');
    const moved = !!(await page.$('#bout-details .versus'));
    check(one && /whole minutes/.test(visibleWhy) && lockOff && /^bout-title:Semi-main/.test(focus) && moved, `with both cards building, the visible form owns its feedback; focus follows a lock; the keyboard books a matchup (${focus})`);
    await ctx.close();
  }

  // 20. The builder re-review (I121). A hand-off checks both cards before clearing either: an invalid length or an
  // overlong card on the other card stops it, with every build kept.
  {
    const { ctx, page, errors } = await fresh(browser);
    await newRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    await page.click('#play-ahead summary');
    await page.selectOption('#play-target', { index: 2 });
    await page.click('#play-go');
    await page.waitForSelector('#recap');
    // The Office is taken as it stands on a week with nothing owed (BACKLOG 78).
    if (await page.$('#confirm-owner')) await page.click('#confirm-owner');
    await page.waitForSelector('#card-tab-big');
    const week = await page.textContent('#mast-week');
    await page.click('#card-tab-loop');
    const [opener] = await plainBouts(page); // 8 minutes later on: not a falls bout or a draw (D207)
    await page.fill(`#loop-${opener}-minutes`, '61');
    await openBig(page);
    await page.click('#suggest-bout');
    await callFeud(page);
    await page.fill('#bout-minutes', '24');
    await page.click('#lock-bout');
    const tries = [];
    for (const go of ['#complete-delegate', 'play']) {
      if (go === 'play') { await page.click('#play-ahead summary'); await page.click('#play-keep'); } else await page.click(go);
      await page.waitForSelector('#cards-alert');
      const s = await saved(page);
      tries.push({ alert: (await page.textContent('#cards-alert')).slice(0, 50), field: await page.inputValue(`#loop-${opener}-minutes`), focus: await page.evaluate(() => document.activeElement?.id), big: s.build?.big?.slots?.[0]?.minutes, week: await page.textContent('#mast-week') });
    }
    check(tries.every((t) => /length to fix/.test(t.alert) && t.field === '61' && t.focus === `loop-${opener}-minutes` && t.big === 24 && t.week === week),
      `delegating or playing ahead with an invalid length on the other card stops, shows it, and keeps the build (${JSON.stringify(tries)})`);
    // A reload resumes on the Saturday bout being built, not the loop proposal (D126 F2).
    await page.reload();
    await continueRun(page);
    // Continue lands on Home (hub T6): its Continue goes back to the bout being built.
    await page.raw.waitForSelector('#home-continue', { timeout: 60000 });
    await page.raw.click('#home-continue');
    await page.waitForSelector('.slots');
    const resumed = { tab: await page.getAttribute('#card-tab-big', 'aria-pressed'), focus: await page.evaluate(() => document.activeElement?.id + ':' + document.activeElement?.textContent) };
    check(resumed.tab === 'true' && /^bout-title:Semi-main/.test(resumed.focus), `Continue resumes on the Saturday card and the bout being built (${JSON.stringify(resumed)})`);
    // A valid length that puts the loop over its time stops the hand-off too.
    await page.click('#card-tab-loop');
    await page.fill(`#loop-${opener}-minutes`, '8');
    const [, , , , , main] = await loopBouts(page);
    await page.fill(`#loop-${main}-minutes`, '60');
    await page.click('#complete-delegate');
    await page.waitForSelector('#cards-alert');
    const over = await page.textContent('#cards-alert');
    const kept = (await saved(page)).build?.big?.slots?.[0]?.minutes;
    check(/runs \d+ minutes over/.test(over) && kept === 24, `an overlong other card stops the hand-off and the build is kept (${over.trim()})`);
    await more(page); await page.click('#reset-cards');
    await page.click('#complete-delegate');
    await page.waitForSelector('#run-week');
    const answers = (await saved(page)).answers.cards;
    check(answers.big.matches.at(-1).minutes === 24 && errors.length === 0, 'once the other card is put right, the hand-off completes the build and keeps its locked bout');
    // "Change the cards" brings back the cards as submitted, the built Saturday card included (D126 F2).
    await page.click('#revise-cards');
    await page.waitForSelector('#card-tab-big');
    await page.click('#card-tab-big');
    const back = await page.$$eval('[id^="big-"][id$="-minutes"]', (els) => els.map((e) => e.value));
    const notice = await page.textContent('body');
    check(back[0] === '24' && /back as you submitted them/.test(notice), `Change the cards reopens the submitted cards, not the stock proposal (${back.join(',')})`);
    await ctx.close();
  }
  // Lock is held to the show's time less its promos. Under the promo rules (D211) every promo row is set, so past that
  // room Lock is refused and says so (the old rules' provisional allowance, which only warned, is for older saves).
  {
    const { ctx, page } = await fresh(browser);
    await toCards(page);
    await buildLoop(page);
    await page.selectOption('#bout-count', '4');
    await page.click('#suggest-bout');
    await page.fill('#bout-minutes', '46');
    await page.click('#lock-bout');
    await page.click('#suggest-bout');
    await page.fill('#bout-minutes', '46');
    const time = await page.textContent('#loop-time');
    const why = await page.textContent('#lock-why');
    const off = await page.$eval('#lock-bout', (b) => b.disabled);
    check(off && /the show has \d+ after the \d+ promos already set/.test(why), `two 46-minute bouts on a four-bout loop can't be locked past the room the promo rows leave (${time.trim()}; ${why.trim()})`);
    await ctx.close();
  }
  // A damaged build in the save is dropped with a notice; the game goes on.
  {
    const results = [];
    for (const [label, damage] of [
      ['a lock without a pairing', (b) => { b.loop.slots[1] = { locked: true }; }],
      ['a wrestler off the roster', (b) => { b.loop.slots[0].wrestlers = ['nobody', b.loop.slots[0].wrestlers[1]]; }],
      ['a fractional slot index', (b) => { b.loop.active = 0.5; }],
    ]) {
      const { ctx, page, errors } = await fresh(browser);
      await toCards(page);
      await buildLoop(page);
      await page.click('#suggest-bout');
      await page.click('#lock-bout');
      await page.evaluate((src) => { const s = JSON.parse(localStorage.getItem('payoff-road-to-december')); (0, eval)(`(${src})`)(s.build); localStorage.setItem('payoff-road-to-december', JSON.stringify(s)); }, damage.toString());
      await page.reload();
      await continueRun(page);
      await page.waitForSelector('#build-loop, #book-main');
      const text = await page.textContent('body');
      results.push({ label, notice: /building couldn't be restored/.test(text), approve: !(await page.$eval('#approve-cards', (b) => b.disabled)), errors: errors.length });
      await ctx.close();
    }
    check(results.every((r) => r.notice && r.approve && r.errors === 0), `a damaged saved build is dropped with a notice and the week stays playable (${JSON.stringify(results)})`);
  }
  // Text the browser can't read as a number is an invalid length, not a request for the booker's; the booker's length
  // is one click away. Clear and a fix leave focus on what changed, and the size menu says why sizes are held back.
  {
    const { ctx, page } = await fresh(browser);
    await toCards(page);
    await buildLoop(page);
    await page.click('#suggest-bout');
    await page.fill('#bout-minutes', '');
    await page.focus('#bout-minutes');
    await page.keyboard.type('1e');
    await page.click('#complete-card');
    const refused = /needs a length/.test(await page.textContent('#build-problems').catch(() => ''));
    await page.click('#minutes-booker');
    const back = { value: await page.inputValue('#bout-minutes'), label: await page.$eval('#step-minutes .step-opt[aria-pressed="true"]', (b) => b.textContent).catch(() => ''), focus: await page.evaluate(() => document.activeElement?.id) };
    check(refused && /^\d+$/.test(back.value) && /booker's/.test(back.label) && back.focus === 'bout-minutes', `unreadable text is refused, and Use the booker's length brings his back (${JSON.stringify(back)})`);
    await page.click('#lock-bout');
    await page.click('#suggest-bout');
    await page.click('#slot-0-edit');
    await page.click('#slot-1-clear');
    const afterClear = await page.evaluate(() => document.activeElement?.id);
    for (let k = 0; k < 5; k++) { await page.click('#suggest-bout'); await page.click('#lock-bout'); }
    const described = await page.getAttribute('#bout-count', 'aria-describedby');
    check(afterClear === 'slot-1' && described === 'bout-count-why', `Clear leaves focus on the cleared slot; the size menu is described by its reason (${afterClear}, ${described})`);
    await ctx.close();
  }

  // 21. D126 on a loop week: each bout shows the booker's forecast; the untouched card's primary action is the booker's;
  // a main event booked far past the pair's stamina is flagged, then named in the results.
  {
    const { ctx, page, errors } = await fresh(browser);
    // The untouched week's primary is the call's Lock (BACKLOG 78), which leaves the booker's card.
    // A new game's first week opens on the Office; settled, the cards open on the call.
    await newRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    await page.click('#confirm-owner');
    await page.waitForSelector('#call-lock', { timeout: 60000 });
    const label = await page.textContent('#call-lock');
    await lineup(page);
    await page.waitForSelector('#approve-cards');
    const bouts = await loopBouts(page);
    // The highest plain bout: a falls bout or a draw is paced and has twice the stamina (D207).
    const main = (await plainBouts(page)).at(-1);
    const meta = await page.textContent(`#loop-${main}-fc`);
    const cardFc = await page.textContent('#loop-forecast');
    const [, usedMin, limitMin] = (await page.textContent('#loop-time')).match(/(\d+) (?:\/|of) (\d+) min/) ?? [0, 0, 0];
    let spare = Number(limitMin) - Number(usedMin);
    // The booker's card can fill the night to the minute (D207); every other bout cut to its floor makes room, a
    // time-limit draw made a clean finish first so it can go under its 20 minutes.
    for (const b of bouts.filter((x) => x !== main)) {
      if ((await page.inputValue(`#loop-${b}-finish`).catch(() => '')) === 'draw') await page.selectOption(`#loop-${b}-finish`, 'clean');
      const cur = Number(await page.inputValue(`#loop-${b}-minutes`)), floor = Math.max(5, Number(await page.getAttribute(`#loop-${b}-minutes`, 'min')));
      if (cur > floor) { await page.fill(`#loop-${b}-minutes`, String(floor)); spare += cur - floor; }
    }
    const now = Number(await page.inputValue(`#loop-${main}-minutes`));
    await page.fill(`#loop-${main}-minutes`, String(Math.min(60, now + spare)));
    const flagged = await page.textContent(`#loop-${main}-fc`);
    await runCards(page);
    // The results screen (D140) carries the week in review and the night-by-night report.
    await page.waitForSelector('#results-screen', { timeout: 60000 });
    await page.waitForSelector('.ran-long', { timeout: 60000 }).catch(() => null);
    const ranLong = await page.$$eval('.ran-long', (els) => els.map((e) => e.textContent));
    // The week in review (D125 E5), on the results screen: crowds against the forecast the player saw, the bout with its
    // main reason, and a takeaway that points at this week's decisions.
    await page.waitForSelector('#week-review', { timeout: 60000 });
    const review = (await page.textContent('#week-review')).replace(/\s+/g, ' ');
    check(/Crowds against the forecast/.test(review) && /\d[\d,]*(–[\d,]+|\+)\s?(✓ as forecast|▼ below|▲ above)/.test(review) && /It ran long for this pair; the booker would have booked \d+ minutes/.test(review)
      && /What to try this week.*ran long\. Book them nearer the booker's \d+ minutes/.test(review),
      `the week in review sets crowds against the forecast, explains the bout that ran long, and says what to try (${review.slice(0, 160)}…)`);
    check(/Lock & fill \w+ bouts/.test(label) && /est\. [\d.–]+★/.test(meta) && /heat [\d.]+ → [\d.]+/.test(meta) && /best bout about [\d.]+★ · average about [\d.]+★/.test(cardFc)
      && /long for this pair \(he'd book \d+\)/.test(flagged) && ranLong.some((t) => /Ran long: this pair tired before the end/.test(t)) && errors.length === 0,
      `the lineup forecasts each bout; a main event booked far past the pair's stamina is flagged, then named as running long in the results (${meta.trim()} | ${flagged.trim().slice(-40)} | ${ranLong[0] ?? 'none'})`);
    await ctx.close();
  }

  // 22. The ticket price (D125 E1, D127 G2): prices only in the dropdown; beside it the week's expected attendance, which
  // follows the chosen price; no gate or take figures anywhere on the Office.
  {
    const { ctx, page, errors } = await fresh(browser);
    await newRun(page, 3);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    const opts = (await priceListOf(page, '#price')).map(priceText);
    const cheapAt = await page.textContent('#price-attendance');
    const assume = await page.textContent('#price-assumptions');
    await pickPrice(page, '#price', (await priceListOf(page, '#price')).at(-1));
    const dearAt = await page.textContent('#price-attendance');
    const office = await page.textContent('.desk');
    const nums = (t) => (t.match(/^([\d,]+)–([\d,]+) paid$/) ?? []).slice(1).map((x) => Number(x.replace(/,/g, '')));
    // The row says the range on Normal (the text pilot); last week's nights are in its detail.
    check(opts.every((o) => /^\$\d\.\d\d$/.test(o)) && /^[\d,]+–[\d,]+ paid$/.test(cheapAt) && /Last week, [\d,]+ over \d loop nights? at \$\d\.\d\d/.test(assume)
      && nums(dearAt)[1] < nums(cheapAt)[1] && !/gate ≈|Take after payoffs|Gate \(est\.\)/.test(office) && errors.length === 0,
      `the price shows only the expected attendance, which falls as the price rises (${cheapAt.trim()} | ${dearAt.trim()})`);
    await ctx.close();
  }

  // 23. The fifth review (I126). A locked Saturday main event can't be swapped out by an edit to the other card; the
  // preview is the plan that gets submitted, kept fresh as lengths change; over-long typed text doesn't lose the build.
  {
    const { ctx, page } = await fresh(browser, undefined, { opening: 2 });
    await newRun(page, 24);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    await page.click('#play-ahead summary');
    await page.selectOption('#play-target', await page.$$eval('#play-target option', (os) => os.at(-1).value));
    await page.click('#play-go');
    await page.waitForSelector('#recap');
    // The Office is taken as it stands on a week with nothing owed (BACKLOG 78).
    if (await page.$('#confirm-owner')) await page.click('#confirm-owner');
    await page.waitForSelector('#card-tab-big');
    await openBig(page);
    // Under the feud rules (D209) the booker blows The Grim Spectre vs Mike Zeller off at week 43, so the Classic's
    // main event is the first pairing on its list with a feud to call.
    const feud = await feudMain(page);
    await pickDetails(page);
    await callFeud(page, true);
    await page.fill('#bout-minutes', '24');
    await page.click('#lock-bout');
    // P1: edit the loop card; approval stays shut, and a forced click submits nothing.
    await page.click('#card-tab-loop');
    await loopBouts(page);
    const shut = { review: await page.$eval('#approve-cards', (b) => b.disabled), run: await runHeld(page) };
    await page.$eval('#approve-cards', (b) => { b.disabled = false; b.click(); });
    const stillCards = !!(await page.$('#card-tab-big')) && !(await page.$('#run-week'));
    const kept = (await saved(page)).build?.big?.slots?.[0];
    check(shut.review && shut.run && stillCards && kept?.locked && kept.minutes === 24,
      `an edit to the loop card doesn't open approval while Saturday is being built, and a forced approval submits nothing (${JSON.stringify(shut)})`);
    // P2-2: the preview is the plan, refreshed as the length changes, with winner and finish.
    await page.click('#card-tab-big');
    await page.click('#slot-0-edit');
    await page.fill('#bout-minutes', '25');
    const preview = await page.$$eval('#handoff-preview li', (els) => els.map((e) => e.textContent));
    await page.click('#lock-bout');
    await page.click('#complete-delegate');
    await page.waitForSelector('#run-week');
    const sent = (await saved(page)).answers.cards.big.matches.at(-1);
    const [w0, w1] = (feud ?? '').replace(/^match-/, '').split('-');
    check(!!feud && /^Main event · .+ vs .+ · .* wins, (clean|dirty|DQ) · 25 min · ends the feud · yours/.test(preview[0]) && sent.minutes === 25 && sent.blowoff === true && sent.wrestlers.includes(w0) && sent.wrestlers.includes(w1),
      `the hand-off preview follows the length as it's typed and matches what's submitted (${preview[0]} | ${sent.minutes})`);
    await ctx.close();
  }
  {
    // P2-1: an over-long typed length is kept as an invalid field after a reload; the locked bouts survive.
    const { ctx, page } = await fresh(browser);
    await toCards(page);
    await buildLoop(page);
    await page.click('#suggest-bout');
    await page.click('#lock-bout');
    await page.click('#book-next');
    await openList(page);
    await page.click('#suggest-bout');
    await page.fill('#bout-minutes', '');
    await page.focus('#bout-minutes');
    await page.keyboard.type('1234567890123');
    await page.reload();
    await continueRun(page);
    await page.waitForSelector('.slots');
    const s = await saved(page);
    const field = await page.inputValue('#bout-minutes');
    check(s.build?.loop?.slots?.[0]?.locked === true && field === '1234567890123' && (await page.$eval('#bout-minutes', (e) => e.getAttribute('aria-invalid'))) === 'true',
      `an over-long typed length comes back as typed and flagged, and the locked bout is kept (${field})`);
    await ctx.close();
  }
  {
    // P2-3 and the snapshot: on a big-show week the price forecast covers only the scheduled loop towns; the review keeps
    // the forecast for the price that was charged after Play ahead.
    const { ctx, page } = await fresh(browser);
    await newRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    const opts = await priceListOf(page, '#price');
    await pickPrice(page, '#price', opts.at(-1));
    const chosen = Number(opts.at(-1));
    await page.click('#play-ahead summary');
    await page.selectOption('#play-target', { index: 0 });
    await page.click('#play-keep');
    await page.waitForSelector('#recap');
    const rep = (await saved(page)).reports.at(-1);
    await page.click('#play-ahead summary');
    await page.selectOption('#play-target', { index: 1 });
    await page.click('#play-go');
    await page.waitForSelector('#recap');
    const att = await page.textContent('#price-assumptions');
    const towns = Object.keys((await saved(page)).forecast?.value?.towns ?? {});
    check(rep.forecast?.price === chosen && rep.nights.find((n) => n.kind === 'loop').matches.length > 0 && !towns.includes('Harbor City') && towns.length === 4 && /Saturday aside/.test(att),
      `the review keeps the forecast for the price actually charged; a big-show week forecasts only the scheduled loop towns (${rep.forecast?.price} vs ${chosen}; ${towns.join(', ')})`);
    await ctx.close();
  }

  {
    // The snapshot survives a reload: Approve and review, reload, Continue, Run the week, and the review still has the
    // booker's forecast for every approved bout (I126).
    const { ctx, page } = await fresh(browser);
    await toCards(page);
    const ids = (await loopBouts(page)).length;
    await more(page); await page.click('#approve-cards');
    await page.waitForSelector('#run-week');
    await page.reload();
    await continueRun(page);
    await page.waitForSelector('#run-week');
    await page.click('#run-week');
    await page.waitForSelector('#week-review', { timeout: 60000 });
    const rep = (await saved(page)).reports.at(-1);
    check(Object.keys(rep.forecast?.bouts ?? {}).length === ids && !!rep.forecast?.towns,
      `the forecasts approved before a reload are the ones the week is reviewed against (${Object.keys(rep.forecast?.bouts ?? {}).length} of ${ids} bouts)`);
    await ctx.close();
  }
  // 24. The Feuds and Roster boards (D125 E3, E4): sortable by header, filter chips with a count, a remembered sort, and
  // the sidebar's compact lists with bars, chips and a sort menu.
  // Retired (D209): the sidebar's compact feud list (.feud-plan, with its heat bars and the booker's plan chip) went with
  // the Running feuds panel; the Feuds tab is the table alone. Under the feud rules the table's Ended rows show only under
  // the Ended chip, so the count with no chip on is the running feuds of every row, the rest of them Ended.
  {
    const { ctx, page, errors } = await fresh(browser);
    await newRun(page, 24);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    await page.click('#play-ahead summary');
    await page.selectOption('#play-target', { index: 6 });
    await page.click('#play-go');
    await page.waitForSelector('#recap');
    await page.click('#tab-feuds');
    await page.waitForSelector('#feuds-board');
    const all = await page.textContent('#feuds-board-count');
    const shownRows = (await page.$$('#feuds-board-body tbody tr:not(.fold-row)')).length;
    await page.click('#feuds-board-chip-ended');
    const endedRows = await page.$$eval('#feuds-board-body tbody tr:not(.fold-row)', (rs) => rs.map((r) => r.textContent));
    await page.click('#feuds-board-chip-ended');
    await page.click('#feuds-board-chip-now');
    const now = await page.textContent('#feuds-board-count');
    const statuses = await page.$$eval('#feuds-board tbody tr', (rs) => rs.map((r) => r.textContent));
    await page.click('#feuds-board-chip-now');
    await page.click('#feuds-board-sort-weeks');
    const weeks = await page.$$eval('#feuds-board tbody tr', (rs) => rs.map((r) => Number(([...r.querySelectorAll('td')].map((t) => t.textContent.trim()).find((t) => /^\d+ wk$/.test(t)) ?? '').replace(' wk', ''))));
    const sortedDesc = weeks.every((x, k) => k === 0 || weeks[k - 1] >= x);
    await page.click('#tab-home');
    await page.click('#tab-feuds');
    const kept = await page.getAttribute('#feuds-board th[aria-sort]', 'aria-sort').catch(() => null);
    const keptCol = await page.textContent('#feuds-board th[aria-sort]').catch(() => '');
    const [shown, inAll] = all.split(' of ').map(Number);
    check(shown > 0 && shown === shownRows && shown + endedRows.length === inAll && endedRows.every((t) => /Ended/.test(t)) && statuses.length > 0 && statuses.every((t) => /Eligible for a payoff/.test(t) && /Next payoff date · /.test(t)) && /^\d+ of \d+$/.test(now) && sortedDesc && kept === 'descending' && /Built/.test(keptCol),
      `the Feuds board sorts by any column, filters by status with a count (its Ended rows under their own chip), and remembers its sort (${all} → ${now}; ${endedRows.length} ended; weeks ${weeks.join(',')}; ${statuses.map((t) => t.slice(0, 60)).join(' / ')}; ${kept} ${keptCol})`);
    await page.click('#tab-roster');
    await page.waitForSelector('#roster-board');
    await page.click('#roster-board-sort-name');
    const names = await page.$$eval('#roster-board tbody tr button.name', (els) => els.map((e) => e.textContent));
    const byName = names.length > 3 && (names.every((x, k) => k === 0 || names[k - 1] <= x) || names.every((x, k) => k === 0 || names[k - 1] >= x));
    const total = await page.textContent('#roster-board-count');
    await page.click('#roster-board-chip-face');
    const faces = await page.textContent('#roster-board-count');
    await page.click('#roster-board-chip-heel');
    const both = await page.textContent('#roster-board-count');
    await page.fill('#roster-board-search', 'zeller');
    const found = await page.$$eval('#roster-board tbody tr', (rs) => rs.map((r) => r.textContent));
    check(byName && /^(\d+) of \1$/.test(total) && faces !== total && both === total && found.length === 1 && /Mike Zeller/.test(found[0]) && errors.length === 0,
      `the Roster board filters by side (either side widens), searches real and ring names, and counts (${total} → ${faces} → ${both}; ${found.length} found)`);
    await ctx.close();
  }
  // 25. The December budget after it's set (D127 G4, O107): week 41's Office shows it, with this week's raise and refund
  // rates; a $1,000 raise to production adds $900 at week 41's rate, and next week the budget stands at $3,900.
  {
    const { ctx, page, errors } = await fresh(browser);
    await newRun(page);
    // The week's cards as the booker books them, then the next week's budget: an ordinary week takes the Office as it
    // stands and opens on the call (BACKLOG 78), so its budget is reached through the Office line's Change.
    const runWeekToBudget = async () => {
      await runCards(page);
      await page.waitForSelector('#run-week, #results-continue', { timeout: 60000 });
      if (await page.$('#run-week')) await page.click('#run-week');
      await page.waitForSelector('#budget-adjust, #office-change', { timeout: 60000 });
      if (await page.$('#office-change')) await page.click('#office-change');
      await page.waitForSelector('#budget-adjust', { timeout: 60000 });
    };
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    await page.fill('#prod', '3000');
    await page.fill('#promo', '0');
    await page.click('#confirm-owner');
    await runWeekToBudget();
    const note = await page.textContent('#budget-adjust .note');
    const before = await page.textContent('#adjust-total');
    await page.fill('#prod-change', '1000');
    const after = await page.textContent('#adjust-total');
    check(/raise buys about 90¢/.test(note) && /refunds about 85¢/.test(note) && /Production \$3,000/.test(before) && /After: production \$3,900 .* costs \$1,000/.test(after),
      `week 41 shows the committed budget, the week's rates, and what a raise buys (${before.trim()} | ${after.trim()})`);
    await page.click('#confirm-owner');
    await runWeekToBudget();
    const next = await page.textContent('#adjust-total');
    const note42 = await page.textContent('#budget-adjust .note');
    check(/Production \$3,900/.test(next) && /raise buys about 8\d¢/.test(note42) && errors.length === 0, `the raise stands the next week, when money buys a little less (${next.trim()} | ${note42.match(/raise buys about \d+¢/)})`);
    await ctx.close();
  }

  // 26. Matchups (D128 H6): the loop card opens in the builder like Saturday's; each bout offers a table of reasonable
  // pairings with projected stars, heat and feud status, filterable, and a new pairing can be booked from it.
  {
    const { ctx, page, errors } = await fresh(browser);
    await newRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    await page.click('#confirm-owner');
    await buildLoop(page);
    await page.waitForSelector('#loop-card.builder #matchups', { timeout: 60000 });
    const heads = await page.$$eval('#matchups thead th', (els) => els.map((e) => e.textContent.trim()));
    const rows = await page.$$eval('#matchups tbody tr', (els) => els.map((e) => e.textContent));
    const stars = await page.$$eval('#matchups tbody tr td:nth-child(3)', (els) => els.map((e) => Number((e.textContent.match(/([\d.]+)★/) || [])[1])));
    await page.click('#matchups-chip-feuds');
    const feudsOnly = await page.$$eval('#matchups tbody tr', (els) => els.map((e) => e.textContent));
    await page.click('#matchups-chip-feuds');
    await page.click('#matchups-chip-new');
    const fresh0 = await page.$eval('#matchups tbody tr', (e) => ({ id: e.querySelector('button[id^="match-"]').id, text: e.textContent }));
    await page.click('#' + fresh0.id);
    const forecast = await page.textContent('#bout-forecast');
    check(heads.includes('Proj. stars ▼') && heads.includes('Heat') && heads.includes('Feud') && rows.length > 5 && rows.length <= 25 + feudsOnly.length && stars.every((x, k) => k === 0 || stars[k - 1] >= x - 1e-9)
      && feudsOnly.length > 0 && feudsOnly.every((t) => /\d+ wk/.test(t)) && /new → /.test(fresh0.text) && /The booker's forecast: [\d.–]+★/.test(forecast) && !!(await page.$('#change-feud')) && errors.length === 0,
      `the loop card's main event offers ${rows.length} matchups by projected stars; Feuds narrows to ${feudsOnly.length}; a new pairing books from the table (${fresh0.text.replace(/\s+/g, ' ').slice(0, 80)})`);
    await ctx.close();
  }

  // 27. Turns (D128 H4, O108): Face and Heel grades on the Talent screen; a turn counts on this week's cards, then
  // comes round over a few weeks and can't be repeated at once.
  {
    const { ctx, page, errors } = await fresh(browser);
    await newRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    await toWeek(page);
    await page.click('#open-talent');
    await page.click('#talent-tab-roster');
    const heads = await page.$$eval('#roster-board thead th', (els) => els.map((e) => e.textContent.trim()));
    const row = await page.$eval('#roster-board tbody tr', (r) => ({ turn: r.querySelector('button[id^="turn-"]').id, label: r.querySelector('button[id^="turn-"]').textContent, name: r.querySelector('button.name').textContent, side: r.children[1].textContent }));
    await page.click('#' + row.turn);
    const week = await page.textContent('#talent-week');
    await page.keyboard.press('Escape');
    const summary = await page.textContent('#talent-summary');
    await page.click('#confirm-owner');
    await buildLoop(page);
    await page.waitForSelector('#matchups', { timeout: 60000 });
    const to = row.label.replace('Turn ', '');
    const matchSide = await page.$$eval('#matchups tbody tr', (rs, n) => rs.map((r) => r.textContent).find((t) => t.includes(n)) ?? '', row.name);
    check(heads.includes('Face') && heads.includes('Heel') && /^Turn (face|heel)$/.test(row.label) && week.includes(`turn ${row.name}`) && summary.includes(`Turning ${row.name}`) && new RegExp(`${to} vs|vs ${to}`).test(matchSide),
      `turning ${row.name} (${row.side} → ${to}) shows in the Office and on this week's matchups (${matchSide.replace(/\s+/g, ' ').slice(0, 70)})`);
    if (await page.$('#use-proposal')) await page.click('#use-proposal');
    await runCards(page);
    await page.waitForSelector('#open-talent', { timeout: 60000 });
    await toWeek(page);
    await page.click('#open-talent');
    await page.click('#talent-tab-roster');
    const after = await page.$eval('#' + row.turn, (b) => ({ disabled: b.disabled, title: b.title, side: b.closest('tr').children[1].textContent }));
    check(after.disabled && /can turn again in week 1 of next year/.test(after.title) && new RegExp(`^${to}turned, \\d+% there`).test(after.side) && errors.length === 0,
      `the next week he works as a ${to}, still coming round, and can't turn back yet (${after.side} | ${after.title})`);
    await ctx.close();
  }

  // 28. Difficulty (D128 H3): Hard shows no projected numbers; Easy shows the likeliest range, its centre and the gate.
  for (const lvl of ['hard', 'easy']) {
    const { ctx, page, errors } = await fresh(browser);
    await page.click('#new-game');
    await page.click(`label[for="difficulty-${lvl}"]`);
    await page.click('#start-scenario');
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    const mast = await page.textContent('#mast-level');
    const price = await page.textContent('#price-attendance');
    const assume = (await page.textContent('#price-assumptions').catch(() => '')) ?? '';
    await page.click('#confirm-owner');
    await buildLoop(page);
    await page.waitForSelector('#loop-card.builder #matchups', { timeout: 60000 });
    const heads = await page.$$eval('#matchups thead th', (els) => els.map((e) => e.textContent.trim()));
    const first = await page.$eval('#matchups tbody tr', (r) => ({ id: r.querySelector('button[id^="match-"]').id, text: r.textContent, centre: r.querySelector('.mu-stars [title]')?.getAttribute('title') ?? '' }));
    await page.click('#' + first.id);
    const forecast = await page.textContent('#bout-forecast');
    if (lvl === 'hard') {
      check(/Hard/.test(mast) && /^last week [\d,]+ at \$\d\.\d\d$/.test(price) && !/–/.test(price) && /doesn't guess the crowd/.test(assume) && !heads.some((x) => /stars/i.test(x)) && /The booker's read: /.test(forecast) && !/★|heat \d/.test(forecast) && errors.length === 0,
        `Hard: no attendance forecast, no projected stars in the matchups, and the booker's read in words (${price.trim()} | ${forecast.trim().slice(0, 80)})`);
    } else {
      check(/Easy/.test(mast) && /^~[\d,]+ paid · \$[\d,]+–\$[\d,]+ at the gate$/.test(price) && /central planning range of [\d,]+–[\d,]+ on the loop \(centre [\d,]+\)/.test(assume) && /^Centre \d\.\d\d★$/.test(first.centre) && !/centre/.test(first.text) && /The booker's forecast: .*\(centre/.test(forecast) && errors.length === 0,
        `Easy: a central planning range for the crowd with its centre and the gate; the matchup's centre in its cell's title (the range alone fits the column), the forecast's in words (${price.trim().slice(0, 90)})`);
    }
    await ctx.close();
  }

  // 29. A bout's details step by step (D129): Winner, then Finish, then Minutes, nothing prefilled, the booker's call
  // marked; each option shows its outcome by difficulty.
  // Under the move rules (I276) a fourth, optional step follows, its calls on Stan's by default; it isn't counted here.
  for (const lvl of ['standard', 'easy', 'hard']) {
    const { ctx, page, errors } = await fresh(browser);
    await page.click('#new-game');
    await page.click(`label[for="difficulty-${lvl}"]`);
    await page.click('#start-scenario');
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    await page.click('#confirm-owner');
    await buildLoop(page);
    await page.waitForSelector('#loop-card.builder #matchups', { timeout: 60000 });
    await page.click('#matchups-chip-new');
    await page.click('#matchups tbody tr button[id^="match-"]');
    // Under the finishes rules (D207) a new game's finish step also offers the time-limit draw, and an optional
    // Stipulation step sits between the winner and the finish.
    const steps = await page.$$eval('.bout-step', (els) => els.map((e) => e.id).join(','));
    const start = { pressed: (await page.$$('.bout-step .step-opt[aria-pressed="true"]')).length, finishOpen: (await page.$$('#step-finish .step-opt:not([disabled])')).length === 4, why: await page.textContent('#lock-why') };
    const whys = [];
    const why = async () => whys.push(...(await page.$$eval('.booker-why', (els) => els.map((e) => e.textContent))));
    const winners = await page.$$eval('#step-winner .step-opt', (els) => els.map((e) => e.textContent));
    await why();
    await page.click('#step-winner .step-opt');
    const finishes = await page.$$eval('#step-finish .step-opt', (els) => els.map((e) => e.textContent));
    await why();
    await page.click('#finish-dirty');
    // D146: the steps stay open; the choices stay pressed in place.
    const folded = !!(await page.$('#step-winner .step-opt[aria-pressed="true"]')) && !!(await page.$('#finish-dirty[aria-pressed="true"]'));
    const lengths = await page.$$eval('#step-minutes .step-opt', (els) => els.map((e) => e.textContent));
    // His reasons follow the owner's choices (BACKLOG 77): before the finish he'd call falls and say what falls need;
    // once the owner's finish is in, each step carries one reason.
    const last = await page.$$eval('.booker-why', (els) => els.map((e) => e.textContent));
    whys.push(...last);
    const pick = await page.$eval('#step-minutes .step-opt', (b) => b.id);
    await page.click('#' + pick);
    const ready = !(await page.$eval('#lock-bout', (b) => b.disabled));
    const calls = (await page.$$('.bout-step .booker-call')).length;
    const base = start.pressed === 0 && start.finishOpen && /Choose the winner/.test(start.why) && winners.length === 2 && finishes.length === 4 && /Time-limit draw/.test(finishes[3]) && steps === 'step-winner,step-stip,step-finish,step-minutes' && lengths.length >= 3 && calls >= 1 && folded && ready && errors.length === 0;
    if (lvl === 'hard') {
      check(base && !lengths.some((t) => /★/.test(t)) && !finishes.some((t) => /heat|star power/.test(t)) && whys.length >= 3 && last.length === 3 && new Set(last).size === 3 && !whys.some((t) => /★/.test(t)),
        `Hard: the three steps show no projections, only the booker's call and his reasons (${last.join(' | ').slice(0, 120)})`);
    } else {
      check(base && winners.every((t) => /star power/.test(t)) && finishes.every((t) => /Heat.+Star Power.+Crowd/.test(t)) && lengths.every((t) => /★/.test(t)) && finishes.some((t) => /Heat ?\d\.\d\d \([+−]\d\.\d\d\)|Heat ?ends the feud/.test(t)) && (lvl === 'easy' ? lengths.some((t) => /centre/.test(t)) : !lengths.some((t) => /centre/.test(t))),
        `${lvl}: winner, finish and minutes are chosen in turn, chosen steps fold to a line, each option with its outcome (${finishes[1].replace(/\s+/g, ' ')} | ${lengths[0]})`);
    }
    await ctx.close();
  }

  // 30. The Feuds tab plans to December (D130): the Lamplight Classic's candidates; each feud's weeks to the Classic with its
  // big shows, where it can end and where it's stale; the booker's plan in one line. Hard keeps the plan, without heat.
  // The loop card has no banner.
  // Retired (D209): each feud's week-by-week timeline to the Classic (.ftl, its heat bars and the Classic's mark): the row
  // has no chart. The Classic strip moved to This week, and the booker's plan is the call in each row's fold.
  {
    for (const lvl of ['standard', 'hard']) {
      const { ctx, page, errors } = await fresh(browser);
      await page.click('#new-game');
      await page.click(`label[for="difficulty-${lvl}"]`);
      await page.click('#start-scenario');
      await page.waitForSelector('#confirm-owner', { timeout: 60000 });
      await page.click('#play-ahead summary');
      await page.selectOption('#play-target', { index: 4 });
      await page.click('#play-go');
      await page.waitForSelector('#recap');
      const strip = await page.textContent('#classic-strip');
      await page.click('#tab-feuds');
      const calls = [];
      for (const t of await page.$$eval('#feuds-board-body button[id^="feud-toggle-"]', (els) => els.map((e) => e.id))) {
        await page.click('#' + t);
        calls.push(await page.$eval(`#${t.replace('feud-toggle-', 'feud-fold-')} .fp-plan`, (e) => e.textContent));
      }
      await toWeek(page);
      // On personal deals (D175) the week can open on Road's week-45 renewal: taken at the ask, then the Office.
      await takeRenewals(page);
      await page.waitForSelector('#confirm-owner', { timeout: 60000 });
      await page.click('#confirm-owner');
      await page.waitForSelector('#loop-card', { timeout: 60000 });
      const banner = !!(await page.$('#loop-card .event-banner'));
      const base = /Harbor City Lamplight Classic · week 51/.test(strip) && calls.length > 0 && calls.every((c) => /^The booker's call: \S/.test(c) && !/No read yet/.test(c)) && !banner && errors.length === 0;
      if (lvl === 'hard') check(base && calls.every((c) => !/heat about \d/.test(c)) && !/heat \d/.test(strip), `Hard: the Classic strip and each feud's booker's call, without projected heat (${calls[0]?.slice(0, 100)})`);
      else check(base && calls.some((c) => /heat about \d/.test(c)) && calls.some((c) => /Save it for the Lamplight Classic|Blow it off at|Past its peak/.test(c)), `the Classic strip on This week and each feud's call in its row plan to the Lamplight Classic; the loop card has no banner (${strip.replace(/\s+/g, ' ').slice(0, 90)} | ${calls[0]?.slice(0, 100)})`);
      await ctx.close();
    }
  }
  // 31. The Codex review of D127–D130 (I138).
  // P1: a resized, empty builder is an edit: approval waits, and delegation books the chosen size. Leaving a build asks first.
  {
    const { ctx, page, errors } = await fresh(browser);
    await newRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    await page.click('#confirm-owner');
    await buildLoop(page);
    await page.selectOption('#bout-count', '4');
    const shut = await runHeld(page);
    await page.click('#use-proposal');
    const asks = await page.textContent('#discard-confirm');
    await page.click('#discard-no');
    const kept = !!(await page.$('#loop-card.builder'));
    await page.click('#complete-delegate');
    await page.waitForSelector('#run-week', { timeout: 60000 });
    const sent = (await saved(page)).answers.cards.loop.matches.length;
    check(shut && /Discard your build/.test(asks) && kept && sent === 4 && errors.length === 0, `a card resized to four is an edit: approval waits, leaving asks first, and delegation books four (${sent})`);
    await ctx.close();
  }
  // P2: Talent won't turn and release the same wrestler.
  {
    const { ctx, page, errors } = await fresh(browser);
    await newRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    await toWeek(page);
    await page.click('#open-talent');
    await page.click('#talent-tab-roster');
    const id = await page.$eval('#roster-board tbody tr button[id^="turn-"]', (b) => b.id.replace('turn-', ''));
    await page.click(`#turn-${id}`);
    const releaseHeld = await page.$eval(`#release-${id}`, (b) => ({ disabled: b.disabled, title: b.title }));
    await page.click(`#turn-${id}`);
    await page.click(`#release-${id}`);
    const turnHeld = await page.$eval(`#turn-${id}`, (b) => ({ disabled: b.disabled, title: b.title }));
    check(releaseHeld.disabled && /being turned/.test(releaseHeld.title) && turnHeld.disabled && /being released/.test(turnHeld.title) && errors.length === 0,
      'a wrestler marked to turn can\'t also be released, and the other way round, with the reason');
    await ctx.close();
  }
  // P2: the Feuds table reads one view, so a reload doesn't change the heat; the Classic week names who can end tonight,
  // whom the booker would end, and the stale feud.
  // Retired (D209): "marked provisional at the Office" (#feuds-basis) went with the Running feuds panel; the table's own
  // note says its heat is the booker's estimate.
  {
    const { ctx, page, errors } = await fresh(browser);
    await newRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    await page.click('#confirm-owner');
    await runCards(page);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    await page.click('#tab-feuds');
    const heats = () => page.$$eval('#feuds-board-body tbody tr:not(.fold-row)', (rs) => rs.map((r) => r.textContent.replace(/\s+/g, ' ').trim()));
    const before = await heats();
    await page.reload();
    await continueRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    await page.click('#tab-feuds');
    const after = await heats();
    check(before.length > 0 && JSON.stringify(before) === JSON.stringify(after) && errors.length === 0, `the Feuds table's heat is the same before and after a reload (${before[0]?.slice(0, 90)})`);
    await ctx.close();
  }
  {
    const { ctx, page, errors } = await fresh(browser, undefined, { opening: 2 });
    await newRun(page, 24);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    await page.click('#play-ahead summary');
    await page.selectOption('#play-target', await page.$$eval('#play-target option', (os) => os.at(-1).value));
    await page.click('#play-go');
    await page.waitForSelector('#recap');
    // Under the feud rules (D209) the booker blows The Grim Spectre vs Mike Zeller off at week 43, so the feud aged past
    // MAX_RUN in the save is the longest running at the Classic: it is the stale feud the strip must name. The strip is
    // on This week (D209); each row's fold on the Feuds tab carries the booker's call.
    const s0 = await saved(page);
    const rel = s0.world.relationships.filter((r) => r.program).sort((x, y) => y.program.weeks - x.program.weeks)[0];
    rel.program.weeks = 14;
    await page.evaluate((t) => localStorage.setItem('payoff-road-to-december', t), JSON.stringify(s0));
    await page.reload();
    await continueRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 120000 });
    const strip = (await page.textContent('#classic-strip')).replace(/\s+/g, ' ');
    await page.click('#tab-feuds');
    const staleId = await page.$eval(`#feud-toggle-${rel.a}-${rel.b}, #feud-toggle-${rel.b}-${rel.a}`, (b) => b.id);
    const staleName = (await page.textContent('#' + staleId)).trim();
    const calls = {};
    for (const id of await page.$$eval('#feuds-board-body button.feud-toggle', (bs) => bs.map((b) => b.id))) {
      await page.click('#' + id);
      calls[id] = (await page.textContent(`#${id.replace(/^feud-toggle-/, 'feud-fold-')} .fp-plan`)).replace(/\s+/g, ' ');
    }
    check(/this Saturday/.test(strip) && /Eligible for a payoff tonight: /.test(strip) && /The booker would end tonight: /.test(strip) && (strip.split('Stale, its heat draining: ')[1] ?? '').includes(staleName) && Object.values(calls).every((x) => !/Save it for/.test(x)) && /Eligible for a payoff tonight at the Lamplight Classic, and should/.test(calls[staleId]) && errors.length === 0,
      `the Classic week separates who can end tonight, whom the booker would end, and the stale feud (${strip.slice(0, 160)} | ${staleName}: ${calls[staleId]?.slice(0, 90)})`);
    await ctx.close();
  }
  // P2: Hard keeps its level on Replay, and its refusal screen shows the price of paying him without the gate estimate.
  {
    const { ctx, page, errors } = await fresh(browser);
    await page.click('#new-game');
    await page.click('label[for="difficulty-hard"]');
    await page.click('#start-scenario');
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    await page.click('#play-ahead summary');
    await page.selectOption('#play-target', await page.$$eval('#play-target option', (os) => os.at(-1).value));
    await page.click('#play-go');
    await page.waitForSelector('#recap');
    await page.reload();
    await continueRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    for (let k = 0; k < 12 && !(await page.$('#replay')); k++) {
      if (await page.$('#run-week')) await page.click('#run-week');
      else if (await page.$('#accept-rest')) await page.click('#accept-rest');
      else if (await page.$('#confirm-owner')) await page.click('#confirm-owner');
      else break;
      await page.waitForTimeout(200);
    }
    await page.click('#replay');
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    const mast = await page.textContent('#mast-level');
    check(/Hard/.test(mast) && errors.length === 0, `Replay after a reload keeps Hard (${mast})`);
    await ctx.close();
  }
  // 32. D131 J1: an ordinary week runs the booker's card without scrolling, at desktop and phone size; a big Saturday
  // makes booking its main event the primary action and lists the feuds the booker would end, each of which can be kept
  // going; after a lock the one primary action is to let the booker finish the card. The week button reading Call the
  // main event reaches the call's next pick, then Lock (hub T4, spec §6).
  for (const [w, hgt] of [[1280, 800], [360, 800]]) {
    const { ctx, page, errors } = await fresh(browser);
    await page.setViewportSize({ width: w, height: hgt });
    await newRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    await page.click('#confirm-owner');
    // The week opens on the call of its main event (BACKLOG 78), not the booker's card: Lock is the page's one primary,
    // the week button in view says the call is next (hub T4: the bar is an in-page row), and running his card unchanged
    // has left the bar.
    await page.waitForSelector('#call-lock');
    await page.waitForTimeout(400);
    const run = await page.$eval('#call-lock', (b) => { const w = document.querySelector('[data-week-button]'), r = w?.getBoundingClientRect(); return { inView: !!r && r.top >= 0 && r.bottom <= window.innerHeight && w.querySelector('.week-label')?.textContent === 'Call the main event', primary: b.classList.contains('primary'), text: b.textContent }; });
    const primaries = (await page.$$('#action-bar .primary, .bar .primary')).length;
    const gone = !(await page.$('#run-booker'));
    check(run.inView && run.primary && /Lock & fill \w+ bouts/.test(run.text) && primaries <= 1 && gone && errors.length === 0, `${w}px: an ordinary week opens on the call, Lock its primary action, and the week button in view says so (${JSON.stringify(run)})`);
    // Pressing it reaches the call itself (hub T4 fix round 1, spec §6): from the top of the page, the call's next pick
    // while Lock waits on one, then, with the booker's picks taken, Lock, in view with the focus.
    const first = await pressWeek(page);
    for (const st of ['winner', 'finish']) if (!(await page.$(`#step-${st} .step-opt[aria-pressed="true"]`))) await page.click(`#step-${st} .step-opt:has(.booker-call)`);
    const lock = await pressWeek(page);
    check(((first.in ?? '').startsWith('step-') || first.id === 'call-lock') && first.onScreen && lock.id === 'call-lock' && lock.onScreen && errors.length === 0,
      `${w}px: the week button reading Call the main event brings the call's next pick, then Lock, into view with the focus (${JSON.stringify({ first, lock })})`);
    await ctx.close();
  }
  {
    const { ctx, page, errors } = await fresh(browser);
    await newRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    // Week 47: under the style rules (Feud-first) the booker's first planned blowoffs come at November's Saturday.
    await page.click('#play-ahead summary');
    await page.selectOption('#play-target', { index: 6 });
    await page.click('#play-go');
    await page.waitForSelector('#recap');
    await page.click('#confirm-owner');
    // A big Saturday opens on the call of Saturday's main event (BACKLOG 78): Lock & fill both cards is the primary;
    // booking every bout opens the builder, where his planned blowoffs are listed to keep going.
    await page.waitForSelector('#call-lock');
    const bookPrimary = await page.$eval('#call-lock', (b) => b.classList.contains('primary') && /Lock & fill both cards/.test(b.textContent));
    await page.click('#call-book-all');
    await page.waitForSelector('#bout-title');
    const ends0 = await page.$$eval('#planned-ends li', (els) => els.map((e) => e.textContent));
    let kept = 'none planned';
    if (ends0.length) {
      const keepId = await page.$eval('#planned-ends li button[id^="keep-"]', (b) => b.id);
      await page.click('#' + keepId);
      const ends1 = await page.$$eval('#planned-ends li', (els) => els.map((e) => e.textContent));
      const [, a, b] = keepId.split('-');
      const draft = (await saved(page)).draft?.value;
      const still = [...(draft?.loop?.matches ?? []), ...(draft?.big?.matches ?? [])].some((m) => m.blowoff && m.wrestlers.includes(a) && m.wrestlers.includes(b));
      kept = ends1.length === ends0.length - 1 && !still ? 'ok' : `failed (${ends0.length} → ${ends1.length}, still ${still})`;
    }
    await openBig(page);
    await pickDetails(page).catch(() => null);
    if (!(await page.$('#step-winner'))) { await page.click('#matchups tbody tr button[id^="match-"]'); await pickDetails(page); }
    await callFeud(page);
    if (!(await page.$('#step-minutes .step-opt[aria-pressed="true"]'))) await page.click('#step-minutes .step-opt:has(.booker-call), #step-minutes .step-opt');
    await page.click('#lock-bout');
    await page.waitForSelector('#complete-card');
    const finish = await page.$eval('#complete-card', (b) => ({ text: b.textContent, primary: b.classList.contains('primary') }));
    const beside = !!(await page.$('#planned-ends'));
    // The week has a booker-planned blowoff, so keeping it going is really tested (Codex, I141).
    check(bookPrimary && kept === 'ok' && /Booker finishes card/.test(finish.text) && finish.primary && beside && errors.length === 0,
      `a big Saturday opens on the call of its main event with Lock & fill both cards primary; a planned blowoff can be kept going (${kept}: ${ends0.join(' | ').slice(0, 80)}); after a lock, Booker finishes card is primary, with his planned blowoffs beside it`);
    await ctx.close();
  }

  // 33. D131 J2 at 390 px: the tray is one summary line and one primary action; a chosen winner folds to a line and
  // Finish comes into view.
  {
    const { ctx, page, errors } = await fresh(browser);
    await page.setViewportSize({ width: 390, height: 844 });
    await newRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    await page.click('#confirm-owner');
    await page.click('#book-main');
    await openList(page);
    await page.click('#matchups tbody tr button[id^="match-"]');
    await page.waitForTimeout(300);
    const tray = await page.$eval('#action-bar', (e) => ({ h: Math.round(e.getBoundingClientRect().height), primaries: e.querySelectorAll('button.primary').length }));
    await page.click('#step-winner .step-opt');
    await page.waitForTimeout(300);
    const fin = await page.$eval('#step-finish', (e) => { const r = e.getBoundingClientRect(); const bar = document.getElementById('action-bar').getBoundingClientRect(); return r.top >= 0 && r.bottom <= bar.top; });
    const folded = !!(await page.$('#step-winner .step-opt[aria-pressed="true"]'));
    check(tray.h <= 160 && tray.primaries === 1 && fin && folded && errors.length === 0, `phone: the tray takes ${tray.h} px with one primary; the winner stays pressed and Finish is in view above the bar`);
    await ctx.close();
  }

  // 34. D131 J3: the hottest feud, the best match on paper and who can end are named apart, in Feuds and in Matchups.
  // (D209: the tags are labels in the Feuds table's Feud column; the three questions and the Classic strip are on This week.)
  {
    const { ctx, page, errors } = await fresh(browser);
    await newRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    await page.click('#play-ahead summary');
    await page.selectOption('#play-target', { index: 2 });
    await page.click('#play-go');
    await page.waitForSelector('#recap');
    await page.click('#confirm-owner');
    await page.waitForSelector('#week-choice, #run-booker');
    await page.click('#tab-feuds');
    const tags = await page.$$eval('#feuds-board-body .feud-labels .badge', (els) => els.map((e) => e.textContent));
    await toWeek(page);
    const qs = await page.textContent('#three-questions');
    const strip = await page.textContent('#classic-strip');
    await openBig(page);
    const mq = await page.textContent('#matchups-questions');
    check(tags.filter((t) => t === 'Hottest feud').length === 1 && tags.filter((t) => t === 'Best match on paper').length === 1 && tags.some((t) => /Eligible for a payoff/.test(t)) && /Hottest feud.*Best match on paper/.test(qs)
      && !/save: \./.test(strip) && /Best match on paper: .*Hottest feud: .*Eligible for a payoff tonight: /.test(mq) && errors.length === 0,
      `the hottest feud, the best match on paper and who can end are named apart, in the Feuds table, on This week and in Matchups (${JSON.stringify(tags)} | ${mq.replace(/\s+/g, ' ').slice(0, 140)})`);
    await ctx.close();
  }
  // 35. D131 J4: an ordinary week reads as one headline, its tables a click away; a played-ahead recap folds into it; a
  // big Saturday's result leads with the ring; a refusal names the card it hits, with its running order.
  {
    const { ctx, page, errors } = await fresh(browser);
    await newRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    await page.click('#confirm-owner');
    await runCards(page);
    await page.waitForSelector('#week-headline', { timeout: 60000 });
    const h41 = await page.textContent('#week-headline');
    const closed = !(await page.$eval('#week-details', (d) => d.open));
    const review = await page.textContent('#week-review');
    await page.click('#play-ahead summary');
    await page.selectOption('#play-target', { index: 1 });
    await page.click('#play-go');
    await page.waitForSelector('#recap');
    // After Play ahead (D140) its recap stands above the desk's one line about last week.
    const folded = !!(await page.$('#recap.recap')) && !!(await page.$('#last-week-line')) && !(await page.$('#results-screen'));
    await page.click('#confirm-owner');
    await runCards(page);
    let refusal = null;
    for (let k = 0; k < 8; k++) {
      await page.waitForSelector('#refusal-card, #week-headline, #run-week', { timeout: 60000 });
      if (await page.$('#results-screen')) break; // the week ran: its results are up (D140)
      if (await page.$('#refusal-card')) { refusal ??= await page.textContent('#refusal-card'); await page.click('#refusal-pay'); }
      else if (await page.$('#run-week')) await page.click('#run-week');
      else break;
    }
    const h44 = await page.textContent('#week-headline');
    check(/(sold out|came through the loop|under a third full)/.test(h41) && /estimate/.test(h41) && closed && !/No forecast saved/.test(review) && folded
      && /^Saturday in Harbor City: .* in the main event/.test(h44) && (refusal === null || /(loop card|big show|Lamplight Classic)/i.test(refusal) && /refused/.test(refusal)) && errors.length === 0,
      `ordinary weeks read as one headline (${h41.trim()}); the recap stands above last week's line; a big Saturday leads with the ring (${h44.slice(0, 90)}); a refusal names its card (${refusal ? refusal.replace(/\s+/g, ' ').slice(0, 60) : 'no refusal this run'})`);
    await ctx.close();
  }

  // 36. D131 J5: a big Saturday gets a type-led bill naming its main event; the Lamplight Classic has one poster, on the
  // week's choice, the calendar and the result (stamped RESULT); no generic ring banner remains.
  {
    const { ctx, page, errors } = await fresh(browser);
    await newRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    await page.click('#play-ahead summary');
    await page.selectOption('#play-target', { index: 2 });
    await page.click('#play-go');
    await page.waitForSelector('#recap');
    await page.click('#confirm-owner');
    await page.waitForSelector('#week-choice, #run-booker');
    const bill = await page.textContent('#week-choice #show-bill');
    await page.click('#play-ahead summary');
    await page.selectOption('#play-target', await page.$$eval('#play-target option', (os) => os.at(-1).value));
    await page.click('#play-go');
    await page.waitForSelector('#recap');
    await page.click('#confirm-owner');
    await page.waitForSelector('#week-choice, #run-booker');
    const poster = await page.$eval('#week-choice .event-poster svg', (e) => e.getAttribute('aria-label'));
    // The title block and the main event never overlap (Codex, I141): their boxes, as laid out.
    const overlap = await page.$eval('#week-choice .event-poster svg', (svg) => {
      const box = (sel) => [...svg.querySelectorAll(sel)].map((t) => t.getBBox());
      const hit = (a, b) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
      return box('.poster-title').some((a) => box('.poster-main').some((b) => hit(a, b)));
    });
    check(!overlap, 'the wide Classic poster keeps its title and its main event apart');
    const banners = (await page.$$('.banner-svg')).length;
    // The Classic's deluxe bill (Show File slice 3): the same bill as the wall poster, in the Classic's livery, with the
    // civil date and the hall on it and on the desk's poster.
    await page.click('#week-choice #view-bill');
    await page.waitForSelector('#sf-poster');
    const deluxe = await page.evaluate(() => {
      const q = (s) => document.querySelector(s)?.textContent ?? '';
      const sheet = document.querySelector('#sf-poster');
      return { tab: q('#sf-poster-tab'), deluxe: sheet.classList.contains('sf-deluxe'), label: sheet.getAttribute('aria-label'), band: q('.sf-d-band'), event: q('#sf-event'),
        when: q('.sf-when'), where: q('.sf-where'), main: q('#sf-main .sf-names'), foot: q('.sf-foot'), skyline: !!sheet.querySelector('.sf-d-skyline svg'),
        paper: window.getComputedStyle(sheet).backgroundColor, faces: sheet.querySelectorAll('.sf-face').length, width: sheet.getBoundingClientRect().width };
    });
    await page.click('#sf-handbill-tab');
    const deluxeHand = await page.evaluate(() => !!document.querySelector('#sf-handbill') && !document.querySelector('#sf-poster'));
    // The Classic's ticket and souvenir program are in its livery too (Show File slice 2).
    await page.click('#sf-ticket-tab');
    const cTicket = await page.evaluate(() => ({ livery: !!document.querySelector('#sf-ticket.sf-livery'), word: document.querySelector('.sf-t-word')?.textContent ?? '' }));
    await page.click('#sf-program-tab');
    const cProg = await page.evaluate(() => ({ livery: !!document.querySelector('#sf-program.sf-livery'), title: document.querySelector('.sf-p-title')?.textContent ?? '', price: document.querySelector('#sf-p-price')?.textContent ?? '',
      skyline: !!document.querySelector('#sf-p-cover .sf-d-skyline svg') }));
    check(cTicket.livery && /Lamplight Classic$/.test(cTicket.word) && cProg.livery && cProg.title === 'Souvenir program' && cProg.price === '25¢' && cProg.skyline,
      `the Classic's ticket and souvenir program are in its livery (${JSON.stringify({ cTicket, cProg })})`);
    await page.click('#sf-ad-tab');
    const cAd = await page.evaluate(() => ({ classic: !!document.querySelector('.sf-ad-clip.classic'), band: document.querySelector('.sf-ad-band')?.textContent ?? '', cols: document.querySelectorAll('.sf-ad-col').length,
      skyline: !!document.querySelector('.sf-ad-skyline svg'), date: document.querySelector('#sf-ad-date')?.textContent ?? '' }));
    check(cAd.classic && /Lamplight Classic$/.test(cAd.band) && cAd.cols === 2 && cAd.skyline && /^Thursday, December 18, 1952$/.test(cAd.date),
      `the Classic's Courier ad runs two columns wide, its name on a band and the skyline at the foot (${JSON.stringify(cAd)})`);
    await page.click('#sf-poster-tab');
    await page.keyboard.press('Escape');
    await page.waitForSelector('#file-dialog[open]', { state: 'detached' });
    check(deluxe.tab === 'Deluxe bill' && deluxe.deluxe && /Lamplight Classic bill$/.test(deluxe.label) && /presents$/i.test(deluxe.band) && /^Lamplight\s*Classic$/i.test(deluxe.event)
      && /^Saturday night · December \d+$/.test(deluxe.when) && /Memorial Hall/.test(deluxe.where) && / vs /.test(deluxe.main) && /Admission/.test(deluxe.foot) && deluxe.skyline
      && deluxe.paper === 'rgb(88, 42, 51)' && deluxe.faces === 0 && deluxeHand && /Lamplight Classic poster/.test(poster),
      `the Classic's Show File opens on its deluxe bill: the card from the same bill in the Classic's livery, its date and hall, the skyline at the foot; the Handbill beside it (${JSON.stringify(deluxe)})`);
    const posterDate = await page.$eval('#week-choice .event-poster svg', (svg) => [...svg.querySelectorAll('.poster-title')].map((t) => t.textContent).join(' | '));
    check(/SATURDAY, DECEMBER \d+ · HARBOR CITY MEMORIAL HALL/.test(posterDate), `the desk's Classic poster prints the bill's civil date and hall (${posterDate})`);
    await runCards(page);
    for (let k = 0; k < 10 && !(await page.$('#replay')); k++) {
      await page.waitForTimeout(300);
      if (await page.$('#refusal-pay')) await page.click('#refusal-pay');
      else if (await page.$('#run-week')) await page.click('#run-week');
    }
    await page.waitForSelector('#replay', { timeout: 60000 });
    const result = await page.$eval('.event-poster.tall svg', (e) => e.getAttribute('aria-label')).catch(() => '');
    // The finale (Codex, I141): fits a phone, offers Save As, and Main menu keeps the finished campaign, listed at its last week.
    await page.setViewportSize({ width: 390, height: 844 });
    const endWidth = await page.evaluate(() => document.documentElement.scrollWidth);
    const offersSave = !!(await page.$('#end-save-as')) && !!(await page.$('#save-as'));
    const endMail = await page.$eval('#feedback-end', (a) => a.getAttribute('href')).catch(() => '');
    check(/^mailto:payoffwrestling@gmail\.com\?subject=Payoff%20feedback%3A%20territory%202%2C%20Normal%2C%20(won|lost|folded)$/.test(endMail), `the finale asks for feedback, the subject naming the run (${decodeURIComponent(endMail)})`);
    await page.click('#main-menu');
    await page.waitForSelector('#load-game');
    const kept = await page.evaluate(() => { const s = localStorage.getItem('payoff-road-to-december'); return s ? !!JSON.parse(s).verdict : false; });
    await page.click('#load-game');
    const row = await page.textContent('#slot-auto');
    check(endWidth <= 390 && offersSave && kept && /Week 51/.test(row) && /finished/.test(row),
      `the finale fits 390 px (${endWidth}), offers Save As, and Main menu keeps the finished campaign, listed at week 51 (${row.replace(/\s+/g, ' ').trim().slice(0, 100)})`);
    check(/Saturday night in Harbor City/i.test(bill) && / vs /.test(bill) && /Lamplight Classic poster: .+ vs .+/.test(poster) && banners === 0 && /Result: /.test(result) && errors.length === 0,
      `a Saturday's bill names its main event; the Lamplight Classic's poster heads its week and carries the result (${result.slice(0, 90)})`);
    await ctx.close();
  }

  // 37. D132 K1: Save As keeps a named slot; Load Game lists each save with promotion, scenario, difficulty and week; a
  // new week backs the autosave up; a save from an older version is rebuilt by replaying its decisions; one made before
  // decisions were recorded offers to start again; a save exports to a file and imports back.
  {
    const { ctx, page, errors } = await fresh(browser);
    await page.click('#new-game');
    await page.click('label[for="difficulty-hard"]');
    await page.click('#start-scenario');
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    await page.click('#confirm-owner');
    await runCards(page);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    await page.click('#save-as');
    await page.fill('#save-name', 'My Hard run');
    await page.click('#save-confirm');
    const notice = await page.textContent('#app');
    await page.click('#to-menu');
    await page.click('#load-game');
    await page.waitForSelector('#slot-list');
    const rows = await page.$$eval('#slot-list .slot-row', (els) => els.map((e) => e.textContent.replace(/\s+/g, ' ')));
    const named = rows.find((t) => /My Hard run/.test(t)) ?? '';
    const backup = rows.some((t) => /^Backup/.test(t.trim()));
    // export and import back
    const exportId = await page.$eval('#slot-list .slot-row:has(b) button[id^="export-"]', (b) => b.id);
    const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#' + exportId)]);
    const file = await dl.path();
    await page.setInputFiles('#import-file', file);
    await page.waitForSelector('#load-notice');
    const imported = await page.textContent('#load-notice');
    const count2 = (await page.$$('#slot-list .slot-row')).length;
    check(/Saved as “My Hard run”/.test(notice) && /Harbor City Wrestling · Road to December · Hard · Week 41/.test(named) && backup && /Imported/.test(imported) && count2 === rows.length + 1 && errors.length === 0,
      `Save As keeps a named slot listed with promotion, scenario, difficulty and week; a backup is kept; export and import round-trip (${named.slice(0, 90)})`);
    // an older version's save, with its decisions: rebuilt by replaying them
    await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('payoff-road-to-december')); s.engine = '0.16.0'; s.world.identity.constantsHash = 'older'; localStorage.setItem('payoff-road-to-december', JSON.stringify(s)); });
    await page.reload();
    await page.waitForSelector('#new-game');
    const cont = !!(await page.$('#continue'));
    await page.click('#load-game');
    const autoRow = await page.textContent('#slot-auto');
    await page.click('#load-auto');
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    const week = await page.textContent('#mast-week'), mast = await page.textContent('#mast-level'), app = await page.textContent('#app');
    // The original is kept under a name before the rebuilt game replaces it, so no rolling backup drops it (Codex R8); a
    // slot is its description line, then the save (I141).
    const keptOld = await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('payoff-save-slot')).some((k) => { const v = localStorage.getItem(k); return /Before the rebuild \(version 0\.16\.0\)/.test(v.slice(0, v.indexOf('\n'))) && JSON.parse(v.slice(v.indexOf('\n') + 1)).engine === '0.16.0'; }));
    // Continuing again after a reload makes no new copy: the rebuild was saved, and `rebuilt` is only where it came from.
    const copies = () => page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('payoff-save-')).length);
    const before = await copies();
    await page.reload();
    await continueRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    const again = await copies();
    check(again === before, `continuing a rebuilt save again keeps no extra copy (${before} → ${again} slots)`);
    check(/rebuilds it on this version/.test(autoRow) && keptOld && Number(week) === 41 && /Hard/.test(mast) && /rebuilt on this version by replaying your decisions/.test(app) && errors.length === 0,
      `a save from an older version is listed as rebuildable and rebuilt by replaying its decisions, at the same week and level (week ${week}; continue offered ${cont}; ${JSON.stringify({ row: /rebuilds/.test(autoRow), mast, notice: /rebuilt on this version/.test(app), errors })})`);
    // one made before decisions were recorded: start again with its settings
    await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('payoff-road-to-december')); s.engine = '0.15.0'; delete s.log; localStorage.setItem('payoff-road-to-december', JSON.stringify(s)); });
    await page.reload();
    await page.waitForSelector('#new-game');
    await page.click('#load-game');
    const oldRow = await page.textContent('#slot-auto');
    const restart = !!(await page.$('#restart-auto'));
    check(/before decisions were recorded/.test(oldRow) && restart && errors.length === 0, 'a save made before decisions were recorded is kept, exportable, with Start again with these settings');
    await ctx.close();
  }

  // 38. D132 K2: a newcomer's first week is guided: the office's price, the call of the main event's winner and finish
  // (BACKLOG 78), the run, then the result. Each step outlines its control; on Easy each says why. Skip ends it at any step,
  // and New Game doesn't offer it again.
  {
    const { ctx, page, errors } = await fresh(browser, undefined, { newcomer: true });
    await page.click('#new-game');
    const offered = await page.$eval('#guide-on', (c) => c.checked);
    await page.click('label[for="difficulty-easy"]');
    await page.click('#start-scenario');
    await page.waitForSelector('#guide-coach', { timeout: 60000 });
    if (await page.$('#intro-close')) await page.click('#intro-close');
    const s1 = { text: await page.textContent('#guide-coach'), target: await page.$eval('#price', (e) => e.classList.contains('coach-target')) };
    await page.click('#confirm-owner');
    // The guide's main-event step is the call itself (BACKLOG 78): its winner outlined, then its finish, then Lock.
    await page.waitForSelector('#call #step-winner');
    const s2 = { text: await page.textContent('#guide-coach'), target: await page.$eval('#step-winner', (e) => e.classList.contains('coach-target')), inCall: !!(await page.$('#call #guide-coach')) };
    await page.click('#step-winner .step-opt:has(.booker-call)');
    await page.click('#step-finish .step-opt:has(.booker-call)');
    const s3 = { target: await page.$eval('.coach-target', (e) => e.id).catch(() => null) };
    await page.click('#call-lock');
    await page.waitForSelector('#approve-run:not([hidden])');
    const s4 = { text: await page.textContent('#guide-coach'), target: await page.$eval('.coach-target', (e) => e.id).catch(() => null) };
    await runCards(page);
    await page.waitForSelector('#guide-done', { timeout: 60000 });
    const s5 = { text: await page.textContent('#guide-coach'), target: await page.$eval('#week-headline', (e) => e.classList.contains('coach-target')) };
    await page.click('#guide-done');
    const gone = !(await page.$('#guide-coach'));
    const flagged = await page.evaluate(() => localStorage.getItem('payoff-guide-done'));
    check(offered && /Step 1 of 4/.test(s1.text) && /Why:/.test(s1.text) && s1.target
      && /Step 2 of 4 · Call the main event/.test(s2.text) && /Why:/.test(s2.text) && s2.target && s2.inCall
      && s3.target === 'call-lock'
      && /Step 3 of 4 · Run the week/.test(s4.text) && s4.target === 'approve-run'
      && /Step 4 of 4/.test(s5.text) && s5.target && gone && flagged === '1' && errors.length === 0,
      `a newcomer's first week is guided step by step with the control outlined, and says why on Easy (${JSON.stringify({ s2, s3, s4 })}; ${errors.join('; ')})`);
    await ctx.close();
  }
  {
    const { ctx, page, errors } = await fresh(browser, undefined, { newcomer: true });
    await newRun(page);
    await page.waitForSelector('#guide-coach', { timeout: 60000 });
    const noWhy = !/Why:/.test(await page.textContent('#guide-coach'));
    await page.click('#guide-skip');
    const gone = !(await page.$('#guide-coach'));
    await page.click('#confirm-owner');
    await page.waitForSelector('#call-lock, #run-booker, #approve-run');
    const stillGone = !(await page.$('#guide-coach'));
    await page.click('#to-menu');
    await page.click('#new-game');
    const offeredAgain = await page.$eval('#guide-on', (c) => c.checked);
    check(noWhy && gone && stillGone && !offeredAgain && errors.length === 0, 'Skip ends the guide at any step, Standard leaves out the whys, and New Game stops offering it');
    await ctx.close();
  }
  // The first feud call a newcomer meets explains "blowoff" once; Got it puts it away for good.
  {
    const { ctx, page, errors } = await fresh(browser, () => { try { localStorage.setItem('payoff-guide-done', '1'); } catch { /* none */ } }, { newcomer: true, opening: 2 });
    await newRun(page, 24);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    await page.click('#play-ahead summary');
    await page.selectOption('#play-target', await page.$$eval('#play-target option', (os) => os.at(-1).value));
    await page.click('#play-go');
    await page.waitForSelector('#recap');
    // The Office is taken as it stands on a week with nothing owed (BACKLOG 78).
    if (await page.$('#confirm-owner')) await page.click('#confirm-owner');
    await page.waitForSelector('#card-tab-big');
    await openBig(page);
    // Under the feud rules (D209) the opening's Grim Spectre and Mike Zeller are no longer a feud there; the first pair on
    // the list whose feud can end at the Classic is.
    const feud = await page.$$eval('#matchups tbody tr', (els) => els.find((e) => /Can end/.test(e.textContent))?.querySelector('button[id^="match-"]')?.id);
    await page.click('#' + feud);
    await page.waitForSelector('#feud-call');
    const note = await page.textContent('#blowoff-explain');
    await page.click('#blowoff-got-it');
    const gone = !(await page.$('#blowoff-explain')) && !!(await page.$('#feud-call'));
    check(/Blowoff: the match that ends a feud/.test(note) && gone && errors.length === 0, `"blowoff" is explained at the first feud call, once (${note.trim().slice(0, 60)})`);
    await ctx.close();
  }
  // 39. D132 K3: plans pinned from Feuds and a wrestler's file show at the Office and the Cards; a card that breaks one
  // says why with a one-click fix; running it asks first; a plan kept or missed is noted with the week's result.
  {
    const { ctx, page, errors } = await fresh(browser);
    await newRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    if (await page.$('#intro-close')) await page.click('#intro-close');
    // a feud plan from the Feuds table: Pin a plan in the fold of a feud the booker runs (D209)
    await page.click('#tab-feuds');
    const toggle = await page.$eval('#feuds-board-body button[id^="feud-toggle-"]', (b) => b.id);
    await page.click('#' + toggle);
    const pinFeud = await page.$eval(`#${toggle.replace('feud-toggle-', 'feud-fold-')} button[id^="pin-"]`, (b) => b.id);
    await page.click('#' + pinFeud);
    await page.waitForSelector('#plan-pin');
    const kinds = await page.$$eval('input[name="plan-kind"]', (els) => els.map((e) => e.id));
    await page.click('#plan-pin');
    await toWeek(page);
    const office = await page.textContent('#plans-strip');
    await page.click('#confirm-owner');
    await lineup(page);
    // two wrestlers the booker has losing on the loop card, each protected from his file
    const losers = await page.$$eval('[id^="loop-"][id$="-winner"]', (els) => els.map((s) => [...s.options].map((o) => o.value).find((v) => v !== s.value)));
    for (const id of losers.slice(0, 2)) {
      await page.click(`[data-wrestler="${id}"]`);
      await page.waitForSelector(`#pin-${id}`);
      await page.click(`#pin-${id}`);
      await page.waitForSelector('#plan-kind-protect');
      await page.click('#plan-pin');
    }
    const cards = await page.textContent('#plans-strip');
    const clashes = (await page.$$('#plans-strip li.clash')).length;
    await runCards(page);
    await page.waitForSelector('#plan-ask');
    const ask = await page.textContent('#plan-ask');
    const firstFix = await page.$eval('#plan-ask button[id^="plan-askfix-"]', (b) => b.id);
    await page.click('#' + firstFix);
    // After approval the question comes at the commit (I141); a fix edits the approved cards, read back from the save.
    const afterFix = { clashes: (await page.$$('#plans-strip li.clash')).length, ask: !!(await page.$('#plan-ask')), winner: await page.evaluate((id) => (JSON.parse(localStorage.getItem('payoff-road-to-december')).answers.cards?.loop?.matches ?? []).filter((m) => m.wrestlers.includes(id)).every((m) => m.plannedWinner === id), losers[0]) };
    check(kinds.join() === 'plan-kind-keep,plan-kind-end' && /Your plans/.test(office) && /Keep .+ vs .+ going until/.test(office)
      && /doesn't lose through/.test(cards) && clashes === 2 && /Before this week runs: it breaks 2 of your plans/.test(ask) && /is booked to lose to/.test(ask)
      && afterFix.clashes === 1 && !afterFix.ask && afterFix.winner === true && errors.length === 0,
      `plans pinned from Feuds and a wrestler's file show at the Office and the Cards; a clash says why, Run asks first, and a fix puts him over (${JSON.stringify(afterFix)})`);
    // the plans survive a reload; running anyway settles the broken one in the week's headline
    await page.reload();
    await continueRun(page);
    await page.waitForSelector('#plans-strip');
    const kept = (await page.$$('#plans-strip li')).length;
    await page.click('#run-week');
    await page.waitForSelector('#plan-anyway');
    await page.click('#plan-anyway');
    await page.waitForSelector('#week-headline', { timeout: 60000 });
    const result = await page.textContent('#plan-results').catch(() => '');
    const left = await page.textContent('#plans-strip').catch(() => '');
    check(kept === 3 && /Your plans: ✗ .+ doesn't lose through .+\. .+ (lost to|left)/.test(result) && /Keep .+ going/.test(left) && errors.length === 0,
      `plans survive a reload; Run anyway plays the card and the headline notes the plan missed (${result.trim().slice(0, 110)})`);
    await ctx.close();
  }
  // 40. The Codex review of D131–D132 (I141), each scenario as reported.
  // Full storage: New Game keeps the current campaign when its backup can't be stored; a named save that doesn't fit
  // leaves nothing behind; an ordinary autosave makes room by dropping the oldest backups.
  {
    const { ctx, page, errors } = await fresh(browser);
    await newRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    for (let k = 0; k < 3; k++) { await page.click('#delegate-run'); await page.waitForSelector('#confirm-owner', { timeout: 60000 }); }
    const backupsBefore = await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('payoff-save-backup')).length);
    // Storage at its limit: any write that would grow it fails, as a full browser's does.
    await page.evaluate(() => {
      const orig = Storage.prototype.setItem;
      const used = () => { let n = 0; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); n += k.length + localStorage.getItem(k).length; } return n; };
      const cap = used();
      Storage.prototype.setItem = function (k, v) { const old = this.getItem(k); if (used() - (old === null ? 0 : k.length + old.length) + k.length + v.length > cap) throw Object.assign(new Error('full'), { name: 'QuotaExceededError' }); return orig.call(this, k, v); };
    });
    await page.click('#delegate-run');
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    const after = await page.evaluate(() => ({ week: JSON.parse(localStorage.getItem('payoff-road-to-december')).world.week, backups: Object.keys(localStorage).filter((k) => k.startsWith('payoff-save-backup')).length }));
    const warned = /isn't keeping a save/.test(await page.textContent('#app'));
    check(after.week === 43 && !warned && after.backups < backupsBefore + 1 && errors.length === 0,
      `a full browser's autosave drops the oldest backups and still saves the new week (week index ${after.week}, backups ${backupsBefore} → ${after.backups})`);
    // Save As that can't fit: nothing stored, nothing listed.
    await page.evaluate(() => { const orig = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (k.startsWith('payoff-save-')) throw Object.assign(new Error('full'), { name: 'QuotaExceededError' }); return orig.call(this, k, v); }; });
    await page.click('#save-as');
    await page.fill('#save-name', 'Will not fit');
    await page.click('#save-confirm');
    const noRoom = /no room left/.test(await page.textContent('#app'));
    const named = await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('payoff-save-slot')).length);
    // New Game → territory 3 → Replace: the backup can't be stored, so the territory 2 campaign stays.
    await page.click('#to-menu');
    await page.click('#new-game');
    await page.click('#customize summary');
    await page.fill('#seed', '3');
    await page.click('#start-scenario');
    await page.waitForSelector('#confirm-replace');
    await page.click('#confirm-replace');
    await page.waitForSelector('#seed-error:not([hidden])', { timeout: 60000 });
    const why = await page.textContent('#seed-error');
    const seed = await page.evaluate(() => JSON.parse(localStorage.getItem('payoff-road-to-december')).world.identity.seed);
    check(noRoom && named === 0 && /no room in this browser to keep your current game/.test(why) && seed === 2 && errors.length === 0,
      `with no room for a backup, Save As stores nothing and New Game leaves the current campaign in place (${why.trim().slice(0, 70)})`);
    await ctx.close();
  }
  // A save whose decision record has a gap (resumed from before recording) isn't rebuilt to an earlier week.
  {
    const { ctx, page, errors } = await fresh(browser);
    await newRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    for (let k = 0; k < 2; k++) { await page.click('#delegate-run'); await page.waitForSelector('#confirm-owner', { timeout: 60000 }); }
    await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('payoff-road-to-december')); s.log = s.log.slice(1); s.engine = '0.16.0'; s.world.identity.constantsHash = 'older'; localStorage.setItem('payoff-road-to-december', JSON.stringify(s)); });
    await page.reload();
    await page.waitForSelector('#new-game');
    const cont = !!(await page.$('#continue'));
    await page.click('#load-game');
    const row = await page.textContent('#slot-auto');
    const loadable = !!(await page.$('#load-auto'));
    const exportable = !!(await page.$('#export-auto'));
    check(!cont && !loadable && exportable && /record of decisions is incomplete/.test(row) && /Week 42/.test(row) && errors.length === 0,
      `a save with a gap in its decisions isn't offered for rebuild (no rewind to week 40), and stays exportable (${row.replace(/\s+/g, ' ').trim().slice(0, 110)})`);
    // A file that isn't a Payoff save is turned away at import, and nothing is stored.
    const junk = require('path').join(require('os').tmpdir(), `payoff-junk-${process.pid}.json`);
    require('fs').writeFileSync(junk, JSON.stringify({ hello: 'world', engine: '9.9.9' }));
    await page.setInputFiles('#import-file', junk);
    await page.waitForSelector('#load-notice');
    const notice = await page.textContent('#load-notice');
    const stored = await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('payoff-save-slot')).length);
    check(/can't be imported: it isn't a Payoff save/.test(notice) && stored === 0, `an unrelated file is turned away at import and nothing is stored (${notice.trim()})`);
    await ctx.close();
  }
  // Load Game is always on the title, even in an empty browser, so Import can be reached.
  {
    const { ctx, page } = await fresh(browser);
    check(!!(await page.$('#load-game')) && !(await page.$('#continue')), 'an empty browser still offers Load Game (and so Import)');
    await ctx.close();
  }
  // One plan check before a week commits, whichever button runs it: Keep my edits and play ahead stops; a fix changes
  // only its own bout; a new plan voids an earlier Run anyway; Run anyway then plays and the plan is settled.
  {
    const { ctx, page, errors } = await fresh(browser);
    await newRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    if (await page.$('#intro-close')) await page.click('#intro-close');
    await page.click('#confirm-owner');
    await lineup(page);
    const sels = await page.$$eval('[id^="loop-"][id$="-winner"]', (els) => els.map((s) => ({ id: s.id, loser: [...s.options].map((o) => o.value).find((v) => v !== s.value) })));
    const target = sels[0];
    await page.click(`[data-wrestler="${target.loser}"]`);
    await page.click(`#pin-${target.loser}`);
    await page.waitForSelector('#plan-kind-protect');
    await page.click('#plan-pin');
    // edit another bout's length, then fix the plan from the strip: the other edit stays
    const otherMin = sels[1].id.replace(/-winner$/, '-minutes');
    const was = Number(await page.inputValue('#' + otherMin));
    await page.fill('#' + otherMin, String(was - 1));
    await page.click(`#plans-strip button[id^="plan-fix-"]`);
    const kept = Number(await page.inputValue('#' + otherMin));
    const flipped = await page.$eval('#' + target.id, (s) => s.value);
    check(kept === was - 1 && flipped === target.loser, `a plan's fix changes only its own bout; an unrelated edit made before it stays (${was} → ${kept})`);
    // put the loss back, then play ahead keeping the edits: the check stops it before the week commits
    await page.selectOption('#' + target.id, [...await page.$$eval(`#${target.id} option`, (os) => os.map((o) => o.value))].find((v) => v !== target.loser));
    await page.click('#play-ahead summary');
    await page.click('#play-keep');
    await page.waitForSelector('#plan-ask', { timeout: 60000 });
    const stopped = { week: await page.textContent('#mast-week'), recap: await page.textContent('#recap').catch(() => ''), ask: await page.textContent('#plan-ask') };
    // a plan pinned after the question voids its Run anyway; running asks again
    // A feud's Pin a plan is in its row's fold (D209), on a feud the booker runs.
    await page.click('#tab-feuds');
    let pinFeud = null;
    for (const id of await page.$$eval('#feuds-board-body button.feud-toggle', (bs) => bs.map((b) => b.id))) {
      await page.click('#' + id);
      pinFeud = await page.$eval(`#${id.replace(/^feud-toggle-/, 'feud-fold-')} button[id^="pin-"]`, (b) => b.id).catch(() => null);
      if (pinFeud) break;
    }
    await page.click('#' + pinFeud);
    await page.waitForSelector('#plan-pin');
    await page.click('#plan-pin');
    await toWeek(page);
    const anywayGone = !(await page.$('#plan-anyway'));
    await page.click('#run-week');
    await page.waitForSelector('#plan-anyway');
    const still40 = await page.textContent('#mast-week');
    await page.click('#plan-anyway');
    await page.waitForSelector('#week-headline', { timeout: 60000 });
    const result = await page.textContent('#plan-results').catch(() => '');
    check(Number(stopped.week) === 40 && /Paused/.test(stopped.recap) && /Before this week runs/.test(stopped.ask) && anywayGone && Number(still40) === 40 && /✗ .+ doesn't lose through/.test(result) && errors.length === 0,
      `Keep my edits and play ahead stops at the plan check; a new plan voids Run anyway; Run anyway then plays and settles it (${result.trim().slice(0, 90)})`);
    await ctx.close();
  }
  // The week's Run button follows an inline edit; Keep it going holds for the untouched Saturday card in a hand-off.
  {
    const { ctx, page, errors } = await fresh(browser);
    await newRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    await page.click('#confirm-owner');
    await lineup(page);
    // The call taken (BACKLOG 78), the bar's one primary is already Run week, and an inline edit keeps it so.
    const before = await page.textContent('#approve-run .week-label');
    // A valid edit (hub T4a): a minute off the first bout that stays above its stipulation's floor. A length below the
    // floor is refused, and the week button then truthfully reads Fix the card rather than a disabled Run the week.
    for (const id of await page.$$eval('[id^="loop-"][id$="-minutes"]', (els) => els.map((e) => e.id))) {
      const v = Number(await page.inputValue('#' + id));
      await page.fill('#' + id, String(v - 1));
      if (!(await page.$(`#${id}-error:not([hidden])`))) break;
      await page.fill('#' + id, String(v));
    }
    // D146: the booker's Run gives way to Approve and run in the bar, still the one primary.
    const after = await page.evaluate(() => ({ booker: !!document.getElementById('run-booker'), primaries: [...document.querySelectorAll('#action-bar button.primary, [data-week-button]')].filter((x) => !x.hidden).length }))
      .then(async (x) => ({ ...x, run: (await page.isVisible('#approve-run')) ? (await page.textContent('#approve-run .week-label')).trim() : '' }));
    check(/Run the week/.test(before) && !after.booker && /Run the week/.test(after.run) && after.primaries === 1, `the call taken, Run the week (the week button, hub T4) is the one primary and stays so after an inline edit (${before.trim()} → ${after.run})`);
    // territory 2, week 47: the booker plans a Saturday blowoff (Feud-first's first, I240); build the loop, keep that feud going, complete and delegate
    await more(page); await page.click('#reset-cards');
    await page.click('#delegate-run');
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    // Play ahead to week 47 (the booker runs weeks 41–46 as delegating them would).
    for (let k = 0; k < 4 && Number(await page.textContent('#mast-week')) < 47; k++) {
      await page.click('#play-ahead summary');
      await page.selectOption('#play-target', await page.$$eval('#play-target option', (os) => os.find((o) => /^Week 47/.test(o.textContent)).value));
      await page.click('#play-go');
      await page.waitForSelector('#recap', { timeout: 120000 });
    }
    await page.click('#confirm-owner');
    await page.waitForSelector('#planned-ends');
    const keepBig = await page.$$eval('#planned-ends li', (els) => els.filter((e) => /Saturday|big/i.test(e.textContent)).map((e) => e.querySelector('button[id^="keep-"]')?.id).filter(Boolean)[0] ?? null);
    if (keepBig) {
      await page.click('#card-tab-loop').catch(() => {});
      await buildLoop(page);
      await page.click('#suggest-bout');
      await page.click('#lock-bout');
      await page.click('#' + keepBig);
      await page.click('#complete-delegate');
      const pair = keepBig.replace(/^keep-/, '').split('-');
      const big = await page.evaluate((p) => { const s = JSON.parse(localStorage.getItem('payoff-road-to-december')); return (s.answers.cards?.big?.matches ?? []).filter((m) => m.wrestlers.includes(p[0]) && m.wrestlers.includes(p[1])).map((m) => m.blowoff === true); }, pair);
      check(big.length > 0 && big.every((x) => !x) && errors.length === 0, `Keep it going holds for the untouched Saturday card when the loop is completed and handed off (${keepBig})`);
    } else check(false, 'territory 2 week 47 should have a booker-planned Saturday blowoff to keep going');
    await ctx.close();
  }
  // The guide resumes a main event the player is already building, and a week delegated from the price step moves it on.
  {
    const { ctx, page, errors } = await fresh(browser, undefined, { newcomer: true });
    await newRun(page);
    await page.waitForSelector('#guide-coach', { timeout: 60000 });
    if (await page.$('#intro-close')) await page.click('#intro-close');
    await page.click('#confirm-owner');
    await page.waitForSelector('#book-main');
    await page.click('#book-main');
    await page.waitForSelector('#choose-another');
    await openList(page);
    await page.waitForSelector('#matchups');
    const rows = await page.$$eval('#matchups tbody tr button[id^="match-"]', (bs) => bs.map((b) => b.id));
    await page.click('#' + rows[rows.length > 1 ? 1 : 0]);
    await pickDetails(page);
    if (!(await page.$('#step-minutes .step-opt[aria-pressed="true"]'))) await page.click('#step-minutes .step-opt');
    await callFeud(page);
    const mine = await page.textContent('#bout-summary');
    await page.click('#lock-bout');
    const lockedLine = await page.$eval('.slots', (e) => e.textContent.replace(/\s+/g, ' '));
    if (await page.$('#guide-book')) await page.click('#guide-book');
    const lineAfter = await page.$eval('.slots', (e) => e.textContent.replace(/\s+/g, ' '));
    check(lockedLine === lineAfter && errors.length === 0, `the guide picks up a main event the player locked instead of replacing it (${mine.trim().slice(0, 60)})`);
    await ctx.close();
    const t = await fresh(browser, undefined, { newcomer: true });
    await newRun(t.page);
    await t.page.waitForSelector('#guide-coach', { timeout: 60000 });
    await t.page.click('#delegate-run');
    await t.page.waitForSelector('#guide-done', { timeout: 60000 });
    check(/Step 4 of 4/.test(await t.page.textContent('#guide-coach')) && t.errors.length === 0, 'a first week delegated from the price step moves the guide on to its result');
    // Its result is the first week's: the next week delegated ends the guide (the 0.64.0 playtest: it lingered to the Classic).
    await t.page.click('#delegate-run');
    await t.page.waitForSelector('#week-headline', { timeout: 60000 });
    const after = { coach: !!(await t.page.$('#guide-coach')), flag: await t.page.evaluate(() => localStorage.getItem('payoff-guide-done')), guide: (await saved(t.page)).guide ?? null };
    check(!after.coach && after.flag === '1' && after.guide === null && t.errors.length === 0, `a second week played ends the guide (${JSON.stringify(after)})`);
    await t.ctx.close();
  }
  // Export waits for the viewer's file-save service when the page is published, and never uses a plain link there.
  {
    const { ctx, page, errors } = await fresh(browser, () => {
      window.claude = { use: (name) => new Promise((r) => window.setTimeout(() => r(name === 'downloads' ? { save: async (x) => { window.__saved = x.filename; return { status: 'saved' }; } } : null), 1500)) };
    });
    let linkDownload = false;
    page.on('download', () => { linkDownload = true; });
    await newRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    await page.click('#save-as');
    await page.click('#export-current');
    const busy = await page.textContent('#export-current');
    await page.waitForFunction(() => !!window.__saved, null, { timeout: 10000 });
    const name = await page.evaluate(() => window.__saved);
    check(/Preparing/.test(busy) && /^[a-z0-9-]+\.json$/.test(name) && !linkDownload && errors.length === 0, `Export waits for a slow file-save service and saves through it, with a safe file name (${name})`);
    await ctx.close();
  }
  // Two tabs on one game: once the other tab saves a newer week, the tab left behind stops and offers Reload, so it
  // can't overwrite that week.
  {
    const { ctx, page, errors } = await fresh(browser);
    await newRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    const other = shimResults(await ctx.newPage());
    await other.goto(PAGE);
    await continueRun(other);
    await other.waitForSelector('#delegate-run', { timeout: 60000 });
    await other.click('#delegate-run');
    await other.waitForSelector('#confirm-owner', { timeout: 60000 });
    await page.waitForSelector('#reload-tab', { timeout: 10000 });
    const week = await page.evaluate(() => JSON.parse(localStorage.getItem('payoff-road-to-december')).world.week);
    const otherOk = !(await other.$('#reload-tab'));
    check(week === 40 && otherOk && errors.length === 0, `a tab left behind stops with Reload once another tab saves a newer week, and the newer week stands (saved week index ${week})`);
    await ctx.close();
  }
  // At 390 px a long unbroken save name wraps in Load Game instead of widening the page.
  {
    const { ctx, page } = await fresh(browser);
    await page.setViewportSize({ width: 390, height: 844 });
    await newRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    await page.click('#save-as');
    await page.fill('#save-name', 'X'.repeat(60));
    await page.click('#save-confirm');
    await page.click('#to-menu');
    await page.click('#load-game');
    const width = await page.evaluate(() => document.documentElement.scrollWidth);
    check(width <= 390, `a 60-character save name wraps in Load Game at 390 px (page ${width} px wide)`);
    await ctx.close();
  }
  // 41. The remaining exact paths from the Codex review of D131–D132 (I141, I142).
  // Week 40: Otto Rourke (C0012) loses the loop main event to Lefty Logan (C0008) by DQ (the booker's judgment, D165).
  // Protecting both names the tradeoff; then
  // Complete my card and play ahead stops at the plan check like every other way of running the week.
  {
    const { ctx, page, errors } = await fresh(browser);
    await newRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    if (await page.$('#intro-close')) await page.click('#intro-close');
    await page.click('#confirm-owner');
    await lineup(page);
    for (const id of ['C0008', 'C0012']) {
      await page.click(`[data-wrestler="${id}"]`);
      await page.click(`#pin-${id}`);
      await page.waitForSelector('#plan-kind-protect');
      await page.click('#plan-pin');
    }
    const strip = await page.textContent('#plans-strip');
    const label = await page.$$eval('#plans-strip button[id^="plan-fix-"]', (bs) => bs.map((b) => b.textContent));
    check(/protected too, so one of your plans has to give/.test(strip) && label.some((t) => /over \(.+ then loses\)/.test(t)) && errors.length === 0,
      `two protected wrestlers in one bout: the warning and its fix name who then loses (${label[0]})`);
    await page.click('#book-main');
    await page.waitForSelector('#loop-card.builder');
    await page.click('#suggest-bout');
    await page.click('#lock-bout');
    await page.click('#play-ahead summary');
    await page.click('#play-keep');
    await page.waitForSelector('#plan-ask', { timeout: 60000 });
    check(Number(await page.textContent('#mast-week')) === 40 && /Paused/.test(await page.textContent('#recap').catch(() => '')) && errors.length === 0,
      'Complete my card and play ahead stops at the plan check, with the week still to run');
    await ctx.close();
  }
  // Approve and review, then pin a plan the approved cards break, then Run the week: the run asks first. A question
  // pending when another save is loaded doesn't come with it.
  {
    const { ctx, page, errors } = await fresh(browser);
    await newRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    if (await page.$('#intro-close')) await page.click('#intro-close');
    await page.click('#save-as');
    await page.fill('#save-name', 'Before the plan');
    await page.click('#save-confirm');
    await page.click('#confirm-owner');
    await page.waitForSelector('#approve-cards');
    await more(page); await page.click('#approve-cards');
    await page.waitForSelector('#run-week');
    await page.click('#tab-roster');
    await page.click('#roster-board [data-wrestler="C0012"]');
    await page.click('#pin-C0012');
    await page.waitForSelector('#plan-kind-protect');
    await page.click('#plan-pin');
    await toWeek(page);
    await page.click('#run-week');
    await page.waitForSelector('#plan-ask', { timeout: 60000 });
    const asked = Number(await page.textContent('#mast-week')) === 40;
    await page.click('#to-menu');
    await page.click('#load-game');
    const slot = await page.$eval('#slot-list .slot-row:has(b) button[id^="load-slot-"]', (b) => b.id).catch(() => null)
      ?? await page.$$eval('#slot-list .slot-row', (rows) => rows.filter((r) => /Before the plan/.test(r.textContent)).map((r) => r.querySelector('button[id^="load-"]')?.id)[0]);
    await page.click('#' + slot);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    const carried = !!(await page.$('#plan-ask'));
    check(asked && !carried && errors.length === 0, 'a plan pinned after Approve and review is checked by Run the week; loading another save drops the pending question');
    await ctx.close();
  }
  // Edit another bout, run, and take the fix inside the question: the fix changes only its bout in the approved cards.
  {
    const { ctx, page, errors } = await fresh(browser);
    await newRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    if (await page.$('#intro-close')) await page.click('#intro-close');
    await page.click('#confirm-owner');
    await lineup(page);
    await page.click('[data-wrestler="C0012"]');
    await page.click('#pin-C0012');
    await page.waitForSelector('#plan-kind-protect');
    await page.click('#plan-pin');
    const semiMin = (await page.$$eval('[id^="loop-"][id$="-minutes"]', (els) => els.map((e) => e.id)))[1];
    const semiId = semiMin.replace(/^loop-/, '').replace(/-minutes$/, '');
    const was = Number(await page.inputValue('#' + semiMin));
    await page.fill('#' + semiMin, String(was - 1));
    await runCards(page);
    await page.waitForSelector('#plan-ask', { timeout: 60000 });
    await page.click('#plan-ask button[id^="plan-askfix-"]');
    const cards = await page.evaluate(() => JSON.parse(localStorage.getItem('payoff-road-to-december')).answers.cards.loop.matches);
    const semi = cards.find((m) => m.id === semiId), main = cards.find((m) => m.wrestlers.includes('C0012'));
    check(semi?.minutes === was - 1 && main?.plannedWinner === 'C0012' && !(await page.$('#plan-ask')) && errors.length === 0,
      `the fix inside the question changes only its bout: the semi-main stays at ${was - 1} minutes and Rourke goes over`);
    await ctx.close();
  }
  // Loading another save when there's no room to back up the current game: nothing is loaded.
  {
    const { ctx, page, errors } = await fresh(browser);
    await newRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    await page.click('#save-as');
    await page.fill('#save-name', 'Week 40');
    await page.click('#save-confirm');
    await page.click('#delegate-run');
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    await page.evaluate(() => { const orig = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (k.startsWith('payoff-save-')) throw Object.assign(new Error('full'), { name: 'QuotaExceededError' }); return orig.call(this, k, v); }; });
    await page.click('#to-menu');
    await page.click('#load-game');
    const slot = await page.$$eval('#slot-list .slot-row', (rows) => rows.filter((r) => /Week 40/.test(r.querySelector('b')?.textContent ?? '')).map((r) => r.querySelector('button[id^="load-"]')?.id)[0]);
    await page.click('#' + slot);
    await page.waitForSelector('#load-notice');
    const notice = await page.textContent('#load-notice');
    const week = await page.evaluate(() => JSON.parse(localStorage.getItem('payoff-road-to-december')).world.week);
    check(/no room in this browser to keep your current game as a backup, so nothing was loaded/.test(notice) && week === 40 && errors.length === 0,
      `loading another save with no room for a backup loads nothing and keeps the current game (saved week index ${week})`);
    await ctx.close();
  }
  // A rebuild whose replay ends short of the saved week is refused, and the original stays, exportable.
  {
    const { ctx, page, errors } = await fresh(browser);
    await newRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    for (let k = 0; k < 2; k++) { await page.click('#delegate-run'); await page.waitForSelector('#confirm-owner', { timeout: 60000 }); }
    // A complete-looking record claiming a week past the scenario's end: the replay stops at the Classic.
    await page.evaluate(() => {
      const s = JSON.parse(localStorage.getItem('payoff-road-to-december'));
      s.engine = '0.16.0'; s.world.identity.constantsHash = 'older'; s.world.week = 52;
      for (let wk = 42; wk <= 52; wk++) s.log.push({ week: wk, answers: {} });
      localStorage.setItem('payoff-road-to-december', JSON.stringify(s));
    });
    await page.reload();
    await continueRun(page);
    await page.waitForSelector('#discard-save', { timeout: 120000 });
    const why = await page.textContent('[role="alert"]');
    const still = await page.evaluate(() => JSON.parse(localStorage.getItem('payoff-road-to-december')).engine);
    await page.click('#load-game');
    const exportable = !!(await page.$('#export-auto'));
    check(/couldn't be rebuilt \(the replay stopped at week \d+, short of week \d+\)/.test(why) && still === '0.16.0' && exportable && errors.length === 0,
      `a replay that ends short of the saved week is refused; the original stays and can be exported (${why.trim().slice(0, 120)})`);
    await ctx.close();
  }
  // Week 43: Calder refuses his DQ loss in the loop main event (booked by hand), and he also loses Saturday's main
  // event. With him protected, delegating from the refusal stops at the plan check (no dead button), naming both losses;
  // answering the refusal with "Change the finish" changes the loop's result, and the check then names only Saturday's.
  {
    const { ctx, page, errors } = await fresh(browser);
    await newRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    for (let k = 0; k < 3; k++) { await page.click('#delegate-run'); await page.waitForSelector('#confirm-owner', { timeout: 60000 }); }
    await page.click('#confirm-owner');
    // a big-show week opens on Saturday's card; the refusal is on the loop's
    await page.waitForSelector('#card-tab-loop');
    await bookLoopMain(page, 'C0004', 'C0011', 'dq');
    await page.click('#loop-card [data-wrestler="C0011"]');
    await page.click('#pin-C0011');
    await page.waitForSelector('#plan-kind-protect');
    await page.click('#plan-pin');
    const flagged = !!(await page.$('#plans-strip li.clash'));
    await runCards(page);
    await page.waitForSelector('#refusal-change_finish', { timeout: 60000 });
    await page.click('#delegate-run');
    await page.waitForSelector('#plan-ask', { timeout: 60000 });
    const stopped = Number(await page.textContent('#mast-week')) === 43;
    const before = await page.textContent('#plan-ask');
    check(flagged && stopped && /booked to lose to The Weasel/.test(before) && errors.length === 0, `delegating from a refusal stops at the plan check with the question on the desk, not a dead button (${before.trim().slice(0, 140)})`);
    // start the week again and answer the refusal by changing the finish: Calder wins, so the check has nothing to ask
    await page.click('#plan-cancel');
    await page.click('#restart-week');
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    await page.click('#confirm-owner');
    await page.waitForSelector('#card-tab-loop');
    await bookLoopMain(page, 'C0004', 'C0011', 'dq');
    await runCards(page);
    await page.waitForSelector('#refusal-change_finish', { timeout: 60000 });
    await page.click('#refusal-change_finish');
    await page.waitForSelector('#run-week', { timeout: 60000 });
    const askedAfter = !!(await page.$('#plan-ask'));
    await page.click('#run-week');
    await page.waitForSelector('#plan-ask', { timeout: 60000 });
    const after = await page.textContent('#plan-ask');
    check(!askedAfter && /booked to lose to The Weasel\./.test(after) && !/on both cards/.test(after) && Number(await page.textContent('#mast-week')) === 43 && errors.length === 0,
      `the check reads the cards as the refusal left them: after "Change the finish" only Calder's Saturday loss is asked about (${after.trim().slice(0, 120)})`);
    await ctx.close();
  }
  // Week 43: End Sid Tully vs The Midnight Condor (C0013, C0015) tonight with their bout taken off the cards, and End
  // Hale vs Boyle (C0006, C0017) tonight with Boyle released. The feud left off the cards misses its plan (not credited
  // as the scheduled ending), and "Book it as the main event" isn't offered for a released wrestler. Under the feud rules
  // (D209) a week apart no longer ends a feud, so the miss reads "didn't end at the show" (it read "ended because they
  // weren't booked together" when a week apart ended it).
  {
    const { ctx, page, errors } = await fresh(browser);
    await newRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    for (let k = 0; k < 3; k++) { await page.click('#delegate-run'); await page.waitForSelector('#confirm-owner', { timeout: 60000 }); }
    const week43 = await page.$eval('#play-target option', (o) => Number(o.value) - 1).catch(() => null);
    await toWeek(page);
    await page.click('#open-talent');
    await page.click('#talent-tab-roster');
    await page.click('#release-C0017');
    await page.keyboard.press('Escape');
    // A feud's Pin a plan is in its row's fold (D209), on a feud the booker runs.
    await page.click('#tab-feuds');
    for (const pair of ['C0013-C0015', 'C0006-C0017']) {
      if (!(await page.$(`#feud-fold-${pair}`))) await page.click(`#feud-toggle-${pair}`);
      await page.click(`#pin-${pair}`);
      await page.waitForSelector('#plan-kind-end');
      await page.click('#plan-kind-end');
      await page.selectOption('#plan-until', { index: 0 });
      await page.click('#plan-pin');
    }
    await toWeek(page);
    await page.click('#confirm-owner');
    await page.waitForSelector('#card-tab-loop');
    await page.click('#card-tab-loop');
    await lineup(page);
    // an edit saves the draft; then take Tully vs Condor off both cards (the editor can't unbook a pair; the draft can)
    const mm = `loop-${(await plainBouts(page))[0]}-minutes`; // a falls bout or a draw has a floor of 20 (D207)
    await page.fill('#' + mm, String(Number(await page.inputValue('#' + mm)) - 1));
    await page.evaluate(() => {
      const s = JSON.parse(localStorage.getItem('payoff-road-to-december'));
      const drop = (cd) => cd && { ...cd, matches: cd.matches.filter((m) => !(m.wrestlers.includes('C0013') && m.wrestlers.includes('C0015'))), segments: (cd.segments ?? []).filter((g) => !['C0013', 'C0015'].includes(g.wrestlerId) && !['C0013', 'C0015'].includes(g.targetId)) };
      s.draft = { key: s.draft?.key ?? 'cards', week: s.world.week + 1, value: { ...s.draft.value, loop: drop(s.draft.value.loop), ...(s.draft.value.big ? { big: drop(s.draft.value.big) } : {}) } };
      localStorage.setItem('payoff-road-to-december', JSON.stringify(s));
    });
    await page.reload();
    await continueRun(page);
    await page.waitForSelector('#plans-strip');
    const tully = await page.textContent('#plans-strip li[id*="C0013"]');
    const boyleFix = !!(await page.$('#plans-strip li[id*="C0017"] button[id^="plan-fix-"]'));
    const tullyFix = await page.textContent('#plans-strip li[id*="C0013"] button[id^="plan-fix-"]').catch(() => '');
    await runCards(page);
    for (let k = 0; k < 5 && !(await page.$('#plan-anyway')); k++) {
      await page.waitForSelector('#plan-anyway, [id^="refusal-pay"]', { timeout: 60000 });
      if (await page.$('#refusal-pay')) { await page.click('#refusal-pay'); await page.waitForSelector('#run-week, #plan-anyway', { timeout: 60000 }); if (await page.$('#run-week') && !(await page.$('#plan-anyway'))) await page.click('#run-week'); }
    }
    await page.click('#plan-anyway');
    await page.waitForSelector('#week-headline', { timeout: 60000 });
    const result = await page.textContent('#plan-results').catch(() => '');
    check(/isn't booked to end tonight/.test(tully) && /Book it as the main event/.test(tullyFix) && !boyleFix && /✗ End Sid Tully vs The Midnight Condor .+ Sid Tully vs The Midnight Condor didn't end at the show\./.test(result) && errors.length === 0,
      `an End plan whose feud is left off the cards misses (not credited); no booking fix for a released wrestler (${week43}; ${result.trim().slice(0, 140)})`);
    await ctx.close();
  }
  // The guide: its step 2 is the call (BACKLOG 78); Book every bout myself opens the builder, and discarding it brings
  // the call back under step 2, so the coach never points at missing controls.
  {
    const { ctx, page, errors } = await fresh(browser, undefined, { newcomer: true });
    await newRun(page);
    await page.waitForSelector('#guide-coach', { timeout: 60000 });
    if (await page.$('#intro-close')) await page.click('#intro-close');
    await page.click('#confirm-owner');
    await page.waitForSelector('#call-book-all', { timeout: 60000 });
    const before = await page.textContent('#guide-coach');
    await page.click('#call-book-all');
    await page.waitForSelector('#use-proposal');
    await page.click('#use-proposal');
    if (await page.$('#discard-yes')) await page.click('#discard-yes');
    await page.waitForSelector('#call-lock', { timeout: 30000 });
    const after = await page.textContent('#guide-coach');
    check(/Step 2 of 4 · Call the main event/.test(before) && /Step 2 of 4 · Call the main event/.test(after) && errors.length === 0, `discarding the guided build brings back the call under step 2 (${after.trim().slice(0, 60)})`);
    await ctx.close();
  }
  // 42. D133, a UI/UX and gameplay review of v39: the December plan, the featured bout, and closing the loop.
  // L1, territory 24 on Normal, week 40: the Office nudges toward a headliner; the shortlist offers two or three, picked
  // for different reasons; nominating one pins a plan that This week tracks to the Classic with its next need (the
  // shortlist and the headliner moved from the Feuds tab to This week, D209). A new game opens on the takeover
  // introduction (L4), and the Office's last week names its loop nights.
  {
    const { ctx, page, errors } = await fresh(browser);
    await newRun(page, 24);
    // Read where the new game puts focus before the suite opens the Office's panel (hub T5).
    await page.raw.waitForSelector('#intro', { timeout: 60000 });
    const introFirst = await page.evaluate(() => document.activeElement?.id === 'intro');
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    const attendance = await page.textContent('#price-assumptions').catch(() => '');
    await page.click('#intro-close');
    // The Office's one line (D159, flow pass 2) names the most urgent thing; the shortlist is on This week (D209).
    const nudge = !!(await page.$('#office-priority'));
    await page.waitForSelector('#headliner-list');
    const cands = await page.$$eval('#headliner-list > li', (els) => els.map((e) => e.textContent.replace(/\s+/g, ' ')));
    const tags = await page.$$eval('#headliner-list .badge', (els) => els.map((e) => e.textContent));
    const best = await page.$eval('#headliner-list li:has(.tag-paper)', (e) => e.id).catch(() => null);
    const hot = await page.$eval('#headliner-list li:has(.tag-hot)', (e) => e.id).catch(() => null);
    // The best shot names Road's blowoff bar, 3.25★ under the feud rules (D209; 4★ before).
    check(introFirst && /over \d loop nights? at \$/.test(attendance) && nudge && cands.length >= 2 && cands.length <= 3 && tags.includes('Best shot at 3.25★') && tags.includes('Hottest going in') && best !== hot && errors.length === 0,
      `a new game opens on the takeover; the Office's top line names what needs the owner; the shortlist offers ${cands.length} picked for different reasons, the best shot and the hottest kept apart (${tags.join(', ')})`);
    await page.click('#' + best.replace(/^cand-/, 'headline-'));
    await page.waitForSelector('#headliner-steps');
    const status = await page.textContent('#headliner');
    await toWeek(page);
    const strip = await page.textContent('#plans-strip');
    const nudgeGone = (await page.getAttribute('#office-priority', 'data-kind').catch(() => null)) !== 'december';
    await page.click('#confirm-owner');
    await page.waitForSelector('#week-choice, #run-booker');
    const need = await page.textContent('#headliner-need');
    check(/Your headliner for Harbor City Lamplight Classic/.test(status) && /Week 43 · /.test(status) && /Lamplight Classic · the payoff · /.test(status) && /Next: /.test(status) && /Headline Harbor City Lamplight Classic with .+ ending it there/.test(strip) && nudgeGone && /(On the card together this week|Book them together|Start it in week \d+: that brings the most heat)/.test(need) && errors.length === 0,
      `the headliner is tracked to the Classic, with each big show and its next need (${need.trim().slice(0, 90)})`);
    await ctx.close();
  }
  // L2, territory 2 on Normal, week 43: Saturday's main event opens on choices (the headliner first, then the booker's
  // pairing) with the full list one click away; a pick folds it and focus goes to the next decision; the booker's
  // suggestion folds it too; a blocked Lock links to what's missing. At 390 px the list is full-width rows.
  {
    const { ctx, page, errors } = await fresh(browser);
    await page.setViewportSize({ width: 390, height: 844 });
    await newRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    if (await page.$('#intro-close')) await page.click('#intro-close');
    if (!(await page.$('#headliner-list'))) { await page.click('#december-early'); }
    await page.waitForSelector('#headliner-list');
    await page.click('#headline-C0004-C0011').catch(async () => { const id = await page.$eval('#headliner-list button[id^="headline-"]', (b) => b.id); await page.click('#' + id); });
    // the headliner is chosen on This week (D209)
    for (let k = 0; k < 3; k++) { await page.click('#delegate-run'); await page.waitForSelector('#confirm-owner', { timeout: 60000 }); }
    await page.click('#confirm-owner');
    await page.waitForSelector('#book-main');
    await page.click('#book-main');
    await page.waitForSelector('#quick-picks');
    const picks = await page.$$eval('#quick-picks .quick-pick', (els) => els.map((e) => e.querySelector('.label').textContent));
    await page.click('#choose-another');
    await page.waitForSelector('#matchups');
    const width = await page.evaluate(() => document.documentElement.scrollWidth);
    const rowGrid = await page.$eval('#matchups tbody tr', (r) => window.getComputedStyle(r).display);
    await page.click('#matchups tbody tr button[id^="match-"]');
    const afterPick = { folded: !(await page.$('#matchups')), focus: await page.evaluate(() => (document.activeElement?.closest('#step-winner') ? 'winner' : document.activeElement?.id)) };
    const gotoNext = await page.textContent('#goto-next').catch(() => '');
    await page.click('#change-feud');
    await page.waitForSelector('#matchups');
    await page.click('#suggest-bout');
    const suggested = { folded: !(await page.$('#matchups')), focus: await page.evaluate(() => (document.activeElement?.closest('#feud-call') ? 'feud-call' : document.activeElement?.id)) };
    check(/headliner/i.test(picks[0] ?? '') && picks.some((t) => /booker's pairing/.test(t)) && width <= 390 && rowGrid === 'grid' && afterPick.folded && afterPick.focus === 'winner' && /^Next: Choose the winner/.test(gotoNext.trim())
      && suggested.folded && ['feud-call', 'lock-bout'].includes(suggested.focus) && errors.length === 0,
      `the featured bout opens on choices (${picks.join(' | ')}); the list is full-width rows at 390 px; a pick or the booker's suggestion folds it and focus goes to the next decision (${JSON.stringify({ width, rowGrid, afterPick, gotoNext: gotoNext.trim(), suggested })})`);
    await ctx.close();
  }
  // L3: a bout the owner booked is reported with how it came out; Calder's week-43 refusal, answered by changing the
  // finish, says what changed and what stayed as booked; the finale bills the real main event and lists the season's plans.
  {
    const { ctx, page, errors } = await fresh(browser);
    await newRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    if (await page.$('#intro-close')) await page.click('#intro-close');
    await page.click('#confirm-owner');
    await lineup(page);
    const win = await page.$eval('[id^="loop-"][id$="-winner"]', (s) => s.id);
    const other = await page.$eval('#' + win, (s) => [...s.options].map((o) => o.value).find((v) => v !== s.value));
    await page.selectOption('#' + win, other);
    await runCards(page);
    await page.waitForSelector('#week-headline', { timeout: 60000 });
    const mine = await page.textContent('#decision-lines').catch(() => '');
    for (let k = 0; k < 2; k++) { await page.click('#delegate-run'); await page.waitForSelector('#confirm-owner', { timeout: 60000 }); }
    await page.click('#confirm-owner');
    await page.waitForSelector('#card-tab-loop');
    await bookLoopMain(page, 'C0004', 'C0011', 'dq');
    await runCards(page);
    await page.waitForSelector('#refusal-change_finish', { timeout: 60000 });
    await page.click('#refusal-change_finish');
    await page.waitForSelector('#run-week', { timeout: 60000 });
    await page.click('#run-week');
    await page.waitForSelector('#week-headline', { timeout: 60000 });
    const refusal = await page.textContent('#decision-lines').catch(() => '');
    // Under the finishes rules (D207) the booker's main event can be a falls match: the nights count goes with the
    // result, never after who took the first fall, which can differ from night to night.
    check(/Your loop main event: .+ (beat .+|won [^;]+|went [^;]+|fought [^;]+) on all \w+ nights/.test(mine) && !/took the first fall on all/.test(mine) && /refused his loss: you changed the finish\. .+ beat .+/.test(refusal) && /(On Saturday|At the Classic), as booked: /.test(refusal) && errors.length === 0,
      `the week's lines say what the owner's decisions changed (${mine.trim().slice(0, 150)} | ${refusal.trim().slice(0, 400)} | errors ${errors.length})`);
    await ctx.close();
  }
  // L4: in the question before a run, Change the cards sits beside Run anyway; a save's name survives export and import,
  // and Load Game shows each save's stage.
  {
    const { ctx, page, errors } = await fresh(browser);
    await newRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    if (await page.$('#intro-close')) await page.click('#intro-close');
    await page.click('#save-as');
    await page.fill('#save-name', 'Before Saturday');
    await page.click('#save-confirm');
    await page.click('#confirm-owner');
    await lineup(page);
    // Rourke loses week 40's loop main event (D165)
    await page.click('#loop-card [data-wrestler="C0012"]');
    await page.click('#pin-C0012');
    await page.waitForSelector('#plan-kind-protect');
    await page.click('#plan-pin');
    await runCards(page);
    await page.waitForSelector('#plan-ask', { timeout: 60000 });
    const change = !!(await page.$('#plan-change-cards'));
    await page.click('#plan-change-cards');
    const backAtCards = !!(await page.$('#week-choice, #loop-card'));
    await page.click('#to-menu');
    await page.click('#load-game');
    const rows = await page.$$eval('#slot-list .slot-row', (els) => els.map((e) => e.textContent.replace(/\s+/g, ' ')));
    const exportId = await page.$$eval('#slot-list .slot-row', (els) => els.filter((e) => /Before Saturday/.test(e.querySelector('b')?.textContent ?? '')).map((e) => e.querySelector('button[id^="export-"]').id)[0]);
    const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#' + exportId)]);
    const file = await dl.path();
    await page.setInputFiles('#import-file', file);
    await page.waitForSelector('#load-notice');
    const notice = await page.textContent('#load-notice');
    check(change && backAtCards && rows.some((t) => /Before Saturday.+Week 40, 1952 · At the Office/.test(t)) && rows.some((t) => /autosave.+Week 40, 1952 · (Office done|Cards approved|Changing the booker's cards|Booking the loop · \d+ bouts? locked)/.test(t)) && /Imported “Before Saturday”/.test(notice) && errors.length === 0,
      `Change the cards sits beside Run anyway; saves show their stage; a save's name comes back with its import (${notice.trim()} | ${rows.find((t) => /autosave/.test(t)) ?? ''})`);
    await ctx.close();
  }
  // 43. D125's leftovers (I144): the crowd a loop card should draw, against the booker's, live as it's edited (a length
  // changes nothing; moving the main event down does); in words on Hard. The Books chart the weeks: gate, crowd, net, and
  // occupancy by town.
  {
    const { ctx, page, errors } = await fresh(browser);
    await newRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    await page.click('#intro-close');
    for (let k = 0; k < 2; k++) { await page.click('#delegate-run'); await page.waitForSelector('#confirm-owner', { timeout: 60000 }); }
    await page.click('#confirm-owner');
    await lineup(page);
    const stock = await page.textContent('#loop-crowd');
    const mm = await page.$$eval('[id^="loop-"][id$="-minutes"]', (els) => els.map((e) => e.id));
    // The length changed on a bout with no floor (a falls bout or a draw runs at least 20, D207).
    const plain = (await plainBouts(page)).map((b) => `loop-${b}-minutes`).find((x) => mm.includes(x)) ?? mm[0];
    await page.fill('#' + plain, String(Number(await page.inputValue('#' + plain)) - 3));
    const lengthOnly = await page.textContent('#loop-crowd');
    await page.click('#' + mm[0].replace(/-minutes$/, '-more'));
    await page.click('#' + mm[0].replace(/-minutes$/, '-down'));
    const moved = await page.textContent('#loop-crowd');
    await page.click('#tab-books');
    await page.waitForSelector('#trend-gate');
    // On a wide screen the charts stay close to their drawn size, so their type and columns don't grow with the window.
    const vp0 = page.viewportSize();
    await page.setViewportSize({ width: 2000, height: 1000 });
    const chartScale = await page.$$eval('#view-books .trend-chart .tc-svg svg', (ss) => Math.max(...ss.map((x) => x.getBoundingClientRect().width / x.viewBox.baseVal.width)));
    await page.setViewportSize(vp0);
    const figs = await page.$$eval('#view-books figure.trend-chart', (els) => els.map((e) => e.id));
    const gateTop = await page.$eval('#trend-gate .tc-tick', (e) => e.textContent);
    const cells = (await page.$$('#trend-occupancy .tc-cell')).length;
    const tip = await page.$eval('#trend-occupancy .tc-cell title', (e) => e.textContent);
    const booksHead = await page.$$eval('#books-table th', (els) => els.map((e) => e.textContent).join());
    const crowdCell = await page.$eval('#books-table tr:nth-child(2) td:nth-child(2)', (e) => e.textContent);
    await page.click('#occupancy-table summary');
    const occRows = await page.$$eval('#occupancy-table tr', (els) => els.slice(1).map((e) => e.textContent));
    const svgName = await page.$eval('#trend-occupancy svg', (e) => e.getAttribute('aria-label'));
    check(booksHead === 'Week,Paid,Gate,Net' && /^[\d,]+$/.test(crowdCell) && occRows.length === cells && occRows.every((t) => /[\d,]+ of [\d,]+\d+%$/.test(t)) && /table below/.test(svgName),
      `the Books table has the crowd, and the heatmap's values are a table too (${occRows.length} rows: ${occRows[0]})`);
    check(/^Expected crowd with this card: about [\d,]+–[\d,]+ on the loop\. Ranges are based on recent weeks' cards\.$/.test(stock.trim()) && /the same draw as the booker's card/.test(lengthOnly) && /against [\d,]+–[\d,]+ with the booker's \((about the same|[+−]\d+%)\)/.test(moved)
      && figs.join() === 'trend-gate,trend-net,trend-crowd,trend-occupancy' && /^\$\d+(\.\d)?k$/.test(gateTop) && Number(gateTop.replace(/[$k]/g, '')) < 100 && cells >= 10 && /: \d+% \([\d,]+ of [\d,]+\)$/.test(tip) && chartScale <= 1.3 && errors.length === 0,
      `the loop card's crowd follows what draws (${moved.trim().slice(0, 110)}); the Books chart gate, crowd, net and occupancy (${gateTop}, ${cells} cells), at most ${chartScale.toFixed(2)}× their drawn size on a wide screen`);
    await ctx.close();
    // Hard: the office says it in words.
    const t = await fresh(browser);
    await t.page.click('#new-game');
    await t.page.click('label[for="difficulty-hard"]');
    await t.page.click('#start-scenario');
    await t.page.waitForSelector('#confirm-owner', { timeout: 60000 });
    await t.page.click('#intro-close');
    await t.page.click('#delegate-run');
    await t.page.waitForSelector('#confirm-owner', { timeout: 60000 });
    await t.page.click('#confirm-owner');
    await lineup(t.page);
    const hm = await t.page.$$eval('[id^="loop-"][id$="-minutes"]', (els) => els.map((e) => e.id));
    await t.page.click('#' + hm[0].replace(/-minutes$/, '-more'));
    await t.page.click('#' + hm[0].replace(/-minutes$/, '-down'));
    const hard = await t.page.textContent('#loop-crowd');
    check(/^The office reads this loop card as (a bigger|a smaller|about the same) draw/.test(hard.trim()) && !/\d/.test(hard) && t.errors.length === 0, `on Hard the crowd comparison is in words (${hard.trim()})`);
    await t.ctx.close();
  }

  // 44. The Codex review of 30233bb (R8), each scenario as reported.
  // A title tab left open while another tab plays on: Continue resumes the newest autosave, never the one the title found.
  {
    const { ctx, page, errors } = await fresh(browser);
    await newRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    await page.click('#confirm-owner');
    await page.waitForSelector('#approve-cards, #run-booker', { timeout: 60000 });
    const titleTab = shimResults(await ctx.newPage());
    await titleTab.goto(PAGE);
    await titleTab.waitForSelector('#continue');
    await page.click('#delegate-run');
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    const newer = await page.evaluate(() => JSON.parse(localStorage.getItem('payoff-road-to-december')).world.week);
    const detail = await titleTab.textContent('#continue-detail');
    await titleTab.click('#continue');
    // The resumed week opens on its Office or on the call of its main event (BACKLOG 78).
    await titleTab.waitForSelector('#confirm-owner, #call', { timeout: 60000 });
    const after = await titleTab.evaluate(() => JSON.parse(localStorage.getItem('payoff-road-to-december')).world.week);
    const shown = Number(await titleTab.textContent('#mast-week'));
    check(newer === 40 && after === 40 && shown === 41 && /Week 41/.test(detail) && errors.length === 0,
      `a title tab left open continues the newest autosave, and the title read it fresh (saved week index ${newer} → ${after}; title said ${detail.trim().slice(0, 60)})`);
    // Every write checks the autosave is still the one this tab expects: one written behind its back (no storage event,
    // as when it is the same tab) stops it instead of being overwritten.
    await titleTab.evaluate(() => { const s = JSON.parse(localStorage.getItem('payoff-road-to-december')); s.marker = 'elsewhere'; localStorage.setItem('payoff-road-to-december', JSON.stringify(s)); });
    await titleTab.click('#delegate-menu > summary');
    await titleTab.click('#delegate-run');
    await titleTab.waitForSelector('#reload-tab', { timeout: 30000 });
    const kept = await titleTab.evaluate(() => JSON.parse(localStorage.getItem('payoff-road-to-december')).marker);
    check(kept === 'elsewhere' && errors.length === 0, 'a save written behind a tab\'s back isn\'t overwritten: the tab stops and offers Reload');
    await ctx.close();
  }
  // Discard can't erase the only copy: with no room for the backup, the autosave stays, exportable, and a permanent
  // delete is its own, confirmed action.
  {
    const { ctx, page, errors } = await fresh(browser);
    await newRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('payoff-road-to-december')); s.reports = [{}]; localStorage.setItem('payoff-road-to-december', JSON.stringify(s)); });
    await ctx.addInitScript(() => { const orig = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (String(k).startsWith('payoff-save-')) throw Object.assign(new Error('full'), { name: 'QuotaExceededError' }); return orig.call(this, k, v); }; });
    await page.reload();
    await page.waitForSelector('#discard-save', { timeout: 30000 });
    const raw = await page.evaluate(() => localStorage.getItem('payoff-road-to-december'));
    await page.click('#discard-save');
    await page.waitForSelector('#discard-stuck');
    const still = await page.evaluate(() => localStorage.getItem('payoff-road-to-december'));
    const stuck = await page.textContent('#discard-stuck');
    const offers = { exp: !!(await page.$('#discard-export')), purge: !!(await page.$('#purge-save')) };
    await page.click('#purge-save');
    await page.waitForSelector('#purge-confirm');
    const confirmFocus = await page.evaluate(() => document.activeElement?.id);
    await page.click('#purge-confirm');
    const gone = await page.evaluate(() => localStorage.getItem('payoff-road-to-december'));
    check(still === raw && /hasn't been discarded/.test(stuck) && offers.exp && offers.purge && confirmFocus === 'purge-confirm' && gone === null && !(await page.$('#discard-save')) && errors.length === 0,
      `with no room for a backup, Discard keeps the save, offers Export, and deletes only when asked twice (${stuck.trim().slice(0, 80)})`);
    await ctx.close();
  }
  // Territory 2 to week 51 once: the headliner and the finale run from this save.
  let week51;
  {
    const { ctx, page, errors } = await fresh(browser);
    await newRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    if (await page.$('#intro-close')) await page.click('#intro-close');
    await page.click('#play-ahead summary');
    await page.selectOption('#play-target', await page.$$eval('#play-target option', (os) => os.at(-1).value));
    await page.click('#play-go');
    await page.waitForSelector('#recap', { timeout: 120000 });
    week51 = await page.evaluate(() => localStorage.getItem('payoff-road-to-december'));
    // A headliner booked lower on the card: the plan check says so before the Classic runs, and its fix moves it to the top.
    await page.click('#confirm-owner');
    await page.waitForSelector('#week-choice, #run-booker', { timeout: 60000 });
    // The shortlist is on This week (D209).
    await page.waitForSelector('#headliner-list');
    const cands = await page.$$eval('#headliner-list > li', (els) => els.map((e) => ({ id: e.id, text: e.textContent })));
    // Feud-first already tops the card with the Weasel and Calder (I240), so the headliner is the shortlist's other pairing.
    const wc = cands.find((c) => /Phantom Terror/.test(c.text) && /Radford/.test(c.text)) ?? cands[1] ?? cands[0];
    await page.click('#' + wc.id.replace(/^cand-/, 'headline-'));
    await toWeek(page);
    await runCards(page);
    await page.waitForSelector('#plan-ask, #replay, #refusal-pay, #run-week', { timeout: 60000 });
    const ask = (await page.textContent('#plan-ask').catch(() => '')) ?? '';
    const fix = await page.$('#plan-ask button[id^="plan-askfix-"]');
    const fixLabel = fix ? await fix.textContent() : '';
    if (fix) await fix.click();
    for (let k = 0; k < 12 && !(await page.$('#replay')); k++) {
      await page.waitForTimeout(300);
      if (await page.$('#refusal-pay')) await page.click('#refusal-pay');
      else if (await page.$('#run-week')) await page.click('#run-week');
    }
    await page.waitForSelector('#replay', { timeout: 60000 });
    const billed = await page.$eval('.event-poster.tall svg', (e) => e.getAttribute('aria-label')).catch(() => '');
    const plans = await page.textContent('#season-plans').catch(() => '');
    const names = wc.text.match(/^(.+?) vs (.+?)(?=Best|Hottest|Biggest|A running|A new)/);
    const headLine = plans.split('\n').find((t) => /^.?\s*Headline/.test(t.trim())) ?? plans;
    const settledOk = /✓ Headline .+ as its main event, as planned/.test(plans.replace(/\s+/g, ' ')) || (/✗ Headline/.test(plans) && /not as its main event/.test(plans));
    check(/not as the main event/.test(ask) && /Make it the main event/.test(fixLabel) && settledOk && (!names || billed.includes(names[1].trim().split(' ').at(-1))) && errors.length === 0,
      `a headliner booked below the main event is caught before the Classic, the fix moves it up, and the finale settles it by the main event (${ask.replace(/\s+/g, ' ').trim().slice(0, 120)} | ${plans.replace(/\s+/g, ' ').trim().slice(0, 120)})`);
    void headLine;
    await ctx.close();
  }
  // The Classic finishes but its save fails: the finale says so with Export, and leaving asks before dropping it.
  if (week51) {
    const { ctx, page, errors } = await fresh(browser);
    await page.evaluate((s) => localStorage.setItem('payoff-road-to-december', s), week51);
    await page.reload();
    await continueRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    await page.evaluate(() => { const orig = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (k === 'payoff-road-to-december' && /"verdict":\{/.test(v)) throw Object.assign(new Error('full'), { name: 'QuotaExceededError' }); return orig.call(this, k, v); }; });
    await page.click('#delegate-run');
    for (let k = 0; k < 12 && !(await page.$('#replay')); k++) {
      await page.waitForTimeout(300);
      if (await page.$('#refusal-pay')) await page.click('#refusal-pay');
      else if (await page.$('#run-week')) await page.click('#run-week');
    }
    await page.waitForSelector('#replay', { timeout: 60000 });
    const warn = await page.textContent('#finale-warning').catch(() => '');
    const exportHere = !!(await page.$('#finale-warning-export'));
    const storedDone = await page.evaluate(() => !!JSON.parse(localStorage.getItem('payoff-road-to-december')).verdict);
    await page.click('#main-menu');
    await page.waitForSelector('#finale-unsaved');
    const stayed = !!(await page.$('#replay'));
    const ask = await page.textContent('#finale-unsaved');
    const focus = await page.evaluate(() => document.activeElement?.id);
    await page.click('#finale-leave');
    await page.waitForSelector('#new-game');
    check(/isn't keeping a save/.test(warn) && exportHere && !storedDone && stayed && /Export it to keep it, or leave without saving/.test(ask) && focus === 'finale-unsaved' && errors.length === 0,
      `a Classic that can't be saved says so on the finale with Export, and Main menu asks before leaving it unsaved (${ask.replace(/\s+/g, ' ').trim().slice(0, 90)})`);
    await ctx.close();
  }
  // The shortlist belongs to its campaign: territory 24 after territory 2 in one tab reads as a fresh territory 24.
  {
    const shortlist = async (page) => {
      await page.waitForSelector('#confirm-owner', { timeout: 60000 });
      if (await page.$('#intro-close')) await page.click('#intro-close');
      // The shortlist is on This week (D209).
      await page.waitForSelector('#headliner-list');
      return (await page.textContent('#headliner-list')).replace(/\s+/g, ' ').trim();
    };
    const a = await fresh(browser);
    await newRun(a.page);
    const t2 = await shortlist(a.page);
    await a.page.click('#to-menu');
    await newRun(a.page, 24);
    await a.page.waitForSelector('#confirm-replace');
    await a.page.click('#confirm-replace');
    const after = await shortlist(a.page);
    const b = await fresh(browser);
    await newRun(b.page, 24);
    const t24 = await shortlist(b.page);
    // Stars and heat read the same projected heat: the line says "with that heat".
    check(after === t24 && after !== t2 && /with that heat/.test(t24) && /Rating outlook.+Heat.+Timing risk/.test(t24) && /(best start|weeks built by then)/.test(t24) && a.errors.length === 0 && b.errors.length === 0,
      `the December shortlist is worked out for each campaign (territory 24 after 2: ${after.slice(0, 100)})`);
    await a.ctx.close();
    await b.ctx.close();
  }
  // An invalid length keeps the tray's Next link, from the same reason Lock gives, and it goes to the length field.
  {
    const { ctx, page, errors } = await fresh(browser);
    await newRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    if (await page.$('#intro-close')) await page.click('#intro-close');
    await page.click('#confirm-owner');
    await page.waitForSelector('#book-main');
    await page.click('#book-main');
    await page.waitForSelector('#suggest-bout');
    await page.click('#suggest-bout');
    await page.fill('#bout-minutes', '61');
    const next = await page.textContent('#goto-next').catch(() => '');
    const locked = await page.$eval('#lock-bout', (b) => b.disabled);
    await page.click('#goto-next');
    const focus = await page.evaluate(() => document.activeElement?.id);
    check(/^Next: Book it in whole minutes, 1 to 60$/.test(next.trim()) && locked && focus === 'bout-minutes' && errors.length === 0,
      `61 minutes: Lock stays off and the tray's Next link goes straight to the length (${next.trim()}; focus ${focus})`);
    await ctx.close();
  }
  // Owner actions are credited however the week runs: a minute edit kept through Play ahead, then a plan's fix at Ready.
  {
    const { ctx, page, errors } = await fresh(browser);
    await newRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    if (await page.$('#intro-close')) await page.click('#intro-close');
    await page.click('#confirm-owner');
    await lineup(page);
    const mm = await page.$$eval('[id^="loop-"][id$="-minutes"]', (els) => els.map((e) => e.id));
    const main = mm[0];
    const was = Number(await page.inputValue('#' + main));
    // A minute off, unless that takes it under its floor (a falls main event's 20, D207): then a minute on, taken from
    // another bout above its own floor so the card still fits its night.
    const floor = Number((await page.getAttribute('#' + main, 'min')) ?? 1);
    if (was - 1 < floor) {
      for (const id of mm.slice(1)) {
        const v = Number(await page.inputValue('#' + id)), f = Number((await page.getAttribute('#' + id, 'min')) ?? 1);
        if (v - 1 >= Math.max(5, f)) { await page.fill('#' + id, String(v - 1)); await page.press('#' + id, 'Tab'); break; }
      }
    }
    await page.fill('#' + main, String(was - 1 >= floor ? was - 1 : was + 1));
    await page.press('#' + main, 'Tab');
    // Rourke loses week 40's loop main event (D165)
    await page.click('[data-wrestler="C0012"]');
    await page.click('#pin-C0012');
    await page.waitForSelector('#plan-kind-protect');
    await page.click('#plan-pin');
    await page.click('#play-ahead summary');
    await page.click('#play-keep');
    await page.waitForSelector('#plan-ask', { timeout: 60000 });
    const fix = await page.$('#plan-ask button[id^="plan-askfix-"]');
    if (fix) await fix.click();
    await page.waitForSelector('#run-week', { timeout: 60000 });
    await page.click('#run-week');
    await page.waitForSelector('#week-headline', { timeout: 60000 });
    const lines = await page.textContent('#decision-lines').catch(() => '');
    check(!!fix && /Your loop main event: /.test(lines) && errors.length === 0, `an edit kept through Play ahead and a fix at Ready are the owner's in the week's lines (${lines.replace(/\s+/g, ' ').trim().slice(0, 110)})`);
    await ctx.close();
  }
  // 45. Ready to host (I146): the typefaces come with the page (no request leaves it, and they still load); the title
  // carries the copyright, the privacy note and the credits; a game saved when the tentpole was the Winter Classic reads
  // with its new name.
  {
    const { ctx, page, errors } = await fresh(browser);
    const outside = [];
    await ctx.route('**/*', (r) => { const u = r.request().url(); if (u.startsWith(PAGE.replace(/\/payoff\.html$/, '')) || u.startsWith('data:')) return r.continue(); outside.push(u); return r.abort(); });
    const resp = await page.reload();
    const csp = resp.headers()['content-security-policy'] ?? '';
    await page.waitForSelector('#title-foot');
    const fonts = await page.evaluate(async () => { await document.fonts.ready; return { display: document.fonts.check('800 40px "Big Shoulders Display"'), body: document.fonts.check('400 16px "Public Sans"'), loaded: [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family.replace(/"/g, '')) }; });
    const foot = await page.textContent('#title-foot');
    const mail = await page.$eval('#feedback-title', (a) => a.getAttribute('href'));
    const licences = await page.$eval('#font-licences', (e) => e.textContent).catch(() => '');
    check(/default-src 'none'/.test(csp) && /font-src data:/.test(csp) && resp.headers()['x-robots-tag'] === 'noindex, nofollow', `the site is served with its content policy and no indexing (${csp.slice(0, 60)}…)`);
    check(outside.length === 0 && fonts.display && fonts.body && fonts.loaded.includes('Big Shoulders Display') && fonts.loaded.includes('Public Sans')
      && /© 2026 Joshua Smith\. All rights reserved\./.test(foot) && /^mailto:payoffwrestling@gmail\.com\?subject=Payoff%20playtest%20feedback$/.test(mail) && /collects nothing/.test(foot) && /SIL Open Font License/.test(foot) && (licences.match(/SIL Open Font License/g) ?? []).length >= 10 && errors.length === 0,
      `the fonts load from the page itself with nothing fetched outside it (${outside.length} outside requests; loaded ${[...new Set(fonts.loaded)].join(', ')}); the title shows the copyright, privacy note and credits`);
    await newRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('payoff-road-to-december')); s.world.promotion.profile = { ...s.world.promotion.profile, tentpoleName: 'Harbor City Winter Classic', history: s.world.promotion.profile.history.replace('the Lamplight Classic', 'the Winter Classic') }; localStorage.setItem('payoff-road-to-december', JSON.stringify(s)); });
    await page.reload();
    await continueRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    const app = await page.textContent('#app');
    check(/Lamplight Classic/.test(app) && !/Winter Classic/.test(app) && errors.length === 0, 'a game saved when the tentpole was the Winter Classic shows the Lamplight Classic');
    // At 1100 px the lineup sits beside the Files column: each bout stacks rather than crushing its matchup to a sliver.
    await page.click('#confirm-owner');
    await page.waitForSelector('.lineup .bout .c-match', { timeout: 60000 });
    const matchW = await page.$eval('.lineup .bout .c-match', (e) => Math.round(e.getBoundingClientRect().width));
    check(matchW >= 200, `the lineup's matchup has room beside the Files column at 1100 px (${matchW} px)`);
    await ctx.close();
  }

  // 46. D134: tabs across the top, and a feud laid out week by week that the booker books. Territory 2, week 40: lay
  // out one of the running feuds from the Feuds tab; each week shows its beat, heat and stars; a week opens night by
  // night (town, crowd, gate, star power); the week's cards book the script; a card that strays is flagged and fixed in
  // one click; the plan survives a reload; on a phone it fits; on Hard the numbers go.
  // Retired (D209): the week-by-week planner (#feud-planner, #plan-strip with each week's heat and stars, a week's beat
  // edited by hand, its night-by-night table #plan-nights, and the towns' seen-before mark #plan-towns) went with it. A
  // running feud is laid out from its row with Take it over (a storyline and an ending), and its fold says the next weeks
  // in words. What still holds is proved there: the booker's route with his reason, a changed storyline laying the weeks
  // out again, the cards booking it, a stray flagged with Book it as scripted (and Re-plan from here), a reload, 390 px,
  // and Hard without numbers.
  {
    const { ctx, page, errors } = await fresh(browser);
    await newRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    if (await page.$('#intro-close')) await page.click('#intro-close');
    const tabs = await page.$$eval('nav.frame-tabs .tab-label', (bs) => bs.map((b) => b.textContent.trim()));
    await page.click('#tab-feuds');
    const toggle = await page.$eval('#feuds-board-body button[id^="feud-toggle-"]', (x) => x.id);
    const [a, b] = toggle.replace('feud-toggle-', '').split('-');
    const [na, nb] = (await page.textContent('#' + toggle)).split(' vs ');
    await page.click('#' + toggle);
    await page.click(`#feud-take-${a}-${b}`);
    // D182, D209: the booker's route, with his reason; a changed storyline lays the weeks out again
    const readRoute = () => page.evaluate((f) => ({
      ids: [...document.querySelectorAll(`${f} .route-buttons button`)].map((x) => x.id + (x.getAttribute('aria-pressed') === 'true' ? '*' : '')),
      pick: [...document.querySelectorAll(`${f} .route-buttons button`)].filter((x) => /booker's pick/.test(x.textContent)).length,
      why: document.querySelector(`${f} .route-row > p.note`)?.textContent ?? '',
    }), `#feud-fold-${a}-${b}`);
    const pressed = (id) => page.waitForFunction((x) => document.getElementById(x)?.getAttribute('aria-pressed') === 'true', id, { timeout: 5000 }).catch(() => {});
    const r0 = await readRoute();
    const mine = r0.ids.find((i) => i.endsWith('*')).slice(0, -1), swap = r0.ids.find((i) => !i.endsWith('*'));
    await page.click('#' + swap);
    await pressed(swap);
    const r1 = await readRoute();
    await page.click(`#feud-take-go-${a}-${b}`);
    await page.waitForSelector(`#feud-lines-${a}-${b}`);
    const lines1 = await page.textContent(`#feud-lines-${a}-${b}`);
    const route1 = (await saved(page)).scripts.find((x) => x.state === undefined)?.route;
    // Change storyline in the open row: back to the booker's pick
    await page.click('#' + mine);
    await pressed(mine);
    const r2 = await readRoute();
    const lines2 = await page.textContent(`#feud-lines-${a}-${b}`);
    const scripts = (await saved(page)).scripts.filter((x) => x.state === undefined);
    check(r0.ids.length === 3 && r0.pick === 1 && /^The booker's pick\. .+ on [A-Z][a-z]+\.? \d+\./.test(r0.why)
      && r1.ids.includes(swap + '*') && /^Your storyline\. The booker's pick: /.test(r1.why) && swap.endsWith(`-${route1}`)
      && /^Wk \d+ .+ wins (clean|dirty|by DQ)/.test(lines1) && /Wk \d+ payoff$/.test(lines1) && r2.ids.includes(mine + '*') && /^The booker's pick\. /.test(r2.why) && lines2 !== lines1
      && scripts.length === 1 && mine.endsWith(`-${scripts[0].route}`) && errors.length === 0,
      `a running feud is laid out from its row along the booker's route, with his reason, and changing the storyline lays the weeks out again (${JSON.stringify({ r0: r0.ids, why: r0.why.slice(0, 140), swap, why1: r1.why.slice(0, 80), lines1, lines2 })})`);
    check(tabs.join() === 'Home,Card,Roster,Feuds,Circuit,Books,Inbox,Office' && errors.length === 0, `the tabs run across the top (${tabs.join(', ')})`);
    const lines0 = lines2;
    // the week's cards book the storyline: the pair on the loop card, on track; a stray is flagged, on the row too, with a fix
    await page.click('#tab-home');
    await page.click('#confirm-owner');
    await lineup(page);
    const strip = await page.textContent('#plans-strip');
    const row = await page.$$eval('#loop-card .bout', (els, ab) => els.findIndex((e) => e.textContent.includes(ab[0]) && e.textContent.includes(ab[1])), [na, nb]);
    const finishSel = await page.$$eval('#loop-card [id$="-finish"]', (els) => els.map((e) => e.id));
    const id = finishSel[row];
    await page.selectOption('#' + id, (await page.inputValue('#' + id)) === 'clean' ? 'dq' : 'clean');
    await page.waitForSelector('#plans-strip button[id^="plan-fix-"]');
    const stray = await page.textContent('#plans-strip');
    await page.click('#tab-feuds');
    const flag = await page.textContent(`#feud-off-${a}-${b}`).catch(() => '');
    await page.click('#tab-home');
    await page.click('#plans-strip button[id^="plan-fix-"]:not([id*="-alt-"])');
    const fixed = await page.textContent('#plans-strip');
    check(/on track/.test(strip) && row >= 0 && /strays from the script/.test(stray) && /Book it as scripted/.test(stray) && /Re-plan from here/.test(stray) && /^⚑ Week \d+ off script$/.test(flag) && !/strays/.test(fixed) && errors.length === 0,
      `the week's cards book the storyline, and a card that strays is flagged (on its row too) and put back in one click (${stray.replace(/\s+/g, ' ').trim().slice(0, 140)} | ${flag})`);
    // the feud survives a reload, and the tab fits a phone
    await page.reload();
    await continueRun(page);
    await page.waitForSelector('#desk-title', { timeout: 60000 });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.click('#tab-feuds');
    if (!(await page.$(`#feud-fold-${a}-${b}`))) await page.click(`#feud-toggle-${a}-${b}`);
    const kept = await page.textContent(`#feud-lines-${a}-${b}`).catch(() => '');
    const width = await page.evaluate(() => document.documentElement.scrollWidth);
    check(kept === lines0 && width <= 390 && errors.length === 0, `a laid-out feud survives a reload, its weeks as laid out, and the Feuds tab fits 390 px (${width} px; ${kept})`);
    await ctx.close();
    // Hard: the table and a feud laid out from its row, without numbers
    const t = await fresh(browser);
    await t.page.click('#new-game');
    await t.page.click('label[for="difficulty-hard"]');
    await t.page.click('#start-scenario');
    await t.page.waitForSelector('#confirm-owner', { timeout: 60000 });
    await t.page.click('#intro-close');
    await t.page.click('#tab-feuds');
    const heats = await t.page.$$eval('#feuds-board-body tbody tr:not(.fold-row)', (rs) => rs.map((r) => r.children[1].textContent.trim()));
    const ht = await t.page.$eval('#feuds-board-body button[id^="feud-toggle-"]', (x) => x.id);
    await t.page.click('#' + ht);
    await t.page.click(ht.replace('feud-toggle-', '#feud-take-'));
    const hard = await t.page.textContent(ht.replace('feud-toggle-', '#feud-fold-'));
    check(!/★|\$|heat \d|\d\.\d\d/.test(hard) && /^The booker's call: /.test(hard) && /booker's pick/.test(hard) && heats.length > 0 && heats.every((x) => /^[A-F][+-]?/.test(x) && !/\d\.\d/.test(x)) && t.errors.length === 0,
      `on Hard the table and a feud laid out from its row show the heat's letter and the storylines, no numbers (${heats.slice(0, 4).join(' ')} | ${hard.replace(/\s+/g, ' ').slice(0, 160)})`);
    await t.ctx.close();
  }
  // 47. D135 H: a script whose feud can't be blown off yet. A script for two wrestlers with no feud, laid out to blow off
  // at the next big show (too soon: a blowoff needs 4 weeks built). Play ahead and Delegate never hand the engine a
  // blowoff it turns away; the plan check says why and offers to reschedule; the week runs with an ordinary bout; the
  // script is marked missed, and the Feuds tab offers Reschedule, which lays it out to a show the feud can reach.
  // (D209: under the feud rules a storyline is a declared feud, one feud per wrestler, so the script is laid for two
  // wrestlers who aren't feuding, and its start declares it; territory 24, since territory 2's Road opens with 12 of its
  // 13 wrestlers in feuds. The missed script and Reschedule are in the feud's row.)
  {
    const { ctx, page, errors } = await fresh(browser);
    await newRun(page, 24);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    if (await page.$('#intro-close')) await page.click('#intro-close');
    await page.click('#play-ahead summary');
    const opts = await page.$$eval('#play-target option', (os) => os.map((o) => [Number(o.value), o.textContent]));
    const big = opts.find(([, t]) => /big show/.test(t))[0];
    const laid = await page.evaluate((B) => {
      const s = JSON.parse(localStorage.getItem('payoff-road-to-december'));
      // two wrestlers who aren't feuding (one feud per wrestler, D209): the storyline's start declares their feud
      const roster = s.world.promotion.roster;
      const feuding = (x) => s.world.relationships.some((r) => r.program && (r.a === x || r.b === x));
      const a = roster.find((x) => !feuding(x)), b = roster.find((y) => y !== a && !feuding(y));
      const id = `${a}-${b}-${B}`;
      const now = s.world.week + 1, beats = {};
      for (let wk = now; wk <= B; wk++) beats[wk] = wk === B ? { winner: b, finish: 'clean' } : { winner: a, finish: 'dirty' };
      s.scripts = [{ id, who: [a, b], start: now, end: B, beats }];
      s.plans = [...(s.plans ?? []), { id: `script-${id}`, kind: 'end', who: [a, b], until: B, made: s.world.week + 1 }];
      localStorage.setItem('payoff-road-to-december', JSON.stringify(s));
      return { id, a, b };
    }, big);
    await page.reload();
    await continueRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    await page.click('#play-ahead summary');
    await page.selectOption('#play-target', String(big));
    await page.click('#play-go');
    await page.waitForSelector('#recap');
    const stop = await page.textContent('#recap');
    await page.click('#delegate-run');
    await page.waitForSelector('#plan-ask', { timeout: 60000 });
    const ask = await page.textContent('#plan-ask');
    await page.click('#plan-anyway');
    await page.waitForSelector('#week-headline', { timeout: 60000 });
    const after = (await saved(page)).scripts?.find((x) => x.id === laid.id);
    check(/Stopped at/.test(stop) && /can't be blown off here: a blowoff needs 4/.test(ask) && /Reschedule the blowoff/.test(ask) && !/isn't booked to end tonight/.test(ask) && after?.state === 'missed' && /wasn't blown off at its show/.test(after?.settled?.why) && errors.length === 0,
      `a script blown off too soon: the week runs without the engine turning a card away, the plan check says why, and the script is marked missed (${ask.replace(/\s+/g, ' ').trim().slice(0, 150)} | ${after?.state}: ${after?.settled?.why})`);
    await page.click('#tab-feuds');
    const toggle = await page.$eval(`#feud-toggle-${laid.a}-${laid.b}, #feud-toggle-${laid.b}-${laid.a}`, (x) => x.id).catch(() => null);
    if (toggle) await page.click('#' + toggle);
    await page.waitForSelector(`#script-missed-${laid.id}`, { timeout: 10000 }).catch(() => {});
    const banner = await page.textContent(`#script-missed-${laid.id}`).catch(() => '');
    await page.click(`#script-reschedule-${laid.id}`);
    const now = (await saved(page)).world.week + 1;
    const re = (await saved(page)).scripts.filter((x) => x.who.includes(laid.a) && x.who.includes(laid.b));
    const lines = toggle ? await page.textContent(`#${toggle.replace('feud-toggle-', 'feud-lines-')}`).catch(() => '') : '';
    check(/Off script since week \d+: .*wasn't blown off at its show/.test(banner) && re.length === 1 && re[0].state === undefined && re[0].start === now && re[0].end > big && /Wk \d+/.test(lines) && errors.length === 0,
      `a missed script says so in the Feuds tab, and Reschedule lays it out again to week ${re[0]?.end} (${banner.replace(/\s+/g, ' ').trim().slice(0, 120)})`);
    await ctx.close();
  }
  // 48. D135 S3: the sandbox, a year from scratch. New Game says how it's scored; the run opens on week 1 with Booker's
  // picks, no feuds and the office's cold start; December's shortlist waits; Play ahead stops at the first big show,
  // then plays through the year's end to its review; a reload keeps the review; Save As, export and import carry it;
  // Continue opens year 2's week 1; a rebuild by replay crosses the boundary; year 2 closes against year 1 and opens
  // week 105; a fold in a partial year ends the run with the year so far.
  {
    const { ctx, page, errors } = await fresh(browser);
    await page.click('#new-game');
    await page.click('#scenario-sandbox-year');
    const setupText = await page.textContent('.detail');
    await page.click('#start-scenario');
    await page.waitForSelector('#draft-start', { timeout: 60000 });
    await page.click('#draft-start');
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    const intro = await page.textContent('#intro');
    const ticker = await page.textContent('.tb-when');
    const yearSoFar = await page.textContent('#year-so-far');
    await page.click('#intro-close');
    // The Feuds tab is the table (D209): on week 1 it has no rows.
    const noFeuds = (await viewText(page, 'feuds')).replace(/\s+/g, ' ');
    await toWeek(page);
    check(/A year from scratch/.test(setupText) && /How it's scored/.test(setupText) && /You've opened Harbor City Wrestling/.test(intro) && /drafted 14 wrestlers\. Your first big show is Saturday, January \d+, in Harbor City\./.test(intro) && /opening ticket price/.test(intro) && !/Booking philosophy/.test(intro)
      && /Week\s*1\s*(Dec\.|Jan\.) \d+/.test(ticker) && /1952 so far/.test(yearSoFar) && /0 of 0 ?No feuds match\./.test(noFeuds) && errors.length === 0,
      `the sandbox opens on week 1 with Booker's picks, no feuds, and the booker's short note with the first big show's date (${intro.replace(/\s+/g, ' ').trim().slice(30, 150)})`);
    // Play ahead stops at the first big show; then plays through the year's end, to its review
    await page.click('#play-ahead summary');
    const first = await page.$eval('#play-target', (s) => s.options[s.selectedIndex].textContent);
    await page.click('#play-go');
    await page.waitForSelector('#recap');
    const atBig = await page.textContent('.tb-when');
    // with feuds running in January, December's shortlist (on This week from D209) still waits for October, or for the
    // player to ask
    await toWeek(page);
    const december = await page.textContent('#headliner');
    const gated = !!(await page.$('#december-early')) && !(await page.$('[id^="headline-"]'));
    await page.click('#december-early');
    const asked = !(await page.$('#december-early'));
    await toWeek(page);
    await page.click('#play-ahead summary');
    const last = await page.$$eval('#play-target option', (os) => [os.at(-1).value, os.at(-1).textContent]);
    await playAheadTo(page);
    await page.waitForSelector('#year-review', { timeout: 120000 });
    const review = await page.textContent('#year-review');
    const blown = Number((review.match(/Feuds blown off(\d+)/) ?? [])[1] ?? 0);
    check(gated && /starts looking for .+ in October/.test(december) && asked && /^Week 4 · Jan\. 21–26 · big show$/.test(first) && /Week\s*4/.test(atBig) && /Through the year's end, to its review/.test(last[1]) && /1952 in review/.test(review) && /Your first year/.test(review)
      && /Best match.+★/.test(review) && blown >= 1 && /Next: 1953\./.test(review) && /Championship/.test(review) && /Most improved/.test(review) && !(await page.$('#confirm-owner')) && errors.length === 0,
      `December's shortlist waits until asked; Play ahead stops at week 4's big show, then plays through the year's end to its review (${blown} blown off; ${review.replace(/\s+/g, ' ').slice(60, 200)})`);
    // the review survives a reload; Save As, export and import carry it
    await page.reload();
    await continueRun(page);
    await page.waitForSelector('#year-review', { timeout: 60000 });
    await page.click('#review-save-as');
    await page.fill('#save-name', 'Year one done');
    await page.click('#save-confirm');
    await page.click('#to-menu');
    await page.click('#load-game');
    await page.waitForSelector('#slot-list');
    const pendingRow = await page.$$eval('#slot-list .slot-row', (els) => els.filter((e) => /Year one done/.test(e.querySelector('b')?.textContent ?? '')).map((e) => e.textContent.replace(/\s+/g, ' '))[0] ?? '');
    const exportId = await page.$$eval('#slot-list .slot-row', (els) => els.filter((e) => /Year one done/.test(e.querySelector('b')?.textContent ?? '')).map((e) => e.querySelector('button[id^="export-"]').id)[0]);
    const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#' + exportId)]);
    const fileName = dl.suggestedFilename();
    await page.setInputFiles('#import-file', await dl.path());
    await page.waitForSelector('#load-notice');
    const imported = await page.textContent('#load-notice');
    const loadId = await page.$$eval('#slot-list .slot-row', (els) => els.filter((e) => /Imported|Year one done/.test(e.textContent)).map((e) => e.querySelector('button[id^="load-"]')?.id).filter(Boolean).at(-1));
    // the import kept the year's weeks packed, as the slot it came from (Codex R9)
    const packedSlots = await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('payoff-save-') && (localStorage.getItem(k).match(/"packed":1/g) ?? []).length === 44).length);
    await page.click('#' + loadId);
    await page.waitForSelector('#year-review', { timeout: 60000 });
    // Continue from another tab (spec §4, §5): the top bar's next show opens the Feuds, the week button still reads On to
    // the new year, and it leads Home.
    await page.click('#next-show');
    await page.waitForSelector('#tab-feuds[aria-pressed="true"]');
    await page.waitForTimeout(600);
    const awayWb = await weekButton(page);
    await page.click('[data-week-button]');
    await page.waitForTimeout(600);
    const reviewHome = awayWb?.label === 'On to the new year ▶' && !!(await page.$('#tab-home[aria-pressed="true"]')) && !(await page.$('#year-review'));
    if (!reviewHome) await toWeek(page);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    const y2 = await page.textContent('.tb-when');
    const s2 = await saved(page);
    check(reviewHome && /Imported/.test(imported) && /Normal · Week 52, 1952 · 1952 review pending/.test(pendingRow) && /^payoff-year-one-done-.+-week-52\.json$/.test(fileName) && packedSlots >= 2 && /Week\s*1\s*(Dec\.|Jan\.) \d+/.test(y2) && s2.world.week === 52 && s2.lastReviewedYear === 1 && s2.reviews.length === 1 && s2.drafted.picks.length === 14
      && s2.reports.filter((r) => r.packed === 1).length === 44 && errors.length === 0,
      `the review survives a reload, Save As, export and import; On to the new year from the Feuds leads Home to year 2's week 1 (${fileName}; ${s2.reports.length} weeks kept, 44 packed; away ${JSON.stringify(awayWb)}, home ${reviewHome})`);
    // the save list names the year; a rebuild by replay crosses the year's end and keeps the review read
    await page.click('#to-menu');
    await page.click('#load-game');
    await page.waitForSelector('#slot-list');
    const autoRow = await page.textContent('#slot-auto');
    await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('payoff-road-to-december')); s.engine = '0.16.0'; localStorage.setItem('payoff-road-to-december', JSON.stringify(s)); });
    await page.reload();
    await page.click('#load-game');
    await page.click('#load-auto');
    await page.waitForSelector('#confirm-owner', { timeout: 120000 });
    const r2 = await saved(page);
    check(/A year from scratch · Normal · Week 1, 1953/.test(autoRow) && r2.engine !== '0.16.0' && r2.world.week === 52 && r2.lastReviewedYear === 1 && r2.reviews.length === 1 && !(await page.$('#year-review')) && JSON.stringify(r2.world.promotion.roster) === JSON.stringify(s2.world.promotion.roster) && errors.length === 0,
      `the save list names the year, and a rebuild by replay crosses the year's end with its review read (${autoRow.replace(/\s+/g, ' ').trim().slice(0, 90)})`);
    // year 2 closes against year 1, and Continue opens week 105
    await playAheadTo(page);
    await page.waitForSelector('#year-review', { timeout: 120000 });
    const review2 = await page.textContent('#year-review');
    await page.click('#review-continue');
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    const s3 = await saved(page);
    check(/1953 in review/.test(review2) && /Against 1952/.test(review2) && /1953.*1952/.test(review2) && s3.world.week === 104 && s3.reviews.length === 2 && s3.lastReviewedYear === 2 && /Week\s*1\s*(Dec\.|Jan\.) \d+/.test(await page.textContent('.tb-when')) && errors.length === 0,
      `year 2 closes against year 1, and Continue opens week 105 (${review2.replace(/\s+/g, ' ').slice(60, 180)})`);
    // the Books keep a line a year
    await page.click('#tab-books');
    const years = await page.$$eval('#years-table tr', (rs) => rs.slice(1).map((r) => r.firstElementChild.textContent));
    // the Records over two seasons (D162 part 2): this season's boards, then All Time, each ranked; an entry from a
    // compacted week still opens its night
    const boards = () => page.evaluate(() => ({ season: document.querySelector('#records-season')?.textContent ?? null, seasonOn: document.querySelector('#records-season')?.getAttribute('aria-pressed'),
      allOn: document.querySelector('#records-all')?.getAttribute('aria-pressed'), stars: [...document.querySelectorAll('#rec-matches .rec-value')].map((e) => parseFloat(e.textContent)),
      crowds: [...document.querySelectorAll('#rec-crowds .rec-value')].map((e) => Number(e.textContent.replace(/,/g, ''))) }));
    const thisSeason = await boards();
    await page.click('#records-all');
    const allTime = await boards();
    await page.click('#rec-crowd-0-show');
    await page.waitForSelector('#file-dialog details.night[open]');
    await page.click('#dialog-close');
    const desc = (xs) => xs.length > 0 && xs.every((x, k) => k === 0 || xs[k - 1] >= x);
    check(thisSeason.season === '1953' && thisSeason.seasonOn === 'true' && allTime.allOn === 'true' && [thisSeason.stars, thisSeason.crowds, allTime.stars, allTime.crowds].every(desc)
      && allTime.stars[0] >= thisSeason.stars[0] && allTime.crowds[0] >= thisSeason.crowds[0],
      `the Records switch between this season and All Time over two seasons (${JSON.stringify({ thisSeason, allTime })})`);
    await toWeek(page);
    // a fold in a partial year ends the run with the year so far
    await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('payoff-road-to-december')); s.world.promotion.cash = -50000000; localStorage.setItem('payoff-road-to-december', JSON.stringify(s)); });
    await page.reload();
    await continueRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    for (let k = 0; k < 6 && !(await page.$('.verdict')); k++) {
      await page.click('#delegate-run');
      await page.waitForSelector('#confirm-owner, .verdict, #plan-ask', { timeout: 60000 });
      if (await page.$('#plan-anyway')) await page.click('#plan-anyway');
    }
    const end = await page.textContent('.panel.desk').catch(() => '');
    check(years.join() === '1953,1952' && /out of business/.test(end) && /1954, to the end/.test(end) && /Before it: .*1952/.test(end) && !!(await page.$('#replay')) && errors.length === 0,
      `the Books keep a line a year; a fold in a partial year ends the run with the year so far (${end.replace(/\s+/g, ' ').trim().slice(0, 140)})`);
    await ctx.close();
  }
  // 49. D135 S4: the draft. It opens on Booker's picks (14, the allowance spent); Clear leaves nothing to start with; the
  // ten best by star power are over the allowance, with the thin-cover and one-sided warnings; Booker's picks less two
  // is a legal 12 that becomes the roster, with what's left of the allowance; Back returns to New Game; on a phone the
  // draft and the year's review fit 390 px.
  {
    const { ctx, page, errors } = await fresh(browser);
    await page.click('#new-game');
    await page.click('#scenario-sandbox-year');
    await page.click('#start-scenario');
    await page.waitForSelector('#draft-table', { timeout: 60000 });
    const picked = () => page.$$eval('#draft-table input[type=checkbox]', (xs) => xs.filter((x) => x.checked).length);
    const start0 = await picked(), meters = (await page.textContent('#draft-meters')).replace(/\s+/g, ' ');
    await page.click('#draft-clear');
    const cleared = await page.textContent('#draft-status'), clearedOff = await page.$eval('#draft-start', (x) => x.disabled);
    await page.click('#draft-sort-sp');
    const ids = await page.$$eval('#draft-table input[type=checkbox]', (xs) => xs.slice(0, 10).map((x) => x.id));
    for (const id of ids) await page.click('#' + id);
    const over = (await page.textContent('#draft-warnings')).replace(/\s+/g, ' '), overOff = await page.$eval('#draft-start', (x) => x.disabled);
    check(start0 === 14 && /\$0 left of \$35,000/.test(meters) && /14 of 10–18 · 14 recommended/.test(meters) && /\$[\d,]+ a week in guarantees, each pick's own opening deal/.test(meters)
      && /needs at least 10/.test(cleared) && clearedOff && /over the \$35,000 allowance/.test(over) && /Thin cover: with 10/.test(over) && overOff && errors.length === 0,
      `the draft opens on Booker's picks; Clear and an over-allowance draft can't start, with the reasons and warnings (${over.slice(0, 160)})`);
    // Booker's picks less two: a legal 12, which becomes the roster
    await page.click('#draft-booker');
    const two = await page.$$eval('#draft-table input[type=checkbox]', (xs) => xs.filter((x) => x.checked).slice(-2).map((x) => x.id));
    for (const id of two) await page.click('#' + id);
    const status = await page.textContent('#draft-status');
    const chosen = await page.$$eval('#draft-table input[type=checkbox]', (xs) => xs.filter((x) => x.checked).map((x) => x.id.replace('draft-pick-', '')).sort());
    await page.click('#draft-start');
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    const s = await saved(page);
    check(/^12 picked · \$[\d,]+ of the allowance left$/.test(status.trim()) && JSON.stringify(s.drafted.picks) === JSON.stringify(chosen) && JSON.stringify(s.world.promotion.roster) === JSON.stringify(chosen)
      && s.world.promotion.allowance.left > 0 && /drafted 12 wrestlers/.test(await page.textContent('#intro')) && errors.length === 0,
      `a draft of 12 becomes the roster, with what it left of the allowance (${status.trim()})`);
    await ctx.close();
    // Back returns to New Game; on a phone the draft and the year's review fit
    const t = await fresh(browser);
    await t.page.setViewportSize({ width: 390, height: 844 });
    await t.page.click('#new-game');
    await t.page.click('#scenario-sandbox-year');
    await t.page.click('#start-scenario');
    await t.page.waitForSelector('#draft-table', { timeout: 60000 });
    const draftWidth = await t.page.evaluate(() => document.documentElement.scrollWidth);
    await t.page.click('#draft-back');
    const back = !!(await t.page.$('#start-scenario')) && /A year from scratch/.test(await t.page.textContent('.detail'));
    await t.page.click('#start-scenario');
    await t.page.waitForSelector('#draft-start', { timeout: 60000 });
    await t.page.click('#draft-start');
    await t.page.waitForSelector('#confirm-owner', { timeout: 60000 });
    await t.page.click('#intro-close');
    await playAheadTo(t.page);
    await t.page.waitForSelector('#year-review', { timeout: 120000 });
    const reviewWidth = await t.page.evaluate(() => document.documentElement.scrollWidth);
    check(draftWidth <= 390 && back && reviewWidth <= 390 && t.errors.length === 0, `Back returns to New Game; on a phone the draft (${draftWidth} px) and the year's review (${reviewWidth} px) fit 390 px`);
    await t.ctx.close();
  }

  // 50. D135 S5: a fresh territory's copy over a long run. Through week 8 the free agents show what each would charge
  // against the opening allowance, and Sign is off for those it can't pay for (Booker's picks spend it all); This week
  // keeps the Classic strip back until December is asked for (it moved there from the Feuds list, D209); at the turn of
  // the year the Books list this year's weeks under the years, with no December budget carried over, and the Inbox
  // doesn't say "yet".
  {
    const { ctx, page, errors } = await fresh(browser);
    await page.click('#new-game');
    await page.click('#scenario-sandbox-year');
    await page.click('#start-scenario');
    await page.waitForSelector('#draft-start', { timeout: 60000 });
    await page.click('#draft-start');
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    await page.click('#intro-close');
    await page.click('#tab-roster');
    if (await page.$('#talent-tab-free')) await page.click('#talent-tab-free');
    const free = await page.textContent('#free-agents');
    const allow = await page.textContent('#allowance-left');
    const signs = await page.$$eval('#free-agents button[id^="sign-"]', (bs) => [bs.length, bs.filter((b) => b.disabled).length]);
    await toWeek(page);
    check(allow === 'Hiring allowance: $0 left, for signings through week 8' && /Charge/.test(free) && /\$5,000/.test(free) && signs[0] > 0 && signs[0] === signs[1] && errors.length === 0,
      `through week 8 the free agents show their charge against the allowance, and Sign is off when it can't pay (${signs[1]} of ${signs[0]} off)`);
    await page.click('#play-ahead summary');
    await page.selectOption('#play-target', await page.$$eval('#play-target option', (os) => os.find((o) => o.textContent.startsWith('Week 6 ')).value));
    await page.click('#play-go');
    await page.waitForSelector('#recap');
    await toWeek(page);
    const before = !(await page.$('#classic-strip')) && !!(await page.$('#week-feuds'));
    await page.click('#december-early');
    const after = !!(await page.$('#classic-strip'));
    await playAheadTo(page);
    await page.waitForSelector('#year-review', { timeout: 120000 });
    await page.click('#review-continue');
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    const books = await viewText(page, 'books');
    const rows = await page.$$eval('#books-table tr', (rs) => rs.length - 1);
    const yearRows = await page.$$eval('#years-table tr', (rs) => rs.slice(1).map((r) => r.firstElementChild.textContent));
    const inbox = await viewText(page, 'inbox');
    check(before && after && yearRows.join() === '1952' && rows === 0 && /1953's weeks fill in as they run/.test(books) && !/December budget/.test(books)
      && !/Nothing on your desk yet/.test(inbox) && errors.length === 0,
      `the Classic strip waits until December is asked for; at the turn of the year the Books list this year's weeks under the years, with no budget carried over (${books.replace(/\s+/g, ' ').slice(0, 120)})`);
    await ctx.close();
  }
  // 51. Codex R9, Road to December side: a keep plan for a laid-out pair replaces its script; a finished Road run's Replay
  // stays Road to December though New Game was last left on the sandbox; and Main menu with a save that won't write keeps
  // the screen, with Try saving again, Export and Leave without saving, and leaves once the save lands.
  // Retired (D209): a keep plan pinned on a laid-out pair. A feud's storyline replaces Keep and its ending replaces End, so
  // a feud with the owner's storyline offers no Pin a plan (its ending is its one plan); a feud the booker runs still does.
  {
    const { ctx, page, errors } = await fresh(browser);
    await newRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    if (await page.$('#intro-close')) await page.click('#intro-close');
    await page.click('#tab-feuds');
    const toggle = await page.$eval('#feuds-board-body button[id^="feud-toggle-"]', (x) => x.id);
    const [a, b] = toggle.replace('feud-toggle-', '').split('-');
    await page.click('#' + toggle);
    const bookerPin = !!(await page.$(`#feud-fold-${a}-${b} #pin-${a}-${b}`));
    await page.click(`#feud-take-${a}-${b}`);
    await page.click(`#feud-take-go-${a}-${b}`);
    await page.waitForSelector(`#feud-lines-${a}-${b}`);
    const fold = (await page.textContent(`#feud-fold-${a}-${b}`)).replace(/\s+/g, ' ');
    const ownPin = !!(await page.$(`#feud-fold-${a}-${b} button[id^="pin-"]`));
    const after = await saved(page);
    const laid = after.scripts.filter((x) => x.state === undefined && x.who.includes(a) && x.who.includes(b)).length;
    const pairPlans = (after.plans ?? []).filter((p) => p.who.includes(a) && p.who.includes(b)).map((p) => p.id);
    check(bookerPin && laid === 1 && /Storyline: /.test(fold) && !ownPin && pairPlans.length === 1 && pairPlans[0].startsWith('script-') && errors.length === 0,
      `a feud the booker runs offers Pin a plan; taken over with your storyline it offers none, its ending its one plan (${JSON.stringify({ bookerPin, laid, ownPin, pairPlans, fold: fold.slice(0, 100) })})`);
    // Main menu with a save that won't write: the screen stays, with the choices; leaving waits for the save
    await toWeek(page);
    await page.evaluate(() => { window.__orig = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (k === 'payoff-road-to-december') throw Object.assign(new Error('full'), { name: 'QuotaExceededError' }); return window.__orig.call(this, k, v); }; });
    await page.click('#delegate-run');
    // if the week's cards stray from the storyline, the plan check asks first: run anyway
    await page.waitForSelector('#confirm-owner, #plan-anyway', { timeout: 60000 });
    if (await page.$('#plan-anyway')) await page.click('#plan-anyway');
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    const title = await page.$eval('#to-menu', (b) => b.title);
    await page.click('#to-menu');
    await page.waitForSelector('#finale-unsaved');
    // The week stays on screen: its Office, or the call of its main event (BACKLOG 78).
    const stayed = !!(await page.$('#confirm-owner, #call')) && !!(await page.$('#finale-export')) && !!(await page.$('#finale-leave'));
    await page.click('#finale-retry');
    const stillAsks = !!(await page.$('#finale-unsaved'));
    await page.evaluate(() => { Storage.prototype.setItem = window.__orig; });
    await page.click('#finale-retry');
    await continueRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    const week = await page.textContent('#mast-week');
    check(/isn't saved/.test(title) && stayed && stillAsks && Number(week) === 41 && errors.length === 0,
      `Main menu with a save that won't write keeps the screen with Try again, Export and Leave; once the save lands it leaves, and Continue resumes week ${week}`);
    // a finished Road run replays Road, even with New Game left on the sandbox (the plans and storylines cleared first, so nothing pauses)
    await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('payoff-road-to-december')); s.plans = []; s.scripts = []; localStorage.setItem('payoff-road-to-december', JSON.stringify(s)); });
    await page.reload();
    await continueRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    await page.click('#play-ahead summary');
    await page.selectOption('#play-target', await page.$$eval('#play-target option', (os) => os.at(-1).value));
    // The call's saved picks were made with the plans just cleared, so they read as the owner's edit: play on the office's.
    await page.click((await page.$('#play-go')) ? '#play-go' : '#play-office');
    await page.waitForSelector('#recap', { timeout: 120000 });
    await page.click('#delegate-run');
    await page.waitForSelector('.verdict', { timeout: 60000 });
    await page.click('#main-menu');
    await page.click('#new-game');
    await page.click('#scenario-sandbox-year');
    await page.click('#back-to-title');
    await page.click('#load-game');
    await page.click('#load-auto');
    await page.waitForSelector('#replay', { timeout: 60000 });
    await page.click('#replay');
    await page.waitForSelector('#confirm-owner, #draft-table', { timeout: 120000 });
    const replay = await saved(page);
    check(!(await page.$('#draft-table')) && replay.scenario.id === 'road-to-december' && replay.world.week === 39 && errors.length === 0,
      `a finished Road run's Replay starts Road to December again, whatever New Game was last left on (${replay.scenario.id}, week ${replay.world.week + 1})`);
    await ctx.close();
  }
  // 52. Codex R9, sandbox side: the draft reads the new game's difficulty (Easy: numbers) and shows Ring, Talk and Look;
  // a start whose backup can't be kept returns to the draft with the picks kept and says why, and the intro credits the
  // player's own draft; the log keeps the plans in force when they change, and a rebuild replays them week by week; a
  // save without its draft won't be rebuilt from a guess.
  {
    const { ctx, page, errors } = await fresh(browser);
    await newRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    await page.click('#to-menu');
    await page.click('#new-game');
    await page.click('#scenario-sandbox-year');
    await page.click('label[for="difficulty-easy"]');
    await page.click('#start-scenario');
    await page.waitForSelector('#confirm-replace');
    await page.click('#confirm-replace');
    await page.waitForSelector('#draft-table', { timeout: 60000 });
    const heads = await page.$$eval('#draft-table th', (ths) => ths.map((t) => t.textContent.trim()));
    const ring = await page.$eval('#draft-table tr:nth-child(2) td:nth-child(6)', (td) => td.textContent.trim());
    const drop = await page.$$eval('#draft-table input[type=checkbox]', (xs) => xs.filter((x) => x.checked).at(-1).id);
    await page.click('#' + drop);
    await page.evaluate(() => { window.__orig = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (k.startsWith('payoff-save-')) throw Object.assign(new Error('full'), { name: 'QuotaExceededError' }); return window.__orig.call(this, k, v); }; });
    await page.click('#draft-start');
    await page.waitForSelector('#draft-error', { timeout: 60000 });
    const kept = await page.$$eval('#draft-table input[type=checkbox]', (xs) => xs.filter((x) => x.checked).length);
    await page.evaluate(() => { Storage.prototype.setItem = window.__orig; });
    await page.click('#draft-start');
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    const intro = await page.textContent('#intro');
    check(heads.includes('Look') && heads.includes('Talk') && !heads.includes('Story') && /^\d+$/.test(ring) && kept === 13 && /You drafted 13 wrestlers/.test(intro) && (await saved(page)).drafted.mine === true && errors.length === 0,
      `the draft reads the new game's difficulty (Easy: ${ring}), shows Ring, Talk and Look, keeps its picks when the start can't back up, and credits the player's draft`);
    // the log keeps the plans in force when they change; a rebuild replays them week by week, to the same plans and results
    const roster = (await saved(page)).world.promotion.roster;
    const pinAs = async (who) => {
      await page.evaluate((w) => { const s = JSON.parse(localStorage.getItem('payoff-road-to-december')); s.plans = [{ id: `clean-win-${w}-30`, kind: 'clean-win', who: [w], until: 30, made: s.world.week + 1 }]; localStorage.setItem('payoff-road-to-december', JSON.stringify(s)); }, who);
      await page.reload(); await continueRun(page); await page.waitForSelector('#confirm-owner', { timeout: 60000 });
      await page.click('#delegate-run');
      await page.waitForSelector('#confirm-owner, #plan-ask', { timeout: 60000 });
      if (await page.$('#plan-anyway')) { await page.click('#plan-anyway'); await page.waitForSelector('#confirm-owner', { timeout: 60000 }); }
    };
    await pinAs(roster[0]);
    await pinAs(roster[1]);
    const before = await saved(page);
    const logged = before.log.map((e) => (e.plans ? e.plans.map((p) => p.who[0]).join() : '-'));
    await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('payoff-road-to-december')); s.engine = '0.16.0'; localStorage.setItem('payoff-road-to-december', JSON.stringify(s)); });
    await page.reload();
    await page.click('#load-game');
    await page.click('#load-auto');
    await page.waitForSelector('#confirm-owner', { timeout: 120000 });
    const rebuilt = await saved(page);
    const relogged = rebuilt.log.map((e) => (e.plans ? e.plans.map((p) => p.who[0]).join() : '-'));
    check(logged.join('|') === `${roster[0]}|${roster[1]}` && relogged.join('|') === logged.join('|') && rebuilt.plans.some((p) => p.who[0] === roster[1]) && JSON.stringify(rebuilt.plans) === JSON.stringify(before.plans) && rebuilt.engine !== '0.16.0' && errors.length === 0,
      `the log keeps the plans in force when they change, and a rebuild replays them week by week (${logged.join(' → ')})`);
    // Without its draft, or drafted from a pool this version no longer generates, a sandbox save isn't rebuilt (the review
    // after I218): the title says so where Continue would be, with Export original and Start a fresh draft, and its Load
    // Game row offers the same instead of a rebuild that would fail.
    const blocked = async (change) => {
      await page.evaluate(change);
      await page.reload();
      await page.waitForSelector('#new-game');
      const title = { cont: !!(await page.$('#continue')), why: await page.textContent('#autosave-old-why').catch(() => ''), exp: await page.textContent('#autosave-export').catch(() => ''), restart: await page.textContent('#autosave-restart').catch(() => '') };
      await page.click('#load-game');
      const row = { text: (await page.textContent('#slot-auto')).replace(/\s+/g, ' '), load: !!(await page.$('#load-auto')), restart: await page.textContent('#restart-auto').catch(() => ''), exp: !!(await page.$('#export-auto')) };
      await page.click('#load-back');
      return { title, row };
    };
    const noDraft = await blocked(() => { const s = JSON.parse(localStorage.getItem('payoff-road-to-december')); s.engine = '0.16.0'; s.keptDrafted = s.drafted; delete s.drafted; localStorage.setItem('payoff-road-to-december', JSON.stringify(s)); });
    const newPool = await blocked(() => { const s = JSON.parse(localStorage.getItem('payoff-road-to-december')); s.drafted = { ...s.keptDrafted, fingerprint: '0000000000000000' }; delete s.keptDrafted; localStorage.setItem('payoff-road-to-december', JSON.stringify(s)); });
    await page.click('#autosave-restart');
    await page.waitForSelector('#draft-start', { timeout: 60000 });
    const ok = (x, why) => !x.title.cont && why.test(x.title.why) && /Export the original to keep it, or start a fresh draft of the same territory/.test(x.title.why) && x.title.exp === 'Export original' && x.title.restart === 'Start a fresh draft'
      && why.test(x.row.text) && /can't be continued here/.test(x.row.text) && !x.row.load && x.row.restart === 'Start a fresh draft' && x.row.exp;
    check(ok(noDraft, /its draft isn't recorded/) && ok(newPool, /this version drafts from a different pool of wrestlers/) && errors.length === 0,
      `a sandbox save that can't be rebuilt says why before loading (no draft; a changed pool), offering Export original and Start a fresh draft, not Continue or Rebuild (${JSON.stringify({ noDraft, newPool }).slice(0, 600)})`);
    await ctx.close();
  }

  // 53. Codex R9, the year's last week: in week 52 the Feuds list counts toward next year's Classic, saying so, with
  // December's strip closed; a fold in week 52 shows that year's own scorecard, not as history before it.
  // (D209: the Feuds tab is the table; Start a feud's endings run to next year's Classic and say so, and a running feud's
  // next payoff date is next year's.)
  {
    const { ctx, page, errors } = await fresh(browser);
    await page.click('#new-game');
    await page.click('#scenario-sandbox-year');
    await page.click('#start-scenario');
    await page.waitForSelector('#draft-start', { timeout: 60000 });
    await page.click('#draft-start');
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    await page.click('#intro-close');
    await playAheadTo(page, 'Week 52 ', '#recap');
    await viewText(page, 'feuds');
    const next = await page.$$eval('#feuds-board-body .feud-next', (els) => els.map((e) => e.textContent));
    await page.click('#feud-start');
    await page.waitForSelector('#feud-start-table');
    await page.click(await page.$eval('#feud-start-table button[id^="feud-start-pick-"]', (x) => '#' + x.id));
    const ends = await page.$$eval('#feud-start-form select[id^="feud-end-"] option', (os) => os.map((o) => o.textContent));
    await page.click('#feud-start-close');
    await toWeek(page);
    const strip = !!(await page.$('#classic-strip'));
    await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('payoff-road-to-december')); s.world.promotion.cash = -50000000; localStorage.setItem('payoff-road-to-december', JSON.stringify(s)); });
    await page.reload();
    await continueRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    await page.click('#delegate-run');
    await page.waitForSelector('.verdict, #confirm-owner, #year-review', { timeout: 60000 });
    const end = (await page.textContent('#app')).replace(/\s+/g, ' ');
    check(ends.length > 1 && ends.slice(0, -1).every((t) => /^The week \d+ next year big show/.test(t)) && /Lamplight Classic \(Dec\. \d+\)/.test(ends.at(-1)) && next.every((t) => /Jan\.|Feb\./.test(t)) && !strip && /went out of business/.test(end) && /1952, to the end/.test(end) && !/Before it:/.test(end) && errors.length === 0,
      `in week 52 the Feuds count toward next year's Classic and say so, December's strip closed; a fold that week shows the year's own scorecard (${ends.slice(0, 2).join(' / ')} … ${ends.at(-1)}; ${next.join(', ')})`);
    await ctx.close();
  }
  // 54. Codex R10, the playthrough's fixes: a plan whose wrestler has gone says so at the Office, before any card;
  // Play ahead stops for December's budget week; while the year's review is up, the masthead keeps that year's last
  // week; the review's ratings say which measure they are.
  {
    const { ctx, page, errors } = await fresh(browser);
    await page.click('#new-game');
    await page.click('#scenario-sandbox-year');
    await page.click('#start-scenario');
    await page.waitForSelector('#draft-start', { timeout: 60000 });
    await page.click('#draft-start');
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    const gone = await page.evaluate(() => {
      const s = JSON.parse(localStorage.getItem('payoff-road-to-december'));
      const out = s.world.talentPool[0].id, inn = s.world.promotion.roster[0];
      s.plans = [{ id: `keep-${inn}-${out}-8`, kind: 'keep', who: [inn, out], until: 8, made: 1 }];
      localStorage.setItem('payoff-road-to-december', JSON.stringify(s));
      return out;
    });
    await page.reload();
    await continueRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    const strip = (await page.textContent('#plans-strip')).replace(/\s+/g, ' ');
    await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('payoff-road-to-december')); s.plans = []; localStorage.setItem('payoff-road-to-december', JSON.stringify(s)); });
    await page.reload();
    await continueRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    if (await page.$('#intro-close')) await page.click('#intro-close');
    // Play ahead from January: it pauses for a new champion (Codex R11) and for Channel 6's offer, then stops for December's budget.
    let stop = '';
    for (let k = 0; k < 12; k++) {
      if (!(await page.$('#play-ahead[open]'))) await page.click('#play-ahead summary');
      await page.selectOption('#play-target', await page.$$eval('#play-target option', (os) => os.at(-1).value));
      await page.click('#play-go');
      await page.waitForSelector('#recap', { timeout: 120000 });
      stop = await page.textContent('#recap');
      // The sandbox's station (D174): decline its offer at the Office and play on.
      if (/Channel 6's offer (is in the Inbox|needs your answer)/.test(stop)) { await page.click('#tv-decline'); await page.click('#confirm-owner'); continue; }
      if (!/is the new champion|is vacant/.test(stop)) break;
    }
    const at40 = await page.textContent('.tb-when');
    await playAheadTo(page);
    await page.waitForSelector('#year-review', { timeout: 120000 });
    const mast = (await page.textContent('.tb-when')).replace(/\s+/g, ' ');
    const review = await page.textContent('#year-review');
    check(/has left the promotion, so .+ can't be booked together and this plan can't be kept/.test(strip) && /December's budget is committed this week/.test(stop) && /Week\s*40\s*Sept?\. 29/.test(at40)
      && /Week\s*52\s*Dec/.test(mast) && /★ official/.test(review) && gone && errors.length === 0,
      `a plan whose wrestler has gone says so at the Office; Play ahead stops for December's budget; the review keeps its own week and labels its ratings (${strip.match(/[^·]*has left the promotion[^.]*/)?.[0]?.trim().slice(0, 100)})`);
    await ctx.close();
  }

  // 18. A card the booker can't fill in time says why and offers a fix that works.
  {
    const { ctx, page } = await fresh(browser);
    await toCards(page);
    await buildLoop(page);
    await page.click('#suggest-bout'); await page.fill('#bout-minutes', '45'); await page.click('#lock-bout');
    await page.click('#suggest-bout'); await page.fill('#bout-minutes', '40'); await page.click('#lock-bout');
    await page.click('#complete-card');
    await page.waitForSelector('#build-problems');
    const problem = await page.textContent('#build-problems');
    const fixes = await page.$$eval('[id^="fix-"]', (els) => els.map((e) => e.textContent));
    await page.click('#fix-0');
    await page.click('#complete-card');
    await page.waitForSelector('#loop-card .bout');
    const done = !(await runHeld(page));
    check(/Cut \d+ minute/.test(problem) && fixes.length > 0 && done, `an overlong card names what to cut and offers ${fixes.join(' / ')}; the fix lets the booker complete it`);
    await ctx.close();
  }

  // 9. On a phone, approving the card brings the next decision's heading into view.
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = shimResults(await ctx.newPage());
    await page.goto(PAGE);
    await toCards(page);
    await more(page); await page.click('#approve-cards');
    const box = await page.$eval('#desk-title', (el) => { const r = el.getBoundingClientRect(); return { top: r.top, bottom: r.bottom, h: window.innerHeight, focused: document.activeElement === el }; });
    check(box.focused && box.top >= -1 && box.bottom <= box.h, `the new heading is focused and in view on a phone (${JSON.stringify(box)})`);
    await ctx.close();
  }

  // 55. D138: the championship. A sandbox run opens with it vacant; at week 4's big show the booker puts it on the main
  // event; the owner can take it off (the card says so) and put it back; a clean win crowns the champion, said in the
  // week's results; the Roster marks him, the Books keep the lineage, and a reload keeps it all. The year so far names
  // him. Road to December has no title: no Title toggle on its big card.
  {
    const { ctx, page, errors } = await fresh(browser);
    await page.click('#new-game');
    await page.click('#scenario-sandbox-year');
    await page.click('#start-scenario');
    await page.waitForSelector('#draft-start', { timeout: 60000 });
    await page.click('#draft-start');
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    await page.click('#intro-close');
    const vacantSoFar = await page.textContent('#year-so-far');
    await page.click('#play-ahead summary');
    await page.click('#play-go');
    await page.waitForSelector('#recap');
    await page.click('#confirm-owner');
    await page.waitForSelector('#card-tab-big', { timeout: 60000 });
    await page.click('#card-tab-big');
    await page.waitForSelector('#big-card .bout.main');
    const main = '#big-card .bout.main';
    const booked = await page.$eval(`${main} input[id$="-title"]`, (x) => x.checked);
    const badge = await page.textContent(`${main} .title-badge`);
    await page.click(`${main} input[id$="-title"]`);
    const offNote = await page.textContent('#big-title-note');
    const offBadge = await page.$(`#big-card .title-badge`);
    await page.click(`${main} input[id$="-title"]`);
    await page.selectOption(`${main} select[id$="-finish"]`, 'clean');
    const backOn = await page.$eval(`${main} input[id$="-title"]`, (x) => x.checked) && !(await page.$('#big-title-note'));
    await runCards(page);
    await page.waitForSelector('#week-review', { timeout: 120000 });
    const lines = await page.textContent('#title-lines');
    const crowned = /won the vacant Heavyweight Championship/.test(lines);
    const champ = (lines.match(/^\s*(.+?) won the vacant/) ?? [])[1];
    const roster = await viewText(page, 'roster');
    const badgeOnRoster = !!(await page.$('[id^="champion-"]'));
    const books = await viewText(page, 'books');
    const lineage = await page.textContent('#lineage-table');
    await toWeek(page);
    const soFar = await page.textContent('#year-so-far');
    await page.reload();
    await continueRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    await page.click('#tab-books');
    const kept = await page.textContent('#lineage-table');
    check(/Heavyweight Championship/.test(vacantSoFar) && /Vacant/.test(vacantSoFar) && booked && /For the vacant Heavyweight Championship/.test(badge)
      && /No title match on this card/.test(offNote) && !offBadge && backOn && crowned && badgeOnRoster && /Champion/.test(roster)
      && /Heavyweight Championship/.test(books) && /reigning/.test(lineage) && /vacant/.test(lineage) && soFar.includes(champ ?? '§') && /Prestige \d+/.test(soFar)
      && kept === lineage && errors.length === 0,
      `the sandbox's vacant title goes on week 4's main event, comes off and back, and a clean win crowns ${champ}: results, Roster, Books and the year so far say so, and a reload keeps it (${lines.trim().slice(0, 120)})`);
    await ctx.close();
  }
  {
    const { ctx, page, errors } = await fresh(browser);
    await toCards(page);
    const hasBig = !!(await page.$('#card-tab-big'));
    if (hasBig) await page.click('#card-tab-big');
    const toggle = await page.$('input[id$="-title"]');
    check(!toggle && !(await page.$('.title-badge')) && errors.length === 0, `Road to December has no championship: no Title toggle or badge${hasBig ? ' on its big card' : ''}`);
    await ctx.close();
  }

  // 56. D137: potential and progress. The draft shows each veteran's potential and progress and sorts by it; the Roster
  // has Potential and Progress columns; a wrestler's file gives both with his pace; Hard shows progress in words.
  {
    const { ctx, page, errors } = await fresh(browser);
    await page.click('#new-game');
    await page.click('#scenario-sandbox-year');
    await page.click('#start-scenario');
    await page.waitForSelector('#draft-start', { timeout: 60000 });
    const draftPots = await page.$$eval('[id^="draft-pot-"]', (els) => els.map((e) => e.textContent));
    await page.click('#draft-sort-pot');
    const sorted = await page.$$eval('[id^="draft-pot-"]', (els) => els.map((e) => e.querySelector('b').textContent));
    await page.click('#draft-start');
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    await page.click('#intro-close');
    const roster = await viewText(page, 'roster');
    const name = await page.$eval('#view-roster button.name', (b) => b.textContent);
    await page.click('#view-roster button.name');
    const file = await page.textContent('#file-potential');
    check(draftPots.length === 28 && draftPots.every((t) => /^[A-F][+-]?( to [A-F][+-]?)? · (\d+(–\d+)?|near his peak|past his peak)$/.test(t)) && sorted.length === 28
      && /Potential/.test(roster) && /Progress/.test(roster) && /^Potential [A-F][+-]?( to [A-F][+-]?)? · (progress \d+(–\d+)?|near his peak|past his peak) · (should improve quickly|should improve steadily|little development ahead)$/.test(file.trim()) && errors.length === 0,
      `the draft, the Roster and ${name}'s file show potential and progress (${draftPots[0]}; ${file.trim()})`);
    await ctx.close();
  }
  {
    const { ctx, page, errors } = await fresh(browser);
    await page.click('#new-game');
    await page.click('#scenario-sandbox-year');
    await page.click('#difficulty-hard');
    await page.click('#start-scenario');
    await page.waitForSelector('#draft-start', { timeout: 60000 });
    const draftPots = await page.$$eval('[id^="draft-pot-"]', (els) => els.map((e) => e.textContent));
    check(draftPots.every((t) => /^[A-F][+-]? · (raw|developing|nearly there|at his peak|near his peak|past his peak)$/.test(t)) && errors.length === 0, `Hard shows the potential's letter and progress in words (${draftPots.slice(0, 3).join('; ')})`);
    await ctx.close();
  }

  // 57. Codex R11: releasing the champion at the Office leaves Saturday's belt vacant on Cards: no stale "defends", the
  // Title ticks open for eligible bouts, an edit keeps the mark, and a DQ on the title bout says it leaves the title
  // vacant. The save counts what the office has seen by wrestler ID.
  {
    const { ctx, page, errors } = await fresh(browser);
    await page.click('#new-game');
    await page.click('#scenario-sandbox-year');
    await page.click('#start-scenario');
    await page.waitForSelector('#draft-start', { timeout: 60000 });
    await page.click('#draft-start');
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    await page.click('#intro-close');
    await page.click('#play-ahead summary');
    await page.click('#play-go');
    await page.waitForSelector('#recap');
    await page.click('#confirm-owner');
    await runCards(page);
    await page.waitForSelector('#week-review', { timeout: 120000 });
    const seen = (await saved(page)).seen ?? {};
    if (!(await page.$('#play-ahead[open]'))) await page.click('#play-ahead summary');
    await page.selectOption('#play-target', await page.$$eval('#play-target option', (os) => os.find((o) => o.textContent.startsWith('Week 8')).value));
    await page.click('#play-go');
    await page.waitForSelector('#recap');
    await page.click('#tab-roster');
    const champ = (await page.$eval('[id^="champion-"]', (b) => b.id)).replace('champion-', '');
    const champName = await page.$eval(`[id="champion-${champ}"]`, (b) => b.closest('tr').querySelector('button.name').textContent);
    await page.click(`#release-${champ}`);
    await toWeek(page);
    await page.click('#confirm-owner');
    await page.waitForSelector('#card-tab-big', { timeout: 60000 });
    await page.click('#card-tab-big');
    await page.waitForSelector('#big-card .bout.main');
    const bigText = await page.textContent('#big-card');
    const enabled = await page.$$eval('#big-card input[id$="-title"]', (xs) => xs.filter((x) => !x.disabled).length);
    const titled = await page.$('#big-card input[id$="-title"]:checked');
    let bout = await titled.evaluate((x) => x.closest('.bout').querySelector('select[id$="-finish"]').id);
    // A steel cage or no-DQ main event (D207) can't end in a DQ: the owner puts the title on another eligible bout that can.
    if (await page.$(`#${bout} option[value="dq"][disabled]`)) {
      const other = await page.$$eval('#big-card input[id$="-title"]:not(:disabled):not(:checked)', (xs) => xs.map((x) => ({ t: x.id, f: x.closest('.bout').querySelector('select[id$="-finish"]')?.id }))
        .filter((o) => o.f && document.querySelector(`#${o.f} option[value="dq"]:not([disabled])`)));
      await page.check(`#${other[0].t}`);
      bout = other[0].f;
    }
    await page.selectOption(`#${bout}`, 'dq');
    const stillTitled = !!(await page.$('#big-card input[id$="-title"]:checked'));
    const dqNote = await page.textContent('#big-card [id$="-title-dq"]');
    check(Object.keys(seen).length >= 8 && Object.keys(seen).every((k) => /^C\d+$/.test(k)) && !bigText.includes(`${champName} defends`) && /For the vacant Heavyweight Championship/.test(bigText)
      && enabled > 1 && stillTitled && /A DQ leaves the title vacant/.test(dqNote) && errors.length === 0,
      `released champion ${champName} leaves Saturday's belt vacant on Cards: ${enabled} Title ticks open, an edit keeps the mark, and a DQ says it leaves the title vacant`);
    await ctx.close();
  }

  // 58. D140: the week's results screen. A week run by hand opens on the morning paper: the banner (a new champion
  // here), the week in a paragraph, the title news, each night's main event, the money, the review and the night-by-
  // night report, with Continue to the next week. A reload keeps it until Continue. The desk then shows last week in one
  // line, with the way back to its results. Play ahead skips the screen.
  {
    const { ctx, page, errors } = await fresh(browser);
    await page.click('#new-game');
    await page.click('#scenario-sandbox-year');
    await page.click('#start-scenario');
    await page.waitForSelector('#draft-start', { timeout: 60000 });
    await page.click('#draft-start');
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    await page.click('#intro-close');
    await page.click('#play-ahead summary');
    await page.click('#play-go');
    await page.waitForSelector('#recap');
    const skipped = !(await page.$('#results-screen'));
    await page.click('#confirm-owner');
    await runCards(page);
    await page.waitForSelector('#results-screen', { timeout: 120000 });
    // A big show run by hand opens its Show File over the paper first (I225); closing it lands on its link in the paper.
    await page.evaluate(() => document.getElementById('sf-continue')?.click());
    await page.waitForFunction(() => !document.getElementById('file-dialog'));
    const banner = await page.textContent('#results-title');
    const focused = await page.evaluate(() => document.activeElement && document.activeElement.id);
    const screen = (await page.textContent('#results-screen')).replace(/\s+/g, ' ');
    const nights = await page.$$eval('#fp-nights li', (ls) => ls.length);
    const foot = (await page.textContent('#results-screen .ab-next')).trim();
    await page.reload();
    await continueRun(page);
    await page.waitForSelector('#results-screen', { timeout: 60000 });
    const kept = await page.textContent('#results-title');
    // Resuming on an unread paper lands on its banner (Codex R12).
    const refocused = await page.evaluate(() => document.activeElement && document.activeElement.id);
    // The money sits with the headline (Codex R12), before the title news and the nights; the way on is the action bar's
    // primary, in view from the start (D146).
    const order = await page.$eval('#front-page', (fp) => ['results-money', 'title-lines', 'fp-nights'].map((id) => [...fp.querySelectorAll('[id]')].findIndex((e) => e.id === id)));
    const onward = await page.$eval('#results-continue', (b) => { const r = b.getBoundingClientRect(); return !!b.closest('header.topbar') && b.matches('[data-week-button]') && b.classList.contains('primary') && r.top >= 0 && r.bottom <= window.innerHeight; });
    await page.click('#results-continue');
    await page.waitForSelector('#last-week-line');
    const line = await page.textContent('#last-week-line');
    // The next week opens on its Office, or on the call of its main event (BACKLOG 78).
    const office = !!(await page.$('#confirm-owner, #call'));
    await page.click('#see-results');
    await page.waitForSelector('#results-screen');
    const back = await page.textContent('#results-next');
    await page.click('#results-continue');
    await page.waitForSelector('#confirm-owner');
    check(skipped && /is champion$/i.test(banner.trim()) && (focused === 'results-title' || focused === 'results-bill') && refocused === 'results-title' && /won the vacant Heavyweight Championship/.test(screen) && nights >= 2 && nights <= 5
      && order.every((x, k) => x >= 0 && (k === 0 || x > order[k - 1])) && onward && /Continue to Week \d+ · \w+\. \d+/.test(screen) && foot === 'Open a night for its card.' && /night by night/i.test(screen) && /this week · cash \$/.test(screen)
      && kept === banner && /is champion.*See the results.*[\d,]+ paid · [+−]\$[\d,]+ net/.test(line) && office && /Back to this week/.test(back) && errors.length === 0,
      `a week run by hand opens on the morning paper ("${banner.trim()}"), money by the headline, Continue in the bar, and the loop in ${nights} lines; the foot says "${foot}"; a reload keeps it and its focus; the desk keeps one line back to it; Play ahead skips it`);
    await ctx.close();
  }
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = shimResults(await ctx.newPage());
    await page.goto(PAGE);
    await page.evaluate(() => { localStorage.setItem('payoff-guide-done', '1'); localStorage.setItem('payoff-seen-blowoff', '1'); localStorage.setItem('payoff-seen-range', '1'); });
    await page.reload();
    await toCards(page);
    await runCards(page);
    await page.waitForSelector('#results-screen', { timeout: 120000 });
    const wide = await page.evaluate(() => document.documentElement.scrollWidth);
    const box = await page.$eval('#results-title', (el) => { const r = el.getBoundingClientRect(); return { top: r.top, bottom: r.bottom, h: window.innerHeight }; });
    check(wide <= 390 && box.top >= -1 && box.bottom <= box.h, `on a phone the results screen fits the width and opens on its banner (${wide}, ${JSON.stringify(box)})`);
    await ctx.close();
  }

  // 59. Codex R12, the paper's way on, read without the results shim: Road to December's last week, run by hand, shows
  // its paper before the verdict ("See the season's verdict"); the sandbox's week 52 paper leads to the year's review
  // ("Review year 1"); a Ticket price link on a paper continues to the Office and lands on the price.
  {
    const { ctx, page, errors } = await fresh(browser);
    await newRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    await playAheadTo(page, 'Week 51', '#recap');
    await page.click('#delegate-run');
    await page.waitForSelector('#results-screen', { timeout: 120000 });
    const label = await page.textContent('#results-next');
    const noVerdictYet = (await page.$$('.verdict')).length === 0; // $$ reads without the results shim
    await page.click('#results-continue');
    await page.waitForSelector('.verdict', { timeout: 60000 });
    check(/See the season's verdict/.test(label) && noVerdictYet && errors.length === 0, `Road to December's last week shows its paper before the verdict, its button saying so (${label.trim()})`);
    await ctx.close();
  }
  {
    const { ctx, page, errors } = await fresh(browser);
    await page.click('#new-game');
    await page.click('#scenario-sandbox-year');
    await page.click('#start-scenario');
    await page.waitForSelector('#draft-start', { timeout: 60000 });
    await page.click('#draft-start');
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    await page.click('#intro-close');
    await playAheadTo(page, 'Week 52 ', '#recap');
    await page.click('#confirm-owner');
    await runCards(page);
    await page.waitForSelector('#results-screen', { timeout: 120000 });
    const label = await page.textContent('#results-next');
    await page.click('#results-continue');
    await page.waitForSelector('#year-review', { timeout: 60000 });
    check(/Review 1952/.test(label) && errors.length === 0, `the sandbox's week 52 paper leads to the year's review, and says so (${label.trim()})`);
    await ctx.close();
  }
  {
    const { ctx, page, errors } = await fresh(browser);
    await toCards(page);
    await runCards(page);
    await page.waitForSelector('#results-screen', { timeout: 120000 });
    const link = await page.$('#results-screen button.link:text-is("Ticket price")');
    let landed = 'no price takeaway this week';
    if (link) {
      await link.click();
      await page.waitForSelector('#price');
      landed = await page.evaluate(() => document.activeElement && document.activeElement.id);
    }
    check((!link || landed === 'price') && !(await page.$('#results-screen')) === !!link && errors.length === 0, `a paper's Ticket price link continues to the Office and lands on the price (${landed})`);
    await ctx.close();
  }

  // 60. Codex R13. An upgrade keeps the week's confirmed decisions; a finished run whose final paper is unread is still
  // offered on the title ("Read the final paper"), and the paper has no Ticket price link (nothing follows it); a
  // Saturday crowning's clipping is in that week's paper and Inbox, once.
  {
    const { ctx, page, errors } = await fresh(browser);
    await toCards(page);
    await runCards(page);
    await page.waitForSelector('#results-screen', { timeout: 120000 });
    await page.click('#results-continue');
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    await page.click('#confirm-owner');
    await page.waitForSelector('#run-booker, #approve-run', { timeout: 60000 });
    await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('payoff-road-to-december')); s.engine = '0.16.0'; s.world.identity.constantsHash = 'older'; localStorage.setItem('payoff-road-to-december', JSON.stringify(s)); });
    await page.reload();
    await continueRun(page);
    await page.waitForSelector('#run-booker, #approve-run, #confirm-owner', { timeout: 60000 });
    const atCards = !(await page.$('#confirm-owner'));
    const app = await page.textContent('#app');
    check(atCards && /rebuilt on this version/.test(app) && /This week's decisions came with it/.test(app) && errors.length === 0,
      `an upgrade keeps the Office's confirmed decisions for the week and says so (${atCards ? 'on the cards' : 'back at the Office'})`);
    await ctx.close();
  }
  {
    const { ctx, page, errors } = await fresh(browser);
    await newRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    await playAheadTo(page, 'Week 51', '#recap');
    await page.click('#delegate-run');
    await page.waitForSelector('#results-screen', { timeout: 120000 });
    // a thin house on the final paper, so the price takeaway shows: it mustn't offer the Office's price
    await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('payoff-road-to-december')); const n = s.reports.at(-1).nights.find((x) => x.kind === 'loop' && x.capacity > 0); n.attendance = 1; localStorage.setItem('payoff-road-to-december', JSON.stringify(s)); });
    await page.reload();
    await page.waitForSelector('#continue', { timeout: 30000 });
    const label = await page.textContent('#continue'), detail = await page.textContent('#continue-detail');
    await page.click('#continue');
    await page.waitForSelector('#results-screen', { timeout: 60000 });
    // The hint names the thin town's house (the text pilot): "Try this week: Lone Pine: 1 of 600, …".
    const takeaway = /Try this week: [^:·]+?:? [\d,]+ of [\d,]+/.test(await page.textContent('#lead-take').catch(() => ''));
    const links = (await page.$$('#results-screen button.link:text-is("Ticket price")')).length;
    const onward = await page.textContent('#results-next');
    await page.click('#results-continue');
    await page.waitForSelector('.verdict', { timeout: 60000 });
    check(/Read the final paper/.test(label) && /Final paper unread/.test(detail) && /See the season's verdict/.test(onward) && takeaway && links === 0 && errors.length === 0,
      `a finished run with its final paper unread is offered on the title and opens on it, with no Ticket price link (${label.trim()}; ${detail.trim().slice(0, 80)}; takeaway ${takeaway})`);
    await ctx.close();
  }
  {
    const { ctx, page, errors } = await fresh(browser);
    await page.click('#new-game');
    await page.click('#scenario-sandbox-year');
    await page.click('#start-scenario');
    await page.waitForSelector('#draft-start', { timeout: 60000 });
    await page.click('#draft-start');
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    await page.click('#intro-close');
    await page.click('#play-ahead summary');
    await page.click('#play-go');
    await page.waitForSelector('#recap');
    await page.click('#confirm-owner');
    await page.waitForSelector('#card-tab-big', { timeout: 60000 });
    await page.click('#card-tab-big');
    await page.waitForSelector('#big-card .bout.main');
    await page.selectOption('#big-card .bout.main select[id$="-finish"]', 'clean');
    await runCards(page);
    await page.waitForSelector('#results-screen', { timeout: 120000 });
    const front = await page.textContent('#front-page');
    await page.click('#results-continue');
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    await page.click('#tab-inbox');
    // Once in the pile (a row), on the town paper's clipping (Parking lot 73): its paper's name, headline and civil date.
    const inbox = await page.evaluate(() => {
      const rows = [...document.querySelectorAll('#inbox-rows button.mail-row')].filter((b) => /NEW HEAVYWEIGHT CHAMPIONSHIP HOLDER/i.test(b.textContent));
      const a = rows[0] && document.getElementById(rows[0].getAttribute('aria-controls'));
      return { times: rows.length, kind: a ? a.className : '', name: a?.querySelector('.paper-name')?.textContent ?? '', head: a?.querySelector('.headline')?.textContent ?? '', date: a?.querySelector('.paper-date')?.textContent ?? '' };
    });
    const times = inbox.times;
    check(/NEW HEAVYWEIGHT CHAMPIONSHIP HOLDER/.test(front) && times === 1 && /\bpaper-clipping\b/.test(inbox.kind) && inbox.name.length > 0 && /NEW HEAVYWEIGHT CHAMPIONSHIP HOLDER/i.test(inbox.head)
      && /^(January|February|March|April|May|June|July|August|September|October|November|December) \d{1,2}, 19\d\d$/.test(inbox.date) && errors.length === 0,
      `a Saturday crowning's clipping is in that week's paper and in the Inbox the next morning, once, on the town paper's clipping (${JSON.stringify(inbox)})`);
    await ctx.close();
  }

  // 61. Codex R14. An upgrade keeps the owner's own bouts on an approved card (the result still says "Your loop main
  // event"), drops an answer to a refusal that never comes up, and drops a damaged card build with a notice, not the
  // save. A report made before the window change, missing a Saturday's clipping, shows it on that week's paper and in
  // the Inbox, once, and still after the next week runs.
  {
    const { ctx, page, errors } = await fresh(browser);
    await newRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    await page.click('#confirm-owner');
    await lineup(page);
    const win = await page.$eval('[id^="loop-"][id$="-winner"]', (s) => s.id);
    const other = await page.$eval('#' + win, (s) => [...s.options].map((o) => o.value).find((v) => v !== s.value));
    await page.selectOption('#' + win, other);
    await more(page); await page.click('#approve-cards');
    await page.waitForSelector('#run-week', { timeout: 60000 });
    await page.evaluate(() => {
      const s = JSON.parse(localStorage.getItem('payoff-road-to-december'));
      s.engine = '0.16.0'; s.world.identity.constantsHash = 'older';
      s.answers.refusals = { 'refusal:NOPE:NOBODY': 'pay' };
      s.build = { week: s.answersWeek, loop: { slots: null, active: 0, pick: 'feuds' } };
      localStorage.setItem('payoff-road-to-december', JSON.stringify(s));
    });
    await page.reload();
    await continueRun(page);
    await page.waitForSelector('#run-week, #confirm-owner', { timeout: 60000 });
    const ready = !!(await page.$('#run-week'));
    const app = await page.textContent('#app');
    const kept = await saved(page);
    await page.click('#run-week');
    await page.waitForSelector('#decision-lines', { timeout: 60000 });
    const lines = await page.textContent('#decision-lines');
    check(ready && /rebuilt on this version/.test(app) && !/Refusal by/.test(app) && /couldn't be restored/.test(app) && !kept.answers.refusals?.['refusal:NOPE:NOBODY'] && (kept.mine?.ids ?? []).length > 0
      && /Your loop main event: /.test(lines) && errors.length === 0,
      `an upgrade keeps the owner's edited bout as his, drops a stale refusal answer and a damaged build, and runs (${JSON.stringify({ ready, mine: kept.mine?.ids?.length ?? 0 })}; ${lines.replace(/\s+/g, ' ').trim().slice(0, 90)})`);
    await ctx.close();
  }
  {
    const { ctx, page, errors } = await fresh(browser);
    await page.click('#new-game');
    await page.click('#scenario-sandbox-year');
    await page.click('#start-scenario');
    await page.waitForSelector('#draft-start', { timeout: 60000 });
    await page.click('#draft-start');
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    await page.click('#intro-close');
    await page.click('#play-ahead summary');
    await page.click('#play-go');
    await page.waitForSelector('#recap');
    await page.click('#confirm-owner');
    await page.waitForSelector('#card-tab-big', { timeout: 60000 });
    await page.click('#card-tab-big');
    await page.waitForSelector('#big-card .bout.main');
    await page.selectOption('#big-card .bout.main select[id$="-finish"]', 'clean');
    await runCards(page);
    await page.waitForSelector('#results-screen', { timeout: 120000 });
    // as a report made before the window change: the Saturday clipping isn't in it
    const removed = await page.evaluate(() => {
      const s = JSON.parse(localStorage.getItem('payoff-road-to-december'));
      const r = s.reports.at(-1), n = r.items.length;
      r.items = r.items.filter((it) => !/NEW HEAVYWEIGHT CHAMPIONSHIP HOLDER/.test(it.headline));
      localStorage.setItem('payoff-road-to-december', JSON.stringify(s));
      return n - r.items.length;
    });
    await page.reload();
    await continueRun(page);
    await page.waitForSelector('#results-screen', { timeout: 60000 });
    const front = await page.textContent('#front-page');
    await page.click('#results-continue');
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    // A piece in the pile is counted by its row (the headline is on the row and on the paper) (Parking lot 73).
    const count = async () => { await page.click('#tab-inbox'); return page.$$eval('#inbox-rows button.mail-row', (bs) => bs.filter((b) => /NEW HEAVYWEIGHT CHAMPIONSHIP HOLDER/i.test(b.textContent)).length); };
    const first = await count();
    await toWeek(page);
    await page.click('#delegate-run');
    await page.waitForSelector('#results-screen', { timeout: 120000 });
    await page.click('#results-continue');
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    const after = await count();
    check(removed === 1 && /NEW HEAVYWEIGHT CHAMPIONSHIP HOLDER/.test(front) && first === 1 && after === 1 && errors.length === 0,
      `an older report's missing Saturday clipping is on its paper and in the Inbox once, and stays after the next week (${first} then ${after})`);
    await ctx.close();
  }

  // 62. Build 2's first cycle (D143). With the development flag, the sandbox drafts the mixed pool (recipe 3): 22 men and
  // 6 women, a notice that it's a development build, the injury cover by division, and Booker's picks of 4 women. The
  // run saves recipe 3 with the same fingerprint Node pins (cross-runtime), and an upgrade rebuilds it from recipe 3.
  // Without the flag the draft is recipe 2, unchanged.
  {
    const { ctx, page, errors } = await fresh(browser);
    await page.evaluate(() => localStorage.setItem('payoff-dev', 'mixed'));
    await page.reload();
    await page.click('#new-game');
    await page.click('#scenario-sandbox-year');
    await page.click('#customize summary');
    await page.fill('#seed', '1');
    await page.click('#start-scenario');
    await page.waitForSelector('#draft-start', { timeout: 60000 });
    const notice = !!(await page.$('#draft-mixed'));
    const cover = (await page.textContent('#draft-cover')).trim();
    const badges = (await page.$$('.badge.div-women')).length;
    const pickedWomen = await page.$$eval('tr.picked .badge.div-women', (xs) => xs.length);
    const lead = await page.textContent('.draft .lead');
    await page.click('#draft-start');
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    const s = await saved(page);
    const women = s.world.promotion.roster.filter((x) => s.world.characters[x].division === 'women').length;
    check(notice && badges === 6 && pickedWomen === 4 && /22 men and 6 women/.test(lead)
      && cover === '10 men and 4 women can form 7 legal pairs. This show uses up to 6. With one woman unavailable, you can still book one women\'s bout.'
      && s.drafted.poolVersion === 3 && s.drafted.fingerprint === 'bec892f35b097ef1' && women === 4 && s.world.divisions?.prospects?.every === 6 && errors.length === 0,
      `with the development flag the sandbox drafts 22 men and 6 women, shows the cover line, and saves recipe 3 with Node's fingerprint (${s.drafted.poolVersion} ${s.drafted.fingerprint}; ${cover.slice(0, 60)})`);
    // A mixed run played under cycle 1's rules (before 0.21.0) can't be continued or rebuilt: it restarts from the same
    // draft (D144), with the same roster, under today's rules.
    await page.evaluate(() => {
      const x = JSON.parse(localStorage.getItem('payoff-road-to-december'));
      x.engine = '0.20.1';
      localStorage.setItem('payoff-road-to-december', JSON.stringify(x));
    });
    await page.reload();
    await page.waitForSelector('#new-game');
    const cont = !!(await page.$('#continue'));
    await page.click('#load-game');
    const row = (await page.textContent('#slot-auto')).replace(/\s+/g, ' ');
    const loadable = !!(await page.$('#load-auto'));
    await page.click('#redraft-auto');
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    const r = await saved(page);
    check(!cont && !loadable && /Played under the first mixed rules/.test(row) && r.engine !== '0.20.1' && r.drafted.poolVersion === 3 && r.drafted.fingerprint === s.drafted.fingerprint
      && JSON.stringify(r.world.promotion.roster) === JSON.stringify(s.world.promotion.roster) && r.log.length === 0 && errors.length === 0,
      `a cycle 1 mixed save restarts from the same draft, the same roster, on this version (${r.engine}; ${row.slice(0, 80)})`);
    await ctx.close();
  }
  {
    const { ctx, page, errors } = await fresh(browser);
    await page.click('#new-game');
    await page.click('#scenario-sandbox-year');
    await page.click('#start-scenario');
    await page.waitForSelector('#draft-start', { timeout: 60000 });
    const mixed = !!(await page.$('#draft-mixed, #draft-cover, .badge.div-women'));
    await page.click('#draft-start');
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    const s = await saved(page);
    check(!mixed && s.drafted.poolVersion === 4 && s.world.divisions === undefined && errors.length === 0, `without the flag the sandbox drafts the men's recipe, 4 since the specialists (${s.drafted.poolVersion})`);
    await ctx.close();
  }

  // 63. Codex R15. A mixed save is development-only (D144): on the plain page it can't be continued, loaded or imported,
  // each with the reason; it stays exportable; and with the development flag it continues as before.
  {
    const { ctx, page, errors } = await fresh(browser);
    await page.evaluate(() => localStorage.setItem('payoff-dev', 'mixed'));
    await page.reload();
    await page.click('#new-game');
    await page.click('#scenario-sandbox-year');
    await page.click('#customize summary');
    await page.fill('#seed', '1');
    await page.click('#start-scenario');
    await page.waitForSelector('#draft-start', { timeout: 60000 });
    await page.click('#draft-start');
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    const text = await page.evaluate(() => localStorage.getItem('payoff-road-to-december'));
    // The plain page: no flag.
    await page.evaluate(() => localStorage.removeItem('payoff-dev'));
    await page.reload();
    await page.waitForSelector('#new-game');
    const cont = !!(await page.$('#continue'));
    const why = (await page.textContent('[role="alert"]')) ?? '';
    const discard = !!(await page.$('#discard-save'));
    await page.click('#load-game');
    const row = (await page.textContent('#slot-auto')).replace(/\s+/g, ' ');
    const loadable = !!(await page.$('#load-auto'));
    const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#export-auto')]);
    const exported = JSON.parse(require('fs').readFileSync(await dl.path(), 'utf8'));
    check(!cont && discard && /development save of the mixed divisions/.test(why) && /open the page with \?mixed/.test(why) && !loadable
      && /A development save of the mixed divisions: it plays only in the development setup/.test(row) && exported.drafted?.poolVersion === 3 && errors.length === 0,
      `on the plain page a mixed save offers no Continue or Load, says why, and still exports (${why.trim().slice(0, 90)})`);
    const file = require('path').join(require('os').tmpdir(), `payoff-mixed-${process.pid}.json`);
    require('fs').writeFileSync(file, text);
    await page.setInputFiles('#import-file', file);
    await page.waitForSelector('#load-notice');
    const notice = await page.textContent('#load-notice');
    const stored = await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('payoff-save-slot')).length);
    check(/can't be imported: it's a development save of the mixed divisions/.test(notice) && stored === 0 && errors.length === 0, `importing a mixed save on the plain page is refused with the reason (${notice.trim().slice(0, 90)})`);
    // With the flag, the same save continues.
    await page.evaluate(() => localStorage.setItem('payoff-dev', 'mixed'));
    await page.reload();
    await continueRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    check(errors.length === 0, 'with the development flag the mixed save continues');
    await ctx.close();
  }
  // 64. Build 2, cycle 2 (D144): in a mixed run every page path keeps bouts within a division. The Roster names each
  // division; the bout picker greys out the other division with the reason; the matchups table offers no cross-division
  // pair; the card the builder completes is legal; Start a feud (the feud planner's place, D209) lists only pairs within a
  // division; the week runs.
  {
    const { ctx, page, errors } = await fresh(browser);
    await page.evaluate(() => localStorage.setItem('payoff-dev', 'mixed'));
    await page.reload();
    await page.click('#new-game');
    await page.click('#scenario-sandbox-year');
    await page.click('#customize summary');
    await page.fill('#seed', '1');
    await page.click('#start-scenario');
    await page.waitForSelector('#draft-start', { timeout: 60000 });
    await page.click('#draft-start');
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    const s = await saved(page);
    const div = (id) => s.world.characters[id]?.division ?? 'men';
    const woman = s.world.promotion.roster.filter((x) => div(x) === 'women').sort()[0];
    await page.click('#tab-roster');
    const heads = await page.$$eval('#roster-board th', (xs) => xs.map((x) => x.textContent.trim()));
    const womenBadges = (await page.$$('#roster-board .badge.div-women')).length;
    check(heads.includes('Division') && womenBadges === 4, `the Roster names each wrestler's division (${womenBadges} women)`);
    await page.click('#tab-home');
    await page.click('#confirm-owner');
    await buildLoop(page);
    // The matchups table: every pairing within a division.
    const pairs = await page.$$eval('#matchups button[id^="match-"]', (els) => els.map((e) => e.id.split('-').slice(1)));
    const crossed = pairs.filter(([a, b]) => div(a) !== div(b));
    check(pairs.length > 0 && crossed.length === 0 && pairs.some(([a]) => div(a) === 'women'), `the matchups table offers only pairs within a division (${pairs.length} pairs, ${crossed.length} crossed)`);
    // The bout picker: a woman chosen, the men are greyed out and say why.
    await page.click('#pick-wrestlers');
    await page.selectOption('#bout-a', woman);
    const opts = await page.$$eval('#bout-b option', (os) => os.filter((o) => o.value).map((o) => ({ v: o.value, d: o.disabled, t: o.textContent })));
    const menOpts = opts.filter((o) => div(o.v) === 'men'), womenOpts = opts.filter((o) => div(o.v) === 'women' && o.v !== woman);
    const note = await page.textContent('#bout-division');
    check(menOpts.length > 0 && menOpts.every((o) => o.d && /men's division/.test(o.t)) && womenOpts.some((o) => !o.d) && /Bouts stay within a division/.test(note),
      `the bout picker greys out the other division with the reason (${note.trim().slice(0, 70)})`);
    await page.click('#complete-card');
    await page.waitForSelector('#loop-card .bout');
    const draft = (await saved(page)).draft.value.loop.matches;
    check(draft.every((m) => div(m.wrestlers[0]) === div(m.wrestlers[1])) && draft.some((m) => m.wrestlers.includes(woman)), 'the booker completes the card within divisions around the chosen woman');
    // Start a feud: every pair it lists, all of them shown, is within a division, the women's among them.
    await page.click('#tab-feuds');
    await page.click('#feud-start');
    await page.waitForSelector('#feud-start-table');
    for (let k = 0; k < 20 && (await page.$('#feud-start-table-more')); k++) await page.click('#feud-start-table-more');
    const starts = await page.$$eval('#feud-start-table button[id^="feud-start-pick-"]', (bs) => bs.map((b) => b.id.replace('feud-start-pick-', '').split('-')));
    const startCrossed = starts.filter(([a, b]) => div(a) !== div(b));
    check(starts.length > 0 && startCrossed.length === 0 && starts.some(([a]) => div(a) === 'women'), `Start a feud lists only pairs within a division (${starts.length} pairs, ${startCrossed.length} crossed)`);
    await page.click('#feud-start-close');
    await page.click('#tab-home');
    await runCards(page);
    await page.waitForSelector('#confirm-owner, #results-title, #paper', { timeout: 60000 });
    const after = await saved(page);
    check(after.world.week === s.world.week + 1 && errors.length === 0, `the mixed week runs (${errors.join('; ').slice(0, 120)})`);
    await ctx.close();
  }
  // 65. The visual pass (D146). The acceptance path at desktop and phone widths: every screen commits its decision in one
  // shared bar at the foot of the desk, and the way on stays in view (the frame's week button since hub T4, the bar an
  // in-page row with its own one primary); the bar says what the last click committed. The
  // builder keeps the running order (main event first) beside the bout, marks the slot being booked, and names what
  // each locked slot holds; Suggest this bout, Booker finishes card and Lock & next sit in the bar.
  for (const [tag, vp] of [['desktop', { width: 1440, height: 900 }], ['phone', { width: 390, height: 844 }]]) {
    const { ctx, page, errors } = await fresh(browser);
    await page.setViewportSize(vp);
    await newRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    /** The bar's primaries, and the week button (hub T4): its id, and whether it is inside the viewport. */
    const barState = (id = 'action-bar') => page.evaluate((bid) => {
      const bar = document.getElementById(bid);
      if (!bar) return null;
      const vis = (b) => !b.hidden && b.offsetParent !== null;
      const prim = [...bar.querySelectorAll('button.primary')].filter(vis);
      const wb = document.querySelector('[data-week-button]'), r = wb?.getBoundingClientRect();
      return { bars: document.querySelectorAll('.action-bar').length, primaries: prim.map((b) => b.id), week: wb?.id ?? null, inView: !!r && r.top >= 0 && r.bottom <= window.innerHeight + 1, commit: document.getElementById('ab-commit')?.textContent ?? '', review: bar.querySelector('#confirm-owner')?.className ?? null };
    }, id);
    const office = await barState();
    // Ticket price: the reset wakes up and the bar's line names the new price before anything is committed.
    // Reset appears only when there's something to reset (D180): absent before a change, enabled after one.
    const resetBefore = !(await page.$('#reset-owner'));
    const opts = await priceListOf(page, '#price');
    const cur = await priceOf(page, '#price');
    await pickPrice(page, '#price', opts[Math.min(opts.indexOf(cur) + 1, opts.length - 1)]);
    const priced = { reset: (await page.$('#reset-owner')) ? await page.$eval('#reset-owner', (b) => b.disabled) : true, line: await page.textContent('#owner-commit-line') };
    await page.click('#confirm-owner');
    await page.waitForSelector('#book-main');
    const cards = await barState();
    await page.click('#book-main');
    await page.waitForSelector('#loop-card.builder');
    // The running order beside the bout on a desktop; above it on a phone. The main event is the slot being booked.
    const layout = await page.evaluate(() => {
      const ro = document.querySelector('.running-order').getBoundingClientRect(), ed = document.querySelector('.bout-editor').getBoundingClientRect();
      const first = document.getElementById('slot-0');
      return { beside: ro.right <= ed.left + 1 && ro.top < ed.bottom, current: first.getAttribute('aria-current'), now: /Booking now/.test(first.textContent) };
    });
    await page.click('#loop-card button[id^="quick-book-"]');
    for (const st of ['winner', 'finish', 'minutes']) {
      if (await page.$(`#step-${st} .step-opt[aria-pressed="true"]`)) continue;
      const btn = (await page.$(`#step-${st} .step-opt:has(.booker-call)`)) ?? (await page.$(`#step-${st} .step-opt`));
      await btn.click();
    }
    const building = { ...(await barState()), suggest: await page.isVisible('#suggest-bout'), complete: await page.isVisible('#complete-card'), lock: await page.textContent('#lock-bout') };
    await page.click('#lock-bout');
    const locked = { ...(await barState()), slot: await page.$eval('#slot-0', (e) => ({ cls: e.className, text: e.textContent })), nextCurrent: await page.getAttribute('#slot-1', 'aria-current') };
    await page.click('#complete-card');
    await page.waitForSelector('#loop-card:not(.builder)');
    const complete = await barState();
    await runCards(page);
    await page.waitForSelector('#results-screen', { timeout: 60000 });
    const results = await barState('results-bar');
    // The town's name, not the summary's middle: the venue link sits there, and on some fonts the middle lands on it.
    await page.click('#results-screen details.night:not([open]) summary .with-venue > b');
    const townOpen = await page.$$eval('#results-screen details.night[open]', (els) => els.length);
    await page.click('#results-continue');
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    const next = await barState();
    const one = (s, id) => s && s.bars === 1 && s.inView && s.primaries.length === 1 && s.primaries[0] === id;
    // Review cards commits nothing (D180), so it is a secondary in the bar and the Office has no copper button (the UI polish pass).
    const officeBar = (s) => s && s.bars === 1 && s.inView && s.primaries.length === 0 && /\bsecondary\b/.test(s.review ?? '');
    // Confirming the Office opens the call of the main event (BACKLOG 78): Lock is the one primary.
    check(officeBar(office) && resetBefore && !priced.reset && /\$/.test(priced.line)
      && one(cards, 'call-lock'),
      `${tag}: the Office's Review cards sits in the bar as a secondary; a price change wakes the reset and names the price (${JSON.stringify(office)} ${priced.line.trim().slice(0, 60)})`);
    check(/^This week's office: .*tickets \$[\d.]+ → \$[\d.]+/.test(cards.commit.trim()) && layout.current === 'step' && layout.now && (tag === 'phone' || layout.beside),
      `${tag}: the cards say what the Office changes, the price as before → after; the running order sits ${tag === 'phone' ? 'above' : 'beside'} the bout with the main event marked as booking now (${cards.commit.trim().slice(0, 60)})`);
    check(one(building, 'lock-bout') && building.suggest && building.complete && /Lock & next/.test(building.lock)
      && /Locked the main event/.test(locked.commit) && /locked/.test(locked.slot.cls) && ((m) => !!m && locked.slot.text.includes(`${m[1]} vs ${m[2]}`))(locked.commit.match(/main event: (.+?) vs (.+?),/)) && locked.nextCurrent === 'step'
      && one(locked, 'complete-card'),
      `${tag}: Lock & next is the primary beside Suggest this bout and Booker finishes card; a lock names the bout in the bar and in its slot, and the next slot is marked (${locked.commit.trim().slice(0, 80)})`);
    // A finished card runs from the week button (Run the week), as the results continue from it.
    check(/bouts set/.test(complete.commit) && complete.primaries.length === 0 && complete.week === 'approve-run' && complete.inView && results && results.inView && results.primaries.length === 0 && results.week === 'results-continue' && townOpen > 0
      && /^Results filed\. Week \d+(?: · .+?)? opens on the call of (its|Saturday's) main event\.$/.test(next.commit.trim()) && one(next, 'call-lock') && errors.length === 0,
      `${tag}: a finished card, the results show one primary in the bar, the next week opens on the call with Lock its one primary, and the bar says what was just committed (${complete.commit.trim().slice(0, 50)} | ${next.commit.trim().slice(0, 50)}${errors.length ? ` | ${errors.join('; ').slice(0, 80)}` : ''})`);
    await ctx.close();
  }
  // 66. Standard sizes (D147). In each step the options of a row share one width and one height, every title starts at the
  // same height, the booker's tag adds no height to its box, nothing spills out of its box, and the running order's rows
  // are all one height; at a desktop and a phone width.
  for (const [tag, vp] of [['desktop', { width: 1440, height: 900 }], ['phone', { width: 390, height: 844 }]]) {
    const { ctx, page, errors } = await fresh(browser);
    await page.setViewportSize(vp);
    await newRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    await page.click('#confirm-owner');
    await page.click('#book-main');
    await page.waitForSelector('#loop-card.builder');
    await page.click('#loop-card button[id^="quick-book-"]');
    await page.waitForSelector('#step-minutes .step-opt');
    if (await page.isVisible('#order-toggle')) await page.click('#order-toggle');
    const m = await page.evaluate(() => {
      const r = (e) => e.getBoundingClientRect();
      const rows = (els) => { const by = new Map(); for (const e of els) { const k = Math.round(r(e).top); by.set(k, [...(by.get(k) ?? []), e]); } return [...by.values()]; };
      const steps = ['winner', 'finish', 'minutes'].map((st) => {
        const opts = [...document.querySelectorAll(`#step-${st} .step-opt`)];
        // The finishes are a table's rows (the desk review): one width and height, each column's cells right-aligned in line;
        // three of them, or four with the time-limit draw under the finishes rules (D207).
        if (st === 'finish') {
          const cols = [0, 1, 2].map((i) => new Set(opts.map((e) => Math.round(r(e.querySelectorAll('.ft-cell')[i]).right))).size);
          const spill = opts.filter((e) => [...e.querySelectorAll('*')].some((c) => { const a = r(c), b = r(e); return a.width > 1 && (a.right > b.right + 1 || a.left < b.left - 1); })).length;
          return { st, ok: opts.length >= 3 && new Set(opts.map((e) => Math.round(r(e).width))).size === 1 && new Set(opts.map((e) => Math.round(r(e).height))).size === 1 && cols.every((n) => n === 1), spill, rows: opts.length, dims: opts.map((e) => `${Math.round(r(e).width)}x${Math.round(r(e).height)}`).join(' '), cols };
        }
        const rs = rows(opts).map((row) => ({
          widths: new Set(row.map((e) => Math.round(r(e).width))).size,
          heights: new Set(row.map((e) => Math.round(r(e).height))).size,
          titles: new Set(row.map((e) => Math.round(r(e.querySelector('b')).top))).size,
          details: new Set(row.map((e) => Math.round(r(e.querySelector('.so-detail')).top))).size,
        }));
        const spill = opts.filter((e) => [...e.querySelectorAll('*')].some((c) => { const a = r(c), b = r(e); return a.width > 0 && (a.right > b.right + 1 || a.left < b.left - 1); })).length;
        return { st, ok: rs.every((x) => x.widths === 1 && x.heights === 1 && x.titles === 1 && x.details === 1), spill, rows: rs.length };
      });
      const slotHeights = new Set([...document.querySelectorAll('.running-order .slot-row')].map((e) => Math.round(r(e).height)));
      return { steps, slotHeights: [...slotHeights], width: document.documentElement.scrollWidth };
    });
    // A locked slot shows its winner, finish and length in full on its own line, at either width.
    await page.click('#suggest-bout');
    await page.click('#lock-bout');
    const shown = await page.$eval('#slot-0 .slot-detail', (e) => (e.getBoundingClientRect().height > 0 && e.scrollWidth <= e.clientWidth + 1 ? e.textContent : ''));
    check(m.steps.every((s) => s.ok && s.spill === 0) && m.slotHeights.length === 1 && m.width <= vp.width && / (wins|draw)\b.* · \d+ min/.test(shown) && errors.length === 0,
      `${tag}: each row of options shares one width and height with titles and details aligned, nothing spills, the running order's rows are one height, and a locked slot shows its details in full (${shown} | ${JSON.stringify(m)})`);
    await ctx.close();
  }
  // 67. Standard sizes in the lists and forms (D147). In the Office every control is one width and one height in one
  // column, every note starts in one column, and on a desktop every row is one height but the road price's and Saturday's,
  // whose notes show in full (I287, I297) and so are never shorter; in the Matchups table every row is one height, every cell stays inside its row,
  // and each matchup's sides line sits at the same height; at a desktop and a phone width.
  for (const [tag, vp] of [['desktop', { width: 1440, height: 900 }], ['phone', { width: 390, height: 844 }]]) {
    const { ctx, page, errors } = await fresh(browser);
    await page.setViewportSize(vp);
    await newRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    const office = await page.evaluate(() => {
      const r = (e) => e.getBoundingClientRect();
      const set = (els, f) => [...new Set(els.map((e) => Math.round(f(r(e)))))];
      // The road price's stepper is one control: − and + around the price, the group in the column. It is its own kind of
      // control (the UI polish pass, spec §3), so its height is its buttons' and it keeps its own width; Saturday's is its two
      // toggles and its stepper, one group in the column.
      const ctl = [...document.querySelectorAll('.form-row select, .form-row input[type="number"], .form-row > button, .form-row > .form-value, .form-row > .price-control, .form-row > .sat-control')].filter((e) => e.matches('.price-control, .sat-control') || !e.closest('.price-control, .sat-control'));
      // A note beside a control: the Talent row's line spans the row from the controls' column, its button in the label's (the text pilot).
      const help = [...document.querySelectorAll('.form-row > .help')].filter((e) => ctl.some((c) => c.closest('.form-row') === e.closest('.form-row')));
      // The December budget is a grid (D180): its dollar fields share one width, and the grid stays inside the page.
      const grid = document.getElementById('budget-grid');
      const dollars = grid ? set([...grid.querySelectorAll('.dollar-field')], (b) => b.width) : [];
      return { controls: ctl.length, grid: grid ? { dollars, fits: r(grid).right <= document.documentElement.clientWidth + 1 } : null, widths: set(ctl.filter((e) => !e.matches('.price-control, .sat-control')), (b) => b.width), heights: [...new Set(ctl.map((e) => Math.round(r(e.matches('.price-control, .sat-control') ? e.querySelector('button') : e).height)))], lefts: set(ctl, (b) => b.left), helpLefts: set(help, (b) => b.left),
        rows: set([...document.querySelectorAll('.form-row')].filter((e) => !e.querySelector('#price, #sat-price')), (b) => b.height),
        priceRows: [...document.querySelectorAll('.form-row')].filter((e) => e.querySelector('#price, #sat-price')).map((e) => Math.round(r(e).height)), width: document.documentElement.scrollWidth };
    });
    await page.click('#confirm-owner');
    await page.click('#book-main');
    await page.waitForSelector('#loop-card.builder');
    if (await page.$('#choose-another')) await page.click('#choose-another');
    await page.waitForSelector('#matchups tbody tr');
    const mu = await page.evaluate(() => {
      const r = (e) => e.getBoundingClientRect();
      const rows = [...document.querySelectorAll('#matchups tbody tr')];
      const outside = rows.filter((tr) => [...tr.children].some((td) => { const a = r(td), b = r(tr); return a.width > 0 && (a.right > b.right + 1 || a.left < b.left - 1 || a.bottom > b.bottom + 1); })).length;
      return { rows: rows.length, heights: [...new Set(rows.map((e) => Math.round(r(e).height)))], outside,
        sides: (() => { const t = rows.map((tr) => r(tr.querySelector('.mu-names > .note')).top - r(tr).top); return Math.max(...t) - Math.min(...t); })(), width: document.documentElement.scrollWidth };
    });
    const officeOk = office.controls >= 2 && (!office.grid || (office.grid.dollars.length === 1 && office.grid.fits)) && office.widths.length <= 1 && office.heights.length === 1 && office.lefts.length === 1 && (tag === 'phone' || (office.helpLefts.length === 1 && office.rows.length === 1 && office.priceRows.length >= 1 && office.priceRows.every((h) => h >= office.rows[0]))) && office.width <= vp.width;
    const muOk = mu.rows > 5 && mu.heights.length === 1 && mu.outside === 0 && mu.sides <= 1 && mu.width <= vp.width;
    check(officeOk && muOk && errors.length === 0,
      `${tag}: the Office's controls share one size and column with every row one height, and the Matchups rows are one height with every cell inside its row (${JSON.stringify({ office, mu })})`);
    await ctx.close();
  }
  // 68. The bar after review (Codex on D146). Rust marks only the action that commits the decision: the quick picks are
  // secondaries. Edit reopens a locked bout and the receipt says so, from a live region that outlives the render. On a
  // phone, an invalid length reached by Tab or Shift+Tab stays clear of the bar with its error readable. On a Saturday,
  // editing a length leaves Approve and run the one primary, and restoring it brings the booker's bar back.
  // The page's own primaries: the frame's week button (hub T4) stands above every page and is not one of them.
  const primariesIn = (page, sel) => page.$$eval(`${sel} button.primary`, (bs) => bs.filter((b) => !b.hidden && b.offsetParent !== null && !b.matches('[data-week-button]')).map((b) => b.id));
  for (const [tag, vp] of [['desktop', { width: 1440, height: 900 }], ['phone', { width: 390, height: 844 }]]) {
    const { ctx, page, errors } = await fresh(browser);
    await page.setViewportSize(vp);
    await newRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    await page.click('#confirm-owner');
    await page.click('#book-main');
    await page.waitForSelector('#loop-card button[id^="quick-book-"]');
    const picks = await primariesIn(page, 'body');
    await page.click('#loop-card button[id^="quick-book-"]');
    for (const st of ['winner', 'finish', 'minutes']) {
      if (await page.$(`#step-${st} .step-opt[aria-pressed="true"]`)) continue;
      await (await page.$(`#step-${st} .step-opt`)).click();
    }
    await page.click('#lock-bout');
    if (await page.isVisible('#order-toggle')) await page.click('#order-toggle');
    await page.click('#slot-0-edit');
    await page.waitForTimeout(150);
    const reopened = await page.evaluate(() => ({ commit: document.getElementById('ab-commit')?.textContent ?? '', said: document.getElementById('announcer')?.textContent ?? '', outside: !!document.getElementById('announcer') && !document.getElementById('app').contains(document.getElementById('announcer')) }));
    let keys = { ok: true };
    if (tag === 'phone') {
      await page.fill('#bout-minutes', '0');
      /** The focused field and its error against the bar's top. */
      const clear = () => page.evaluate(() => {
        const f = document.activeElement, bar = document.getElementById('action-bar').getBoundingClientRect();
        const err = document.getElementById('bout-minutes-error'), e = err.getBoundingClientRect();
        const r = f.getBoundingClientRect();
        return { id: f.id, field: r.top >= 0 && r.bottom <= bar.top + 1, error: !err.hidden && e.top >= 0 && e.bottom <= bar.top + 1, bar: Math.round(bar.height) };
      });
      // The page scrolls the field and its error clear of the bar after focus; under a loaded machine that can take
      // longer than a frame or two, so wait up to 2 s for it rather than a fixed 100 ms.
      const settled = async () => {
        for (let k = 0; k < 20; k++) { const x = await clear(); if (x.id === 'bout-minutes' && x.field && x.error) return x; await page.waitForTimeout(100); }
        return clear();
      };
      const behindBar = () => page.evaluate(() => { const f = document.getElementById('bout-minutes').getBoundingClientRect(), bar = document.getElementById('action-bar').getBoundingClientRect(); window.scrollBy(0, f.top - (bar.top + 8)); });
      await page.focus('#step-minutes .step-opt >> nth=-1');
      await behindBar();
      await page.keyboard.press('Tab');
      const tab = await settled();
      await page.keyboard.press('Tab');
      await behindBar();
      await page.keyboard.press('Shift+Tab');
      const back = await settled();
      keys = { ok: tab.id === 'bout-minutes' && tab.field && tab.error && back.id === 'bout-minutes' && back.field && back.error, tab, back };
    }
    check(picks.length <= 1 && !picks.some((id) => id.startsWith('quick-book-')) && /Reopened the main event/.test(reopened.commit) && !/Locked/.test(reopened.commit)
      && /Reopened the main event/.test(reopened.said) && reopened.outside && keys.ok && errors.length === 0,
      `${tag}: the quick picks are secondaries; Edit's receipt says the main event was reopened, in a lasting live region${tag === 'phone' ? '; an invalid length stays clear of the bar with its error by Tab and Shift+Tab' : ''} (${JSON.stringify({ picks, reopened, keys })})`);
    await ctx.close();
  }
  {
    const { ctx, page, errors } = await fresh(browser);
    await page.setViewportSize({ width: 1440, height: 900 });
    await newRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    // A Saturday opens on the call of its main event (BACKLOG 78): play ordinary weeks by taking Stan's call.
    let w = 0;
    const big = async () => /both cards/.test(await page.textContent('#call-lock'));
    if (await page.$('#intro-close')) await page.click('#intro-close');
    for (let k = 0; k < 8; k++) {
      await page.click('#confirm-owner');
      await page.waitForSelector('#call-lock', { timeout: 60000 });
      if (await big()) break;
      w++;
      await runCards(page);
      await page.waitForSelector('#results-screen', { timeout: 60000 });
      await page.click('#results-continue');
      await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    }
    const bar = () => page.evaluate(() => ({ call: !!document.getElementById('call-lock'), approve: !(document.getElementById('approve-run')?.hidden ?? true),
      // The bar's own primary, else the week button's (hub T4: Run the week left the bar for it).
      primaries: ((p) => p.length ? p : [document.querySelector('[data-week-button]')?.id ?? ''])([...document.querySelectorAll('#action-bar button.primary')].filter((b) => !b.hidden && b.offsetParent !== null).map((b) => b.id)) }));
    const before = { ...(await bar()), both: await big() };
    await takeCall(page);
    await page.click('#card-tab-big');
    const field = (await page.$$eval('[id^="big-"][id$="-minutes"]', (els) => els.map((e) => e.id)))[0];
    const was = await page.inputValue('#' + field);
    await page.fill('#' + field, String(Number(was) - 1));
    const edited = await bar();
    await page.fill('#' + field, was);
    const restored = await bar();
    // Restoring Stan's cards brings the call back (it is enabled only while the cards differ from his).
    await page.fill('#' + field, String(Number(was) - 1));
    await page.click('#reset-cards');
    await page.waitForSelector('#call-lock');
    const back = await bar();
    check(before.call && before.both && before.primaries.join() === 'call-lock'
      && !edited.call && edited.approve && edited.primaries.join() === 'approve-run'
      && restored.approve && restored.primaries.join() === 'approve-run' && back.call && back.primaries.join() === 'call-lock' && errors.length === 0,
      `a Saturday opens on the call with Lock & fill both cards the one primary; after the call an edit leaves Run week the one primary, and restoring Stan's cards brings the call back (week +${w}: ${JSON.stringify({ before, edited, restored, back })})`);
    await ctx.close();
  }
  // 69. The phone's running order (after D146): in the builder it folds to one line, how far the card has come ("Main
  // event locked · 1 of 6"), with a button that opens the whole card in place and closes it again; the summary follows
  // each lock. On a desktop the running order stays open beside the bout and the summary is hidden.
  for (const [tag, vp] of [['desktop', { width: 1440, height: 900 }], ['phone', { width: 390, height: 844 }]]) {
    const { ctx, page, errors } = await fresh(browser);
    await page.setViewportSize(vp);
    await newRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    await page.click('#confirm-owner');
    await page.click('#book-main');
    await page.waitForSelector('#loop-card.builder');
    const look = () => page.evaluate(() => {
      const t = document.getElementById('order-toggle'), vis = (e) => !!e && e.getBoundingClientRect().height > 0;
      return { toggle: vis(t), text: t.querySelector('.ot-text').textContent, expanded: t.getAttribute('aria-expanded'), slots: vis(document.getElementById('slot-0')), act: t.querySelector('.ot-act').textContent, width: document.documentElement.scrollWidth };
    });
    const start = await look();
    await page.click('#loop-card button[id^="quick-book-"]');
    for (const st of ['winner', 'finish', 'minutes']) {
      if (await page.$(`#step-${st} .step-opt[aria-pressed="true"]`)) continue;
      await (await page.$(`#step-${st} .step-opt`)).click();
    }
    await page.click('#lock-bout');
    const locked = await look();
    let opened = null, closed = null;
    if (tag === 'phone') {
      await page.click('#order-toggle');
      opened = await look();
      await page.click('#order-toggle');
      closed = await look();
    }
    const ok = tag === 'desktop'
      ? !start.toggle && start.slots && !locked.toggle && locked.slots
      : start.toggle && !start.slots && /^Nothing locked yet · 0 of \d(?: · \d+ promos?)?$/.test(start.text) && locked.toggle && !locked.slots && /^Main event locked · 1 of \d(?: · \d+ promos?)?$/.test(locked.text)
        && opened.slots && opened.expanded === 'true' && opened.act === 'Hide card' && !closed.slots && closed.expanded === 'false' && closed.act === 'Show card' && locked.width <= vp.width;
    check(ok && errors.length === 0, `${tag}: ${tag === 'phone' ? 'the running order folds to one line that follows each lock, and opens and closes in place' : 'the running order stays open beside the bout, with no summary'} (${JSON.stringify({ start, locked, opened, closed })})`);
    await ctx.close();
  }
  // 70. The builder's shortcut (D149): Ctrl+Enter presses Lock & next when it's enabled, from a choice or from inside the
  // minutes field, and does nothing while it's disabled; the button names the key for screen readers and shows it on a
  // desktop, not on a phone.
  for (const [tag, vp] of [['desktop', { width: 1440, height: 900 }], ['phone', { width: 390, height: 844 }]]) {
    const { ctx, page, errors } = await fresh(browser);
    await page.setViewportSize(vp);
    await newRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    await page.click('#confirm-owner');
    await page.click('#book-main');
    await page.waitForSelector('#loop-card.builder');
    await page.click('#loop-card button[id^="quick-book-"]');
    await page.waitForSelector('#lock-bout:not([hidden])');
    const keyed = await page.$eval('#lock-bout', (b) => ({ keys: b.getAttribute('aria-keyshortcuts'), hint: b.querySelector('.kbd-hint')?.getBoundingClientRect().width > 0 }));
    // Disabled: the winner isn't chosen yet, so the key leaves the main event unlocked.
    const before = await page.$eval('#lock-bout', (b) => b.disabled);
    await page.focus('#step-finish .step-opt');
    await page.keyboard.press('Control+Enter');
    const stillOpen = await page.$eval('#slot-0', (e) => !e.classList.contains('locked'));
    for (const st of ['winner', 'finish', 'minutes']) {
      if (await page.$(`#step-${st} .step-opt[aria-pressed="true"]`)) continue;
      await (await page.$(`#step-${st} .step-opt`)).click();
    }
    // From a focused choice: the key locks, and doesn't also press the choice.
    const finishWas = await page.$eval('#step-finish .step-opt[aria-pressed="true"] b', (b) => b.textContent.trim().toLowerCase());
    await page.focus('#step-finish .step-opt:not([aria-pressed="true"])');
    await page.keyboard.press('Control+Enter');
    await page.waitForFunction(() => document.getElementById('slot-0')?.classList.contains('locked'));
    const first = { commit: await page.textContent('#ab-commit'), finish: await page.$eval('#slot-0 .slot-detail', (e) => e.textContent.toLowerCase()) };
    // From inside the minutes field: book the semi-main, type a length, and lock without leaving the field.
    await page.click('#suggest-bout');
    await page.waitForSelector('#bout-minutes');
    await page.fill('#bout-minutes', '9');
    await page.focus('#bout-minutes');
    await page.keyboard.press(process.platform === 'darwin' ? 'Meta+Enter' : 'Control+Enter');
    await page.waitForFunction(() => document.getElementById('slot-1')?.classList.contains('locked'), null, { timeout: 5000 }).catch(() => {});
    const second = await page.$eval('#slot-1', (e) => ({ locked: e.classList.contains('locked'), text: e.textContent }));
    check(/Control\+Enter/.test(keyed.keys ?? '') && keyed.hint === (tag === 'desktop') && before && stillOpen
      && /Locked the main event/.test(first.commit) && first.finish.includes(finishWas) && second.locked && /9 min/.test(second.text) && errors.length === 0,
      `${tag}: Ctrl+Enter locks the bout from a choice or the minutes field, and does nothing while Lock is disabled; the key is named${tag === 'desktop' ? ' and shown' : ', not shown,'} on the button (${JSON.stringify({ keyed, before, stillOpen, finishWas, first: first.commit.trim().slice(0, 70), second: second.text.trim().slice(0, 70) })})`);
    await ctx.close();
  }
  // 71. Materials (D151), in both themes: the header band is the promotion's navy, a chosen option is slate with copper
  // kept for Lock & next, the running order sits on its own slate surface, and the Courier is a sheet of newsprint.
  for (const scheme of ['dark', 'light']) {
    const open = async () => {
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, colorScheme: scheme });
      const page = shimResults(await ctx.newPage());
      const errors = []; page.on('pageerror', (e) => errors.push(String(e)));
      await page.goto(PAGE);
      await page.evaluate(() => { try { localStorage.setItem('payoff-guide-done', '1'); localStorage.setItem('payoff-seen-blowoff', '1'); localStorage.setItem('payoff-seen-range', '1'); } catch { /* no storage */ } });
      await page.reload();
      await newRun(page);
      await page.waitForSelector('#confirm-owner', { timeout: 60000 });
      return { ctx, page, errors };
    };
    const bg = (page, sel) => page.$eval(sel, (e) => window.getComputedStyle(e).backgroundColor);
    const a = await open();
    // The band is painted by the top bar's border image (hub T4), its first stop the band's navy.
    const mast = await a.page.$eval('header.topbar', (e) => window.getComputedStyle(e).borderImageSource.match(/rgba?\([^)]*\)/)?.[0] ?? '');
    await a.page.click('#confirm-owner');
    await a.page.click('#book-main');
    await a.page.waitForSelector('#loop-card.builder');
    await a.page.click('#loop-card button[id^="quick-book-"]');
    await a.page.waitForSelector('#lock-bout:not([hidden])');
    for (const st of ['winner', 'finish', 'minutes']) {
      if (await a.page.$(`#step-${st} .step-opt[aria-pressed="true"]`)) continue;
      await (await a.page.$(`#step-${st} .step-opt`)).click();
    }
    const built = { chosen: await bg(a.page, '#step-finish .step-opt[aria-pressed="true"]'), lock: await bg(a.page, '#lock-bout'), order: await bg(a.page, '.running-order'),
      check: await a.page.$eval('#step-finish .step-opt[aria-pressed="true"] b', (b) => window.getComputedStyle(b, '::before').content),
      edge: await a.page.$eval('#step-finish .step-opt[aria-pressed="true"]', (e) => window.getComputedStyle(e).boxShadow !== 'none') };
    await a.ctx.close();
    const b = await open();
    await b.page.click('#confirm-owner');
    await runCards(b.page);
    await b.page.waitForSelector('#front-page', { timeout: 60000 });
    const paper = await bg(b.page, '#front-page');
    const want = scheme === 'dark'
      // One selection treatment (D180): the chosen option keeps the surface and gets an outline and a left mark.
      ? { chosen: 'rgb(28, 38, 64)', lock: 'rgb(239, 132, 120)', order: 'rgb(33, 44, 58)', mast: 'rgb(10, 15, 28)' }
      : { chosen: 'rgb(248, 241, 225)', lock: 'rgb(162, 49, 42)', order: 'rgb(228, 235, 241)', mast: 'rgb(28, 39, 66)' };
    check(mast === want.mast && built.chosen === want.chosen && built.edge && built.lock === want.lock && built.order === want.order && /✓/.test(built.check) && paper === 'rgb(231, 217, 190)'
      && a.errors.length === 0 && b.errors.length === 0,
      `${scheme}: navy header band, chosen options outlined with a check and copper only on Lock & next, a slate running order, and a newsprint Courier (${JSON.stringify({ mast, ...built, paper })})`);
    await b.ctx.close();
  }

  // 72. Harbor City on a Saturday night (D152): before the show the home arena stands beside the bill, with both faces
  // on the bill once the main event is set; after it, the arena shows the crowd against its own seats (a sellout at the
  // cheapest ticket hangs SOLD OUT), the paper photographs the featured bout with a dated caption, and reduced motion
  // gets the still.
  {
    const { ctx, page, errors } = await fresh(browser);
    await newRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    await playTo(page, 43);
    await pickPrice(page, '#price', (await priceListOf(page, '#price'))[0]);
    await page.click('#confirm-owner');
    await page.waitForSelector('#show-bill');
    const before = { scene: !!(await page.$('.show-stage .venue-pic svg.vs-before')), scale: await page.$eval('.show-stage .venue-pic svg', (v) => v.getBoundingClientRect().width / v.viewBox.baseVal.width), faces: await page.$$eval('#show-bill .sb-face svg', (s) => s.length) };
    await page.click('#delegate-run');
    await page.waitForSelector('#night-scene', { timeout: 120000 });
    const night = await page.$eval('#night-scene', (e) => ({ state: e.dataset.state, text: e.textContent, label: e.querySelector('svg').getAttribute('aria-label'), anim: e.querySelector('.venue-pic').classList.contains('pv-anim'),
      inside: !!e.querySelector('svg.arena-inside.ai-sellout .ai-sro'), shares: [...e.querySelectorAll('svg.arena-inside [data-share]')].map((x) => x.dataset.share),
      ring: window.getComputedStyle(e.querySelector('.ai-ring')).animationName, scale: e.querySelector('svg').getBoundingClientRect().width / e.querySelector('svg').viewBox.baseVal.width }));
    const photo = await page.$eval('#fp-photo figcaption', (e) => e.textContent).catch(() => '');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.waitForFunction(() => document.documentElement.dataset.motion === 'off', null, { timeout: 5000 }).catch(() => {});
    const still = await page.$eval('#night-scene .ai-ring', (e) => window.getComputedStyle(e).animationName);
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    // The reveal is recorded in the save (D167): after a reload the same night is its still.
    await page.waitForTimeout(300);
    await page.reload();
    await page.waitForSelector('#continue');
    await page.click('#continue');
    await page.waitForSelector('#night-scene', { timeout: 60000 });
    const again = await page.$eval('#night-scene .venue-pic', (e) => e.classList.contains('pv-anim'));
    check(before.scene && Number.isInteger(before.scale) && before.faces === 2 && night.state === 'sellout' && /4,000 \/ 4,000/.test(night.text) && /Sold out/.test(night.text) && /^Inside the .+ arena on the night.*4,000 of 4,000/.test(night.label)
      && night.inside && night.shares.length === 3 && night.shares.every((x) => Number(x) === 1) && night.anim && night.ring === 'ai-in' && Number.isInteger(night.scale) && still === 'none' && !again && /(Oct\.|October) 25, 1952\./.test(photo) && errors.length === 0,
      `a Harbor City Saturday: the arena before the show beside a bill with both faces, then inside it a sold-out house, every seat filled and a row standing at the rail, against the hall's seats; a dated photo; a still for reduced motion, and a still after a reload (${JSON.stringify({ before, night: { ...night, text: night.text.slice(0, 60) }, photo: photo.slice(0, 80), still, again })})`);
    await ctx.close();
  }
  // 73. New Game (D154): each scenario shows its picture once, as one scene with its title over it; the challenge is up
  // front; Start says where it goes; the difficulty is one row with the chosen level explained under it, and each level
  // carries its own description; the scene is drawn at a whole number of screen pixels per scene pixel; the text over the
  // art keeps at least 4.5:1 against every pixel behind it; the bulbs come up and the snow settles once, and a redraw
  // doesn't replay them; an opened section stays open through a redraw. On a phone, Start is in view on entry, in a bar
  // that covers neither the territory field nor its error. At a desktop and a phone width.
  /** The worst contrast between an element's text colour and any pixel behind it (the text hidden for the shot). */
  async function worstContrast(page, sel) {
    const box = await page.$eval(sel, (e) => { const r = e.getBoundingClientRect(); return { x: r.left, y: r.top + window.scrollY, width: r.width, height: r.height, color: window.getComputedStyle(e).color }; });
    const tag = await page.addStyleTag({ content: `${sel}, ${sel} * { color: transparent !important; text-shadow: none !important; }` });
    const png = await page.screenshot({ clip: box, fullPage: true });
    await tag.evaluate((t) => t.remove());
    return page.evaluate(async ({ b64, color }) => {
      const bin = window.atob(b64), bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      const img = await window.createImageBitmap(new window.Blob([bytes], { type: 'image/png' }));
      const c = new window.OffscreenCanvas(img.width, img.height), x = c.getContext('2d');
      x.drawImage(img, 0, 0);
      const d = x.getImageData(0, 0, img.width, img.height).data;
      const lin = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
      const L = (r, g, b) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
      const [tr, tg, tb] = color.match(/\d+/g).map(Number), lt = L(tr, tg, tb);
      let worst = 99;
      for (let i = 0; i < d.length; i += 4) { const lb = L(d[i], d[i + 1], d[i + 2]); worst = Math.min(worst, (Math.max(lt, lb) + 0.05) / (Math.min(lt, lb) + 0.05)); }
      return Math.round(worst * 100) / 100;
    }, { b64: png.toString('base64'), color: box.color });
  }
  for (const [tag, vp] of [['desktop', { width: 1280, height: 900 }], ['phone', { width: 390, height: 844 }]]) {
    const { ctx, page, errors } = await fresh(browser);
    await page.setViewportSize(vp);
    await page.click('#new-game');
    const look = async () => page.evaluate(() => {
      const r = (e) => e.getBoundingClientRect();
      const art = document.querySelector('.detail .feature-art svg'), title = document.getElementById('scenario-title'), start = document.getElementById('start-scenario');
      const sr = r(start), hit = document.elementFromPoint(sr.left + sr.width / 2, sr.top + sr.height / 2);
      return { pictures: document.querySelectorAll('.setup svg[role="img"]').length, listArt: document.querySelectorAll('.scenario-list svg').length,
        title: title.textContent, challenge: document.querySelector('.feature-copy .challenge')?.textContent, start: start.textContent,
        overlap: r(title).top < r(art).bottom && r(title).bottom > r(art).top, startInView: sr.top >= 0 && sr.bottom <= window.innerHeight && !!hit && start.contains(hit),
        pitches: [...document.querySelectorAll('.scenario-item .pitch')].map((e) => e.textContent), note: !!document.getElementById('difficulty-note'), level: document.querySelector('#difficulty input:checked')?.value,
        described: [...document.querySelectorAll('#difficulty input')].map((i) => document.getElementById(i.getAttribute('aria-describedby'))?.textContent ?? ''),
        segRows: new Set([...document.querySelectorAll('#difficulty .seg')].map((e) => Math.round(r(e).top))).size, scale: r(art).width / art.viewBox.baseVal.width, artH: r(art).height,
        snow: window.getComputedStyle(document.querySelector('.feature .pv-snow')).animationName, snowRuns: window.getComputedStyle(document.querySelector('.feature .pv-snow')).animationIterationCount,
        snowSecs: parseFloat(window.getComputedStyle(document.querySelector('.feature .pv-snow')).animationDuration), width: document.documentElement.scrollWidth };
    });
    const contrast = async () => ({ title: await worstContrast(page, '#scenario-title'), challenge: await worstContrast(page, '.feature-copy .challenge'), badge: await worstContrast(page, '#scenario-badge') });
    const road = { ...(await look()), contrast: await contrast(), bulbs: await page.$eval('.feature .pv-bulbs', (e) => window.getComputedStyle(e).animationName) };
    await page.click('.victory summary');
    await page.click('#difficulty-hard');
    const redraw = { hard: await page.$eval('#difficulty input:checked', (i) => i.value), victoryOpen: await page.$eval('.victory', (d) => d.open), snow: await page.$eval('.feature .pv-snow', (e) => window.getComputedStyle(e).animationName) };
    await page.click('#scenario-sandbox-year');
    const sandbox = { ...(await look()), contrast: await contrast(), focus: await page.evaluate(() => document.activeElement?.id), hall: !!(await page.$('.feature .hall-scene')) };
    // On a phone: the territory field and its error stay clear of the bar.
    let field = { ok: true };
    if (tag === 'phone') {
      await page.click('#customize summary');
      await page.fill('#seed', '0');
      await page.click('#start-scenario');
      field = await page.evaluate(() => {
        const bar = document.querySelector('.setup-actions').getBoundingClientRect(), seed = document.getElementById('seed').getBoundingClientRect(), err = document.getElementById('seed-error');
        return { focus: document.activeElement?.id, shown: !err.hidden, seedClear: seed.bottom <= bar.top, errorClear: err.getBoundingClientRect().bottom <= bar.top };
      });
      field.ok = field.focus === 'seed' && field.shown && field.seedClear && field.errorClear;
    }
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.waitForFunction(() => document.documentElement.dataset.motion === 'off', null, { timeout: 5000 }).catch(() => {});
    const still = await page.$eval('.feature .pv-snow', (e) => window.getComputedStyle(e).animationName);
    const ok = (x) => x.pictures === 1 && x.listArt === 0 && x.segRows === 1 && Number.isInteger(x.scale) && x.scale >= 2 && x.artH === 90 * x.scale && x.width <= vp.width && x.pitches.length === 7
      && x.startInView && x.snow === 'pv-settle' && x.snowRuns === '1' && x.snowSecs <= 5 && Object.values(x.contrast).every((c) => c >= 4.5)
      && x.described.length === 3 && x.described.every((d, k) => d.length > 20 && d.startsWith(['Easy', 'Normal', 'Hard'][k]));
    check(ok(road) && ok(sandbox) && road.title === 'Road to December' && /Fill the hall\. Deliver a 3.25★ feud payoff\. Finish ahead\./.test(road.challenge) && /Start Road to December/.test(road.start)
      && (tag === 'phone' || road.overlap) && road.bulbs === 'pv-bulbs' && !road.note && !sandbox.note && road.level === 'standard' && redraw.hard === 'hard' && redraw.victoryOpen && redraw.snow === 'none'
      && sandbox.title === 'A year from scratch' && /Go to the draft/.test(sandbox.start) && sandbox.hall && sandbox.focus === 'scenario-sandbox-year' && /December closing in/.test(road.pitches[0])
      && field.ok && still === 'none' && errors.length === 0,
      `${tag}: New Game shows one scene per scenario, title over it in readable contrast, the challenge up front, Start in view and named for where it goes, levels in one row with no visible description (described for screen readers), motion that settles once, and sections that stay open (${JSON.stringify({ road, redraw, sandbox, field, still })})`);
    await ctx.close();
  }
  // 74. Personal deals (D156, D157; salary step 2), on personal deals (the default since D175): Road to December under economy 1 holds one authored
  // renewal, in week 45. The Office shows the payroll; the renewal comes first in its week, with the deal, the ask, the
  // change to the payroll, the office's read on a counter and what happens if he goes; a counter typed into the form
  // survives a reload, the answered counter survives another, the week runs on it, and a rebuild that replays the log
  // reaches the same roster, deals and cash.
  {
    const { ctx, page, errors } = await fresh(browser);
    await page.goto(PAGE);
    await newRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    const receipt0 = await page.textContent('#payroll-receipt');
    await playTo(page, 45);
    await page.waitForSelector('#renewal', { timeout: 60000 });
    const steps = await page.textContent('.steps');
    const panel = { help: !!(await page.$('#renewal-help-open')), title: await title(page), terms: await page.textContent('#deal-terms'), change: await page.textContent('#deal-change'), read: await page.textContent('#counter-read'), letGo: await page.textContent('#renewal-let-go') };
    // His points as shown are offerable (the Year From Scratch playtest): the field's top is the ask to the hundredth, and a
    // counter there, under his guarantee, reads as an offer, not as above his ask.
    const pts0 = await page.$eval('#counter-points', (e) => e.value), shownPts = await page.$eval('#counter-points', (e) => e.max);
    await page.fill('#counter-points', shownPts);
    await page.waitForFunction((v) => (document.getElementById('renewal-counter')?.textContent ?? '').includes(`${v} points`), Number(shownPts).toFixed(2));
    const atShown = await page.evaluate(() => ({ problem: document.getElementById('counter-problem')?.textContent ?? null, read: !!document.getElementById('counter-read') }));
    await page.fill('#counter-points', pts0);
    const ask = await page.$eval('#counter-guarantee', (e) => Number(e.max));
    const offer = Math.max(15, Math.round(ask * 0.85));
    await page.fill('#counter-guarantee', String(offer));
    // Typing alone updates the offer button, with no blur (salary review P2).
    await page.waitForFunction((v) => (document.getElementById('renewal-counter')?.textContent ?? '').includes(`$${v.toLocaleString('en-US')} a week`), offer);
    await page.reload();
    await continueRun(page);
    await page.waitForSelector('#renewal', { timeout: 60000 });
    const kept = await page.$eval('#counter-guarantee', (e) => Number(e.value));
    // One tap: with the cursor still in the field, a single click on the offer sends it (salary review P2).
    await page.fill('#counter-guarantee', String(offer));
    await page.click('#renewal-counter');
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    const stepsAfter = await page.textContent('.steps');
    await page.reload();
    await continueRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    const answered = await page.evaluate(() => JSON.parse(localStorage.getItem('payoff-road-to-december')).answers.renewals ?? {});
    const [key, ans] = Object.entries(answered)[0] ?? [];
    const star = key ? key.slice('renewal:'.length).split('/')[0] : null;
    await page.click('#confirm-owner');
    await runCards(page);
    await page.waitForSelector('#confirm-owner', { timeout: 120000 });
    const after = await page.evaluate((id) => { const s = JSON.parse(localStorage.getItem('payoff-road-to-december')); const w = s.world.wrestlers[id]; return { deal: w.deal, leaving: w.leaving ?? null, logged: s.log.find((e) => e.week === 45)?.answers.renewals ?? null, state: JSON.stringify({ w: s.world.wrestlers, r: s.world.promotion.roster, cash: s.world.promotion.cash }) }; }, star);
    const outcome = after.leaving === 'not_renewed' ? 'refused' : after.deal && after.deal.key === `${star}/${Number(key.split('/')[1]) + 1}` && after.deal.guarantee === offer * 100 ? 'taken' : 'wrong';
    // A rebuild replays the logged weeks, the counter with them, to the same place.
    await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('payoff-road-to-december')); s.engine = '0.16.0'; s.world.identity.constantsHash = 'older'; localStorage.setItem('payoff-road-to-december', JSON.stringify(s)); });
    await page.reload();
    await page.waitForSelector('#new-game');
    await page.click('#load-game');
    await page.click('#load-auto');
    await page.waitForSelector('#confirm-owner', { timeout: 120000 });
    const rebuilt = await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('payoff-road-to-december')); return { state: JSON.stringify({ w: s.world.wrestlers, r: s.world.promotion.roster, cash: s.world.promotion.cash }), fallbacks: s.rebuilt?.fallbacks ?? null, economy: s.world.economy ?? null }; });
    check(atShown.problem === null && atShown.read && panel.terms.includes(Number(shownPts).toFixed(2)) && /^Payroll: \$[\d,]+ in guarantees this week/.test(receipt0) && /Deals/.test(steps) && /'s deal ends$/.test(panel.title) && /ask, for 52 weeks/.test(panel.terms)
      && panel.help && /^Payroll at the ask: (\$[\d,]+ a week (less|more)|no change)/.test(panel.change) && /between \d+% and \d+% of the time/.test(panel.read) && /works this week as advertised/.test(panel.letGo)
      && kept === offer && /Deals ✓/.test(stepsAfter) && ans?.kind === 'counter' && ans.guarantee === offer * 100 && JSON.stringify(after.logged) === JSON.stringify(answered)
      && outcome !== 'wrong' && rebuilt.state === after.state && rebuilt.fallbacks === 0 && rebuilt.economy?.version === 1 && errors.length === 0,
      `personal deals: the Office's payroll, Road's renewal in week 45 with its terms, read and consequences, a counter kept through two reloads, the week run on it (${outcome}), and a rebuild to the same deals (${JSON.stringify({ receipt0, steps, panel, ask, offer, kept, stepsAfter, answered, outcome, fallbacks: rebuilt.fallbacks, same: rebuilt.state === after.state, errors })})`);
    await ctx.close();
  }
  // 75. Pay pressure (D157; salary step 3), on personal deals (the default since D175): the Roster shows each deal (guarantee, points, the week it
  // ends) with his worth read as a range on Normal; the booker's heads-up on Road's week-45 renewal is in the Inbox
  // weeks ahead of it; the Books carry the payroll for the year so far. A legacy run (?legacy) shows none of it.
  {
    const { ctx, page, errors } = await fresh(browser);
    await page.goto(PAGE);
    await newRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    await page.click('#tab-roster');
    await page.click('#talent-tab-roster');
    const head = await page.$$eval('#view-roster th', (els) => els.map((e) => e.textContent.trim()));
    const deals = await page.$$eval('#view-roster td .num', (els) => els.map((e) => e.textContent).filter((t) => / pts$/.test(t)));
    const worth = await page.$$eval('#view-roster td .note[title]', (els) => els.map((e) => e.getAttribute('title')).filter((t) => /^Worth \$[\d,]+–\$[\d,]+ a week$/.test(t)));
    // No cell runs into the next (the deal's lines and its Underpaid mark sat over Pay/wk before step 4). The pinned
    // buttons column (D208) sits over the cells scrolled under it by design, so it isn't counted.
    const overlap = await page.$$eval('#view-roster tr', (rows) => rows.filter((tr) => { const cells = [...tr.children]; return cells.some((td, i) => { const n = cells[i + 1]?.classList.contains('pin-act') ? null : cells[i + 1]; const inner = n ? [...td.querySelectorAll('*')].map((e) => e.getBoundingClientRect().right) : []; return inner.length > 0 && Math.max(...inner) > n.getBoundingClientRect().left + 1; }); }).length);
    await toWeek(page);
    await playTo(page, 43);
    const inbox = await viewText(page, 'inbox');
    // A link from a contract opens that wrestler's file, and closes back to it (D181).
    const fileLink = await page.$eval('[id^="inbox-file-"]', (b) => ({ id: b.id, text: b.textContent })).catch(() => ({ id: '', text: '' }));
    let file = { title: '', back: '' };
    if (fileLink.id) {
      await page.click('#' + fileLink.id);
      await page.waitForSelector('#file-dialog[open]');
      file.title = await page.textContent('#file-dialog');
      await page.click('#dialog-close');
      await page.waitForFunction((id) => document.activeElement?.id === id, fileLink.id, { timeout: 3000 }).catch(() => {});
      file.back = await page.evaluate(() => document.activeElement?.id ?? '');
    }
    const fileName = (/^Open (.+)'s file$/.exec(fileLink.text) ?? [])[1] ?? null;
    await page.click('#tab-books');
    await page.waitForSelector('#books-payroll');
    const books = await page.textContent('#payroll-table');
    await ctx.close();
    // The same run on ?legacy: no deal column, no payroll in the Books.
    const legacy = await fresh(browser);
    await legacy.page.goto(PAGE + '?legacy');
    await newRun(legacy.page);
    await legacy.page.waitForSelector('#confirm-owner', { timeout: 60000 });
    await legacy.page.click('#tab-roster');
    await legacy.page.click('#talent-tab-roster');
    const legacyHead = await legacy.page.$$eval('#view-roster th', (els) => els.map((e) => e.textContent.trim()));
    await legacy.page.click('#tab-books');
    const legacyBooks = !!(await legacy.page.$('#books-payroll'));
    await legacy.ctx.close();
    check(head.includes('Deal') && deals.length >= 8 && worth.length === deals.length && overlap === 0 && /contract runs out the week of \S+ \d+/.test(inbox) && /You'll have to decide that week/.test(inbox)
      && fileName !== null && file.title.includes(fileName) && file.back === fileLink.id
      && /Guarantees\$[\d,]+/.test(books) && /Payoffs\$[\d,]+/.test(books) && /Renewals/.test(books)
      && !legacyHead.includes('Deal') && !legacyBooks && errors.length === 0 && legacy.errors.length === 0,
      `pay pressure: the Roster's deals with a worth range, the booker's heads-up in the Inbox, the Books' payroll; none of it on ?legacy (${JSON.stringify({ head, deals: deals.length, worth: worth.length, heads: (inbox.match(/[^.]*contract runs out[^.]*\./g) ?? []).slice(0, 2), fileLink, file: { ...file, title: file.title.slice(0, 60) }, overlap, books, legacyHead, legacyBooks, errors, legacyErrors: legacy.errors })})`);
  }
  // 76. From the choice to the paper (D159, flow pass 1), Road on Normal: the owner's loop main event is on the paper's
  // first screen as Your calls, before the nights, with the critic and the booker named apart and Open bout landing on
  // its row; paying Calder's week-43 refusal says it usually works, not always; changing the finish puts the refusal
  // first in Your calls; the finish options carry the same labelled lines in the same places.
  {
    const { ctx, page, errors } = await fresh(browser);
    await newRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    if (await page.$('#intro-close')) await page.click('#intro-close');
    await page.click('#confirm-owner');
    await lineup(page);
    const win = await page.$eval('[id^="loop-"][id$="-winner"]', (s) => s.id);
    const other = await page.$eval('#' + win, (s) => [...s.options].map((o) => o.value).find((v) => v !== s.value));
    await page.selectOption('#' + win, other);
    await runCards(page);
    await page.waitForSelector('#fp-calls', { timeout: 60000 });
    const first = await page.evaluate(() => {
      const calls = document.getElementById('fp-calls'), nights = document.getElementById('fp-nights');
      return { text: calls.textContent, before: !!nights && !!(calls.compareDocumentPosition(nights) & 4 /* following */), lists: document.querySelectorAll('#decision-lines').length };
    });
    const opener = await page.$eval('#fp-calls .open-bout', (b) => b.id);
    await page.click('#' + opener);
    await page.waitForSelector('#bout-file');
    // Open bout opens the bout's record (D181): your call, then its nights; one compact line sets the critic against
    // the booker's one-night estimate; closing it returns to the recap with focus on Open bout.
    const estimate = await page.evaluate(() => document.querySelector('#bout-file .bout-estimate')?.textContent ?? '');
    const record = await page.evaluate(() => ({ call: !!document.querySelector('#bout-call'), nights: document.querySelectorAll('#bout-nights tr').length, focus: document.activeElement?.id }));
    await page.click('#dialog-close');
    await page.waitForFunction((id) => document.activeElement?.id === id, opener, { timeout: 5000 }).catch(() => {});
    record.back = await page.evaluate(() => document.activeElement?.id ?? '');
    record.closed = await page.evaluate(() => !document.querySelector('#file-dialog')?.open);
    const landed = record.call && record.nights >= 2 && record.focus === 'dialog-title' && record.back === opener && record.closed;
    for (let k = 0; k < 2; k++) { await page.click('#delegate-run'); await page.waitForSelector('#confirm-owner', { timeout: 60000 }); }
    await page.click('#confirm-owner');
    await page.waitForSelector('#card-tab-loop');
    await bookLoopMain(page, 'C0004', 'C0011', 'dq');
    await runCards(page);
    await page.waitForSelector('#refusal-pay', { timeout: 60000 });
    const pay = await page.textContent('#refusal-pay');
    await page.click('#refusal-change_finish');
    await page.waitForSelector('#run-week', { timeout: 60000 });
    await page.click('#run-week');
    await page.waitForSelector('#fp-calls', { timeout: 60000 });
    const refusal = await page.$$eval('#fp-calls li', (els) => els.map((e) => e.textContent));
    await ctx.close();
    // The finish step: Heat, Star Power and Crowd on every option, at the same heights.
    const b = await fresh(browser);
    await newRun(b.page);
    await b.page.waitForSelector('#confirm-owner', { timeout: 60000 });
    if (await b.page.$('#intro-close')) await b.page.click('#intro-close');
    await b.page.click('#confirm-owner');
    await b.page.click('#book-main');
    await b.page.waitForSelector('#loop-card.builder');
    await b.page.click('#loop-card button[id^="quick-book-"]');
    await b.page.waitForSelector('#step-finish .step-opt');
    // The finishes are a comparison table (the desk review): every row's cells line up under the same columns.
    const fin = await b.page.$$eval('#step-finish .step-opt', (els) => els.map((e) => ({ keys: [...e.querySelectorAll('.so-k')].map((k) => k.textContent.trim()), tops: [...e.querySelectorAll('.ft-cell')].map((k) => Math.round(k.getBoundingClientRect().right)) })));
    await b.ctx.close();
    const sameRows = fin.length >= 3 && fin.every((x) => x.keys.join('|') === 'Heat|Star Power|Crowd') && [0, 1, 2].every((i) => new Set(fin.map((x) => x.tops[i])).size === 1);
    check(/Your calls/.test(first.text) && /Your loop main event: .+ (beat|won) .+ on all \w+ nights[^.]*\. Critic [\d.]+★ average( · (Below|Above) the booker's [\d.–]+★ estimate for the \w+-night average)?/.test(first.text) && !/allowing for|critic's stars vary/.test(first.text)
      && /^Critic [\d.]+★ · booker's estimate ([\d.]+–[\d.]+★|about [\d.]+★) for one night$/.test(estimate) && first.before && first.lists === 1 && landed
      && /Usually keeps the booked finish\. He can still go off-script\./.test(pay) && /refused his loss: you changed the finish/.test(refusal[0] ?? '') && /Open bout/.test(refusal[0] ?? '')
      && sameRows && errors.length === 0 && b.errors.length === 0,
      `from the choice to the paper: Your calls on the paper's first screen with the critic and the booker named, Open bout opening the bout record and closing back, the payoff's honest wording, the refusal first, and the finish options' labelled rows (${JSON.stringify({ first, landed, record, estimate, pay, refusal, fin })})`);
  }
  // 77. Decision flow, pass 2 (D159), Road on Normal: the Office opens on one line, the most urgent thing first, and on a
  // big week it's Saturday's main event with a way into it at the Cards; the bar says Review before running and Run now;
  // a shortlisted feud (on This week from D209) has Rating outlook, Heat and Timing risk lined up, opens and comes back
  // to the same candidate; an occupancy cell opens that town's night and Back returns to the week in the Books; the
  // Roster's headers are words on a desktop with named sort buttons; an ordinary big Saturday's paper opens on the short
  // strip.
  {
    const { ctx, page, errors } = await fresh(browser);
    await newRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    if (await page.$('#intro-close')) await page.click('#intro-close');
    const lines40 = await page.$$eval('#office-priority', (els) => els.map((e) => e.dataset.kind));
    await page.click('#confirm-owner');
    await page.waitForSelector('#approve-cards');
    const bar = { review: (await page.textContent('#approve-cards')).trim(), run: (await page.textContent('#approve-run .week-label')).trim() };
    // The shortlist (on This week from D209): three aligned lines, and its first candidate opened in the Feuds tab and back.
    await page.waitForSelector('#headliner-list');
    const rows = await page.$eval('#headliner-list li', (li) => ({ keys: [...li.querySelectorAll('.hl-rows .so-k')].map((k) => k.textContent), tops: [...li.querySelectorAll('.hl-rows .so-k')].map((k) => Math.round(k.getBoundingClientRect().left)) }));
    const cand = await page.$eval('#headliner-list li', (li) => li.id);
    await page.click(`#${cand} [id^="open-feud-"]`);
    await page.waitForSelector('#shortlist-back');
    await page.click('#shortlist-back');
    const backTo = await page.evaluate(() => document.activeElement?.id);
    await toWeek(page);
    await runCards(page);
    await page.waitForSelector('#front-page', { timeout: 60000 });
    for (let k = 0; k < 2; k++) { await page.click('#delegate-run'); await page.waitForSelector('#confirm-owner', { timeout: 60000 }); }
    // Week 43, a big Saturday: the line names the main event; at the Cards its button opens Saturday's builder.
    const office43 = await page.$eval('#office-priority', (e) => ({ kind: e.dataset.kind, text: e.textContent }));
    await page.click('#confirm-owner');
    await page.waitForSelector('#priority-go');
    const cards43 = await page.$eval('#office-priority', (e) => e.textContent);
    await page.click('#priority-go');
    // ...or, on a week that opens on the call (BACKLOG 78), lands on the call's heading.
    const builder = await page.evaluate(() => document.activeElement?.id === 'call-title') || !!(await page.waitForSelector('#big-card.builder', { timeout: 3000 }).catch(() => null));
    // The Books: an occupancy cell opens its night; Back returns to that week.
    await page.click('#tab-books');
    await page.waitForSelector('#trend-occupancy rect[data-week]');
    const cell = await page.$eval('#trend-occupancy rect[data-week]', (r) => ({ week: r.dataset.week, day: r.dataset.day }));
    await page.click('#trend-occupancy rect[data-week]');
    await page.waitForSelector('#file-dialog');
    const night = await page.evaluate(() => [...document.querySelectorAll('#file-dialog details.night[open]')].map((d) => d.id));
    const close = (await page.textContent('#dialog-close')).trim();
    await page.click('#dialog-close');
    await page.waitForFunction(() => /^books-week-/.test(document.activeElement?.id ?? ''), null, { timeout: 3000 }).catch(() => {});
    const returned = await page.evaluate(() => document.activeElement?.id);
    // The Roster's headers.
    await page.click('#tab-roster');
    const heads = await page.$$eval('#view-roster .th-word', (els) => els.filter((e) => e.offsetParent).map((e) => e.textContent));
    const named = await page.$$eval('#view-roster .th-sort[aria-label]', (els) => els.map((e) => e.getAttribute('aria-label')));
    // Run week 43 as the booker has it: the paper opens on the short strip (no title change, no record, not the Classic).
    await toWeek(page);
    if (await page.$('#big-card.builder #use-proposal')) await page.click('#big-card.builder #use-proposal');
    await runCards(page);
    // pay off any refusal, and run on past a plan check, until the paper (the booker's week can raise more than one)
    for (let k = 0; k < 6 && !(await page.$('#front-page')); k++) {
      await page.waitForSelector('#refusal-pay, #plan-anyway, #run-week, #front-page', { timeout: 60000 });
      if (await page.$('#refusal-pay')) await page.click('#refusal-pay');
      else if (await page.$('#plan-anyway')) await page.click('#plan-anyway');
      else if (await page.$('#run-week')) await page.click('#run-week');
      await page.waitForTimeout(300);
    }
    await page.waitForSelector('#front-page', { timeout: 60000 });
    const scene = await page.evaluate(() => ({ size: document.getElementById('night-scene')?.dataset.size ?? null, champ: !!document.getElementById('title-lines'), h: Math.round(document.getElementById('night-scene')?.getBoundingClientRect().height ?? 0) }));
    await ctx.close();
    check(lines40.length <= 1 && bar.review === 'Review changes' && bar.run === 'Run the week ▶'
      && rows.keys.join('|') === 'Rating outlook|Heat|Timing risk' && new Set(rows.tops).size === 1 && backTo === cand
      && office43.kind === 'main-event' && /This week · /.test(office43.text) && /Saturday's main event: .+ vs .+ is on the bill\./.test(cards43) && builder
      && night.includes(`past-${cell.week}-${cell.day}`) && close === 'Back to the Books' && returned === `books-week-${cell.week}`
      && ['Ring', 'Talk', 'Look', 'Star Power'].every((w) => heads.includes(w)) && named.includes('Sort by Ring') && named.includes('Sort by Star Power')
      && (scene.size === 'strip' || (scene.size === 'tall' && scene.champ)) && errors.length === 0,
      `pass 2: one Office line (week 43: ${office43.text.trim().slice(0, 80)}), the bar's new names, the shortlist's lined-up rows and the way back, an occupancy cell to its night and back, named Roster headers, and the short strip (${JSON.stringify({ lines40, bar, rows, backTo, kind43: office43.kind, cards43: cards43.slice(0, 80), builder, cell, night, close, returned, heads, scene })})`);
  }
  // 78. A run keeps its own economy (D160, Codex): Replay and Load Game's restart start the same economy the run had,
  // whatever the page was opened with. Road on personal deals (the default, D175), finished and reopened from Load Game on a ?legacy page, stays on
  // deals; a legacy run (started on ?legacy) replayed on the default page stays legacy; and a legacy save from before
  // decisions were recorded, restarted from Load Game on the default page, starts legacy.
  {
    const toFinale = async (page) => {
      for (let k = 0; k < 40 && !(await page.$('#replay')); k++) {
        if (await page.$('#renewal-accept')) await page.click('#renewal-accept');
        else if (await page.$('#play-ahead summary')) await playAheadTo(page, '', '#replay');
        else if (await page.$('#run-week')) await page.click('#run-week');
        else if (await page.$('#accept-rest')) await page.click('#accept-rest');
        else if (await page.$('#confirm-owner')) await page.click('#confirm-owner');
        else if (await page.$('#run-booker, #approve-run, #call-lock, #back-to-call')) await runCards(page);
        else break;
        await page.waitForTimeout(200);
      }
      await page.waitForSelector('#replay', { timeout: 60000 });
    };
    const economy = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('payoff-road-to-december')).world.economy?.version ?? null);
    const replayOn = async (page, query) => {
      await page.goto(PAGE + query);
      await page.waitForSelector('#load-game');
      await page.click('#load-game');
      await page.click('#load-auto');
      await page.waitForSelector('#replay', { timeout: 60000 });
      await page.click('#replay');
      await page.waitForSelector('#confirm-owner', { timeout: 60000 });
      return { week: Number(await page.textContent('#mast-week')), economy: await economy(page) };
    };
    const { ctx, page, errors } = await fresh(browser);
    await page.goto(PAGE);
    await newRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    const payStart = await economy(page);
    await toFinale(page);
    const payReplay = await replayOn(page, '?legacy');
    await ctx.close();
    const b = await fresh(browser);
    await b.page.goto(PAGE + '?legacy');
    await newRun(b.page);
    await b.page.waitForSelector('#confirm-owner', { timeout: 60000 });
    const legacyStart = await economy(b.page);
    await toFinale(b.page);
    const legacyReplay = await replayOn(b.page, '');
    // The legacy run again, as a save from before decisions were recorded: Start again with these settings, on the default page.
    await b.page.evaluate(() => { const s = JSON.parse(localStorage.getItem('payoff-road-to-december')); s.engine = '0.15.0'; delete s.log; localStorage.setItem('payoff-road-to-december', JSON.stringify(s)); });
    await b.page.goto(PAGE);
    await b.page.waitForSelector('#new-game');
    await b.page.click('#load-game');
    await b.page.click('#restart-auto');
    await b.page.waitForSelector('#confirm-owner', { timeout: 60000 });
    const restarted = await economy(b.page);
    check(payStart === 1 && payReplay.week === 40 && payReplay.economy === 1 && legacyStart === null && legacyReplay.week === 40 && legacyReplay.economy === null
      && restarted === null && errors.length === 0 && b.errors.length === 0,
      `a run keeps its own economy: Replay of a deals run on ?legacy stays on deals, Replay of a legacy run on the default page stays legacy, and an old legacy save restarted on the default page starts legacy (${JSON.stringify({ payStart, payReplay, legacyStart, legacyReplay, restarted, errors: [...errors, ...b.errors] })})`);
    await b.ctx.close();
  }

  // 79. The Books as one ledger (I208): a cream sheet with cash on hand first and the week's net and the gate beside it,
  // then Weekly accounts, Crowds (with the fullest house) and the championship under rules (Past years only once a year
  // has closed), money and crowds in different colours, a loss in red, the title's rules folded away; the Feuds in one box,
  // the table (the planner and running feuds boxes went with D209); on a phone the cash spans the sheet and nothing runs
  // off the side.
  {
    const { ctx, page, errors } = await fresh(browser);
    await page.click('#new-game');
    await page.click('#scenario-sandbox-year');
    await page.click('#start-scenario');
    await page.waitForSelector('#draft-start', { timeout: 60000 });
    await page.click('#draft-start');
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    if (await page.$('#intro-close')) await page.click('#intro-close');
    await playAheadTo(page, 'Week 5', '#recap');
    await page.click('#tab-books');
    await page.waitForSelector('#books-summary');
    const tiles = await page.$$eval('#books-summary .ledger-figure', (els) => els.map((e) => e.querySelector('.label').textContent));
    const panels = await page.$$eval('#view-books .ledger-sec', (els) => els.map((e) => [e.id, e.querySelector('.ledger-sec-head h3').textContent.trim()]));
    const fullest = await page.textContent('#books-crowds #fig-fullest').catch(() => '');
    const sheet = await page.$eval('#view-books .ledger-sheet', (e) => window.getComputedStyle(e).backgroundColor);
    const fill = (sel) => page.$eval(sel, (e) => window.getComputedStyle(e).fill);
    const colours = { gate: await fill('#trend-gate .tc-bar'), crowd: await fill('#trend-crowd .tc-bar') };
    const rulesOpen = await page.$eval('#title-rules', (d) => d.open);
    const loss = await page.$$eval('#books-table td.down', (els) => els.map((e) => [e.textContent, window.getComputedStyle(e).color]));
    const bad = await page.evaluate(() => window.getComputedStyle(document.documentElement).getPropertyValue('--bad').trim());
    await page.click('#tab-feuds');
    const feudBoxes = await page.$$eval('#view-feuds > .book-panel', (els) => els.map((e) => e.id));
    await page.click('#tab-books');
    await page.setViewportSize({ width: 390, height: 844 });
    const phone = await page.evaluate(() => ({ wide: document.documentElement.scrollWidth, tops: [...document.querySelectorAll('#books-summary .ledger-figure')].map((e) => Math.round(e.getBoundingClientRect().top)) }));
    const ids = panels.map((x) => x[0]).filter((x) => x !== 'books-visits' && x !== 'books-tv' && x !== 'books-draws').join(), money = panels.find((x) => x[0] === 'books-money') ?? ['', ''];
    check(tiles.join('|') === 'Cash on hand|Week\'s net|1952\'s gate' && ids === 'books-money,books-crowds,books-records,books-title' && /^Fullest house last week .+, \d+%/.test(fullest)
      && /^Weekly accounts$/i.test(money[1]) && (panels[0][0] === 'books-visits' || panels[0][0] === 'books-money') && sheet === 'rgb(237, 227, 207)' && colours.gate !== colours.crowd && !rulesOpen && loss.every(([t]) => /^−\$/.test(t))
      && feudBoxes.join() === 'feuds-board-panel' && phone.wide <= 390 && phone.tops[1] === phone.tops[2] && phone.tops[1] > phone.tops[0] && errors.length === 0,
      `the Books are one ledger: cash on hand first, the week's net and the gate beside it, then Weekly accounts, Crowds (with the fullest house), the Records and the championship under rules, money and crowds apart in colour, the title's rules folded; on a phone the cash spans the sheet (${JSON.stringify({ tiles, panels, fullest, sheet, colours, rulesOpen, loss, bad, feudBoxes, phone })})`);
    await ctx.close();
  }
  // 80. Salary review P2s: under personal deals the draft's running cost is the picks' own opening guarantees, the
  // figure the Office's payroll shows in week 1 (a legacy draft keeps the retainer estimate); the Roster's Underpaid
  // mark opens its why on a tap, on a phone.
  {
    const { ctx, page, errors } = await fresh(browser);
    const draftCost = async (url) => {
      await page.goto(url);
      await page.click('#new-game');
      await page.click('#scenario-sandbox-year');
      await page.click('#start-scenario');
      await page.waitForSelector('#draft-start', { timeout: 60000 });
      return { cost: await page.textContent('#draft-cost'), note: await page.textContent('#draft-cost + .note'), n: Number(await page.textContent('#draft-count')) };
    };
    const legacy = await draftCost(PAGE + '?legacy');
    const pay = await draftCost(PAGE);
    await page.click('#draft-start');
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    if (await page.$('#intro-close')) await page.click('#intro-close');
    const receipt = await page.textContent('#payroll-receipt');
    const money = (t) => Number((/\$([\d,]+)/.exec(t) ?? [])[1]?.replace(/,/g, ''));
    await ctx.close();
    // Road to December on deals, in a fresh browser, on a phone.
    const road = await fresh(browser);
    const page2 = road.page;
    await page2.goto(PAGE);
    await newRun(page2);
    await page2.waitForSelector('#confirm-owner', { timeout: 60000 });
    await page2.setViewportSize({ width: 390, height: 844 });
    await page2.click('#tab-roster');
    await page2.click('#talent-tab-roster');
    const marks = await page2.$$('#view-roster details.short-mark');
    let opened = null;
    if (marks.length) {
      const summary = await marks[0].$('summary');
      await summary.scrollIntoViewIfNeeded();
      await summary.click();
      opened = await marks[0].evaluate((d) => ({ open: d.open, why: d.querySelector('p').textContent, shown: d.querySelector('p').getBoundingClientRect().height > 0 }));
    }
    check(/^about \$[\d,]+ a week$/.test(legacy.cost) && money(legacy.cost) === legacy.n * 75 && /retainers/.test(legacy.note)
      && /^\$[\d,]+ a week$/.test(pay.cost) && /guarantees/.test(pay.note) && money(pay.cost) !== pay.n * 75 && money(receipt) === money(pay.cost)
      && marks.length > 0 && opened?.open && opened.shown && /^Paid well under/.test(opened.why),
      `the draft's running cost is the picks' opening guarantees under deals (${pay.cost}; week 1's payroll: ${money(receipt)}), the retainer estimate without (${legacy.cost}); Underpaid opens on a tap (${marks.length} marks; ${JSON.stringify(opened)})`);
    check(errors.length + road.errors.length === 0, `no page errors (${[...errors, ...road.errors].join(' | ')})`);
    await road.ctx.close();
  }

  // 81. Raises mid-term (D163): on Road under personal deals the star opens on a stale deal, marked Underpaid,
  // with a Raise beside him (and nobody else); Raise goes in the Office's draft and the bar's line; after the week his
  // deal is new, the mark gone, and the booker's memo says so. The office proposes no raise of its own.
  {
    const { ctx, page, errors } = await fresh(browser);
    await page.goto(PAGE);
    await newRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    if (await page.$('#intro-close')) await page.click('#intro-close');
    const bar0 = await page.textContent('#owner-commit-line');
    await page.click('#tab-roster');
    await page.click('#talent-tab-roster');
    const buttons = await page.$$eval('#view-roster [id^="raise-"]:not([id^="raise-fold-"]):not([id^="raise-undo-"])', (bs) => bs.map((b) => ({ id: b.id.replace(/^raise-/, ''), title: b.title, pressed: b.getAttribute('aria-pressed') })));
    const who = buttons[0]?.id;
    if (who) await page.click(`#short-${who} summary`);
    const before = who ? await page.$eval(`#short-${who}`, (d) => ({ badge: d.querySelector('summary').textContent, why: d.querySelector('p').textContent, deal: d.parentElement.querySelector('.num').textContent,
      fold: d.querySelector('[id^="raise-fold-"]')?.textContent ?? null, cost: d.querySelector('.raise-cost')?.textContent ?? null })) : null;
    // Settled from the mark (2026-12-11): the fold's own Raise, not the row's chip.
    if (who) await page.click(`#raise-fold-${who}`);
    const pressed = who ? await page.getAttribute(`#raise-${who}`, 'aria-pressed') : null;
    await toWeek(page);
    const office = who ? await page.getAttribute(`#raise-office-${who}`, 'aria-pressed').catch(() => null) : null;
    const bar1 = await page.textContent('#owner-commit-line');
    await page.click('#confirm-owner');
    await lineup(page);
    await runCards(page);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    // The next week opens on the call (BACKLOG 78); the roster's deal buttons show with the Office open.
    if (await page.$('#office-change')) { await page.click('#office-change'); await page.waitForSelector('#confirm-owner', { timeout: 60000 }); }
    const inbox = await viewText(page, 'inbox');
    await page.click('#tab-roster');
    await page.click('#talent-tab-roster');
    const after = who ? { mark: !!(await page.$(`#short-${who}`)), button: !!(await page.$(`#raise-${who}`)), deal: await page.$eval(`#raise-${who}, #release-${who}`, (b) => b.closest('tr').querySelector('.deal-cell .num').textContent) } : null;
    const money = (t) => Number((/\$([\d,]+)/.exec(t ?? '') ?? [])[1]?.replace(/,/g, ''));
    check(buttons.length === 1 && buttons[0].pressed === 'false' && /Re-sign/.test(buttons[0].title) && /^Underpaid/.test(before?.badge ?? '') && !/at the Office to settle/.test(before?.why ?? '')
      && /^Raise to /.test(before?.fold ?? '') && /a week on the payroll, for a year/.test(before?.cost ?? '') && office === 'true'
      && !/raise/i.test(bar0) && pressed === 'true' && /^Raise /.test(bar1)
      && /has a new contract: \$[\d,]+ a week .* up from \$[\d,]+\. That settles/.test(inbox)
      && after && !after.mark && !after.button && money(after.deal) > money(before.deal),
      `Raise re-signs the stale star at his worth, from the mark's fold (buttons ${JSON.stringify(buttons)}; before ${JSON.stringify(before)}; office ${office}; bar "${bar1}"; after ${JSON.stringify(after)}; memo ${/has a new contract[^.]*\./.exec(inbox)?.[0]})`);
    check(errors.length === 0, `no page errors (${errors.join(' | ')})`);
    await ctx.close();
  }

  // 82. The speaker's promo (D164): the loop card names who's on the microphone for each promo. Under the promo rules
  // (D211) a new game shows each as a row in the running order, its speaker on his target; check 170 keeps the old
  // "On the microphone" line, with Talk grades, on a save from before them.
  {
    const { ctx, page, errors } = await fresh(browser);
    await toCards(page);
    const rows = await page.$$eval('#loop-card .promo-row .promo-words', (ps) => ps.map((p) => p.textContent));
    const promos = rows.map((t) => /^Promo (.+?) on (.+?) · .* · 3 min/.exec(t));
    check(rows.length >= 1 && promos.every((m) => m && m[1] !== m[2]) && !(await page.$('#loop-promos')),
      `the loop card's promo rows name each speaker and his target (${rows.join(' | ')})`);
    check(errors.length === 0, `no page errors (${errors.join(' | ')})`);
    await ctx.close();
  }

  // 83. Specialists (D164 step 3): a new Road run opens on the current opening (3 since step 5), its great talker named in the save and graded
  // Talk A on the Roster; a save from before it rebuilds on opening 1, with no specialist, so its decisions replay on the
  // roster they were made on.
  {
    const { ctx, page, errors } = await fresh(browser);
    await page.click('#new-game');
    await page.click('#start-scenario');
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    const sc = await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('payoff-road-to-december')); return { opening: s.scenario.opening, who: s.scenario.specialist, talk: s.world.wrestlers[s.scenario.specialist]?.grades.storytelling.value }; });
    await page.click('#confirm-owner');
    await runCards(page);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    // made before opening 2: no opening in its scenario, an older engine
    await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('payoff-road-to-december')); delete s.scenario.opening; delete s.scenario.specialist; delete s.scenario.attraction; s.engine = '0.16.0'; s.world.identity.constantsHash = 'older'; localStorage.setItem('payoff-road-to-december', JSON.stringify(s)); });
    await page.reload();
    await page.waitForSelector('#new-game');
    await page.click('#load-game');
    await page.click('#load-auto');
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    const re = await page.evaluate((who) => { const s = JSON.parse(localStorage.getItem('payoff-road-to-december')); return { opening: s.scenario.opening ?? null, specialist: s.scenario.specialist ?? null, week: s.world.week, talk: s.world.wrestlers[who]?.grades.storytelling.value }; }, sc.who);
    check(sc.opening === 3 && typeof sc.who === 'string' && sc.talk === 83 && re.opening === null && re.specialist === null && re.week === 40 && re.talk < 83 && errors.length === 0,
      `a new Road run opens with its great talker; a save from before rebuilds on opening 1, without him (${JSON.stringify({ sc, re })})`);
    await ctx.close();
  }

  // 84. The wrestler card (D161, D164 step 4): a name on the Roster opens the card, its program first (style, billing and
  // a passage from the profile catalog), then the office's file; Road's great talker carries his role; a masked man is
  // billed from Parts Unknown; the same wrestler reads the same after a reload; in Start a feud (the feud planner's place,
  // D209) a pair's names open the card, and closing it goes back to the same name with the same pair picked.
  // Retired (D209): each pick's style beside the feud planner's picks. Start a feud lists pairs, not single picks; a
  // wrestler's style is on his card (checked here) and its Styles column says how a pair's styles fit.
  {
    const { ctx, page, errors } = await fresh(browser);
    await newRun(page, 24);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    const sc = (await saved(page)).scenario;
    await page.click('#tab-roster');
    const heads = await page.$$eval('#roster-board th', (ths) => ths.map((t) => t.textContent.trim()));
    const styles = await page.$$eval('#roster-board .style-cell', (xs) => xs.map((x) => x.textContent));
    const card = async (sel) => {
      await page.click(sel);
      await page.waitForSelector('#file-dialog[open]');
      const r = await page.evaluate(() => ({ name: document.querySelector('#dialog-title').textContent, style: document.querySelector('#card-style')?.textContent ?? '', role: document.querySelector('#card-role')?.textContent ?? null,
        billing: [...document.querySelectorAll('#card-billing dd')].map((d) => d.textContent).join(' · '), program: document.querySelector('#card-program p')?.textContent ?? '', file: !!document.querySelector('#card-file'), label: document.querySelector('#file-dialog .label').textContent }));
      await page.click('#dialog-close');
      return r;
    };
    const talker = await card(`#roster-board button.name[data-wrestler="${sc.specialist}"]`);
    const masked = await page.$$eval('#roster-board button.name', (bs) => bs.find((b) => b.textContent === 'The Grim Spectre')?.dataset.wrestler ?? null);
    const spectre = masked ? await card(`#roster-board button.name[data-wrestler="${masked}"]`) : null;
    await page.reload();
    await continueRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    await page.click('#tab-roster');
    const again = await card(`#roster-board button.name[data-wrestler="${sc.specialist}"]`);
    check(heads.includes('Style') && styles.length > 8 && styles.every((x) => /^(Technical|Brawler|Power|Aerial|All-rounder)( · Giant)?$/.test(x))
      && talker.label === 'HCW · Talent File' && /^(Technical|Brawler|Power|Aerial|All-rounder) · (Giant|Heavyweight|Light Heavyweight)Talker$/.test(talker.style) && talker.role === 'Talker'
      && /^[A-Z][^·]+ · \d′\d+″ · \d{3} lb$/.test(talker.billing) && /Harbor City/.test(talker.program) && talker.file
      && spectre && /^Parts Unknown · /.test(spectre.billing) && spectre.role === null && JSON.stringify(again) === JSON.stringify(talker) && errors.length === 0,
      `the Roster's names open the wrestler card: style, billing and the program, then the office's file; the same after a reload (${JSON.stringify({ talker, spectre: spectre && spectre.billing })})`);
    // Start a feud: a pair picked, its first name opens the card, and closing it goes back to that name with the pair still picked
    await page.click('#tab-feuds');
    await page.click('#feud-start');
    await page.waitForSelector('#feud-start-table');
    const pick = await page.$eval('#feud-start-table button[id^="feud-start-pick-"]', (x) => x.id);
    const [a, b] = pick.replace('feud-start-pick-', '').split('-');
    await page.click('#' + pick);
    await page.waitForSelector('#feud-start-form');
    const nameSel = `#feud-start-table button.name[data-wrestler="${a}"]`;
    const name = await page.textContent(nameSel);
    const opened = await card(nameSel);
    await page.waitForFunction((x) => document.activeElement?.matches?.(`#feud-start-table button.name[data-wrestler="${x}"]`), a, { timeout: 5000 }).catch(() => {});
    const back = await page.evaluate((p) => ({ focus: document.activeElement?.matches?.(`#feud-start-table button.name[data-wrestler="${p[0]}"]`) ?? false,
      picked: document.querySelector(`#feud-start-pick-${p[0]}-${p[1]}`)?.getAttribute('aria-pressed') ?? null, form: !!document.querySelector('#feud-start-form') }), [a, b]);
    check(opened.name === name && /^(Technical|Brawler|Power|Aerial|All-rounder)/.test(opened.style) && back.focus && back.picked === 'true' && back.form && errors.length === 0,
      `in Start a feud a pair's name opens the wrestler card, and closing it comes back to that name with the same pair picked (${opened.name}: ${opened.style}; ${JSON.stringify(back)})`);
    await ctx.close();
  }
  // 85. Book a Feud (D160, FEUD-PLAN build step 1), on the Feuds table (D209): Start a feud lists the pairs that aren't
  // feuding, compared by the booker's forecast for their first match, best first, with their heat. A pair started at the
  // Office is held for the Cards: its Book this feud waits for them, says why, and at the Cards puts the pair on this
  // week's card and opens its bout, ready for its winner. On Hard the list has no projected stars and its heat is a grade.
  // Retired (D209): the roster picker, a picked wrestler's opponents, Ask the Booker's short list of reasons and Lay it
  // out myself went with the Book a feud panel and the planner; Start a feud's list of pairs is the one comparison.
  {
    const { ctx, page, errors } = await fresh(browser);
    await newRun(page, 24);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    await page.click('#tab-feuds');
    await page.click('#feud-start');
    await page.waitForSelector('#feud-start-table');
    // Road's touring giant (D164 step 5) is new to the booker at the takeover: no estimates yet, so no forecast, as for any new signing.
    const s0 = await saved(page), giant = s0.scenario.attraction;
    // One feud per wrestler (D209): a man in a running feud isn't offered.
    const feuding = new Set(s0.world.relationships.filter((r) => r.program).flatMap((r) => [r.a, r.b]));
    const list = await page.evaluate(() => ({
      heads: [...document.querySelectorAll('#feud-start-table thead th')].map((t) => t.textContent.replace(/[▲▼]/g, '').trim()),
      sorted: document.querySelector('#feud-start-table thead th[aria-sort="descending"]')?.textContent.replace(/[▲▼]/g, '').trim() ?? '',
      rows: [...document.querySelectorAll('#feud-start-table tbody tr')].map((r) => ({ id: r.querySelector('button[id^="feud-start-pick-"]').id.replace('feud-start-pick-', ''), heat: r.querySelectorAll('td')[1].textContent.trim(), stars: r.querySelectorAll('td')[2].textContent.trim() })),
    }));
    const pick = list.rows.find((r) => /★/.test(r.stars));
    const [a, b] = pick.id.split('-');
    await page.click(`#feud-start-pick-${a}-${b}`);
    const pair = (await page.textContent('#feud-start-form .fp-head b')).split(' vs ');
    await page.click('#feud-start-go');
    await page.waitForSelector(`#feud-toggle-${a}-${b}`);
    const held = await page.$eval(`#feud-book-${a}-${b}`, (x) => ({ off: x.disabled, why: x.title }));
    const row = (await page.$eval(`#feud-toggle-${a}-${b}`, (t) => t.closest('tr').textContent)).replace(/\s+/g, ' ');
    check(list.heads.includes('Pair') && list.heads.includes('Heat') && list.heads.includes('First match') && list.sorted === 'First match' && list.rows.length > 0 && feuding.size > 0 && list.rows.every((r) => r.id.split('-').every((x) => !feuding.has(x)))
      && list.rows.every((r) => /★/.test(r.stars) || r.id.split('-').includes(giant)) && list.rows.every((r) => /^(\d\.\d\d|—)$/.test(r.heat))
      && pair.length === 2 && /Starts this week/.test(row) && held.off && held.why === "Book it when this week's cards are open" && errors.length === 0,
      `Start a feud: the pairs that aren't feuding by the booker's forecast for a first match, with their heat; one started at the Office waits for the Cards (${JSON.stringify({ heads: list.heads, sorted: list.sorted, n: list.rows.length, feuding: feuding.size, top: list.rows.slice(0, 2), pair, held })})`);
    await toWeek(page);
    await page.click('#confirm-owner');
    await lineup(page);
    await page.waitForSelector('#approve-cards');
    await page.click('#tab-feuds');
    await page.click(`#feud-book-${a}-${b}`);
    if (await page.$('#feud-ask')) {
      const r = await page.$$eval('#feud-ask-list button[id^="feud-replace-"]', (bs) => bs.map((x) => x.id));
      await page.click('#' + r.at(-1));
      if (await page.$('#feud-replace-confirm')) await page.click('#feud-replace-confirm');
    }
    await page.waitForSelector('#bout-title', { timeout: 60000 });
    const cards = await page.evaluate(() => ({ title: document.querySelector('#bout-title').textContent, winner: document.querySelector('#step-winner')?.textContent ?? '', focus: document.activeElement?.id ?? '' }));
    check(/^(Main event|Semi-main|Opener|Third|Fourth|Fifth|Sixth)/.test(cards.title) && cards.winner.includes(pair[0]) && cards.winner.includes(pair[1]) && cards.focus === 'bout-title' && errors.length === 0,
      `at the Cards, Book this feud puts the held pair on this week's card and opens its bout, ready for its winner (${JSON.stringify(cards)})`);
    await ctx.close();
  }
  {
    const { ctx, page, errors } = await fresh(browser);
    await page.click('#new-game');
    await page.click('label[for="difficulty-hard"]');
    await page.click('#customize summary');
    await page.fill('#seed', '24');
    await page.click('#start-scenario');
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    await page.click('#tab-feuds');
    await page.click('#feud-start');
    await page.waitForSelector('#feud-start-table');
    const hard = await page.evaluate(() => ({
      heads: [...document.querySelectorAll('#feud-start-table thead th')].map((t) => t.textContent.replace(/[▲▼]/g, '').trim()),
      heat: [...document.querySelectorAll('#feud-start-table tbody tr')].map((r) => r.querySelectorAll('td')[1].textContent.trim()),
      stars: [...document.querySelectorAll('#feud-start-table tbody tr')].map((r) => r.textContent).filter((t) => /★|\d\.\d\d/.test(t)).length,
    }));
    check(!hard.heads.includes('First match') && hard.heads.includes('Heat') && hard.stars === 0 && hard.heat.length > 3 && hard.heat.every((x) => /^([A-F][+−-]?|—)$/.test(x)) && errors.length === 0,
      `Hard: Start a feud's list has no projected stars and its heat is a grade (${JSON.stringify({ heads: hard.heads, withStars: hard.stars, heat: hard.heat.slice(0, 6) })})`);
    await ctx.close();
  }
  // 86. Book a Feud, step 2 (I198), on the Feuds table (D209): Start a feud's form on a pair shows the booker's plan: the
  // storyline with his pick and his reason, and the endings, his pick (the show where he expects it hottest going in
  // before it goes stale) marked and chosen; nothing is saved until Start this feud, which writes the storyline (and its
  // End plan) for the show chosen and opens the feud's row on the weeks to its payoff.
  // Retired (D209): the preview's week strip with each week's forecast and its "You moved the payoff" line went with the
  // Book a feud panel; the started feud's row lists the weeks.
  {
    const { ctx, page, errors } = await fresh(browser);
    await newRun(page, 24);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    const before = await saved(page);
    const now = before.world.week + 1;
    await page.click('#tab-feuds');
    await page.click('#feud-start');
    await page.waitForSelector('#feud-start-table');
    // The hottest pair that isn't feuding.
    await page.click('#feud-start-table-sort-heat');
    const id = await page.$eval('#feud-start-table tbody button[id^="feud-start-pick-"]', (x) => x.id);
    const [a, b] = id.replace('feud-start-pick-', '').split('-');
    await page.click('#' + id);
    await page.waitForSelector('#feud-start-form');
    const read = () => page.evaluate(({ a, b }) => ({
      focus: document.activeElement?.id ?? '',
      routes: [...document.querySelectorAll('#feud-start-form .route-buttons button')].map((x) => ({ text: x.textContent, on: x.getAttribute('aria-pressed') })),
      why: document.querySelector('#feud-start-form .route-row .note')?.textContent ?? '',
      ends: [...document.querySelectorAll(`#feud-end-${a}-${b} option`)].map((o) => ({ wk: Number(o.value), text: o.textContent, on: o.selected })),
    }), { a, b });
    const form = await read();
    const pick = form.ends.find((o) => o.on);
    const dateOf = (t) => (t.match(/\(([A-Z][a-z]+\.? \d+)\)/) || [])[1];
    const untouched = await saved(page);
    check(form.focus === 'feud-start-go' && form.routes.length === 3 && form.routes.filter((r) => /booker's pick/.test(r.text)).length === 1 && form.routes.find((r) => r.on === 'true')?.text.includes("booker's pick")
      && pick && /booker's pick/.test(pick.text) && form.ends.filter((o) => /booker's pick/.test(o.text)).length === 1 && form.ends.every((o) => dateOf(o.text))
      && /^The booker's pick\. .+/.test(form.why) && form.why.includes(`on ${dateOf(pick.text)}`)
      && JSON.stringify(untouched.scripts ?? []) === JSON.stringify(before.scripts ?? []) && JSON.stringify(untouched.plans ?? []) === JSON.stringify(before.plans ?? []) && errors.length === 0,
      `Start a feud's form: the booker's storyline and why, his ending marked and chosen among the dated shows, and nothing saved yet (${JSON.stringify({ why: form.why.slice(0, 140), ends: form.ends.map((o) => o.text), routes: form.routes.map((r) => r.text) })})`);
    // another ending, then Start: the storyline is written for the show chosen and its row opens
    const other = form.ends.find((o) => !o.on);
    await page.selectOption(`#feud-end-${a}-${b}`, String(other.wk));
    const moved = await read();
    await page.click('#feud-start-go');
    await page.waitForSelector(`#feud-toggle-${a}-${b}`);
    await page.waitForFunction((x) => document.activeElement?.id === x, `feud-row-${a}-${b}`, { timeout: 5000 }).catch(() => {});
    const focus = await page.evaluate(() => document.activeElement?.id);
    if (!(await page.$(`#feud-fold-${a}-${b}`))) await page.click(`#feud-toggle-${a}-${b}`);
    const lines = await page.textContent(`#feud-lines-${a}-${b}`);
    const after = await saved(page);
    const sc = (after.scripts ?? []).find((x) => [...x.who].sort().join('|') === [a, b].sort().join('|'));
    check(moved.ends.find((o) => o.on)?.wk === other.wk && moved.why.includes(`on ${dateOf(other.text)}`)
      && sc && sc.end === other.wk && sc.start === now && (after.plans ?? []).some((x) => x.id === `script-${sc.id}` && x.kind === 'end' && x.until === other.wk)
      && focus === `feud-row-${a}-${b}` && /Wk \d+ payoff$/.test(lines) && errors.length === 0,
      `Start this feud writes the storyline for the show chosen, with its End plan, and opens its row on the weeks to the payoff (${JSON.stringify({ why: moved.why.slice(0, 100), end: sc?.end, other: other.wk, focus, lines })})`);
    await ctx.close();
  }
  // 87. The Special Attraction (D164 step 5): Road's touring giant. On week 40 (no big show) the booker holds him, and
  // the loop card says so with his window and dates; swapped onto a bout he carries the Special attraction badge, and the
  // card's line puts him on the poster with the house he adds. His card bills him as a Giant with his role, his hook and
  // his dates. On Hard the line has no number.
  {
    const { ctx, page, errors } = await fresh(browser);
    await newRun(page, 24);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    const s0 = await saved(page);
    const g = s0.scenario.attraction, gName = s0.world.wrestlers[g].ringName;
    await page.click('#confirm-owner');
    await lineup(page);
    await page.waitForSelector('#approve-cards');
    const idle = await page.textContent('#loop-attraction');
    const badges0 = await page.$$eval('.attraction-badge', (bs) => bs.length);
    const [opener] = await loopBouts(page);
    await page.click(`#loop-${opener}-more`);
    await page.selectOption(`#loop-${opener}-swap0`, g);
    const on = await page.textContent('#loop-attraction');
    const warned = await page.$eval('#loop-attraction', (x) => x.classList.contains('warn-line'));
    const badge = await page.$(`#loop-${opener}-attraction`);
    check(s0.scenario.opening === 3 && typeof g === 'string' && badges0 === 0
      && idle === `Special attraction ${gName} isn't on this card (weeks 40–49 · 3 of 3 dates left). The booker saves his dates for big shows.`
      && !!badge && on.startsWith(`Special attraction: ${gName}, a touring giant on a limited tour of the territory. He's on the poster: about +10% on the house where there's room. This week spends one of his dates (weeks 40–49 · 3 of 3 dates left). It isn't a big show: `) && / would save him for one\.$/.test(on) && warned && errors.length === 0,
      `the booker holds the touring giant on week 40 and the card says so; swapped in, his bout carries the badge, the card puts him on the poster and warns that the booker would save the date (${JSON.stringify({ idle, on, warned })})`);
    // his card
    await page.click('#tab-roster');
    await page.click(`#roster-board button.name[data-wrestler="${g}"]`);
    await page.waitForSelector('#file-dialog[open]');
    const card = await page.evaluate(() => ({ style: document.querySelector('#card-style').textContent, role: document.querySelector('#card-role')?.textContent ?? null, billing: [...document.querySelectorAll('#card-billing dd')].map((d) => d.textContent).join(' · '), att: document.querySelector('#card-attraction')?.textContent ?? '' }));
    check(/ · GiantSpecial attraction$/.test(card.style) && card.role === 'Special attraction' && /^[^·]+ · (6′1[01]″|7′[0-4]″) · \d{3} lb$/.test(card.billing)
      && card.att === 'A touring giant on a limited tour of the territory · weeks 40–49 · 3 of 3 dates left' && errors.length === 0,
      `his card bills him as a Giant, a special attraction, with his hook, window and dates (${JSON.stringify(card)})`);
    await ctx.close();
  }
  {
    const { ctx, page, errors } = await fresh(browser);
    await page.click('#new-game');
    await page.click('label[for="difficulty-hard"]');
    await page.click('#customize summary');
    await page.fill('#seed', '24');
    await page.click('#start-scenario');
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    const g = (await saved(page)).scenario.attraction;
    await page.click('#confirm-owner');
    await lineup(page);
    await page.waitForSelector('#approve-cards');
    const [opener] = await loopBouts(page);
    await page.click(`#loop-${opener}-more`);
    await page.selectOption(`#loop-${opener}-swap0`, g);
    const on = await page.textContent('#loop-attraction');
    check(/^Special attraction: .+ He's on the poster, so the house should come up where there's room\./.test(on) && !/%/.test(on) && errors.length === 0,
      `Hard: the attraction's line has no number (${on})`);
    await ctx.close();
  }

  // 88. The record book's facts (D162 part 1): a new run carries its run record and the opening roster's Star Power; a
  // played week adds its weeks and a checkpoint, and its bouts keep their wrestlers and its nights their towns; a reload
  // keeps the run's ID, and a new game on the same seed is a new run. An older save without them starts tracking where
  // it's opened.
  {
    const { ctx, page, errors } = await fresh(browser);
    await newRun(page, 24);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    const s0 = await saved(page);
    await playTo(page, 41);
    const s1 = await saved(page);
    await page.reload();
    await continueRun(page);
    await page.waitForSelector('#desk-title', { timeout: 60000 });
    const s2 = await saved(page);
    const roster0 = s0.world.promotion.roster.length, season0 = Object.values(s0.stars?.seasons ?? {})[0] ?? {};
    const rep = s1.reports.at(-1);
    check(/^[0-9a-f]{32}$/.test(s0.run?.id ?? '') && s0.run.origin === 'new' && s0.run.seed === 24 && s0.run.opening === 3 && s0.run.first === null
      && s0.stars?.since === s0.world.week && Object.keys(season0).length === roster0
      && s1.run.id === s0.run.id && s1.run.first === 40 && s1.run.last === 40 && Object.values(s1.stars.seasons)[0][s0.scenario.attraction]?.sp > 0
      && rep.nights.every((n) => typeof n.townId === 'string' && n.matches.every((m) => m.ids?.length === 2)) && s2.run.id === s0.run.id && errors.length === 0,
      `a run keeps its record: its ID and start, its weeks, the roster's Star Power at each checkpoint, and each bout's wrestlers and night's town (${JSON.stringify({ run: s1.run, since: s1.stars?.since })})`);
    // an older save: no run record, no Star Power book
    await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('payoff-road-to-december')); delete s.run; delete s.stars; localStorage.setItem('payoff-road-to-december', JSON.stringify(s)); });
    await page.reload();
    await continueRun(page);
    await page.waitForSelector('#desk-title', { timeout: 60000 });
    await playTo(page, 42);
    const s3 = await saved(page);
    check(s3.run?.origin === 'older_save' && s3.run.id !== s0.run.id && s3.run.first === 40 && s3.run.last === 41 && s3.stars?.since === 40 && errors.length === 0,
      `an older save starts its record where it's opened: its weeks from its reports, Star Power from that checkpoint (${JSON.stringify({ run: s3.run, since: s3.stars?.since })})`);
    await ctx.close();
  }
  {
    const { ctx, page } = await fresh(browser);
    await newRun(page, 24);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    const a = (await saved(page)).run.id;
    await page.click('#to-menu');
    await page.click('#new-game');
    await page.evaluate(() => { document.querySelector('#customize').open = true; });
    await page.fill('#seed', '24');
    await page.click('#start-scenario');
    await page.waitForSelector('#confirm-replace');
    await page.click('#confirm-replace');
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    const b = (await saved(page)).run.id;
    check(a !== b && /^[0-9a-f]{32}$/.test(b), 'a new game on the same territory is a new run');
    await ctx.close();
  }

  // 89. The talent file (I201): a name opens his file on its heading, the billing on top, the office record and a scouting
  // strip with one value per grade; a week's loop nights against one opponent fold into one Loop row that opens to each
  // night, and a big night keeps its own row; Escape goes back to the same name with the Roster's search kept; View feud
  // opens his feud's row in the Feuds table (D209); on a phone the folder fills the screen.
  {
    const { ctx, page, errors } = await fresh(browser);
    await newRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    await playTo(page, 42);
    const s = await saved(page);
    const loopIds = s.reports.flatMap((r) => r.nights.filter((n) => n.kind === 'loop').flatMap((n) => n.matches.flatMap((m) => m.ids ?? [])));
    const feuding = new Set(s.world.relationships.filter((r) => r.program).flatMap((r) => [r.a, r.b]));
    const id = loopIds.find((x) => feuding.has(x) && s.world.promotion.roster.includes(x)) ?? loopIds.find((x) => s.world.promotion.roster.includes(x));
    await page.click('#tab-roster');
    const name = await page.$eval(`#roster-board button.name[data-wrestler="${id}"]`, (b) => b.textContent);
    await page.fill('#roster-board-search', name.slice(0, 5).toLowerCase());
    await page.click(`#roster-board button.name[data-wrestler="${id}"]`);
    await page.waitForSelector('#file-dialog.talent-file[open]');
    const file = await page.evaluate(() => {
      const q = (x) => document.querySelector(x);
      const rows = [...document.querySelectorAll('#card-results .tf-row')];
      const loop = rows.find((r) => r.querySelector('details') && /Loop · \d nights/.test(r.textContent));
      return { focus: document.activeElement?.id, tab: q('#card-tab').textContent, name: q('#dialog-title').textContent,
        fields: [...document.querySelectorAll('#card-billing dt')].map((d) => d.textContent), record: [...document.querySelectorAll('#card-file dt')].map((d) => d.textContent),
        scout: [...document.querySelectorAll('#card-scouting .tf-grade')].map((g) => [g.querySelector('.tf-k').textContent, g.querySelector('.tf-v').textContent]),
        loop: loop ? { text: loop.querySelector('summary').textContent, nights: loop.querySelectorAll('.tf-nights li').length } : null,
        loopsSayBig: rows.filter((r) => /Loop ·/.test(r.textContent) && /Big show|Classic/.test(r.querySelector('.tf-when').textContent)).length };
    });
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => !document.querySelector('#file-dialog[open]'));
    await page.waitForTimeout(50);
    const back = await page.evaluate(() => ({ id: document.activeElement?.dataset?.wrestler ?? null, search: document.querySelector('#roster-board-search')?.value ?? null }));
    check(file.focus === 'dialog-title' && file.tab === 'HCW · Talent File' && file.name === name && file.fields.join('|') === 'Billed from|Height|Weight'
      && file.record.slice(0, 4).join('|') === 'Legal name|Age|Alignment|Record' && file.scout.map((x) => x[0]).slice(0, 4).join('|') === 'Ring|Talk|Look|Star Power'
      && file.scout.every(([, v]) => /^([A-F][+−-]?( to [A-F][+−-]?)?|\d+)$/.test(v)) && file.loop && file.loop.nights >= 2 && new RegExp(`${file.loop.nights} nights`).test(file.loop.text) && file.loopsSayBig === 0
      && back.id === id && back.search === name.slice(0, 5).toLowerCase() && errors.length === 0,
      `a name opens his talent file on its heading: billing, office record, a scouting strip, the loop folded into one row; Escape goes back to the same name (${JSON.stringify({ file, back })})`);
    if (feuding.has(id)) {
      await page.click(`#roster-board button.name[data-wrestler="${id}"]`);
      await page.click('#card-view-feud');
      await page.waitForSelector('#view-feuds');
      // D209: the Feuds view is the table; his feud's row opens, its toggle focused.
      const at = await page.evaluate(() => ({ id: document.activeElement?.id ?? '', open: document.activeElement?.getAttribute('aria-expanded') ?? '' }));
      const fold = at.id.startsWith('feud-toggle-') ? !!(await page.$('#' + at.id.replace('toggle', 'fold'))) : false;
      check(at.id.startsWith('feud-toggle-') && at.id.includes(id) && at.open === 'true' && fold && !(await page.$('#file-dialog[open]')), `View feud opens his feud's row in the Feuds table (${JSON.stringify({ ...at, fold })})`);
    }
    await page.setViewportSize({ width: 390, height: 844 });
    await page.click('#tab-roster');
    await page.fill('#roster-board-search', '');
    await page.click(`#roster-board button.name[data-wrestler="${id}"]`);
    await page.waitForSelector('#file-dialog[open]');
    const box = await page.$eval('#file-dialog', (d) => { const r = d.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height), document.documentElement.scrollWidth]; });
    check(box[0] === 390 && box[1] === 844 && box[2] <= 390, `on a phone the talent file fills the screen (${box})`);
    await ctx.close();
  }
  // 90. The Show File (I202): on November's big week the desk's bill opens the Show File on its heading, a proof of the
  // wall poster (WRESTLING, the civil date, the hall, the card by size, admission and the bell, CARD SUBJECT TO CHANGE)
  // and the same card as a handbill. A headliner changed late in the builder is the proof's main event and, once the
  // week runs, the advertised bill kept with the save; the paper and the Books open the file with the box office and the
  // Courier's clipping, and a substitute on the night shows as a change of bill.
  {
    const { ctx, page, errors } = await fresh(browser);
    await newRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    await playTo(page, 47);
    const mast = await page.textContent('#mast-dates');
    await page.click('#confirm-owner');
    await page.waitForSelector('#view-bill');
    const bookerMain = (await saved(page)).draft?.value?.big?.matches.at(-1)?.wrestlers ?? null;
    await page.click('#view-bill');
    await page.waitForSelector('#file-dialog.show-file[open]');
    const proof = await page.evaluate(() => {
      const q = (x) => document.querySelector(x)?.textContent ?? null;
      return { focus: document.activeElement?.id, tab: q('#card-tab'), head: q('#dialog-title'), status: q('#sf-status'), word: q('.sf-word'), when: q('.sf-when'), where: q('.sf-where'),
        main: q('#sf-main .sf-names'), foot: q('.sf-foot'), semi: !!document.querySelector('.sf-semi'), pressed: document.querySelector('#sf-poster-tab')?.getAttribute('aria-pressed') };
    });
    const sfFaces = await page.$$eval('#sf-poster .sf-face svg', (ss) => ss.map((x) => x.getAttribute('data-portrait')));
    check(sfFaces.length > 0 && sfFaces.every(Boolean), `the wall poster's faces are painted portraits (${JSON.stringify(sfFaces)})`);
    await page.click('#sf-handbill-tab');
    const hand = await page.evaluate(() => ({ items: [...document.querySelectorAll('.sf-h-card li')].map((l) => l.textContent), poster: !!document.querySelector('#sf-poster'), focus: document.activeElement?.id }));
    // Show File slice 2: the ticket, unsold and unnumbered before the night, and the folded program as it goes to press.
    await page.click('#sf-ticket-tab');
    const ticket0 = await page.evaluate(() => ({ label: document.querySelector('#sf-ticket')?.getAttribute('aria-label') ?? '', torn: !!document.querySelector('#sf-ticket.torn'), no: document.querySelector('#sf-ticket-no')?.textContent ?? '',
      text: document.querySelector('#sf-ticket')?.textContent ?? '', note: document.querySelector('#sf-ticket-note')?.textContent ?? '' }));
    await page.click('#sf-program-tab');
    const prog0 = await page.evaluate(() => {
      const q = (x) => document.querySelector(x)?.textContent ?? '';
      return { cover: q('#sf-p-cover'), price: q('#sf-p-price'), items: [...document.querySelectorAll('.sf-p-bouts li')].map((l) => l.textContent), tapes: document.querySelectorAll('.sf-p-card .sf-p-tape').length,
        corners: [...document.querySelectorAll('.sf-p-corner')].map((c) => ({ dl: [...c.querySelectorAll('dt')].map((d) => d.textContent).join('|'), face: !!c.querySelector('svg'), rec: c.querySelector('.sf-p-rec')?.textContent ?? '' })),
        next: q('#sf-p-next'), back: q('#sf-p-back') };
    });
    check(/^Ticket, unsold/.test(ticket0.label) && !ticket0.torn && /No\._+/.test(ticket0.no) && /General admission/.test(ticket0.text) && /Saturday, November 22, 1952/.test(ticket0.text) && /^Unsold/.test(ticket0.note)
      && /Official program/i.test(prog0.cover) && prog0.price === '10¢' && /Saturday, November 22, 1952/.test(prog0.cover) && prog0.items.length >= 4 && /^First bout/.test(prog0.items[0]) && /^Main event.+See opposite/.test(prog0.items.at(-1))
      && /^Semi-main event/.test(prog0.items.at(-2)) && prog0.tapes >= 2 * (prog0.items.length - 1) && prog0.corners.length === 2 && prog0.corners.every((c) => c.dl === 'Billed from|Height|Weight|Style' && c.face && /on our cards$/.test(c.rec))
      && /^Next big show/.test(prog0.next) && /thanks its patrons/.test(prog0.back),
      `the proof's ticket is unsold and unnumbered; the program runs from the first bout to the main event across the spread, each man with his tale of the tape and record, the next big show on the back (${JSON.stringify({ ticket0, prog0 })})`);
    // The Courier ad, as it ran on the Thursday: the night, the hall, the main event, the semi-main and the other bouts counted.
    await page.click('#sf-ad-tab');
    const ad0 = await page.evaluate(() => {
      const q = (x) => document.querySelector(x)?.textContent ?? '';
      return { date: q('#sf-ad-date'), word: q('.sf-ad-word'), when: q('.sf-ad-when'), where: q('.sf-ad-where'), main: q('#sf-ad-main .sf-ad-names'), semi: q('#sf-ad-semi'), others: q('#sf-ad-others'), foot: q('.sf-ad-foot'),
        classic: !!document.querySelector('.sf-ad-clip.classic'), snipe: !!document.querySelector('.sf-snipe') };
    });
    check(ad0.date === 'Thursday, November 20, 1952' && ad0.word === 'Wrestling' && /^Saturday night · 8:30 P\.M\.$/.test(ad0.when) && /Memorial Hall/.test(ad0.where) && /vs/.test(ad0.main) && / vs /.test(ad0.semi)
      && new RegExp(`^and ${['two', 'three', 'four', 'five', 'six'][prog0.items.length - 4]} other bouts$`).test(ad0.others) && /Admission \$\d+\.\d\d/.test(ad0.foot) && /box office/.test(ad0.foot) && !ad0.classic && !ad0.snipe,
      `the Courier ad ran the Thursday before: the night, the hall, the main event, the semi-main and the other bouts counted, admission and the box office (${JSON.stringify(ad0)})`);
    await page.click('#sf-poster-tab');
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => !document.querySelector('#file-dialog[open]'));
    await page.waitForTimeout(50);
    const back = await page.evaluate(() => document.activeElement?.id);
    check(/Nov\. 17–22, 1952/.test(mast) && proof.focus === 'dialog-title' && proof.tab === 'HCW · Show File' && /^Saturday night · Nov\. 22, 1952$/.test(proof.head) && /Proof/.test(proof.status)
      && proof.word === 'Wrestling' && /^Saturday night · November 22$/.test(proof.when) && /Harbor City Memorial Hall/.test(proof.where) && /vs/.test(proof.main) && proof.semi && proof.pressed === 'true'
      && /Admission \$\d+\.\d\d · Doors open 7:30 · First bout 8:30 P\.M\./.test(proof.foot) && /Card subject to change/.test(proof.foot)
      && hand.items.length >= 4 && /^Main event/.test(hand.items[0]) && /^Opener/.test(hand.items.at(-1)) && !hand.poster && hand.focus === 'sf-handbill-tab' && back === 'view-bill' && errors.length === 0,
      `the desk's bill opens the Show File: a proof of the wall poster and the same card as a handbill; Escape goes back to the bill (${JSON.stringify({ mast, proof, hand: hand.items.length, back })})`);
    // The headliner changed late: another pairing booked as Saturday's main event, the booker finishing the card.
    await openBig(page);
    const pick = await page.$$eval('#matchups tbody tr button[id^="match-"]', (bs, was) => bs.map((b) => b.id).find((id) => !was || !was.every((w) => id.includes(w))) ?? bs[0].id, bookerMain);
    await page.click('#' + pick);
    await pickDetails(page);
    await callFeud(page);
    if (await page.$eval('#lock-bout', (x) => x.disabled)) { await page.click('#suggest-bout'); await callFeud(page); }
    if (await page.$eval('#lock-bout', (x) => x.disabled)) throw new Error(`check 90: can't lock (${await page.textContent('#lock-why').catch(() => '')})`);
    await page.click('#lock-bout');
    await page.click('#view-bill');
    await page.waitForSelector('#file-dialog.show-file[open]');
    const partial = await page.evaluate(() => ({ main: document.querySelector('#sf-main .sf-names')?.textContent ?? '', bouts: document.querySelectorAll('.sf-semi, .sf-prelims li').length, tba: document.querySelector('#sf-tba')?.textContent ?? null }));
    await page.click('#dialog-close');
    await page.click('#complete-card');
    await page.waitForSelector('#big-card .bout');
    const newMain = (await saved(page)).draft.value.big.matches.at(-1).wrestlers;
    await page.click('#view-bill');
    await page.waitForSelector('#file-dialog.show-file[open]');
    const full = await page.textContent('#sf-main .sf-names');
    await page.click('#dialog-close');
    const names = await page.evaluate((ids) => ids.map((id) => document.querySelector(`[data-wrestler="${id}"]`)?.textContent ?? id), newMain);
    check((partial.bouts > 0 || partial.tba === 'Supporting bouts to be announced') && partial.main.replace(/vs/, ' vs ') !== '' && names.every((n) => full.includes(n)) && (!bookerMain || bookerMain.join() !== newMain.join()),
      `a headliner changed late is the proof's main event; with only the main event set it says the supporting bouts are to be announced (${JSON.stringify({ partial, full, names })})`);
    await runCards(page);
    await page.waitForSelector('#results-bill', { timeout: 120000 });
    await page.click('#results-bill');
    await page.waitForSelector('#file-dialog.show-file[open]');
    const after = await page.evaluate(() => {
      const q = (x) => document.querySelector(x)?.textContent ?? null;
      return { status: q('#sf-status'), main: q('#sf-main .sf-names'), house: q('#sf-house td'), price: q('#sf-admission td'), gate: q('#sf-gate td'), last: q('#sf-last td'), record: q('#sf-record td'),
        clip: q('.sf-clip-head'), date: q('.sf-clip-mast span'), changes: !!document.querySelector('#sf-changes') };
    });
    // After the night the ticket is torn at the door, numbered with the last ticket sold (the paid house); the program is as printed.
    await page.click('#sf-ticket-tab');
    const ticket1 = await page.evaluate(() => ({ torn: !!document.querySelector('#sf-ticket.torn'), no: document.querySelector('#sf-ticket-no b')?.textContent ?? '', note: document.querySelector('#sf-ticket-note')?.textContent ?? '',
      house: document.querySelector('#sf-house td')?.textContent ?? '' }));
    await page.click('#sf-program-tab');
    const prog1 = await page.evaluate(() => ({ items: document.querySelectorAll('.sf-p-bouts li').length, text: document.querySelector('#sf-program')?.textContent ?? '' }));
    await page.click('#sf-poster-tab');
    check(ticket1.torn && ticket1.house.startsWith(`${ticket1.no} of`) && new RegExp(`last ticket sold that night was No\\. ${ticket1.no}`).test(ticket1.note) && prog1.items >= 4 && !/\b(beat|won by|def\.)\b/i.test(prog1.text),
      `after the night the ticket is torn and numbered with the paid house, and the program stays as printed (${JSON.stringify({ ticket1, items: prog1.items })})`);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(50);
    const back2 = await page.evaluate(() => document.activeElement?.id);
    const s = await saved(page);
    const bill = s.bills?.find((b) => b.week === 47);
    check(bill && bill.advertised && bill.date === '1952-11-22' && bill.bouts[0].ids.join() === newMain.join() && !/plannedWinner|finish|minutes|blowoff/.test(JSON.stringify(bill))
      && /As advertised/.test(after.status) && names.every((n) => after.main.includes(n)) && /^[\d,]+ of 4,000 · \d+%$/.test(after.house) && /^\$\d\.\d\d$/.test(after.price) && /^\$[\d,]+(\.\d\d)?$/.test(after.gate)
      && /^(Mon|Tues|Wed|Thurs|Fri|Sat)\. \w+\.? \d+: [\d,]+ \((even|[+−][\d,]+)\)$/.test(after.last) && after.record && after.clip && after.date === 'Sunday, November 23, 1952' && !after.changes && back2 === 'results-bill' && errors.length === 0,
      `the week keeps the bill as advertised, and the paper opens the file with the box office and the Courier's clipping (${JSON.stringify({ after, back2, bill: bill?.bouts?.[0] })})`);
    // A substitute on the night: the bill as advertised named someone else in the main event.
    await page.evaluate(() => { const k = 'payoff-road-to-december'; const x = JSON.parse(localStorage.getItem(k)); const b = x.bills.find((y) => y.week === 47); b.bouts[0].a = 'Billed Man'; b.bouts[0].ids = ['C9999', b.bouts[0].ids[1]]; localStorage.setItem(k, JSON.stringify(x)); });
    await page.reload();
    await continueRun(page);
    await page.waitForSelector('#tab-books');
    await page.click('#tab-books');
    await page.click('#books-bill-47');
    await page.waitForSelector('#file-dialog.show-file[open]');
    const change = await page.textContent('#sf-changes').catch(() => '');
    const posterKept = await page.textContent('#sf-main .sf-names');
    await page.keyboard.press('Escape');
    await page.waitForTimeout(50);
    const back3 = await page.evaluate(() => document.activeElement?.id);
    check(/Change of bill/.test(change) && /replaced Billed Man in the main event/.test(change) && /Billed Man/.test(posterKept) && back3 === 'books-bill-47',
      `the Books open a week's Show File; a substitute on the night shows as a change of bill beside the bill as advertised (${change} | ${back3})`);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.click('#books-bill-47');
    await page.waitForSelector('#file-dialog.show-file[open]');
    const box = await page.$eval('#file-dialog', (d) => { const r = d.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height), d.scrollWidth <= d.clientWidth]; });
    check(box[0] === 390 && box[1] === 844 && box[2], `on a phone the Show File fills the screen without a sideways scroll (${box})`);
    await ctx.close();
  }

  // 91. Book a Feud's pairings table (I203), on the Feuds table (D209): a new sandbox with no feuds opens Start a feud on
  // every pair that could feud, nothing picked: searchable by either name, sortable by first-match stars and heat, 25 rows
  // and Show more; any row's Start opens the form on that pair, and Cancel goes back to the list.
  // Retired (D209): the booker's shortcuts, the preview's three ways in and the Pick wrestlers tab went with the Book a
  // feud panel.
  {
    const { ctx, page, errors } = await fresh(browser);
    await page.click('#new-game');
    await page.click('#scenario-sandbox-year');
    await page.click('label[for="difficulty-easy"]');
    await page.click('#start-scenario');
    await page.waitForSelector('#draft-start', { timeout: 60000 });
    await page.click('#draft-start');
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    if (await page.$('#intro-close')) await page.click('#intro-close');
    await page.click('#tab-feuds');
    const empty = await page.$$eval('#feuds-board-body button[id^="feud-toggle-"]', (bs) => bs.length);
    await page.click('#feud-start');
    await page.waitForSelector('#feud-start-table');
    const read = () => page.evaluate(() => ({
      form: !!document.querySelector('#feud-start-form'), count: document.querySelector('#feud-start-table-count')?.textContent ?? '', more: document.querySelector('#feud-start-table-more')?.textContent ?? null,
      heads: [...document.querySelectorAll('#feud-start-table thead th')].map((t) => t.textContent.replace(/[▲▼]/g, '').trim()),
      rows: [...document.querySelectorAll('#feud-start-table tbody tr')].map((r) => ({ id: r.querySelector('button[id^="feud-start-pick-"]').id, names: [...r.querySelectorAll('td')[0].querySelectorAll('button.name')].map((x) => x.textContent),
        heat: Number((r.querySelectorAll('td')[1].textContent.match(/([\d.]+)/) || [])[1] ?? -1),
        stars: Number((r.querySelectorAll('td')[2].textContent.match(/centre ([\d.]+)/) || [])[1] ?? -1) })),
    }));
    const first = await read();
    const total = Number((first.count.match(/(\d+) in all/) || first.count.match(/of (\d+)/) || [])[1]);
    const desc = (xs) => xs.every((x, k) => k === 0 || xs[k - 1] >= x);
    await page.click('#feud-start-table-sort-heat');
    const byHeat = await read();
    await page.click('#feud-start-table-sort-stars');
    const byStars = await read();
    await page.click('#feud-start-table-more');
    const more = await read();
    const someone = first.rows[0].names[1];
    await page.fill('#feud-start-table-search', someone);
    const searched = await read();
    await page.fill('#feud-start-table-search', '');
    check(empty === 0 && !first.form && first.rows.length === 25 && total >= 40 && /^Show \d+ more$/.test(first.more ?? '')
      && first.heads.includes('Pair') && first.heads.includes('First match') && first.heads.includes('Heat')
      && desc(first.rows.map((r) => r.stars)) && desc(byHeat.rows.map((r) => r.heat)) && desc(byStars.rows.map((r) => r.stars)) && more.rows.length === 50
      && searched.rows.length >= 5 && searched.rows.every((r) => r.names.includes(someone)) && errors.length === 0,
      `a new sandbox opens Start a feud on every pair: sortable by stars and heat, 25 rows and Show more, searchable by either name (${JSON.stringify({ empty, count: first.count, more: first.more, heads: first.heads, top: first.rows.slice(0, 2), searched: searched.rows.length })})`);
    const row = byStars.rows[4];
    await page.click('#' + row.id);
    await page.waitForSelector('#feud-start-form');
    const pv = { title: await page.textContent('#feud-start-form .fp-head b'), focus: await page.evaluate(() => document.activeElement?.id), go: !!(await page.$('#feud-start-go')), pressed: await page.getAttribute('#' + row.id, 'aria-pressed') };
    await page.click('#feud-start-cancel');
    const back = { form: !!(await page.$('#feud-start-form')), focus: await page.evaluate(() => document.activeElement?.id), table: !!(await page.$('#feud-start-table')) };
    check(pv.title === row.names.join(' vs ') && pv.focus === 'feud-start-go' && pv.go && pv.pressed === 'true' && !back.form && back.table && back.focus === 'feud-start-title' && errors.length === 0,
      `any row's Start opens the form on that pair; Cancel goes back to the list (${JSON.stringify({ pv, back })})`);
    await ctx.close();
  }
  // 92. The booker's judgment on the page (D165): after a few weeks the Office's booked card says each bout's job in the
  // booker's words where it explains his choice (reasons in words, no figures); the builder shows his two ideas for the
  // main event, which differ in winner or finish, his pick matching his call on the steps; choosing the other fills the
  // winner, finish and time.
  {
    const { ctx, page, errors } = await fresh(browser);
    await newRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    await playAheadTo(page, 'Week 5', '#confirm-owner');
    await page.click('#confirm-owner');
    await lineup(page);
    const jobs = await page.$$eval('.bout-job', (xs) => xs.map((x) => x.textContent));
    const rows = await page.$$eval('#loop-card .bout', (xs) => xs.length);
    check(rows >= 3 && jobs.every((j) => /^(Build the feud|Settle the score|Put .+ over): \S/.test(j) && !/\d/.test(j)) && !jobs.some((j) => /but not cleanly: the feud stays unresolved/.test(j)),
      `the Office's booked card gives a bout the booker booked his way its job and reason, in words, only where the reason says more than the winner and finish (D183) (${rows} bouts: ${JSON.stringify(jobs)})`);
    await page.click('#book-main');
    await page.waitForSelector('[id^="quick-book-"]', { timeout: 30000 });
    await page.click('[id^="quick-book-"]');
    await page.waitForSelector('#booker-ideas');
    const idea = (k) => page.$eval(`#idea-${k}`, (e) => ({ job: e.querySelector('b').textContent, booking: e.querySelector('.idea-booking').textContent, why: e.querySelector('.idea-why').textContent }));
    const [i0, i1] = [await idea(0), await idea(1)];
    const parse = (b) => { const m = b.match(/^(.+) wins · (clean|dirty|DQ) · (\d+) min$/); return m ? { winner: m[1], finish: m[2], minutes: Number(m[3]) } : null; };
    const [b0, b1] = [parse(i0.booking), parse(i1.booking)];
    const calls = await page.$$eval('.step-opt:has(.booker-call)', (xs) => xs.map((x) => x.querySelector('b').textContent));
    check(!!b0 && !!b1 && (b0.winner !== b1.winner || b0.finish !== b1.finish) && calls.includes(b0.winner) && calls.includes(b0.finish) && i0.why.length > 20 && i1.why.length > 20,
      `the builder shows the booker's two ideas, differing in winner or finish, his pick matching his call (${JSON.stringify({ i0, i1, calls })})`);
    await page.click('#idea-1');
    await page.waitForSelector('#idea-1[aria-pressed="true"]');
    const on = await page.$$eval('#step-winner .step-opt.on b, #step-finish .step-opt.on b', (xs) => xs.map((x) => x.textContent));
    const minutes = await page.$eval('#bout-minutes', (e) => e.value).catch(() => '');
    const summary = await page.textContent('#builder-bar, .action-bar').catch(() => '');
    check(on[0] === b1.winner && on[1] === b1.finish && (minutes === String(b1.minutes) || summary.includes(`${b1.minutes} min`)) && errors.length === 0,
      `choosing his other idea fills the winner, finish and time (${JSON.stringify({ on, minutes, b1 })})`);
    // The desk review's first pass: the bout has one header (the two wrestlers, the feud on one line, Change matchup) and
    // the matchup tabs fold away; the pitches are titled by the decision, not the job; the finishes are one table with its
    // head once; the forecast gives the pair's ideal length apart from his pitch's.
    const desk = await page.evaluate(() => ({ heads: document.querySelectorAll('#bout-details .bout-head').length, faces: document.querySelectorAll('.bout-editor .versus').length, modes: !!document.querySelector('.bout-editor .modes'),
      feud: document.querySelector('#bout-feud')?.textContent ?? '', change: !!document.querySelector('#bout-feud #change-feud'),
      titles: [...document.querySelectorAll('#booker-ideas .idea .so-top b')].map((b) => b.textContent), pick: document.querySelector('#idea-0 .booker-call')?.textContent ?? '',
      tableHead: [...document.querySelectorAll('#step-finish .ft-head span')].map((s) => s.textContent), length: document.querySelector('#forecast-length')?.textContent ?? '' }));
    check(desk.heads === 1 && desk.faces === 1 && !desk.modes && /^(Feud \S+ · week \d+ · |A new pairing)/.test(desk.feud) && desk.change && desk.titles.length === 2 && desk.titles[0] !== desk.titles[1]
      && desk.titles.every((t) => !/^(Build the feud|Settle the score|Put .+ over)$/.test(t)) && desk.pick === "Booker's pick" && desk.tableHead.join('|') === 'Finish|Heat|Star Power|Crowd'
      && /^This pair's ideal length is about \d+ minutes; they tire after about \d+\./.test(desk.length),
      `the bout has one header, pitches titled by the decision, the finishes as one table, and the ideal length apart from the pitch (${JSON.stringify(desk)})`);
    // Ranges are explained once, where the forecast first books a bout (the recap review): a player who hasn't seen it
    // gets the note under the forecast, Got it puts it away for good.
    await page.evaluate(() => localStorage.removeItem('payoff-seen-range'));
    await page.click('#idea-0');
    const explain = await page.waitForSelector('#range-explain', { timeout: 5000 }).then((e) => e.textContent()).catch(() => '');
    await page.click('#range-got-it').catch(() => {});
    await page.click('#idea-1');
    const gone = !(await page.$('#range-explain')) && await page.evaluate(() => localStorage.getItem('payoff-seen-range') === '1');
    check(/^Ranges: .*range, not a number/.test(explain) && gone && errors.length === 0, `ranges are explained once beside the forecast and put away with Got it (${JSON.stringify({ explain, gone })})`);
    await ctx.close();
  }

  // 93. The matchup table at desktop widths (D166 polish): in a fresh sandbox with no running feud, the Feud and Fresh
  // columns and their filters are gone; every projected range fits its cell whole, with Easy's centre in the cell's title.
  {
    const { ctx, page, errors } = await fresh(browser);
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.click('#new-game');
    await page.click('#scenario-sandbox-year');
    await page.click('label[for="difficulty-easy"]');
    await page.click('#start-scenario');
    await page.waitForSelector('#draft-start', { timeout: 60000 });
    await page.click('#draft-start');
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    if (await page.$('#intro-close')) await page.click('#intro-close');
    await page.click('#confirm-owner');
    await buildLoop(page);
    await page.waitForSelector('#loop-card.builder #matchups', { timeout: 60000 });
    const t = await page.evaluate(() => ({
      heads: [...document.querySelectorAll('#matchups thead th')].map((x) => x.textContent.replace(/[▲▼]/g, '').trim()),
      chips: [...document.querySelectorAll('#matchups .sim-tools .chip')].map((x) => x.id),
      cells: [...document.querySelectorAll('#matchups td.mu-stars')].map((td) => ({ text: td.textContent, fits: td.scrollWidth <= td.clientWidth + 1, title: td.querySelector('[title]')?.getAttribute('title') ?? '' })),
    }));
    check(t.heads.includes('Proj. stars') && !t.heads.includes('Feud') && !t.heads.includes('Fresh') && !t.chips.some((c) => /chip-(feuds|end|new)$/.test(c))
      && t.cells.length > 5 && t.cells.every((c) => c.fits && /★$/.test(c.text.trim()) && /^Centre \d\.\d\d★$/.test(c.title)) && errors.length === 0,
      `a fresh sandbox's matchups drop the empty Feud and Fresh columns, and every range fits its cell (${JSON.stringify({ heads: t.heads, chips: t.chips, cell: t.cells[0], unfit: t.cells.filter((c) => !c.fits).length })})`);
    await ctx.close();
  }

  // 94. The booker's hand-off as the routine week's default (D166 polish 2). Week 40 on Road names its two ways. Booking
  // and locking the main event says "Keeps your 1 locked bout. {Booker} fills the other 5." beside Booker finishes card (D181);
  // the review says whose each main event is, and the paper credits it to the owner. Taking the booker's suggestion for the
  // main event without locking it, or running his card as it stands, is approved on the paper, not booked.
  {
    const run = async (how) => {
      const { ctx, page, errors } = await fresh(browser);
      await newRun(page);
      await page.waitForSelector('#confirm-owner', { timeout: 60000 });
      if (await page.$('#intro-close')) await page.click('#intro-close');
      await page.click('#confirm-owner');
      await page.waitForSelector('#week-choice, #run-booker', { timeout: 60000 });
      const ways = !!(await page.$('#week-ways'));
      const out = { ways };
      if (how === 'booker') {
        await runCards(page);
      } else {
        await page.click('#book-main');
        await page.waitForSelector('#loop-card.builder');
        await page.click('#suggest-bout');
        await callFeud(page);
        if (how === 'lock') {
          await page.click('#lock-bout');
          await page.waitForSelector('#handoff-line');
          out.line = await page.textContent('#handoff-line');
          out.bar = await page.textContent('#handoff-body');
        }
        await page.click('#complete-card');
        await page.waitForSelector('#loop-card:not(.builder)', { timeout: 60000 });
        await more(page); await page.click('#approve-cards');
        await page.waitForSelector('#receipt', { timeout: 60000 });
        out.receipt = (await page.textContent('#receipt')).replace(/\s+/g, ' ');
        await page.click('#run-week');
      }
      await page.waitForSelector('#front-page', { timeout: 60000 });
      out.calls = await page.$$eval('#fp-calls li', (els) => els.map((e) => e.textContent.replace(/\s+/g, ' ')));
      out.nights = (await page.textContent('#fp-nights')).replace(/\s+/g, ' ');
      // The bout's record reads its call from the saved report (boutFile): the approval stays there, as the booker's.
      out.approved = ((await saved(page)).reports.at(-1).decisions ?? []).filter((d) => d.kind === 'booker').map((d) => d.text);
      out.errors = errors.length;
      await ctx.close();
      return out;
    };
    const lock = await run('lock'), took = await run('suggest'), booker = await run('booker');
    check(!lock.ways
      && /^Keeps your 1 locked bout\. .+ fills the other 5\.$/.test((lock.line ?? '').trim()) && /Keeps your 1 locked bout\. .+ fills the other 5\./.test(lock.bar ?? '')
      && /on top \(you booked it\)/.test(lock.receipt) && /^Your loop main event: /.test(lock.calls[0] ?? '')
      && /on top \(the booker's, approved\)/.test(took.receipt) && took.calls.length === 0 && /^You approved the booker's loop main event: /.test(took.approved[0] ?? '')
      && booker.calls.length === 0 && /^You approved the booker's loop main event: /.test(booker.approved[0] ?? '')
      // The nights line names the same result: "A beat B", or a falls bout's "A won two falls to one" (D207).
      && [took, booker].every((x) => { const m = /main event: (.+?) (beat (.+?)(,| with | by | on all | in )|won )/.exec(x.approved[0] ?? ''); return !!m && x.nights.split(m[3] ? `${m[1]} beat ${m[3]}` : `${m[1]} won `).length === 2; })
      && lock.errors + took.errors + booker.errors === 0,
      `the hand-off is the routine week's default; the paper's Your calls are the owner's alone, the approval kept on the bout (${JSON.stringify({ lock, took: { receipt: took.receipt, calls: took.calls, approved: took.approved, nights: took.nights }, booker: { calls: booker.calls, approved: booker.approved, nights: booker.nights } })})`);
  }
  // 95. Results that teach (D166 polish 3, I207). At a top ticket price the loop runs thin: the takeaway says why as far as
  // the office's forecast can tell, and offers the price and the towns' visits; the review names whose stars are whose and
  // sets them on one basis. Compare their visits opens the Books on those towns, focused, with a row a visit; a second thin
  // week's Office priority lands there too, with the visit before beside it; Show all the circuit widens to last week's towns.
  {
    const { ctx, page, errors } = await fresh(browser);
    await newRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    const top = (await priceListOf(page, '#price')).at(-1);
    await pickPrice(page, '#price', top);
    await page.click('#confirm-owner');
    await runCards(page);
    await page.waitForSelector('#results-screen', { timeout: 60000 });
    const take = await page.textContent('#lead-take').catch(() => '');
    const key = await page.textContent('#review-stars-key').catch(() => '');
    const rows = await page.$$eval('.review-bouts li', (els) => els.map((e) => e.textContent));
    const visits = await page.$('#take-visits-lead');
    if (visits) await visits.click();
    await page.waitForSelector('#books-visits', { timeout: 10000 }).catch(() => {});
    const first = {
      take: take.trim(), key: key.trim(), row: rows.find((t) => /booker's range/.test(t)) ?? null,
      panel: (await page.textContent('#books-visits').catch(() => '')).slice(0, 300), focus: await page.evaluate(() => document.activeElement?.id),
      rows: (await page.$$('#books-visits .visits-table tr.town-row')).length, said: await page.textContent('#books-visits-said').catch(() => ''),
    };
    // Back to the week, and a second week at the same price: the Office's priority points at the visits.
    await page.click('#tab-home');
    await page.waitForSelector('#results-continue');
    await page.click('#results-continue');
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    await pickPrice(page, '#price', top);
    // Only the Office's first priority shows: when it is the thin towns, its link compares their visits.
    const prio = await page.$eval('#office-priority', (e) => ({ kind: e.getAttribute('data-kind'), go: e.querySelector('#priority-go')?.textContent ?? '' })).catch(() => ({ kind: null, go: '' }));
    await page.click('#confirm-owner');
    await runCards(page);
    await page.waitForSelector('#results-screen', { timeout: 60000 });
    const second = { prio, take: (await page.textContent('#lead-take').catch(() => '')).trim() };
    if (await page.$('#take-visits-lead')) {
      await page.click('#take-visits-lead');
      await page.waitForSelector('#books-visits');
      second.line = await page.textContent('#books-visits-said');
      await page.click('#books-visits .town-toggle');
      second.history = (await page.$$('#books-visits tr.history')).length;
      second.expanded = await page.getAttribute('#books-visits .town-toggle', 'aria-expanded');
      second.picked = (await page.$$('#books-visits tr.town-row')).length;
      await page.click('#books-visits-all');
      second.all = (await page.$$('#books-visits tr.town-row')).length;
      // Read in the page, not through the shim's page.$: on the Books the week button still carries #results-continue, and
      // the shim would take a missing element for the results' end and press it (hub T4: that press now leads Home).
      second.gone = await page.evaluate(() => !document.querySelector('#books-visits-all') && !!document.querySelector('#books-summary')) && second.all > second.picked;
    }
    await ctx.close();
    check(/^Try this week: ([^:·]+?: [\d,]+ of [\d,]+(, (under the forecast|about what the office forecast|partly foreseen by the office))?|[^:·]+? [\d,]+ of [\d,]+( · [^:·]+? [\d,]+ of [\d,]+)+(: (under the forecast|about what the office forecast|partly foreseen by the office))?)\./.test(first.take)
      && /Stars are the critic's, averaged over the nights a bout ran\. The booker's range is his forecast before the week/.test(first.key)
      && /booker's range [\d.]+–[\d.]+★: (within|under|over)/.test(first.row ?? '')
      && /^Circuit returns/.test(first.panel) && first.focus === 'books-visits-title' && first.rows >= 2 && /^.+ (drew (below|above) the office's forecast|drew as the office forecast|sold out)/.test(first.said) && /drew the lightest house|sold out/.test(first.said) && !/\d+%.*\d+%.*\d+%/.test(first.said)
      && (second.prio.kind !== 'thin' || /^Compare (.+'s|their) visits$/.test(second.prio.go)) && /^.+ ((each )?(gained|lost) \d+ percentage points? on the visit before|drew the same house as the visit before|sold out)/.test(second.line ?? '') && !/Against the visit before/.test(second.line ?? '') && second.history >= 1 && second.expanded === 'true' && second.gone && errors.length === 0,
      `a thin crowd's takeaway explains it and opens the towns' visits in the Books; the stars are labelled on one basis (${JSON.stringify({ first, second })})`);
  }
  // 96. The house you drew (D167 slice 1): the arena preview draws one shot at three houses with the numbers hidden. The
  // light house leaves the far stand's back rows empty and the sellout fills every seat and stands a row at the rail;
  // the same house draws the same picture; Escape skips the reveal to its still. The title's Motion setting turns
  // every scene to its still, and is kept through a reload.
  {
    const { ctx, page, errors } = await fresh(browser);
    await page.goto(`${PAGE}?arena`);
    await page.waitForSelector('#arena-preview');
    // The painted house (BACKLOG 76): each stand's crowd is a layer revealed to its share of the seats (data-share).
    const houses = await page.$$eval('#arena-preview figure', (fs) => fs.map((f) => {
      const share = (c) => Number(f.querySelector(`.${c}`)?.dataset.share ?? 0);
      return { fill: Number(f.dataset.fill), far: share('ai-g3'), side: share('ai-g1'), ringside: share('ai-g0'), sro: !!f.querySelector('.ai-sro'),
        text: f.textContent, scale: f.querySelector('svg').getBoundingClientRect().width / f.querySelector('svg').viewBox.baseVal.width };
    }));
    // Each painted copy names its own masks (so two on a screen never share one): the picture is the same, the IDs aren't.
    const picture = (s) => s.outerHTML.replace(/\bs[fm]\d+/g, 's#');
    const first = await page.$eval('#ap-a svg', picture);
    await page.keyboard.press('Escape');
    const skipped = await page.$$eval('#arena-preview .pv-anim', (e) => e.length);
    await page.click('#ap-replay');
    const same = (await page.$eval('#ap-a svg', picture)) === first;
    await page.goto(PAGE);
    await page.waitForSelector('#motion-toggle');
    const on = { motion: await page.evaluate(() => document.documentElement.dataset.motion), text: await page.textContent('#motion-toggle') };
    await page.click('#motion-toggle');
    await page.reload();
    await page.waitForSelector('#motion-toggle');
    const off = { motion: await page.evaluate(() => document.documentElement.dataset.motion), text: await page.textContent('#motion-toggle'), pressed: await page.getAttribute('#motion-toggle', 'aria-pressed') };
    await page.goto(`${PAGE}?arena`);
    await page.waitForSelector('#arena-preview');
    const stillAnim = await page.$eval('#ap-c .ai-g3', (e) => window.getComputedStyle(e).animationName);
    await ctx.close();
    const [light, , sold] = houses;
    check(houses.length === 3 && light.far < sold.far && light.ringside > light.far && !light.sro && sold.far === 1 && sold.side === 1 && sold.ringside === 1 && sold.sro && houses.every((x) => !/\d/.test(x.text) && Number.isInteger(x.scale))
      && skipped === 0 && same && on.motion === 'on' && on.text === 'Motion: on' && off.motion === 'off' && off.text === 'Motion: off' && off.pressed === 'false' && stillAnim === 'none' && errors.length === 0,
      `the arena's house: three houses in one shot with no numbers, the back rows empty when light and a standing row when sold out, the same each time; Escape skips; Motion off holds every scene still through a reload (${JSON.stringify({ houses: houses.map((x) => ({ ...x, text: undefined })), skipped, same, on, off, stillAnim })})`);
  }
  // 97. The week turn (D167 slice 2): Continue opens the Office with the road to the week's first stop (the day, the hall,
  // the rest of the circuit) or a page from the program about one wrestler, from facts in the save; a program page
  // doesn't follow another within two weeks; the file opens from it; Escape skips the drive-in; the turn goes once the
  // office's decisions are made, and the save logs what was shown.
  {
    const { ctx, page, errors } = await fresh(browser);
    await newRun(page);
    const turns = [];
    let opened = null, skipped = null;
    for (let k = 0; k < 4; k++) {
      await page.waitForSelector('#confirm-owner', { timeout: 60000 });
      await page.click('#confirm-owner');
      await runCards(page);
      await page.waitForSelector('#results-continue', { timeout: 60000 });
      await page.click('#results-continue');
      // Home, the next week's turn on it, before its Office is opened (hub T5).
      await page.raw.waitForSelector('[data-week-button]:not(#results-continue)', { timeout: 60000 });
      // The text beside the picture (the painted road's sign words are the picture's own, BACKLOG 76).
      const t = await page.$eval('#week-turn', (e) => ({ kind: e.dataset.kind, text: (() => { const c = e.cloneNode(true); c.querySelectorAll('svg').forEach((x) => x.remove()); return c.textContent; })(), anim: !!e.querySelector('.pv-anim') || e.classList.contains('pv-anim') })).catch(() => null);
      turns.push(t);
      if (t && t.kind === 'road' && skipped === null) { await page.keyboard.press('Escape'); skipped = await page.$$eval('#week-turn .pv-anim, #week-turn.pv-anim', (e) => e.length); }
      if (t && t.kind === 'program' && opened === null) {
        await page.click('#turn-profile');
        opened = !!(await page.waitForSelector('dialog[open]', { timeout: 5000 }).catch(() => null));
        await page.keyboard.press('Escape');
        await page.waitForTimeout(200);
      }
    }
    // On a week that opens on the call (BACKLOG 78) the turn shows above it and goes once the call is taken.
    if (await page.$('#call-lock')) await takeCall(page); else await page.click('#confirm-owner');
    await page.waitForTimeout(300);
    const gone = !(await page.$('#week-turn'));
    const log = await page.evaluate(() => JSON.parse(localStorage.getItem('payoff-road-to-december') ?? '{}').turns ?? null);
    await ctx.close();
    const kinds = turns.map((t) => t?.kind ?? null);
    const pages = kinds.map((x, i) => (x === 'program' ? i : -1)).filter((i) => i >= 0);
    const spaced = pages.every((i, k) => k === 0 || i - pages[k - 1] > 2);
    const roadOk = turns.filter((t) => t?.kind === 'road').every((t) => /^On the road · Week \d+ · .+(Mon|Tues|Wed|Thurs|Fri|Sat)\.? \w+\.? \d+: .+(Hall|Armory|Arena|Auditorium)/.test(t.text));
    const pageOk = turns.filter((t) => t?.kind === 'program').every((t) => /^From the program · Week \d+.+(Won the|First|Had the week's best match).+On our cards: \d+ bouts?, \d+ wins?\./.test(t.text));
    check(kinds.every((x) => x === 'road' || x === 'program') && kinds.includes('road') && turns.every((t) => t.anim) && spaced && roadOk && pageOk && (pages.length === 0 || opened === true)
      && skipped === 0 && gone && Array.isArray(log) && log.length === 4 && log.map((x) => x.kind).join() === kinds.join() && errors.length === 0,
      `the week turn: the road to the first stop or a page from the program after Continue, spaced, skippable, gone once the office is settled, and logged (${JSON.stringify({ turns: turns.map((t) => t && { ...t, text: t.text.slice(0, 110) }), opened, skipped, gone, log })})`);
  }
  // 98. The marquee substitution (D167 slice 3): a substitute in a home Saturday's main event changes the name on the
  // marquee on the results, once (the billed letters come down into a crate, the new name goes up); a click or Escape
  // skips it; the Show File's change of bill is a printed slip with the marquee's still and a snipe across the poster; a
  // reload shows the still, and the save records it. A week without a change draws no marquee.
  {
    const { ctx, page, errors } = await fresh(browser);
    await newRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    await playTo(page, 47);
    await page.click('#confirm-owner');
    await runCards(page);
    await page.waitForSelector('#results-bill', { timeout: 120000 });
    const plain = await page.evaluate(() => ({ marquee: !!document.querySelector('#marquee-change'), link: document.querySelector('#results-bill')?.textContent ?? '' }));
    // The bill as advertised named someone else in the main event's first corner.
    await page.evaluate(() => { const k = 'payoff-road-to-december'; const x = JSON.parse(localStorage.getItem(k)); const b = x.bills.find((y) => y.week === 47); b.bouts[0].a = 'Billed Man'; b.bouts[0].ids = ['C9999', b.bouts[0].ids[1]]; localStorage.setItem(k, JSON.stringify(x)); });
    await page.reload();
    await continueRun(page);
    await page.waitForSelector('#marquee-change', { timeout: 30000 });
    const mc = await page.evaluate(() => ({
      anim: !!document.querySelector('#marquee-change .pv-anim'), line: document.querySelector('#mc-line')?.textContent ?? '', label: document.querySelector('#marquee-change svg')?.getAttribute('aria-label') ?? '',
      fresh: document.querySelectorAll('#marquee-change .mq-new').length, crate: !!document.querySelector('#marquee-change .mq-crate'), before: !!document.querySelector('#marquee-change + #night-scene'),
      link: document.querySelector('#results-bill')?.textContent ?? '' }));
    await page.keyboard.press('Escape');
    const skipped = await page.$$eval('#marquee-change .pv-anim', (e) => e.length);
    await page.click('#mc-file');
    await page.waitForSelector('#file-dialog.show-file[open]');
    const sf = await page.evaluate(() => ({ slip: document.querySelector('#sf-changes.sf-slip')?.textContent ?? '', still: !!document.querySelector('#sf-changes .sf-marquee svg'), anim: !!document.querySelector('#sf-changes .pv-anim'),
      snipe: document.querySelector('.sf-snipe')?.textContent ?? '', poster: document.querySelector('#sf-main .sf-names')?.textContent ?? '' }));
    await page.keyboard.press('Escape');
    await page.waitForTimeout(100);
    const back = await page.evaluate(() => document.activeElement?.id);
    await page.reload();
    await continueRun(page);
    await page.waitForSelector('#marquee-change', { timeout: 30000 });
    const again = await page.$$eval('#marquee-change .pv-anim', (e) => e.length);
    const rec = (await saved(page)).revealed ?? [];
    await ctx.close();
    check(!plain.marquee && /the bill, the house/.test(plain.link) && mc.anim && /replaced Billed Man in the main event, against /.test(mc.line) && /marquee after a change of bill/.test(mc.label) && mc.fresh > 0 && mc.crate && mc.before
      && /the change of bill/.test(mc.link) && skipped === 0 && /The management announces/.test(sf.slip) && /replaced Billed Man/.test(sf.slip) && sf.still && !sf.anim && /Change of bill/i.test(sf.snipe)
      && /Billed Man/.test(sf.poster) && back === 'mc-file' && again === 0 && rec.includes('marquee:47') && errors.length === 0,
      `the marquee substitution: the name changed on the marquee once, skippable, with the Show File's slip, snipe and still, and a still after a reload (${JSON.stringify({ plain, mc, skipped, sf: { ...sf, slip: sf.slip.slice(0, 160) }, back, again, rec })})`);
  }
  // 99. The title changes hands (D167 slice 3): the new champion's photograph goes up on the office wall on the week's
  // results, once (Escape skips it), with how the title was won; a reload shows the still and the save records it; the
  // night's Show File and the Books' lineage carry the same photograph, and the wall's link lands on the lineage.
  {
    const { ctx, page, errors } = await fresh(browser);
    await page.click('#new-game');
    await page.click('#scenario-sandbox-year');
    await page.click('#start-scenario');
    await page.waitForSelector('#draft-start', { timeout: 60000 });
    await page.click('#draft-start');
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    await page.click('#intro-close');
    await page.click('#play-ahead summary');
    await page.click('#play-go');
    await page.waitForSelector('#recap');
    await page.click('#confirm-owner');
    await page.waitForSelector('#card-tab-big', { timeout: 60000 });
    await page.click('#card-tab-big');
    await page.waitForSelector('#big-card .bout.main');
    await page.selectOption('#big-card .bout.main select[id$="-finish"]', 'clean');
    await runCards(page);
    await page.waitForSelector('#title-wall', { timeout: 120000 });
    const wall = await page.evaluate(() => ({
      anim: !!document.querySelector('#title-wall .tw-new.pv-anim'), name: document.querySelector('#tw-name')?.textContent ?? '', line: document.querySelector('#tw-line')?.textContent ?? '',
      first: /first photograph/.test(document.querySelector('#title-wall')?.textContent ?? ''), label: document.querySelector('#title-wall .tw-new svg')?.getAttribute('aria-label') ?? '',
      lines: document.querySelector('#title-lines')?.textContent ?? '' }));
    await page.keyboard.press('Escape');
    const skipped = await page.$$eval('#title-wall .pv-anim', (e) => e.length);
    await page.reload();
    await continueRun(page);
    await page.waitForSelector('#title-wall', { timeout: 60000 });
    const again = await page.$$eval('#title-wall .pv-anim', (e) => e.length);
    const rec = (await saved(page)).revealed ?? [];
    await page.click('#results-bill');
    await page.waitForSelector('#file-dialog.show-file[open]');
    const sf = await page.evaluate(() => ({ text: document.querySelector('#sf-champ')?.textContent ?? '', label: document.querySelector('#sf-champ svg')?.getAttribute('aria-label') ?? '', anim: !!document.querySelector('#sf-champ .pv-anim') }));
    await page.keyboard.press('Escape');
    await page.waitForTimeout(100);
    await page.click('#tw-lineage');
    await page.waitForSelector('#lineage-table');
    const books = await page.evaluate(() => ({ focus: document.activeElement?.id, pics: [...document.querySelectorAll('#lineage-table .lineage-pic > svg')].map((s) => s.getAttribute('aria-label')) }));
    await ctx.close();
    const champ = wall.name.replace(/, champion$/, '');
    check(wall.anim && champ && wall.lines.includes(champ) && /^Won it (Mon|Tues|Wed|Thurs|Fri|Sat)\. \w+\.? \d+ in .+, when it was vacant, clean(, [\d.]+★ official)?\.$/.test(wall.line) && wall.first
      && wall.label === `Photograph: ${champ}, Heavyweight Championship, from ${wall.line.match(/^Won it (.+?) in /)[1]}` && skipped === 0 && again === 0 && rec.some((k) => /^champ:\d+$/.test(k))
      && sf.label === wall.label && sf.text.includes(champ) && !sf.anim && books.focus === 'lineage' && books.pics.length === 1 && books.pics[0] === wall.label && errors.length === 0,
      `the title changes hands: ${champ}'s photograph goes up on the office wall once, skippable, a still after a reload, the same in the Show File and the lineage (${JSON.stringify({ wall: { ...wall, lines: wall.lines.slice(0, 80) }, skipped, again, rec, sf, books })})`);
  }
  // 100. The First Champion (D168): New Game offers it; it opens in April with no belt, the intro and goals name its three
  // Saturdays and the Office has the championship form, unticked. Play ahead stops at the April Saturday, where the office
  // proposes the belt (its name and a crowning night, week 25's warned of); announced, This week's champion panel (moved
  // from the Feuds tab, D209) lists the pairings to crown its first champion. Play ahead stops again on crowning night:
  // Book this pairing puts one in Saturday's main event, the title bout; a clean finish crowns the champion on the office
  // wall. Played to the end, the finale shows the first champion's photograph, both houses and the three goals.
  {
    const { ctx, page, errors } = await fresh(browser);
    await page.click('#new-game');
    await page.click('#scenario-first-champion');
    await page.click('#start-scenario');
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    const goals0 = await goalsRead(page, () => document.querySelectorAll('#champion-goals .goal').length, '#champion-goals');
    const start = await page.evaluate((goals) => ({ intro: document.querySelector('#intro-champion')?.textContent ?? '', goals,
      form: !!document.querySelector('#commission'), on: document.querySelector('#commission-on')?.checked, prio: document.querySelector('#office-priority')?.dataset.kind ?? null, week: document.querySelector('#mast-week')?.textContent }), goals0);
    if (await page.$('#intro-close')) await page.click('#intro-close');
    await toWeek(page);
    const bare = await page.textContent('#champion-none').catch(() => '');
    const wall0 = await page.$eval('#champion-wall svg.wall-place', (s) => s.getAttribute('aria-label')).catch(() => '');
    await toWeek(page);
    await page.click('#play-ahead summary');
    await page.selectOption('#play-target', await page.$$eval('#play-target option', (os) => os.at(-1).value));
    await page.click('#play-go');
    await page.waitForSelector('#recap', { timeout: 120000 });
    const stop1 = await page.textContent('#recap');
    await deskOpen(page);
    const office = await page.evaluate(() => ({ on: document.querySelector('#commission-on')?.checked, name: document.querySelector('#commission-name')?.value,
      dates: [...document.querySelectorAll('#commission-crowning option')].map((o) => o.textContent), when: document.querySelector('#commission-crowning')?.value, prio: document.querySelector('#office-priority')?.dataset.kind ?? null }));
    const last = await page.$$eval('#commission-crowning option', (os) => os.at(-1).value);
    await page.selectOption('#commission-crowning', last);
    const warn = await page.textContent('#commission-when');
    await page.selectOption('#commission-crowning', office.when);
    await page.click('#confirm-owner');
    await runCards(page);
    await page.waitForSelector('#confirm-owner, #results-continue', { timeout: 60000 });
    const announced = await page.evaluate(() => document.querySelector('#title-lines, [id$="-title-lines"]')?.textContent ?? '');
    await toWeek(page);
    await page.waitForSelector('#champion-list');
    const cands = await page.$$eval('#champion-list > li', (ls) => ls.map((l) => l.textContent));
    const wall1 = await page.$eval('#champion-wall svg.wall-place', (s) => s.getAttribute('aria-label')).catch(() => '');
    await toWeek(page);
    await page.click('#play-ahead summary');
    await page.selectOption('#play-target', await page.$$eval('#play-target option', (os) => os.at(-1).value));
    await page.click('#play-go');
    await page.waitForSelector('#recap', { timeout: 120000 });
    const stop2 = await page.textContent('#recap');
    await page.click('#confirm-owner');
    await page.waitForSelector('#card-tab-big', { timeout: 60000 });
    const prio2 = await page.evaluate(() => document.querySelector('#office-priority')?.dataset.kind ?? null);
    await toWeek(page);
    await page.waitForSelector('#champion-list [id^="book-title-"]');
    const pair = await page.$eval('#champion-list [id^="book-title-"]', (b) => b.id.replace('book-title-', '').split('-'));
    await page.click('#champion-list [id^="book-title-"]');
    await page.waitForSelector('#big-card.builder #step-winner', { timeout: 30000 });
    await page.click(`#winner-${pair[0]}`);
    if (await page.$('#change-finish')) await page.click('#change-finish');
    await page.click('#finish-clean');
    await page.click('#step-minutes .step-opt:has(.booker-call)');
    await callFeud(page);
    await page.click('#lock-bout');
    await page.click('#complete-card');
    await page.waitForSelector('#big-card:not(.builder)', { timeout: 60000 });
    const titled = await page.evaluate(() => document.querySelector('#big-card [id$="title-badge"]')?.textContent ?? '');
    await runCards(page);
    await page.waitForSelector('#title-wall', { timeout: 120000 });
    const champ = (await page.textContent('#tw-name')).replace(/, champion$/, '');
    await page.keyboard.press('Escape');
    const inside = await page.$eval('#night-scene svg', (s) => s.getAttribute('aria-label')).catch(() => '');
    // The belt raise (D200): the crowning gets the ring shot, the new champion raised by the referee.
    const ring = await page.evaluate(() => ({ kind: document.querySelector('#ring-moment')?.dataset.kind ?? null, label: document.querySelector('#ring-moment .label')?.textContent ?? '', head: document.querySelector('#rm-head')?.textContent ?? '' }));
    await page.click('#results-bill');
    await page.waitForSelector('#file-dialog.show-file[open]');
    const bill = await page.textContent('#file-dialog');
    await page.keyboard.press('Escape');
    await page.waitForTimeout(100);
    await page.click('#tw-lineage');
    await page.waitForSelector('#lineage-table');
    const lineageNight = !!(await page.$('#lineage-night-21'));
    await toWeek(page);
    await page.click('#play-ahead summary');
    await page.selectOption('#play-target', await page.$$eval('#play-target option', (os) => os.at(-1).value));
    await page.click('#play-go');
    await page.waitForSelector('#recap', { timeout: 120000 });
    // The third Saturday is the player's own week: delegate it, as a player handing it to the office would.
    for (let k = 0; k < 8 && !(await page.$('.verdict')); k++) {
      if (await page.$('#run-week')) await page.click('#run-week');
      else if (await page.$('#accept-rest')) await page.click('#accept-rest');
      else if (await page.$('#run-booker, #approve-run, #call-lock, #back-to-call')) await runCards(page);
      await page.waitForSelector('.verdict, #run-week, #accept-rest, #run-booker, #approve-run', { timeout: 120000 });
    }
    await page.waitForSelector('.verdict', { timeout: 120000 });
    const end = await page.evaluate(() => ({ heading: document.querySelector('#desk-title')?.textContent ?? '', pic: document.querySelector('#end-champion svg')?.getAttribute('aria-label') ?? '',
      goals: [...document.querySelectorAll('#end-goals .goal')].map((g) => g.textContent), crown: document.querySelector('#end-crowning')?.textContent ?? '', defense: document.querySelector('#end-defense')?.textContent ?? '' }));
    await ctx.close();
    check(/never had a champion/.test(start.intro) && start.goals === 3 && start.form && start.on === false && start.prio === 'commission' && /bare place where a champion's photograph would hang/.test(bare) && /bare place on the office wall/.test(wall0) && /hanging by its strap/.test(wall1)
      && /championship is announced this week/.test(stop1) && office.on === true && office.name === 'Heavyweight Championship' && office.dates.length >= 2 && office.dates.some((d) => /week 21$/.test(d)) && office.when === '21' && office.prio === 'commission'
      && /no first defense/.test(warn) && /announced the Heavyweight Championship/.test(announced) && cands.length >= 2
      && /first champion is crowned this Saturday/.test(stop2) && prio2 === 'crowning' && titled === 'For the vacant Heavyweight Championship' && champ.length > 0 && /on a table at ringside/.test(inside) && /First Champion to Be Crowned/i.test(bill) && ring.kind === 'belt' && ring.label === 'A first champion' && ring.head.startsWith(`${champ}, `) && lineageNight
      && /^(The territory has its champion|The first defense fell short)$/.test(end.heading) && end.pic.includes(champ) && end.goals.length === 3 && /^✓Crown the first champion/.test(end.goals[0]) && /%/.test(end.crown) && /%/.test(end.defense) && errors.length === 0,
      `the First Champion: announced at the April Saturday, crowned by the player's pairing on crowning night, judged at the third Saturday (${JSON.stringify({ start, bare, stop1, office, warn, announced: announced.slice(0, 120), cands: cands.length, wall0, wall1, inside, bill: /First Champion to Be Crowned/i.test(bill), ring, lineageNight, stop2, prio2, pair, titled, champ, end, errors })})`);
  }
  // 101. Wrestling on Channel 6 (D166, D172): New Game offers it; it opens in January with the station's dates in the
  // intro, goals and masthead. Play ahead stops after the offer (a letter in the Inbox) and before the first episode;
  // that week, after the cards, the desk has the Channel 6 step with the booker's pick ready. The owner's own pick airs:
  // the receipt, the rundown and the Books show it. Once ten episodes have aired (the oldest archived), a reload and a
  // forced rebuild keep the Books exactly, the first episode still the owner's pick; the next loop card notes the aired
  // rematches; the station's letters and the judged table give scores to two decimals (the channel-6 review). Played on, it stops for each letter and ends after September's big
  // show with the station's decision, the house and the money.
  // Under ?legacy (I240): the station's renewal there has room for the owner's no-bout first episode; under Feud-first
  // the booker's own pilot clears the bar by 0.04, and this check needs the show still on the air at week 27.
  {
    const { ctx, page, errors } = await fresh(browser);
    await page.goto(PAGE + '?legacy');
    await page.click('#new-game');
    await page.click('#scenario-channel-6');
    await page.click('#start-scenario');
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    const goals0 = await goalsRead(page, () => [...document.querySelectorAll('#tv-goals .goal')].map((g) => g.textContent), '#tv-goals');
    const start = await page.evaluate((goals) => ({ intro: document.querySelector('#intro-tv')?.textContent ?? '', goals, mast: document.querySelector('#mast-tv')?.textContent ?? '' }), goals0);
    if (await page.$('#intro-close')) await page.click('#intro-close');
    const ahead = async () => {
      await page.click('#tab-home');
      await page.click('#play-ahead summary');
      await page.selectOption('#play-target', await page.$$eval('#play-target option', (os) => os.at(-1).value));
      await page.click('#play-go');
      await page.waitForSelector('#recap', { timeout: 180000 });
      return page.textContent('#recap');
    };
    const stop1 = await ahead();
    await page.click('#tab-inbox');
    const letter = await page.$$eval('.item.tv_letter', (es) => es.map((e) => e.textContent).join(' | '));
    await toWeek(page);
    const station = await page.textContent('#station').catch(() => '');
    const stop2 = await ahead();
    await deskOpen(page);
    const prio = await page.evaluate(() => document.querySelector('#office-priority')?.dataset.kind ?? null);
    await page.click('#confirm-owner');
    await runCards(page);
    await page.waitForSelector('#broadcast', { timeout: 60000 });
    const desk = await page.evaluate(() => ({ title: document.querySelector('#desk-title')?.textContent ?? '', lead: document.querySelector('#broadcast .lead')?.textContent ?? '',
      bouts: document.querySelectorAll('#broadcast-bout input[type=radio]').length, voices: document.querySelectorAll('#bc-voice option').length, booker: document.querySelector('#broadcast-air')?.textContent ?? '',
      step: [...document.querySelectorAll('.steps li')].map((l) => l.textContent).join(' › '), advice: document.querySelector('#broadcast .advice')?.textContent ?? '',
      // The Channel 6 review: the pilot's phase, and a shortlist with what each airs, the audience it could draw and what it helps.
      phase: document.querySelector('#broadcast-phase')?.textContent ?? '',
      // One status line, the judging weeks said once, and the explainer open on the first airing (TEXT-PLAN §4).
      renewal: (document.querySelector('#broadcast')?.innerText.match(/decided by weeks 21–26|judged weeks 21–26/g) ?? []).length, stakesOpen: document.querySelector('#broadcast-stakes')?.open ?? null,
      options: [...document.querySelectorAll('#broadcast-options .bc-option')].map((b) => ({ id: b.id, title: b.querySelector('b')?.textContent ?? '', booker: !!b.querySelector('.badge'), on: b.getAttribute('aria-pressed'), out: b.querySelector('.bc-o-outlook')?.textContent ?? '', helps: b.querySelector('.bc-o-helps')?.textContent ?? '' })),
      folded: !document.querySelector('#broadcast-more')?.open, words: document.body.innerText }));
    await page.click('#broadcast-more summary');
    await page.click('#bc-bout-none');
    const voice = await page.$$eval('#bc-voice option', (os) => os.at(-2).value);
    await page.selectOption('#bc-voice', voice);
    const mine = await page.textContent('#broadcast-air');
    await page.click('#broadcast-air');
    await page.waitForSelector('#run-week', { timeout: 60000 });
    const receipt = await page.textContent('#receipt');
    await page.click('#run-week');
    await page.waitForSelector('#see-results, #results-continue', { timeout: 120000 });
    if (await page.$('#results-continue')) await page.click('#results-continue');
    if (await page.$('#see-results')) await page.click('#see-results');
    const rundown = await page.$eval('[id$="tv-line"]', (e) => e.textContent).catch(() => '');
    await page.click('#tab-books');
    const books = await page.evaluate(() => ({ money: document.querySelector('#tv-money')?.textContent ?? '', rows: document.querySelectorAll('#tv-table tr').length, words: document.body.innerText }));
    // A long run's broadcasts survive a reload and a forced rebuild (Codex channel-6 review): once ten episodes have
    // aired the oldest are archived, and the rebuild replays the owner's own first pick.
    const tvNow = async () => {
      await page.click('#tab-home');
      const goal = await page.$eval('#tv-goals .goal', (e) => e.textContent).catch(() => '');
      await page.click('#tab-books');
      const b = await page.evaluate(() => ({ money: document.querySelector('#tv-money')?.textContent ?? '', rows: [...document.querySelectorAll('#tv-table tr')].map((r) => r.textContent),
        mean: document.querySelector('#tv-judged-mean')?.textContent ?? '', need: document.querySelector('#tv-need')?.textContent ?? '', known: document.querySelector('#tv-known')?.textContent ?? '',
        auditions: document.querySelectorAll('#tv-auditions-table tr').length }));
      await page.click('#tab-home');
      return { ...b, goal };
    };
    const keep = async (before) => {
      await toWeek(page);
      const known = await page.$eval('#station-known', (e) => e.textContent).catch(() => '');
      await page.reload();
      await continueRun(page);
      await page.waitForSelector('#confirm-owner', { timeout: 60000 });
      const reloaded = await tvNow();
      await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('payoff-road-to-december')); s.engine = '0.16.0'; s.world.identity.constantsHash = 'older'; localStorage.setItem('payoff-road-to-december', JSON.stringify(s)); });
      await page.reload();
      await page.waitForSelector('#load-game');
      await page.click('#load-game');
      await page.click('#load-auto');
      await page.waitForSelector('#confirm-owner', { timeout: 180000 });
      const rebuiltNote = /rebuilt on this version/.test(await page.textContent('#app'));
      const rebuilt = await tvNow();
      // A week at the cards: the loop card's forecast notes a pairing Channel 6 aired in the last two weeks.
      await page.click('#confirm-owner');
      await page.waitForSelector('#run-booker, #approve-run', { timeout: 60000 });
      const rematch = await page.$eval('#loop-tv', (e) => e.textContent).catch(() => '');
      // Consider for TV (the Channel 6 review): a loop bout marked in the builder says what airing its finish does, and
      // starts the desk as the owner's pick beside the booker's.
      await page.click('#book-main');
      await page.waitForSelector('#loop-card.builder');
      // the matchups say which pairs Channel 6 aired lately, and how
      const tags = await page.$$eval('#quick-picks .quick-pick', (els) => els.filter((e) => e.querySelector('.mu-tv')).map((e) => [e.querySelector('b')?.textContent ?? '', e.querySelector('.mu-tv').textContent]));
      await page.click('#loop-card button[id^="quick-book-"]');
      await page.waitForSelector('#tv-consider');
      await page.click('#tv-consider');
      const flag = await page.evaluate(() => ({ pressed: document.querySelector('#tv-consider')?.getAttribute('aria-pressed'), effect: document.querySelector('#tv-consider-effect')?.textContent ?? '', pair: document.querySelector('#bout-details .bout-head')?.textContent ?? '' }));
      for (const st of ['winner', 'finish', 'minutes']) {
        if (await page.$(`#step-${st} .step-opt[aria-pressed="true"]`)) continue;
        await ((await page.$(`#step-${st} .step-opt:has(.booker-call)`)) ?? (await page.$(`#step-${st} .step-opt`))).click();
      }
      await page.click('#lock-bout');
      await page.click('#complete-card');
      await page.waitForSelector('#loop-card:not(.builder)');
      let flagDesk = null;
      for (let k = 0; k < 12; k++) {
        if (await page.$('#run-week')) { await page.click('#run-week'); break; }
        if (await page.$('#broadcast-air')) {
          flagDesk ??= await page.evaluate(() => ({ marks: [...document.querySelectorAll('.bc-option')].map((b) => [b.id, b.querySelector('.badge')?.textContent ?? '', b.getAttribute('aria-pressed')]), speakers: document.querySelectorAll('#broadcast-speakers input[type=radio]').length, facts: document.querySelector('#broadcast-speakers .bc-effect')?.textContent ?? '', stakesOpen: document.querySelector('#broadcast-stakes')?.open ?? null }));
          await page.click('#broadcast-air');
        }
        // the owner's own cards, not the booker's for the rest (that keeps his broadcast pick)
        else if (await page.isVisible('#run-booker').catch(() => false) || await page.isVisible('#approve-run').catch(() => false)) await runCards(page);
        else if (await page.$('#accept-rest')) await page.click('#accept-rest');
        await page.waitForSelector('#run-week, #broadcast-air, #accept-rest, #run-booker, #approve-run', { timeout: 120000 });
      }
      await page.waitForSelector('#see-results, #results-continue', { timeout: 120000 });
      if (await page.$('#results-continue')) await page.click('#results-continue');
      if (await page.$('#see-results')) await page.click('#see-results');
      return { before, reloaded, rebuilt, rebuiltNote, known, rematch, tags, flag, flagDesk };
    };
    // At each stop, the station's letters and the Books' judged episodes (the pilot's, while it runs).
    const stops = [], judged = [];
    let kept = null, review = '';
    await page.click('#tab-home');
    for (let k = 0; k < 6 && !(await page.$('.verdict')) && (await page.$('#play-ahead')); k++) {
      stops.push(await ahead());
      // A week may open on the call of its main event (BACKLOG 78): the Office folds to one line above it.
      if (await page.$('.verdict') || !(await page.$('#confirm-owner, #call'))) continue;
      await page.click('#tab-inbox');
      review += await page.$$eval('.item.tv_letter', (es) => es.map((e) => e.textContent).join(' | '));
      const b = await tvNow();
      if (b.need) judged.push({ mean: b.mean, need: b.need, goal: b.goal, auditions: b.auditions });
      if (!kept && b.rows.length >= 11) kept = await keep(b);
    }
    for (let k = 0; k < 10 && !(await page.$('.verdict')); k++) {
      if (await page.$('#run-week')) await page.click('#run-week');
      else if (await page.$('#broadcast-air')) await page.click('#broadcast-air');
      else if (await page.$('#accept-rest')) await page.click('#accept-rest');
      else if (await page.$('#run-booker, #approve-run, #call-lock, #back-to-call')) await runCards(page);
      else if (await page.$('#call-lock')) await takeCall(page);
      else if (await page.$('#confirm-owner')) await page.click('#confirm-owner');
      await page.waitForSelector('.verdict, #run-week, #broadcast-air, #accept-rest, #run-booker, #approve-run, #call-lock', { timeout: 120000 });
    }
    await page.waitForSelector('.verdict', { timeout: 120000 });
    const end = await page.evaluate(() => ({ heading: document.querySelector('#desk-title')?.textContent ?? '', goals: [...document.querySelectorAll('#end-goals .goal')].map((g) => g.textContent),
      station: document.querySelector('#end-station')?.textContent ?? '', house: document.querySelector('#end-house')?.textContent ?? '' }));
    await ctx.close();
    check(/Channel 6 is watching/.test(start.intro) && start.goals.length === 3 && /renewal at week 26/.test(start.goals[0]) && /\$7,000/.test(start.goals[1]) && /To the station's offer/.test(start.mast)
      && /letter is in the Inbox/.test(stop1) && /we would carry one bout and one interview each week/.test(letter) && /pilot starts in week 14/.test(station)
      && /carries its first broadcast this week/.test(stop2) && prio === 'tv'
      && desk.title === 'Channel 6\'s broadcast' && /goes out live .+ for broadcast 1 of the pilot/.test(desk.lead) && desk.bouts >= 3 && desk.voices >= 4 && /booker's pick/.test(desk.booker) && /Channel 6/.test(desk.step) && /your booker/.test(desk.advice)
      && desk.phase.startsWith('Early pilot · Trial broadcasts') && desk.renewal === 1 && desk.stakesOpen === true && desk.folded && desk.options.length === 3 && desk.options[0].booker && desk.options[0].on === 'true'
      && desk.options.every((o) => /^Audience about [\d.]+(–[\d.]+)?$/.test(o.out)) && desk.options.every((o) => ['Settles a pairing', 'Keeps the rematch open', 'Interview only'].includes(o.title)) && new Set(desk.options.map((o) => o.id)).size === 3
      && desk.options[2].title === 'Interview only' && /^Keeps every finish off TV · \$200 net pilot cost/.test(desk.options[2].helps)
      && /Air your pick/.test(mine) && /no bout/.test(receipt) && /Channel 6/.test(receipt) && /no bout/.test(rundown) && /Audience/.test(rundown) && !/booker's pick/.test(rundown)
      && /1 broadcast:/.test(books.money) && books.rows === 2
      // The page speaks 1952 television (D206): live broadcasts, trial broadcasts and the station's fee; nothing taped.
      && ![desk.words, books.words, rundown].some((t) => /\btap(e|es|ed|ing)\b|audition|pilot fee|\bepisodes?\b/i.test(t))
      && stops.some((s) => /letter is in the Inbox/.test(s))
      && kept && kept.before.rows.length >= 11 && JSON.stringify(kept.reloaded) === JSON.stringify(kept.before) && kept.rebuiltNote && JSON.stringify(kept.rebuilt) === JSON.stringify(kept.before)
      && /no bout/.test(kept.before.rows.at(-1)) && /talks/.test(kept.before.rows.at(-1)) && /settled it .*% in /.test(kept.rematch) && /Known from television/.test(kept.before.known) && kept.known.length > 0
      && kept.flag && kept.flag.pressed === 'true' && /^If it airs( with the booker's finish)?: .+\. After the cards it starts on the broadcast desk as your pick, beside the booker's\.$/.test(kept.flag.effect)
      && kept.flagDesk && kept.flagDesk.stakesOpen === false && kept.flagDesk.marks.length >= 1 && (kept.flagDesk.marks[0][0] === 'bc-option-yours' ? kept.flagDesk.marks[0][1] === 'Your pick' && kept.flagDesk.marks[0][2] === 'true' && kept.flagDesk.marks.some((m) => m[0] === 'bc-option-booker') : kept.flagDesk.marks[0][0] === 'bc-option-booker')
      && kept.flagDesk.speakers >= 2
      && kept.tags.length >= 1 && kept.tags.every(([pair, tag]) => / vs /.test(pair) && /^ (Settled|Built) on Channel 6 (last week|two weeks ago)$/.test(tag))
      && /^Channel 6 aired .+\. Audience \d+\.\d, (over|under) the 20\.50 the station wants: .+Live Mon from /.test(rundown.trim())
      && /With \w+ programs on the air/.test(review) && /your trial programs have averaged an audience of \d+\.\d\d.*we judge the six programs from the week of .+ through the week of .+, and renew if they average 20\.50 or better/.test(review)
      && judged.length > 0 && judged.every((j) => (!j.mean || /^\d+\.\d\d$/.test(j.mean)) && /need to average|averag/.test(j.need))
      // One renewal count (D184): the Office's goal and the Books say the same "N of 6 counted", and the earlier episodes are auditions.
      && judged.every((j) => { const m = j.need.match(/^\d of 6 counted(?: · \d+\.\d\d average)?/); return m ? j.goal.includes(m[0]) && j.auditions > 1 : /^Trial broadcasts/.test(j.need); }) && /an audience of \d+\.\d\d over weeks 21–26 against \d+\.\d\d$/.test(end.goals[0]) && /\d+\.\d\d against \d+\.\d\d/.test(end.station)
      && /^(Wrestling stays on Channel 6|Channel 6 passed|On the air, .+)$/.test(end.heading) && end.goals.length === 3 && /Channel 6's renewal/.test(end.goals[0]) && /(Renewed|Passed)/.test(end.station) && /\$/.test(end.house) && errors.length === 0,
      `Wrestling on Channel 6: the offer, the first broadcast at the desk with the owner's pick, the rundown and the Books, then the station's decision and September's verdict (${JSON.stringify({ start, stop1, letter: letter.slice(0, 160), station, stop2, prio, desk: { ...desk, words: (desk.words.match(/.{0,60}(\btap(e|es|ed|ing)\b|audition|pilot fee|\bepisodes?\b).{0,60}/gi) ?? []) }, mine, receipt: receipt.slice(0, 300), rundown, books: { ...books, words: (books.words.match(/.{0,60}(\btap(e|es|ed|ing)\b|audition|pilot fee|\bepisodes?\b).{0,60}/gi) ?? []) }, stops, judged, review: review.slice(0, 600), kept, end, errors })})`);
  }
  // 102. The review after I218. The Books are dated by their last closed week, and Circuit returns leads with one
  // observation (no list of every town's percentage). The Feuds table says when a pair's feud has just ended (under
  // Ended, "Week 47 · blown off"), and Start a feud lists that pair as cooling down instead of calling it new (Book a
  // Feud's "Restart feud · ended last week" until D209). In the Show File, the selected piece's tab is in the file's dark
  // ink with an oxblood underline, in either theme.
  // Retired (D209): Book a Feud's Payoff column naming the common date once. The panel went; the table gives each row
  // its own next payoff date (check 121 holds it to the fold's).
  {
    const { ctx, page, errors } = await fresh(browser);
    await page.click('#new-game');
    await page.click('#start-scenario');
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    if (await page.$('#intro-close')) await page.click('#intro-close');
    await page.click('#play-ahead summary');
    await page.selectOption('#play-target', await page.$$eval('#play-target option', (os) => os[Math.min(3, os.length - 1)].value));
    await page.click('#play-go');
    await page.waitForSelector('#recap', { timeout: 180000 });
    await page.click('#tab-books');
    const books = await page.evaluate(() => ({ week: document.querySelector('#ledger-week')?.textContent ?? '', said: document.querySelector('#books-visits-said')?.textContent ?? '',
      header: document.querySelector('header.topbar')?.textContent?.slice(0, 120) ?? '' }));
    // Then week 48, the week after a big Saturday's blowoffs, for a feud that just ended. Under the style rules (I240)
    // Harbor City is Feud-first and keeps week 43's hot feuds going, so none ended there; week 47's Saturday blows
    // three off (I241).
    await page.click('#tab-home');
    for (let k = 0; k < 6 && Number(await page.textContent('#mast-week')) < 48; k++) {
      await page.click('#play-ahead summary');
      await page.selectOption('#play-target', await page.$$eval('#play-target option', (os) => (os.find((o) => /^Week 48\b/.test(o.textContent)) ?? os.at(-1)).value));
      await page.click('#play-go');
      await page.waitForSelector('#recap', { timeout: 180000 });
    }
    const lastWeek = Number(await page.textContent('#mast-week')) - 1;
    await page.click('#tab-feuds');
    await page.click('#feuds-board-chip-ended');
    const ended = await page.$$eval('#feuds-board-body tbody tr[id^="feud-row-"]', (rs) => rs.map((r) => ({ pair: r.id.replace('feud-row-', ''), text: r.textContent.replace(/\s+/g, ' ') })));
    const justEnded = ended.filter((x) => new RegExp(`Ended ?Week ${lastWeek} · blown off`).test(x.text));
    await page.click('#feuds-board-chip-ended');
    await page.click('#feud-start');
    await page.waitForSelector('#feud-start-table');
    for (let k = 0; k < 20 && (await page.$('#feud-start-table-more')); k++) await page.click('#feud-start-table-more');
    const restart = await page.$$eval('#feud-start-table tbody tr', (rs, pairs) => rs.map((r) => ({ pair: (r.querySelector('button[id^="feud-start-pick-"]')?.id ?? '').replace('feud-start-pick-', ''), text: r.textContent.replace(/\s+/g, ' ') }))
      .filter((x) => pairs.includes(x.pair)), justEnded.map((x) => x.pair));
    await page.click('#feud-start-close');
    const feuds = { lastWeek, justEnded: justEnded.map((x) => x.text.slice(0, 90)), restart: restart.map((x) => x.text.slice(0, 110)) };
    await page.click('#tab-books');
    const bill = await page.$('[id^="books-bill-"]');
    const tabs = [];
    if (bill) {
      for (const scheme of ['light', 'dark']) {
        await page.emulateMedia({ colorScheme: scheme });
        await page.click('[id^="books-bill-"]');
        await page.waitForSelector('#sf-program-tab');
        await page.click('#sf-program-tab');
        tabs.push(await page.$eval('#sf-program-tab', (e) => { const s = window.getComputedStyle(e); return { scheme: window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light', color: s.color, line: s.borderBottomColor, bg: s.backgroundColor, other: window.getComputedStyle(document.querySelector('#sf-ticket-tab')).color }; }));
        await page.keyboard.press('Escape');
        await page.waitForSelector('#sf-program-tab', { state: 'detached' }).catch(() => {});
      }
    }
    await ctx.close();
    const ink = (x) => x.color === 'rgb(36, 35, 35)' && x.line === 'rgb(116, 47, 53)' && x.other !== x.color;
    check(/^Last closed week\s*Week \d+/.test(books.week)
      && /^.+ ((each )?(gained|lost) \d+ percentage points? on the visit before|drew the same house as the visit before|sold out)/.test(books.said) && /lightest house|sold out/.test(books.said)
      && (books.said.match(/\d+%/g) ?? []).length <= 1 && (books.said.match(/\. /g) ?? []).length <= 1
      && justEnded.length >= 1 && restart.length >= 1 && restart.every((x) => /Cooling down: only you can start it/.test(x.text) && /\d\.\d\d/.test(x.text))
      && tabs.length === 2 && tabs.every(ink) && errors.length === 0,
      `the Books are dated by their last closed week and lead the circuit with one observation; the Feuds table shows a feud blown off last week under Ended, and Start a feud lists that pair as cooling down, not new; the Show File's selected tab is dark ink on cream in both themes (${JSON.stringify({ books, feuds, tabs })})`);
  }
  // 103. The sandbox's station (D174): a new sandbox run hears from Channel 6 once Harbor City draws. Play ahead stops
  // when its letter is in and won't answer for the owner, though the stop offers Accept, Decline or the Office (the
  // channel-6 review); the Office dates the pilot; the Office asks Accept or Decline (no answer is a no) and the
  // commit line says which. Accepted, Play ahead stops before the first episode; that week the Office can take the show
  // off the air after its episode, with no fee. The Inbox has the letters, and the Books say when the station may write
  // again.
  {
    const { ctx, page, errors } = await fresh(browser);
    await page.click('#new-game');
    await page.click('#scenario-sandbox-year');
    await page.click('#start-scenario');
    await page.waitForSelector('#draft-start', { timeout: 60000 });
    await page.click('#draft-start');
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    if (await page.$('#intro-close')) await page.click('#intro-close');
    const ahead = async () => {
      await page.click('#tab-home');
      await page.click('#play-ahead summary');
      await page.selectOption('#play-target', await page.$$eval('#play-target option', (os) => os.at(-1).value));
      await page.click('#play-go');
      await page.waitForSelector('#recap', { timeout: 240000 });
      return page.textContent('#recap');
    };
    // Play ahead also pauses for a new champion; on to the station's stop.
    let stop1 = '';
    for (let k = 0; k < 8 && !/offer|Stopped at/.test(stop1); k++) stop1 = await ahead();
    const again = await ahead();
    const answers = await page.evaluate(() => ['#recap-accept', '#recap-decline', '#recap-office'].map((s) => !!document.querySelector(s)));
    await deskOpen(page);
    const office = await page.evaluate(() => ({ dates: document.querySelector('#tv-offer-dates')?.textContent ?? '', prio: document.querySelector('#office-priority')?.dataset.kind ?? null, prioText: document.querySelector('#office-priority')?.textContent ?? '',
      terms: document.querySelector('#tv-offer-terms')?.textContent ?? '', help: document.querySelector('#tv-offer-help')?.textContent ?? '', line: document.querySelector('#owner-commit-line')?.textContent ?? '',
      checked: [...document.querySelectorAll('#tv-answer input')].filter((i) => i.checked).length, confirm: document.querySelector('#confirm-owner')?.disabled ?? null,
      delegate: document.querySelector('#delegate-tv')?.textContent ?? '', handoff: !!document.querySelector('#delegate-run, #accept-rest') }));
    await page.click('#tab-inbox');
    const offerLetter = await page.$$eval('.item.tv_letter', (es) => es.map((e) => e.textContent).join(' | '));
    await page.click('#tab-home');
    await page.click('#tv-accept');
    const accepted = await page.textContent('#owner-commit-line');
    // Through the rest of the week, whatever it asks (a big show's main event, the broadcast), to its results.
    const finishWeek = async () => {
      for (let k = 0; k < 12; k++) {
        if (await page.$('#run-week')) { await page.click('#run-week'); break; }
        if (await page.$('#broadcast-air')) await page.click('#broadcast-air');
        else if (await page.$('#accept-rest')) await page.click('#accept-rest');
        else if (await page.$('#run-booker, #approve-run, #call-lock, #back-to-call')) await runCards(page);
        await page.waitForSelector('#run-week, #broadcast-air, #accept-rest, #run-booker, #approve-run', { timeout: 120000 });
      }
      await page.waitForSelector('#see-results, #results-continue', { timeout: 120000 });
      if (await page.$('#results-continue')) await page.click('#results-continue');
      if (await page.$('#see-results')) await page.click('#see-results');
    };
    await page.click('#confirm-owner');
    await finishWeek();
    let stop2 = '';
    for (let k = 0; k < 4 && !/first broadcast|Stopped at/.test(stop2); k++) stop2 = await ahead();
    await takeRenewals(page);
    // A week that opens on the call folds the Office to one line (BACKLOG 78); open it to read the show's box.
    if (await page.$('#office-change')) { await page.click('#office-change'); await page.waitForSelector('#confirm-owner'); }
    const air = await page.evaluate(() => ({ prio: document.querySelector('#office-priority')?.dataset.kind ?? null, box: !!document.querySelector('#tv-off'), offer: !!document.querySelector('#tv-offer') }));
    await page.click('#tv-off');
    const off = await page.evaluate(() => ({ help: document.querySelector('#tv-off-help')?.textContent ?? '', cost: document.querySelector('#tv-off-cost')?.textContent ?? '', line: document.querySelector('#owner-commit-line')?.textContent ?? '' }));
    await page.click('#confirm-owner');
    await finishWeek();
    const rundown = await page.$eval('[id$="tv-line"]', (e) => e.textContent).catch(() => '');
    const nextOffice = await page.evaluate(() => ({ box: !!document.querySelector('#tv-off') }));
    await page.click('#tab-inbox');
    const letters = await page.$$eval('.item.tv_letter', (es) => es.map((e) => e.textContent).join(' | '));
    await page.click('#tab-books');
    const books = await page.evaluate(() => ({ money: document.querySelector('#tv-money')?.textContent ?? '', status: document.querySelector('#tv-status')?.textContent ?? '' }));
    await ctx.close();
    check(/Stopped at .*offer is in the Inbox\./.test(stop1) && /needs your answer first/.test(again)
      && answers.every(Boolean) && /First broadcast .*week 14 of \d{4}/.test(office.dates) && /The whole pilot \d+ broadcasts\. Pilot (?:(?:costs|pays) us \$[\d,]+ a week · \$[\d,]+ over \d+ weeks|breaks even)/.test(office.dates) && /Its decision at the end of week \d+ of \d{4}/.test(office.dates)
      && office.prio === 'tv-offer' && /accept or decline/.test(office.prioText) && /weekly pilot from week 14/.test(office.terms) && /13-week seasons/.test(office.terms) && /Accept or decline to go on to the cards/.test(office.help) && office.checked === 0 && /Answer Channel 6's offer first/.test(office.line) && office.confirm === true && /needs your answer at the Office first/.test(office.delegate) && !office.handoff
      && /caught our attention/.test(offerLetter) && /answer this week/.test(offerLetter) && /accept Channel 6's pilot/i.test(accepted)
      && /carries its first broadcast this week/.test(stop2) && air.prio === 'tv' && air.box && !air.offer
      && /No fee to leave/.test(off.help) && /won't write again before week \d+ of \d{4}/.test(off.help) && /still airs and/.test(off.cost) && /take the show off the air after this week/i.test(off.line) && /Audience/.test(rundown) && !nextOffice.box
      && /glad to have you with us/.test(letters) && /this week's broadcast was the last/.test(letters) && /1 broadcast:/.test(books.money) && /you took it off the air/.test(books.money) && /may write again from week \d+/.test(books.status)
      && errors.length === 0,
      `the sandbox's station: the offer stops Play ahead and is answered at the Office, the pilot airs, and the show comes off the air with no fee (${JSON.stringify({ stop1, again, answers, office, offerLetter: offerLetter.slice(0, 200), accepted, stop2, air, off, rundown, nextOffice, letters: letters.slice(0, 300), books, errors })})`);
  }
  // 104. The Records (D162 part 2) and the world cards (D161 second slice). The Records sit in the Books: Best Matches,
  // Biggest Crowds and Peak Star Power, five each, ranked (a tie shares its rank), with no switch in a one-season run; a
  // show opens its night in the week's report and closing comes back to it; a name opens the talent file; a building
  // opens its booking sheet at the report's capacity. The crest opens the promotion's letterhead (1946, its history,
  // what it's known for); the circuit's itinerary lists the five stops Monday to Friday with their seats; each building's
  // sheet has its picture, capacity, next show and houses; a night in the week's report opens its building. A sandbox's
  // letterhead is a company opened that year, with no past.
  {
    const { ctx, page, errors } = await fresh(browser);
    await newRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    if (await page.$('#intro-close')) await page.click('#intro-close');
    await playAheadTo(page, 'Week 46', '#recap');
    await page.click('#tab-books');
    const rec = await page.evaluate(() => {
      const rows = (b) => [...document.querySelectorAll(`#${b} .rec-row`)].map((r) => ({ rank: r.querySelector('.rec-rank').textContent, v: parseFloat(r.querySelector('.rec-value').textContent.replace(/,/g, '')) }));
      return { m: rows('rec-matches'), c: rows('rec-crowds'), s: rows('rec-stars'), toggle: !!document.querySelector('#records-all'), what: document.querySelector('#rec-crowd-0 .rec-what small')?.textContent ?? '' };
    });
    const ordered = (xs) => xs.every((x, k) => k === 0 || (xs[k - 1].v >= x.v && (x.v === xs[k - 1].v) === (x.rank === xs[k - 1].rank)));
    await page.click('#rec-match-0-show');
    await page.waitForSelector('#file-dialog');
    const night = await page.evaluate(() => !!document.querySelector('#file-dialog details.night[open].flash'));
    await page.click('#dialog-close');
    await page.waitForTimeout(80);
    const backTo = await page.evaluate(() => document.activeElement?.id);
    await page.click('#rec-match-0-a');
    const talent = await page.textContent('#card-tab');
    await page.click('#dialog-close');
    const crowdCap = rec.what.match(/of ([\d,]+)/)?.[1]?.replace(/,/g, '');
    await page.click('#rec-crowd-0-venue');
    await page.waitForSelector('#venue-card');
    const sheetCap = (await page.textContent('#venue-capacity')).replace(/,/g, '');
    await page.click('#dialog-close');
    check(rec.m.length === 5 && rec.c.length === 5 && rec.s.length === 5 && [rec.m, rec.c, rec.s].every(ordered) && !rec.toggle
      && night && backTo === 'rec-match-0-show' && /Talent File/.test(talent) && !!crowdCap && crowdCap === sheetCap && errors.length === 0,
      `the Records: three boards of five, ranked with shared ties; a show opens its night and comes back; a name opens the talent file; a building its sheet at the report's capacity (${JSON.stringify({ rec, night, backTo, talent, crowdCap, sheetCap, errors })})`);
    // the world cards
    await page.click('#mast-crest');
    await page.waitForSelector('#promotion-card');
    const promo = await page.evaluate(() => ({ tab: document.querySelector('#card-tab').textContent, founded: document.querySelector('#promo-founded').textContent, known: document.querySelector('#promo-known-1').textContent,
      history: document.querySelector('#promo-history').textContent, best: document.querySelector('#promo-best')?.textContent ?? '' }));
    await page.click('#promo-circuit');
    await page.waitForSelector('#circuit-card');
    const route = await page.$$eval('.wc-stop', (ss) => ss.map((s) => [s.querySelector('.wc-day').firstChild.textContent, s.querySelector('.wc-town b').textContent, s.querySelector('.wc-seats').firstChild.textContent]));
    const towns = await page.evaluate(() => JSON.parse(localStorage.getItem('payoff-road-to-december')).world.towns.map((t) => [t.id, t.name, t.capacity]));
    const sheets = [];
    for (const [id] of towns) {
      await page.click(`#circuit-${id}-venue`);
      await page.waitForSelector('#venue-card');
      sheets.push(await page.evaluate(() => ({ cap: Number(document.querySelector('#venue-capacity').textContent.replace(/,/g, '')), art: !!document.querySelector('#venue-art svg'), next: document.querySelector('#venue-next-show').textContent,
        shows: Number(document.querySelector('#venue-shows')?.textContent ?? 0), tab: document.querySelector('#card-tab').textContent })));
      await page.click('#venue-circuit');
      await page.waitForSelector('#circuit-card');
    }
    await page.click('#dialog-close');
    await page.waitForTimeout(80);
    const crestBack = await page.evaluate(() => document.activeElement?.id);
    // a night in a week's report opens its building
    await page.click('#tab-books');
    await page.click('[id^="books-week-"]');
    await page.waitForSelector('#file-dialog .venue-link');
    const fromReport = await page.$eval('#file-dialog .venue-link', (e) => e.textContent);
    await page.click('#file-dialog .venue-link');
    await page.waitForSelector('#venue-card');
    const reportSheet = await page.textContent('#dialog-title');
    await page.click('#dialog-close');
    const DAYS = ['Mondays', 'Tuesdays', 'Wednesdays', 'Thursdays', 'Fridays'];
    check(/HCW · Letterhead/.test(promo.tab) && promo.founded === '1946' && /Long-running grudges/.test(promo.known) && /Lamplight Classic/.test(promo.history) && / vs /.test(promo.best)
      && route.length === 5 && route.every(([d, n, s], k) => d === DAYS[k] && n === towns[k][1] && s === `${towns[k][2].toLocaleString('en-US')} seats`)
      && sheets.every((x, k) => x.cap === towns[k][2] && x.art && /: (Loop card|Big show|.*Classic)/.test(x.next) && x.shows > 0 && /Booking Sheet/.test(x.tab)) && crestBack === 'mast-crest'
      && !!fromReport && reportSheet === fromReport && errors.length === 0,
      `the world cards: the letterhead, the itinerary's five stops, each building's sheet, and a report's night opening its building (${JSON.stringify({ promo, route, sheets, crestBack, fromReport, reportSheet, errors })})`);
    await ctx.close();
  }
  {
    const { ctx, page, errors } = await fresh(browser);
    await page.click('#new-game');
    await page.click('#scenario-sandbox-year');
    await page.click('#start-scenario');
    await page.waitForSelector('#draft-start', { timeout: 60000 });
    await page.click('#draft-start');
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    if (await page.$('#intro-close')) await page.click('#intro-close');
    await page.click('#mast-crest');
    await page.waitForSelector('#promotion-card');
    const card = await page.evaluate(() => ({ founded: document.querySelector('#promo-founded').textContent, history: document.querySelector('#promo-history').textContent, known: document.querySelector('#promo-known-1').textContent, weeks: document.querySelector('#promo-weeks').textContent, records: !!document.querySelector('#promo-records') }));
    await ctx.close();
    check(card.founded === '1952' && /opened in 1952/.test(card.history) && !/1946/.test(card.history) && /Nothing yet/.test(card.known) && /Nothing run yet/.test(card.weeks) && !card.records && errors.length === 0,
      `a sandbox's letterhead is a company opened that year, with no past (${JSON.stringify({ card, errors })})`);
  }
  // 105. Play ahead answers the station in its stop (the channel-6 review): at the offer's stop, Accept the pilot and
  // play on accepts at the Office for the owner and carries on toward the same target, stopping before the first episode.
  {
    const { ctx, page, errors } = await fresh(browser);
    await page.click('#new-game');
    await page.click('#scenario-sandbox-year');
    await page.click('#start-scenario');
    await page.waitForSelector('#draft-start', { timeout: 60000 });
    await page.click('#draft-start');
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    if (await page.$('#intro-close')) await page.click('#intro-close');
    const ahead = async () => {
      await page.click('#tab-home');
      await page.click('#play-ahead summary');
      await page.selectOption('#play-target', await page.$$eval('#play-target option', (os) => os.at(-1).value));
      await page.click('#play-go');
      await page.waitForSelector('#recap', { timeout: 240000 });
      return page.textContent('#recap');
    };
    let stop1 = '';
    for (let k = 0; k < 8 && !/offer|Stopped at/.test(stop1); k++) stop1 = await ahead();
    const offer = await page.$eval('#recap-offer', (e) => e.textContent).catch(() => '');
    await page.click('#recap-accept');
    // The accepted run carries on toward the target; another stop on the way (a new champion crowned, say) is played
    // past by hand, as the owner would, until the first episode's week.
    await page.waitForFunction((prev) => { const t = document.querySelector('#recap')?.textContent ?? ''; return /Played \d+ weeks?/.test(t) && t !== prev && !document.querySelector('#recap-accept'); }, stop1, { timeout: 240000 });
    let stop2 = await page.textContent('#recap');
    for (let k = 0; k < 4 && !/first broadcast/.test(stop2); k++) stop2 = await ahead();
    await takeRenewals(page);
    if (await page.$('#office-change')) { await page.click('#office-change'); await page.waitForSelector('#confirm-owner'); }
    const air = await page.evaluate(() => ({ box: !!document.querySelector('#tv-off'), offer: !!document.querySelector('#tv-offer'), cost: document.querySelector('#tv-off-cost')?.textContent ?? '' }));
    await page.click('#tab-inbox');
    const letters = await page.$$eval('.item.tv_letter', (es) => es.map((e) => e.textContent).join(' | '));
    const answered = await page.evaluate(() => (JSON.parse(localStorage.getItem('payoff-road-to-december')).log ?? []).some((e) => e.answers?.owner?.television === 'accept'));
    await ctx.close();
    check(/offer is in the Inbox/.test(stop1) && /weekly pilot from week 14 of \d{4}, and its decision at the end of .+\. Pilot costs us \$200 a week · \$2,600 over 13 weeks\./.test(offer) && /carries its first broadcast this week/.test(stop2)
      && air.box && !air.offer && /still airs and/.test(air.cost) && /glad to have you with us/.test(letters) && answered && errors.length === 0,
      `Play ahead's stop accepts the pilot and plays on to the first episode (${JSON.stringify({ stop1: stop1.slice(-200), offer, stop2: stop2.slice(-200), air, letters: letters.slice(0, 200), answered, errors })})`);
  }
  // 106. The Show File after a big show (I225): a big-show week the player runs opens on its Show File, over the results,
  // the arena waiting behind it; On to the results closes it onto the results. Play ahead across a big show doesn't
  // open it. Opened by hand, it says nothing of going on, and its Don't open box turns the auto-open off: the Classic
  // then goes straight to its results.
  {
    const { ctx, page, errors } = await fresh(browser);
    await newRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    if (await page.$('#intro-close')) await page.click('#intro-close');
    const revealedNow = () => page.evaluate(() => (JSON.parse(localStorage.getItem('payoff-road-to-december')).revealed ?? []).length);
    // Run this week by hand to its results, whatever it asks, without passing the Show File.
    const runIt = async () => {
      for (let k = 0; k < 14; k++) {
        if (await page.$('#run-week')) { await page.click('#run-week'); break; }
        if (await page.$('#renewal-accept')) await page.click('#renewal-accept');
        else if (await page.$('#confirm-owner')) await page.click('#confirm-owner');
        else if (await page.$('#broadcast-air')) await page.click('#broadcast-air');
        else if (await page.$('#accept-rest')) await page.click('#accept-rest');
        else if (await page.$('#run-booker, #approve-run, #call-lock, #back-to-call')) await runCards(page);
        await page.waitForSelector('#run-week, #broadcast-air, #accept-rest, #run-booker, #approve-run, #confirm-owner, #renewal-accept', { timeout: 120000 });
      }
    };
    await playAheadTo(page, 'Week 44 ', '#recap');
    const acrossBig = !!(await page.$('#file-dialog'));
    await playAheadTo(page, 'Week 47 ', '#recap');
    await toWeek(page);
    const before = await revealedNow();
    await runIt();
    await page.waitForSelector('#sf-continue', { timeout: 120000 });
    const auto = await page.evaluate(() => ({ open: !!document.querySelector('dialog#file-dialog[open].show-file'), title: document.querySelector('#dialog-title')?.textContent ?? '',
      tally: !!document.querySelector('.sf-after'), behind: !!document.querySelector('#results-screen'), box: document.querySelector('#sf-auto')?.checked ?? null,
      onward: document.querySelector('#sf-continue')?.textContent ?? '' }));
    const during = await revealedNow();
    await page.click('#sf-continue');
    await page.waitForSelector('#file-dialog', { state: 'detached' });
    await page.waitForTimeout(300);
    const closed = await page.evaluate(() => ({ focus: document.activeElement?.id ?? '', results: !!document.querySelector('#results-screen') }));
    const after = await revealedNow();
    await page.click('#results-bill');
    await page.waitForSelector('#sf-auto');
    const byHand = await page.evaluate(() => ({ onward: !!document.querySelector('#sf-continue'), box: document.querySelector('#sf-auto').checked }));
    await page.click('#sf-auto');
    await page.click('#dialog-close');
    const stored = await page.evaluate(() => localStorage.getItem('payoff-show-file-auto'));
    await playAheadTo(page, 'Week 51 ', '#recap');
    await toWeek(page);
    await runIt();
    await page.waitForSelector('#results-screen, .verdict', { timeout: 120000 });
    const classic = !!(await page.$('#file-dialog'));
    await ctx.close();
    check(!acrossBig && auto.open && /Saturday night/.test(auto.title) && auto.tally && auto.behind && auto.box === false && /On to the results/.test(auto.onward)
      && during === before && after > before && closed.results && closed.focus === 'results-bill'
      && !byHand.onward && byHand.box === false && stored === 'off' && !classic && errors.length === 0,
      `the Show File opens after a big show you run, over the results, and closes onto them; Play ahead and the Don't open box skip it (${JSON.stringify({ acrossBig, auto, before, during, after, closed, byHand, stored, classic, errors })})`);
  }
  // 107. Prepared test positions (D176): the title's Playtests prepare Channel 6's first broadcast from its seed under a
  // separate autosave; the banner names the test and asks its question; the desk shows each option's audience; Back to
  // my game returns to the title with the player's own game untouched (Continue still opens it at its week), and the
  // test resumes where it was left. The title carries the build stamp.
  {
    const { ctx, page, errors } = await fresh(browser);
    await newRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    await page.click('#to-menu');
    await page.waitForSelector('#new-game');
    const ownBefore = await page.evaluate(() => localStorage.getItem('payoff-road-to-december'));
    const stamp = await page.$eval('#build-stamp', (e) => e.textContent);
    await page.click('#playtests summary');
    await page.click('#playtest-open-c6-w14');
    await page.waitForSelector('#test-banner', { timeout: 120000 });
    const test = await page.evaluate(() => ({
      banner: document.querySelector('#test-banner')?.textContent ?? '', week: document.querySelector('#mast-week')?.textContent ?? '',
      desk: !!document.querySelector('#broadcast-air'), outs: [...document.querySelectorAll('.bc-option .bc-o-outlook')].map((e) => e.textContent),
      keys: Object.keys(localStorage).filter((k) => k.startsWith('payoff-test-')), focus: document.activeElement?.id ?? '',
    }));
    await deskOpen(page);
    Object.assign(test, await page.evaluate(() => ({ desk: !!document.querySelector('#broadcast-air'), outs: [...document.querySelectorAll('.bc-option .bc-o-outlook')].map((e) => e.textContent) })));
    const ownDuring = await page.evaluate(() => localStorage.getItem('payoff-road-to-december'));
    await page.click('#test-leave');
    await page.waitForSelector('#new-game');
    const back = await page.evaluate(() => ({ resume: document.querySelector('#playtest-open-c6-w14')?.textContent ?? '', cont: !!document.querySelector('#continue') }));
    await page.click('#continue');
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    const ownWeek = await page.$eval('#mast-week', (e) => e.textContent);
    await page.click('#to-menu');
    await page.waitForSelector('#new-game');
    await page.click('#playtests summary');
    await page.click('#playtest-open-c6-w14');
    await page.waitForSelector('#test-banner', { timeout: 60000 });
    await deskOpen(page);
    const resumed = await page.evaluate(() => ({ week: document.querySelector('#mast-week')?.textContent ?? '', desk: !!document.querySelector('#broadcast-air') }));
    check(/^Build \d+\.\d+\.\d+ · ([0-9a-f]{7}|local)$/.test(stamp)
      && /^Playtest · Channel 6, week 14: the first broadcast/.test(test.banner) && /decisive semi-main or the unresolved main event/.test(test.banner) && /your own game is untouched/.test(test.banner)
      && test.week === '14' && test.desk && test.outs.length >= 2 && test.outs.every((o) => /^Audience about [\d.]+/.test(o)) && test.keys.length === 1 && test.focus === 'test-banner'
      && ownDuring === ownBefore && back.resume === 'Resume' && back.cont && ownWeek === '40' && resumed.week === '14' && resumed.desk && errors.length === 0,
      `Playtests: Channel 6's first broadcast prepared under its own save, the player's game untouched, resumed where it was left (${JSON.stringify({ stamp, test, same: ownDuring === ownBefore, back, ownWeek, resumed, errors })})`);
    await ctx.close();
  }

  // 107b. Channel 6's numbers (the playtest, D184). At the renewal episode (week 26) the Office's goal, the station's line,
  // the Books and the broadcast desk give one count: N of 6 counted, their average, and what tonight needs; the weeks
  // before 21 are auditions and count for nothing. At September's big show (week 38) the Office puts the hall's ceiling
  // at the chosen price beside the target, and the paid house it needs. A New Game is under the admission rules (D199), so
  // the ceiling and the target's prices sit beside Saturday's own price, $9,500 the target (I293).
  {
    const { ctx, page, errors } = await fresh(browser);
    await page.click('#playtests summary');
    await page.click('#playtest-open-c6-w26');
    await page.waitForSelector('#test-banner', { timeout: 180000 });
    const desk = (await page.textContent('#broadcast-need').catch(() => '')).trim();
    const goal = await page.$eval('#tv-goals .goal', (e) => e.textContent).catch(() => '');
    await page.click('#tab-books');
    const books = await page.evaluate(() => ({ need: document.querySelector('#tv-need')?.textContent ?? '', label: document.querySelector('#tv-judged .label')?.textContent ?? '',
      counted: document.querySelectorAll('#tv-judged-table tr').length - 2, auditions: document.querySelectorAll('#tv-auditions-table tr').length - 1,
      weeks: [...document.querySelectorAll('#tv-judged-table tr td:first-child')].map((t) => t.textContent) }));
    await page.click('#test-leave');
    await page.waitForSelector('#new-game');
    await page.click('#playtests summary');
    await page.click('#playtest-open-c6-w38');
    await page.waitForSelector('#price-goal', { timeout: 240000 });
    // The price list centres on the current price, so each end is read after the last choice.
    const at = async (end) => { const os = await priceListOf(page, '#sat-price'); await pickPrice(page, '#sat-price', end === 'low' ? os[0] : os.at(-1)); return page.textContent('#price-goal'); };
    const low = await at('low'), high = await at('high');
    // Beside the price (the Vacant Belt playtest): the prices that make the target, and the road's towns at their last visit.
    const ladder = await page.textContent('#price-ladder').catch(() => ''), road = await page.textContent('#price-road').catch(() => '');
    const count = desk.match(/^(\d) of 6 counted · (\d+\.\d\d) average · (\d+\.\d\d) needed tonight/);
    check(count && count[1] === '5' && books.need.startsWith(count[0]) && goal.includes(count[0]) && books.counted === 5 && books.auditions >= 6
      && /weeks 21–26/.test(books.label) && books.weeks.every((w) => Number(w.match(/Week (\d+)/)?.[1]) >= 21)
      && /^Saturday's ceiling at \$[\d.]+: \$[\d,]+ from [\d,]+ seats · target \$9,500\. A sellout falls short at this price\.$/.test(low)
      && /^Saturday's ceiling at \$[\d.]+: \$[\d,]+ from [\d,]+ seats · target \$9,500 · [\d,]+ paid needed\.$/.test(high)
      && ladder === 'To make $9,500: $2.50 needs 3,800 paid · $2.75 needs 3,455 paid · $3.00 needs 3,167 paid.'
      && /^Last visits: [A-Z][\w .']+ [\d,]+ of [\d,]+ at \$\d+\.\d\d \(week \d+\)( · [A-Z][\w .']+ [\d,]+ of [\d,]+ at \$\d+\.\d\d \(week \d+\))*\.$/.test(road) && errors.length === 0,
      `Channel 6's numbers: one renewal count on the desk, the Office and the Books, auditions apart; September's ceiling and paid house at the price, the prices that make it and the road's last visits (${JSON.stringify({ desk, goal, books, low, high, ladder, road, errors })})`);
    await ctx.close();
  }

  // 108. Feedback on the beta (D176): signed in, the title offers Give feedback and says what a report sends; a
  // playtest's Send your answer opens the form with the test's question and its context (build, scenario, week, the
  // desk, the test), a copy of the game attached by default; Send posts it with that context and the save, says it was
  // sent, and focus returns to the banner. A report that fails says why, keeps the text, and offers the email instead.
  {
    betaApi = { me: { tester: { name: 'Ana', cohort: 'A', owner: false }, sent: 0, assignments: [{ id: 'c6-w14', position: 'c6-w14', cohorts: ['*'], open: true }], replies: [], progress: [] }, requests: [], failNext: false };
    const { ctx, page, errors } = await fresh(browser);
    await page.waitForSelector('button#feedback-title');
    const title = await page.evaluate(() => ({ privacy: document.querySelector('#privacy-note')?.textContent ?? '', mailto: !!document.querySelector('a#feedback-title') }));
    await page.evaluate(() => { document.querySelector('#playtests').open = true; });
    await page.click('#playtest-open-c6-w14');
    await page.waitForSelector('#test-banner', { timeout: 120000 });
    await page.click('#test-feedback');
    await page.waitForSelector('#feedback-dialog[open]');
    const form = await page.evaluate(() => ({
      focus: document.activeElement?.id ?? '', question: document.querySelector('#feedback-question')?.textContent ?? '',
      ctx: document.querySelector('#feedback-context')?.textContent ?? '', attach: (document.querySelector('#feedback-attach'))?.checked ?? null,
      sendOff: (document.querySelector('#feedback-send'))?.disabled ?? null,
    }));
    await page.fill('#feedback-text', 'The semi-main: it settles something tonight.');
    await page.click('#feedback-send');
    await page.waitForSelector('#feedback-sent');
    const sentFocus = await page.evaluate(() => document.activeElement?.id ?? '');
    await page.click('#feedback-cancel');
    await page.waitForFunction(() => !document.querySelector('#feedback-dialog'));
    const afterFocus = await page.evaluate(() => document.activeElement?.id ?? '');
    const report = betaApi.requests.find((r) => r.path === '/api/feedback');
    const started = betaApi.requests.find((r) => r.path === '/api/progress');
    // A report that fails: the reason, the text kept, the email offered; Escape closes the form.
    betaApi.failNext = true;
    await page.click('#feedback-open');
    await page.waitForSelector('#feedback-dialog[open]');
    await page.fill('#feedback-text', 'A second thought.');
    await page.click('#feedback-send');
    await page.waitForSelector('#feedback-error');
    const failed = await page.evaluate(() => ({ error: document.querySelector('#feedback-error')?.textContent ?? '', kept: (document.querySelector('#feedback-text'))?.value ?? '', focus: document.activeElement?.id ?? '' }));
    const mail = await page.evaluate(() => { const a = document.querySelector('#feedback-mail-fallback'); a.addEventListener('click', (e) => e.preventDefault(), { once: true }); a.click(); return a.getAttribute('href'); });
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => !document.querySelector('#feedback-dialog'));
    check(/A report you send goes to the developer/.test(title.privacy) && !title.mailto
      && form.focus === 'feedback-text' && /decisive semi-main/.test(form.question) && /Channel 6/.test(form.ctx) && /week 14/.test(form.ctx) && /home\/broadcast/.test(form.ctx) && /playtest c6-w14/.test(form.ctx) && /^Sent with: build \d+\.\d+\.\d+ · /.test(form.ctx)
      && form.attach === true && form.sendOff === true
      && !!report && /application\/json/.test(report.type) && report.body.assignment === 'c6-w14' && report.body.week === 14 && report.body.scenario === 'channel-6' && report.body.screen === 'home/broadcast'
      && /^Before you confirm[\s\S]*\n\nThe semi-main: it settles something tonight\.$/.test(report.body.text) && typeof report.body.save === 'string' && report.body.save.length > 1000 && typeof report.body.seed === 'number'
      && !!started && started.body.assignment === 'c6-w14' && started.body.state === 'started'
      && sentFocus === 'feedback-cancel' && afterFocus === 'test-feedback'
      && /The database is resting/.test(failed.error) && failed.kept === 'A second thought.' && failed.focus === 'feedback-error'
      && /^mailto:payoffwrestling@gmail\.com\?subject=Payoff%20playtest%20c6-w14&body=Before%20you%20confirm[^&]*A%20second%20thought\.%0A%0A--%0Abuild%20/.test(mail ?? '')
      && errors.length === 0,
      `Beta feedback: the form carries the test's question and context, sends the save, and falls back to email (${JSON.stringify({ title, form, report: report && { ...report.body, save: report.body.save?.length }, started: started?.body, sentFocus, afterFocus, failed, mail: mail?.slice(0, 400), errors })})`);
    betaApi = null;
    await ctx.close();
  }

  // 109. The tester's home and the owner's page (D176 B3): signed in, the title lists the tester's assignments with what
  // they've done (answered, started, new), a fresh campaign among them; replies to their reports, new ones marked until
  // read. The fresh campaign opens at the scenario's start under its own save, with its question. The owner's title
  // links to Reports and testers: each report with its tester and context, filtered by playtest; a reply is sent; the
  // attached game downloads; a tester's cohort is saved.
  {
    const assignments = [
      { id: 'c6-w26', position: 'c6-w26', cohorts: ['*'], open: true },
      { id: 'road-easy-1', title: 'Road to December on Easy, from the start', campaign: { scenario: 'road-to-december', difficulty: 'easy', seed: 7 }, question: 'Where did you first not know what to do next?', cohorts: ['A'], open: true },
    ];
    const replies = [{ id: 4, created: Date.UTC(2026, 11, 3), assignment: 'c6-w26', week: 26, text: 'I thought I needed 20.50 tonight.', reply: 'It needed 16.87: the average of six.', replied: Date.UTC(2026, 11, 4), reply_seen: null }];
    betaApi = { me: { tester: { name: 'Ana', cohort: 'A', owner: false }, sent: 1, assignments, replies, progress: [{ assignment: 'c6-w26', started: 1, finished: 2 }] }, requests: [], failNext: false };
    const { ctx, page, errors } = await fresh(browser);
    await page.waitForSelector('#tester-line');
    const home = await page.evaluate(() => ({
      line: document.querySelector('#tester-line')?.textContent ?? '', open: (document.querySelector('#playtests'))?.open ?? false,
      summary: document.querySelector('#playtests summary')?.textContent ?? '', items: [...document.querySelectorAll('#playtests li')].map((li) => li.id),
      done: document.querySelector('#playtest-state-c6-w26')?.textContent ?? '', fresh: document.querySelector('#playtest-state-road-easy-1')?.textContent ?? null,
      replies: document.querySelector('#replies-title')?.textContent ?? '', reply: document.querySelector('#reply-4')?.textContent ?? '', owner: !!document.querySelector('#owner-open'),
    }));
    await page.click('#replies-seen');
    const read = await page.evaluate(() => ({ title: document.querySelector('#replies-title')?.textContent ?? '', button: !!document.querySelector('#replies-seen'), focus: document.activeElement?.id ?? '' }));
    const seenPosted = betaApi.requests.some((r) => r.path === '/api/seen' && r.method === 'POST');
    await page.click('#playtest-open-road-easy-1');
    await page.waitForSelector('#test-banner', { timeout: 120000 });
    const camp = await page.evaluate(() => ({ banner: document.querySelector('#test-banner')?.textContent ?? '', week: document.querySelector('#mast-week')?.textContent ?? '', keys: Object.keys(localStorage).filter((k) => k.startsWith('payoff-test-')) }));
    await page.click('#test-leave');
    await page.waitForSelector('#playtest-state-road-easy-1');
    const started = await page.$eval('#playtest-state-road-easy-1', (e) => e.textContent);
    await ctx.close();
    // The owner.
    betaApi = {
      me: { tester: { name: null, cohort: null, owner: true }, sent: 0, assignments: [...assignments, { id: 'shut', position: 'c6-w14', cohorts: ['B'], open: false }], replies: [], progress: [] }, requests: [], failNext: false,
      reports: [
        { id: 2, created: Date.UTC(2026, 11, 4), build: '0.32.0 · abc1234', scenario: 'channel-6', difficulty: 'standard', seed: 2, week: 14, screen: 'week/broadcast', assignment: 'c6-w14', text: 'The semi-main.', reply: null, replied: null, reply_seen: null, has_save: 1, tester: 'ana-sub', name: 'Ana', email: 'ana@example.com', cohort: 'A' },
        { id: 1, created: Date.UTC(2026, 11, 3), build: '0.31.0 · 1234abc', scenario: 'road-to-december', difficulty: 'easy', seed: 7, week: 41, screen: 'books', assignment: null, text: 'The Books confused me.', reply: 'Thanks: fixed.', replied: Date.UTC(2026, 11, 4), reply_seen: Date.UTC(2026, 11, 4), has_save: 0, tester: 'ben-sub', name: null, email: 'ben@example.com', cohort: null },
      ],
      testers: [{ id: 'ana-sub', email: 'ana@example.com', name: 'Ana', cohort: 'A', first_seen: 1, last_seen: Date.UTC(2026, 11, 4), reports: 1, progress: [{ assignment: 'c6-w14', started: 1, finished: 2 }] }],
      saves: { 2: JSON.stringify({ v: 2, note: 'a saved game' }) },
    };
    const o = await fresh(browser);
    await o.page.waitForSelector('#owner-open');
    const ownerMenu = await o.page.evaluate(() => ({ shut: document.querySelector('#playtest-for-shut')?.textContent ?? '', all: document.querySelector('#playtest-for-c6-w26')?.textContent ?? '' }));
    await o.page.click('#owner-open');
    await o.page.waitForSelector('#report-2');
    const list = await o.page.evaluate(() => ({
      focus: document.activeElement?.id ?? '', reports: [...document.querySelectorAll('.report')].map((e) => e.id),
      head: document.querySelector('#report-2 .report-head')?.textContent ?? '', ctx: document.querySelector('#report-context-2')?.textContent ?? '',
      reply1: document.querySelector('#report-reply-1')?.textContent ?? '', save1: !!document.querySelector('#report-save-1'),
    }));
    await o.page.selectOption('#owner-filter-assignment', 'c6-w14');
    const filtered = await o.page.evaluate(() => [...document.querySelectorAll('.report')].map((e) => e.id));
    await o.page.fill('#reply-2-text', 'Good call: it settled the feud.');
    await o.page.click('#reply-2-send');
    await o.page.waitForSelector('#report-reply-2');
    const replied = await o.page.evaluate(() => ({ text: document.querySelector('#report-reply-2')?.textContent ?? '', notice: document.querySelector('#owner-notice')?.textContent ?? '' }));
    const [download] = await Promise.all([o.page.waitForEvent('download', { timeout: 15000 }).catch(() => null), o.page.click('#report-save-2')]);
    const file = download ? fs.readFileSync(await download.path(), 'utf8') : null;
    await o.page.fill('#tester-0-cohort', 'b');
    await o.page.click('#tester-0-save');
    await o.page.waitForFunction(() => /Saved ana@example\.com: cohort B/.test(document.querySelector('#owner-notice')?.textContent ?? ''));
    const posts = betaApi.requests.filter((r) => r.method === 'POST').map((r) => [r.path, r.body]);
    await o.page.click('#owner-back');
    await o.page.waitForSelector('#new-game');
    const backFocus = await o.page.evaluate(() => document.activeElement?.id ?? '');
    check(/^Signed in as Ana · cohort A$/.test(home.line) && home.open && home.summary === 'Playtest assignments' && home.items.join() === 'playtest-c6-w26,playtest-road-easy-1' && /Answered/.test(home.done) && home.fresh === null
      && /1 new/.test(home.replies) && /New/.test(home.reply) && /16\.87/.test(home.reply) && /I thought I needed/.test(home.reply) && !home.owner
      && !/new/.test(read.title) && !read.button && read.focus === 'replies-title' && seenPosted
      && /^Playtest · Road to December on Easy, from the start/.test(camp.banner) && /Where did you first not know/.test(camp.banner) && camp.week === '40' && camp.keys.join() === 'payoff-test-road-easy-1' && /Started/.test(started)
      && /cohort B · closed/.test(ownerMenu.shut) && /every tester/.test(ownerMenu.all)
      && list.focus === 'owner-title' && list.reports.join() === 'report-2,report-1' && /^Ana · ana@example\.com · cohort A · /.test(list.head) && /build 0\.32\.0 · abc1234 · Wrestling on Channel 6 · Normal · territory 2 · week 14 · week\/broadcast · playtest c6-w14/.test(list.ctx)
      && /Your reply, read: Thanks: fixed\./.test(list.reply1) && !list.save1 && filtered.join() === 'report-2'
      && /not read yet: Good call/.test(replied.text) && /Reply sent/.test(replied.notice)
      && file !== null && JSON.parse(file).note === 'a saved game'
      && JSON.stringify(posts) === JSON.stringify([['/api/admin/reply', { id: 2, reply: 'Good call: it settled the feud.' }], ['/api/admin/tester', { id: 'ana-sub', cohort: 'B', name: 'Ana' }]])
      && backFocus === 'owner-open' && errors.length === 0 && o.errors.length === 0,
      `Beta home and owner page: assignments by state, replies read, a fresh campaign, reports with context, a reply, the attached game, a cohort (${JSON.stringify({ home, read, seenPosted, camp, started, ownerMenu, list, filtered, replied, file, posts, backFocus, errors, oerrors: o.errors })})`);
    betaApi = null;
    await o.ctx.close();
  }

  // 110. The public demo (D176 B4): its title leads with Play Demo (Road to December on Easy) and has no playtests; the
  // page never calls the beta's API; feedback is the email link; Play Demo starts the run in the standard territory on
  // Easy, and the title then offers Continue in its place.
  {
    demoSite = true;
    const { ctx, page, errors } = await fresh(browser);
    const api = [];
    page.on('request', (q) => { if (/^https?:\/\/[^/]+\/api(\/|$)/.test(q.url())) api.push(q.url()); });
    await page.reload();
    await page.waitForSelector('#play-demo');
    const title = await page.evaluate(() => ({
      kicker: document.querySelector('.kicker')?.textContent ?? '', primary: document.querySelector('#play-demo')?.classList.contains('primary') ?? false,
      detail: document.querySelector('#play-demo-detail')?.textContent ?? '', newPrimary: document.querySelector('#new-game')?.classList.contains('primary') ?? null,
      playtests: !!document.querySelector('#playtests'), mail: document.querySelector('a#feedback-title')?.getAttribute('href') ?? '', privacy: document.querySelector('#privacy-note')?.textContent ?? '',
    }));
    await page.click('#play-demo');
    await page.waitForSelector('#to-menu', { timeout: 60000 });
    const run = await page.evaluate(() => { const g = JSON.parse(localStorage.getItem('payoff-road-to-december') ?? 'null'); return { week: document.querySelector('#mast-week')?.textContent ?? '', difficulty: g?.difficulty ?? null, scenario: g?.scenario?.id ?? null, seed: g?.world?.identity?.seed ?? null }; });
    await page.click('#to-menu');
    await page.waitForSelector('#new-game');
    const after = await page.evaluate(() => ({ cont: !!document.querySelector('#continue'), demo: !!document.querySelector('#play-demo') }));
    check(/Demo/.test(title.kicker) && title.primary && /Road to December on Easy/.test(title.detail) && title.newPrimary === false && !title.playtests && /^mailto:payoffwrestling@gmail\.com\?subject=Payoff%20demo%20feedback$/.test(title.mail) && /collects nothing/.test(title.privacy)
      && run.week === '40' && run.difficulty === 'easy' && run.scenario === 'road-to-december' && run.seed === 2 && after.cont && !after.demo && api.length === 0 && errors.length === 0,
      `The demo: Play Demo starts Road to December on Easy, no playtests, no API calls (${JSON.stringify({ title, run, after, api, errors })})`);
    demoSite = false;
    await ctx.close();
  }

  // 111. A test held on a build (BETA-PLAN, pinning): on any other build its Start is a link to the held build's page
  // (/b/<build>/), with a note saying why; on its own build it starts as usual.
  {
    const own = /<meta name="payoff-build" content="([^"]+)">/.exec(fs.readFileSync(path.join(__dirname, '..', 'dist', 'site', 'index.html'), 'utf8'))?.[1] ?? 'none';
    betaApi = { me: { tester: { name: 'Ana', cohort: 'A', owner: false }, sent: 0, assignments: [
      { id: 'c6-w14', position: 'c6-w14', cohorts: ['*'], open: true, build: own === 'abc1234' ? 'abc1235' : 'abc1234' },
      { id: 'c6-w26', position: 'c6-w26', cohorts: ['*'], open: true, build: own },
    ], replies: [], progress: [] }, requests: [], failNext: false };
    const { ctx, page, errors } = await fresh(browser);
    await page.waitForSelector('#playtest-c6-w26');
    const held = await page.evaluate(() => {
      const away = document.querySelector('#playtest-open-c6-w14'), here = document.querySelector('#playtest-open-c6-w26');
      return { away: away?.tagName, href: away?.getAttribute('href') ?? '', note: document.querySelector('#playtest-pinned-c6-w14')?.textContent ?? '', here: here?.tagName, hereNote: !!document.querySelector('#playtest-pinned-c6-w26') };
    });
    const want = own === 'abc1234' ? 'abc1235' : 'abc1234';
    check(own !== 'none' && held.away === 'A' && held.href === `/b/${want}/` && held.note.includes(`build ${want}`) && held.here === 'BUTTON' && !held.hereNote && errors.length === 0,
      `A test held on another build opens on that build's page; one held on this build starts here (${JSON.stringify({ own, held, errors })})`);
    betaApi = null;
    await ctx.close();
  }

  // 112. The booking philosophy on the page (D158, the style plan's step 3), the game's rules since step 5: New Game says Harbor City
  // books Feud-first and offers the sandbox its two choices; the takeover, the masthead and the week's desk say it, the
  // booker's call names what his style changed with the draw against his usual card on Easy, the save's log never keeps
  // his line, and Saturday's paper carries the promotion's slogan. Under ?legacy none of it is there.
  {
    const { ctx, page, errors } = await fresh(browser);
    await page.goto(PAGE + '?style');
    await page.click('#new-game');
    const fixed = await page.textContent('#style-setting #style-fixed');
    await page.click('#scenario-sandbox-year');
    const choices = await page.evaluate(() => ({ feature: [...document.querySelectorAll('#feature-style input')].map((i) => i.value), roster: [...document.querySelectorAll('#roster-style input')].map((i) => i.value) }));
    await page.click('#customize summary');
    await page.click('label[for="roster-style-develop"]');
    const develop = await page.textContent('#roster-style-what');
    const fits = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
    await page.click('#scenario-road-to-december');
    await page.click('label[for="difficulty-easy"]');
    // Territory 13: Feud-first changes the booker's cards in the takeover week (in some territories not until later).
    await page.fill('#seed', '13');
    await page.click('#start-scenario');
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    const intro = !!(await page.$('#intro-style'));
    const mast = await page.textContent('#mast-style');
    await page.click('#intro-close');
    await page.click('#confirm-owner');
    await page.waitForSelector('#week-choice, #run-booker');
    const call = await page.textContent('#style-call').catch(() => '');
    const world = (await saved(page)).world;
    await runCards(page);
    await page.waitForSelector('#front-page', { timeout: 60000 });
    await playTo(page, 43);
    if (await page.$('#confirm-owner')) await page.click('#confirm-owner');
    await page.waitForSelector('#week-choice #view-bill');
    await page.click('#week-choice #view-bill');
    await page.waitForSelector('#sf-poster');
    const slogan = await page.textContent('#sf-slogan').catch(() => '');
    const log = JSON.stringify((await saved(page)).log);
    await ctx.close();
    // Under ?legacy (the old rules, for development): no choice at New Game, no philosophy on the masthead, no call.
    const plain = await fresh(browser);
    await plain.page.goto(PAGE + '?legacy');
    await plain.page.click('#new-game');
    const plainSetting = !!(await plain.page.$('#style-setting'));
    await plain.page.click('#start-scenario');
    await plain.page.waitForSelector('#confirm-owner', { timeout: 60000 });
    const plainMast = !!(await plain.page.$('#mast-style')) || !!(await plain.page.$('#intro-style'));
    const plainWorld = (await saved(plain.page)).world;
    await plain.ctx.close();
    check(/Feud-first, with a mixed roster/.test(fixed) && choices.feature.join() === 'balanced,ring,feud,attraction' && choices.roster.join() === 'mixed,veteran,develop' && /newcomer/.test(develop) && fits
      && !intro && mast === 'Feud-first'
      && /proposed this/.test(call) && /The office reads it as (about the same draw|\d+% (more|less) draw) than his usual card|about the same draw as his usual card/.test(call)
      && world.style?.version === 1 && world.promotion.featureStyle === 'feud' && world.promotion.rosterStyle === 'mixed'
      && !log.includes('"notes"') && slogan === 'Every grudge settled in the ring'
      && !plainSetting && !plainMast && plainWorld.style === undefined && errors.length === 0 && plain.errors.length === 0,
      `the booking philosophy: New Game and the masthead (not the takeover), the booker's call on Easy, no line in the log, the poster's slogan; none of it under ?legacy (${JSON.stringify({ fixed, choices, develop, fits, intro, mast, call, style: world.style, promo: [world.promotion.featureStyle, world.promotion.rosterStyle], notesInLog: log.includes('"notes"'), slogan, plainSetting, plainMast, plainStyle: plainWorld.style, errors, plainErrors: plain.errors })})`);
  }

  // 113. A crowd's taste (D158, the style plan's step 4), the game's rules since step 5: a new run brings the circuit's crowds (Harbor City
  // mark-leaning, Millbrook smart); the takeover names them; on Easy the desk gives the cost of this week's screwy
  // finishes against an ordinary town and the venue card the grade; on Hard the booker's words. Under ?legacy, no grade.
  {
    const crowds = async (lvl) => {
      const { ctx, page, errors } = await fresh(browser);
      await page.goto(PAGE + '?style');
      await page.click('#new-game');
      await page.click(`label[for="difficulty-${lvl}"]`);
      await page.click('#customize summary');
      await page.fill('#seed', '13');
      await page.click('#start-scenario');
      await page.waitForSelector('#confirm-owner', { timeout: 60000 });
      const intro = !!(await page.$('#intro-style'));
      await page.click('#intro-close');
      await page.click('#confirm-owner');
      await page.waitForSelector('#call-lock', { timeout: 60000 }); // the week opens on the call, his note on it (BACKLOG 78)
      const call = await page.evaluate(() => [...document.querySelectorAll('#crowd-call p:not(.note), #booker-crowds')].map((p) => [p.id, p.textContent]));
      const detailsOpen = await page.$eval('#crowd-details', (e) => e.open).catch(() => false);
      const towns = (await saved(page)).world.towns.map((t) => t.smart ?? null);
      await page.click('#mast-crest');
      await page.waitForSelector('#promotion-card');
      await page.click('#promo-circuit');
      await page.waitForSelector('#circuit-card');
      const fields = {};
      for (const id of ['T-A', 'T-B', 'T-C']) {
        await page.click(`#circuit-${id}-venue`);
        await page.waitForSelector('#venue-card');
        fields[id] = await page.textContent('#venue-crowd');
        await page.click('#venue-circuit');
        await page.waitForSelector('#circuit-card');
      }
      await page.click('#dialog-close');
      await ctx.close();
      return { intro, call, detailsOpen, towns, fields, errors };
    };
    const easy = await crowds('easy'), hard = await crowds('hard');
    const plain = await fresh(browser);
    await plain.page.goto(PAGE + '?legacy');
    await plain.page.click('#new-game');
    await plain.page.click('#start-scenario');
    await plain.page.waitForSelector('#confirm-owner', { timeout: 60000 });
    await plain.page.click('#intro-close');
    await plain.page.click('#confirm-owner');
    await plain.page.waitForSelector('#week-choice, #run-booker');
    const plainCall = !!(await plain.page.$('#crowd-call'));
    const plainTowns = (await saved(plain.page)).world.towns.map((t) => t.smart ?? null);
    await plain.ctx.close();
    const millbrook = (r) => r.call.find(([id]) => id === 'crowd-T-B')?.[1] ?? '';
    const say = (r) => r.call.find(([id]) => id === 'booker-crowds')?.[1] ?? '';
    check(!easy.intro && easy.towns.join() === '35,75,,,'
      && /^Millbrook \(Smart 75, smart\): .+ on the loop card lowers? demand there by about \d+\.\d%, against \d+\.\d% in an ordinary town\.$/.test(millbrook(easy))
      && /: "(.+ )?Millbrook's tired of finishes that settle nothing\. It (won't stand for a DQ|wants a decision)\.( .+)?"$/.test(say(easy)) && !easy.detailsOpen
      && easy.fields['T-B'] === 'Smart 75: a screwy finish costs 1.5× here' && easy.fields['T-A'] === 'Smart 35: a screwy finish costs 0.7× here' && easy.fields['T-C'] === 'Smart 50: an ordinary crowd'
      && /: "(.+ )?Millbrook's tired of finishes that settle nothing\. It (won't stand for a DQ|wants a decision)\.( .+)?"$/.test(say(hard)) && !millbrook(hard)
      && hard.fields['T-B'] === 'Knows its wrestling and wants results.' && hard.fields['T-A'] === 'Comes for the show; forgives a screwy finish.'
      && !plainCall && plainTowns.every((x) => x === null) && easy.errors.length === 0 && hard.errors.length === 0 && plain.errors.length === 0,
      `a crowd's taste: not on the takeover; the booker's note at the booking says what Millbrook is tired of and wants, Easy's Crowd forecast (closed until asked) gives its cost against an ordinary town and the venue cards the grades, Hard the note alone; no grade under ?legacy (${JSON.stringify({ easy, hard, plainCall, plainTowns, plainErrors: plain.errors })})`);
  }

  // 114. The style plan's acceptance test (D158 step 5, I240), on one sandbox territory (seed 4) with the same draft and
  // cash in each pair of runs: (1) Ring-first books a different main event from Feud-first, and the booker's line names
  // the better-working pair he put on top; (2) Develop prospects keeps a signed newcomer and gives him an undercard bout
  // against a veteran, and the card runs, where Mixed's office lets him go; (3) the same finishes cost Millbrook's smart
  // crowd more than an ordinary town, and Harbor City's less, on Easy's desk and the venue cards.
  {
    const sandbox = async (feature, roster, picks = []) => {
      const t = await fresh(browser);
      await t.page.click('#new-game');
      await t.page.click('#scenario-sandbox-year');
      await t.page.click('label[for="difficulty-easy"]');
      await t.page.click('#customize summary');
      await t.page.click(`label[for="feature-style-${feature}"]`);
      await t.page.click(`label[for="roster-style-${roster}"]`);
      await t.page.fill('#seed', '4');
      await t.page.click('#start-scenario');
      await t.page.waitForSelector('#draft-start', { timeout: 60000 });
      for (const id of picks) await t.page.click(`#draft-pick-${id}`);
      await t.page.click('#draft-start');
      await t.page.waitForSelector('#confirm-owner', { timeout: 60000 });
      await t.page.click('#intro-close');
      return t;
    };
    /** The loop card's bouts, main event first, as name pairs. */
    const bouts = async (page) => {
      const lines = (await page.$eval('#loop-card', (e) => e.innerText)).split('\n');
      return lines.flatMap((l, i) => (l === 'vs' ? [[lines[i - 1], lines[i + 1]]] : []));
    };
    // 1 and 3: the first week, Ring-first against Feud-first.
    const first = async (feature) => {
      const t = await sandbox(feature, 'mixed');
      await t.page.click('#confirm-owner');
      await t.page.waitForSelector('#week-choice, #run-booker');
      const out = { main: (await bouts(t.page))[0], call: await t.page.textContent('#style-call').catch(() => ''),
        crowds: Object.fromEntries(await t.page.$$eval('#crowd-call p[id^="crowd-"]', (ps) => ps.map((p) => [p.id, p.textContent]))), run: await t.page.$eval('#approve-run, #run-booker', (b) => !b.disabled) };
      if (feature === 'ring') {
        await t.page.click('#mast-crest');
        await t.page.click('#promo-circuit');
        out.fields = {};
        for (const id of ['T-A', 'T-B', 'T-C']) {
          await t.page.click(`#circuit-${id}-venue`);
          out.fields[id] = await t.page.textContent('#venue-crowd');
          await t.page.click('#venue-circuit');
        }
        await t.page.click('#dialog-close');
      }
      out.errors = t.errors;
      await t.ctx.close();
      return out;
    };
    const ring = await first('ring'), feud = await first('feud');
    const [ra, rb] = ring.main ?? [];
    const pct = (s) => (s ?? '').match(/demand there by about (\d+\.\d)%, against (\d+\.\d)%/)?.slice(1).map(Number) ?? [];
    const [mb, mbPlain] = pct(ring.crowds['crowd-T-B']), [hc, hcPlain] = pct(ring.crowds['crowd-T-A']);
    const what = (s) => (s ?? '').match(/\): (.+) on the loop card/)?.[1];
    // 2: a deeper draft (a Star swapped for five $1,000 hands, so the loop can't take everyone), the first newcomer
    // signed at week 9 once the allowance is spent, and the next week's office and card.
    // The office's release is advice (D208): the owner here takes it, by hand, at each Office he confirms himself.
    const followRelease = async (page) => {
      const advice = (await page.$('#talent-advice')) ? await page.textContent('#talent-advice') : '';
      const who = /release (.+)\.$/.exec(advice)?.[1];
      const x = who && Object.values((await saved(page)).world.wrestlers).find((w) => (w.ringName ?? w.name) === who);
      if (x) {
        await page.click('#open-talent');
        if (await page.$('#talent-tab-roster')) await page.click('#talent-tab-roster');
        await page.click(`#release-${x.id}`);
        await toWeek(page);
      }
      return advice;
    };
    const develop = async (roster) => {
      const t = await sandbox('balanced', roster, ['C0012', 'C0007', 'C0025', 'C0006', 'C0028', 'C0015']);
      const { page } = t;
      for (let k = 0; k < 6 && Number(await page.textContent('#mast-week')) < 9; k++) { await playAheadTo(page, 'Week 9 ', '#recap'); await toWeek(page); await takeRenewals(page); }
      const rookie = Object.values((await saved(page)).world.wrestlers).filter((x) => x.status === 'prospect' && x.careerMatches === 0).sort((x, y) => (x.id < y.id ? -1 : 1))[0];
      await page.click('#tab-roster');
      if (await page.$('#talent-tab-free')) await page.click('#talent-tab-free');
      await page.click(`#sign-${rookie.id}`);
      await toWeek(page);
      await followRelease(page);
      await page.click('#confirm-owner');
      await page.waitForSelector('#week-choice, #run-booker', { timeout: 60000 });
      await playAheadTo(page, 'Week 10 ', '#recap');
      await toWeek(page);
      await takeRenewals(page);
      // The office's release is advice, not a choice made for the owner (D208): the Office says it, and following it
      // takes the owner's own click.
      const summary = await page.textContent('#talent-summary');
      const office = await followRelease(page);
      await page.click('#confirm-owner');
      await page.waitForSelector('#week-choice, #run-booker', { timeout: 60000 });
      const world = (await saved(page)).world;
      const name = world.wrestlers[rookie.id].ringName ?? world.wrestlers[rookie.id].name;
      const byName = Object.fromEntries(Object.values(world.wrestlers).map((x) => [x.ringName ?? x.name, x]));
      const bout = (await bouts(page)).find((p) => p.includes(name));
      const opponent = bout ? byName[bout.find((n) => n !== name)] : null;
      await runCards(page);
      await page.waitForSelector('#front-page', { timeout: 60000 });
      const out = { name, office, summary, bout, opponentMatches: opponent?.careerMatches ?? null, week: world.week, errors: t.errors };
      await t.ctx.close();
      return out;
    };
    const dev = await develop('develop'), mix = await develop('mixed');
    check(ring.main && feud.main && ring.main.join() !== feud.main.join() && ring.call.toUpperCase().includes(`A better-working pair on top: ${ra} and ${rb} should have the best match on the card.`.toUpperCase())
      && ring.run && feud.run
      && dev.bout && dev.opponentMatches >= 1500 && !dev.office.includes(`release ${dev.name}`) && !mix.bout && mix.office.includes(`release ${mix.name}`) && /^No roster changes/.test(mix.summary)
      && mb > mbPlain && hc < hcPlain && mbPlain === hcPlain && what(ring.crowds['crowd-T-B']) === what(ring.crowds['crowd-T-A'])
      && ring.fields['T-B'] === 'Smart 75: a screwy finish costs 1.5× here' && ring.fields['T-A'] === 'Smart 35: a screwy finish costs 0.7× here' && ring.fields['T-C'] === 'Smart 50: an ordinary crowd'
      && [ring, feud, dev, mix].every((r) => r.errors.length === 0),
      `the acceptance test: Ring-first and Feud-first book different main events and the booker names his pair; Develop keeps and books a newcomer against a veteran where Mixed lets him go; the same finishes cost Millbrook more and Harbor City less than an ordinary town (${JSON.stringify({ ring, feud, dev, mix })})`);
  }

  // 115. The Vacant Belt (D177, the style plan's step 5b): New Game starts it on Harbor City's own philosophy (Feud-first,
  // Mixed), which the player can change, and the sandbox goes back to Balanced. The takeover says who left with the
  // belt and for which office, the three Saturdays' prices and gates as the office cut them, and the veteran and the
  // prospect; the goals and the masthead count to April's Saturday. This week's belt panel (on the Feuds tab before
  // D209) shows the vacant belt and the two men; the Office's line says when it can be won. At April's Saturday's cards
  // their pairing leads the candidates, and the owner books it from that panel with the prospect winning clean, and he
  // holds the belt; then to May's Saturday and the finale: its heading, May's house against March's, the champion's Star
  // Power and the three goals.
  {
    const { ctx, page, errors } = await fresh(browser);
    await page.click('#new-game');
    await page.click('#scenario-vacant-belt');
    const ng = await page.evaluate(() => ({ title: document.querySelector('#scenario-title')?.textContent ?? '', feature: document.querySelector('#feature-style input:checked')?.value ?? null,
      roster: document.querySelector('#roster-style input:checked')?.value ?? null, scene: document.querySelector('.feature-art svg')?.getAttribute('aria-label') ?? document.querySelector('.feature-art [aria-label]')?.getAttribute('aria-label') ?? '',
      victory: [...document.querySelectorAll('.victory li')].map((e) => e.textContent) }));
    await page.click('#scenario-sandbox-year');
    const sandbox = await page.evaluate(() => document.querySelector('#feature-style input:checked')?.value ?? null);
    await page.click('#scenario-vacant-belt');
    await page.click('#start-scenario');
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    const goals0 = await goalsRead(page, () => [...document.querySelectorAll('#belt-goals .goal')].map((g) => g.textContent), '#belt-goals');
    const start = await page.evaluate((goals) => ({ belt: document.querySelector('#intro-belt')?.textContent ?? '', vet: document.querySelector('#intro-veteran')?.textContent ?? '', pro: document.querySelector('#intro-prospect')?.textContent ?? '',
      goals, mast: document.querySelector('#mast-belt')?.textContent ?? '', style: document.querySelector('#mast-style')?.textContent ?? '',
      line: document.querySelector('#office-priority, .office-priority, [class*="priority"]')?.textContent ?? '' }), goals0);
    if (await page.$('#intro-close')) await page.click('#intro-close');
    await toWeek(page);
    await page.waitForSelector('#champion');
    const panel = await page.evaluate(() => ({ head: document.querySelector('#champion-title')?.textContent ?? '', lead: document.querySelector('#champion-lead')?.textContent ?? '',
      vet: document.querySelector('#belt-veteran')?.textContent ?? '', pro: document.querySelector('#belt-prospect')?.textContent ?? '',
      first: document.querySelector('#champion-list li')?.textContent ?? '', cands: document.querySelectorAll('#champion-list li').length }));
    await page.click('#tab-home');
    // To April's Saturday (week 17).
    for (let k = 0; k < 4 && Number(await page.textContent('#mast-week')) < 17; k++) {
      await page.click('#play-ahead summary');
      await page.selectOption('#play-target', await page.$$eval('#play-target option', (os) => (os.find((o) => /^Week 17\b/.test(o.textContent)) ?? os.at(-1)).value));
      await page.click('#play-go');
      await page.waitForSelector('#recap', { timeout: 180000 });
    }
    const april = await page.evaluate(() => ({ week: document.querySelector('#mast-week')?.textContent ?? '', mast: document.querySelector('#mast-belt')?.textContent ?? '' }));
    await page.click('#confirm-owner');
    await page.waitForSelector('#run-booker, #approve-run', { timeout: 60000 });
    await toWeek(page);
    await page.waitForSelector('#champion-list');
    const pairBtn = await page.$('#champion-list li:has-text("The veteran and the prospect") button[id^="book-title-"]');
    const booked = pairBtn ? await pairBtn.getAttribute('id') : null;
    // The prospect's strategy: he takes the vacant belt from the veteran, clean, on top of April's card.
    const proName0 = (start.pro.match(/^(.+) is the newcomer/) ?? [])[1] ?? '?';
    let picked = '';
    if (pairBtn) {
      await pairBtn.click();
      await page.waitForSelector('#big-card.builder #step-winner', { timeout: 30000 });
      const winId = await page.$$eval('#step-winner [id^="winner-"]', (bs, nm) => (bs.find((b) => b.textContent.trim().startsWith(nm)) ?? bs[0]).id, proName0);
      picked = (await page.textContent(`#${winId}`)) ?? '';
      await page.click(`#${winId}`);
      if (await page.$('#change-finish')) await page.click('#change-finish');
      await page.click('#finish-clean');
      await page.click('#step-minutes .step-opt:has(.booker-call)');
      await callFeud(page);
      await page.click('#lock-bout');
      await page.click('#complete-card');
      await page.waitForSelector('#big-card:not(.builder)', { timeout: 60000 });
    }
    await runCards(page);
    let holder = '';
    for (let k = 0; k < 40 && !(await page.$('.verdict')); k++) {
      if (await page.isVisible('dialog[open], [role="dialog"]').catch(() => false)) { await page.keyboard.press('Escape'); await page.waitForTimeout(200); continue; }
      if (!holder && Number(await page.textContent('#mast-week').catch(() => '0')) >= 18) {
        await toWeek(page);
        holder = (await page.$eval('#champion-title', (e) => e.textContent).catch(() => '')) ?? '';
      }
      if (await page.$('#results-continue')) await page.click('#results-continue');
      else if (await page.$('#play-ahead summary')) {
        await page.click('#play-ahead summary');
        await page.selectOption('#play-target', await page.$$eval('#play-target option', (os) => os.at(-1).value));
        await page.click('#play-go');
      } else if (await page.$('#confirm-owner')) await page.click('#confirm-owner');
      else if (await page.$('#run-booker, #approve-run, #call-lock, #back-to-call')) await runCards(page);
      else if (await page.$('#run-week')) await page.click('#run-week');
      await page.waitForSelector('.verdict, #results-continue, #play-ahead summary, #confirm-owner, #run-booker, #approve-run, #run-week, dialog[open], [role="dialog"]', { timeout: 180000 });
    }
    await page.waitForSelector('.verdict', { timeout: 60000 });
    const end = await page.evaluate(() => ({ heading: document.querySelector('#desk-title')?.textContent ?? '', goals: [...document.querySelectorAll('#end-goals .goal')].map((g) => g.textContent),
      house: document.querySelector('#end-house')?.textContent ?? '', star: document.querySelector('#end-star')?.textContent ?? '', champ: document.querySelector('#end-champion')?.textContent ?? '' }));
    await ctx.close();
    const vetName = (start.vet.match(/^(.+) is the veteran/) ?? [])[1] ?? '?', proName = (start.pro.match(/^(.+) is the newcomer/) ?? [])[1] ?? '?';
    check(ng.title === 'The Vacant Belt' && ng.feature === 'feud' && ng.roster === 'mixed' && sandbox === 'balanced' && ng.victory.length === 3 && /\$7,000/.test(ng.victory[1]) && /Star Power 500/.test(ng.victory[2])
      && /^.+ has gone to the .+ office, and the Heavyweight Championship is vacant\./.test(start.belt) && /The books: January's sold out at \$1\.50 for \$6,000; February's sold out at \$1\.25 for \$5,000; and March's sold out at \$1\.00 for \$4,000\./.test(start.belt) && /each cut took less money for the same house/.test(start.belt)
      && /is the veteran who does business, Star Power \d+/.test(start.vet) && /is the newcomer worth building, Star Power \d+/.test(start.pro)
      && start.goals.length === 3 && /Crown a new champion/.test(start.goals[0]) && /\$7,000/.test(start.goals[1]) && /Star Power 500/.test(start.goals[2]) && /^To April's Saturday ?4 wk$/.test(start.mast) && /Feud-first/.test(start.style)
      && panel.head === 'The Heavyweight Championship is vacant' && /took it to the .+ office\. It's won in the main event of a big show: week 17's or week 21's\./.test(panel.lead)
      && panel.vet.includes(vetName) && /the veteran, Star Power/.test(panel.vet) && panel.pro.includes(proName) && /the prospect, Star Power \d+ · a newcomer, \d+ short of the 500 May needs/.test(panel.pro)
      && panel.cands >= 3
      && april.week === '17' && /^To April's Saturday/.test(april.mast) && booked !== null && picked.startsWith(proName)
      && holder === `${proName} holds the Heavyweight Championship`
      && /^(A champion the crowd paid to see|The belt is still vacant|A champion, but the slide went on|The slide went on|A champion, not yet a star|The gate recovered to \$[\d,]+, \$[\d,]+ short)$/.test(end.heading)
      && end.goals.length === 3 && /^.Crown a new champion: /.test(end.goals[0]) && /^.May's Saturday grosses \$7,000 or more: /.test(end.goals[1]) && /^.A champion with Star Power 500 or more: /.test(end.goals[2])
      && /^May's Saturday\$[\d,]+[\d,]+ of 4,000 · March's: \$4,000$/.test(end.house) && /^The champion's Star Power([\d.]+(, [\d.]+ short of 500)?against 500|no champion)$/.test(end.star)
      && errors.length === 0,
      `the Vacant Belt: New Game on Harbor City's philosophy, the takeover's slip and its two men, the belt and the two men on This week, the owner books their pairing for April's belt and the prospect wins it, and May's finale (${JSON.stringify({ ng, sandbox, start, panel, april, booked, picked, holder, end, errors })})`);
  }
  // 116. Feud premises on the page (D178, the leverage plan's slice 1b), in a sandbox (territory 3) on Normal. At the
  // Cards, Premises this week lists the booker's picks. Start a feud (D209) offers a pair's three premises with their fits;
  // a weak fit chosen there joins Premises this week as the owner's pick, which says it opens weaker. Booked as the first
  // match with Book this feud, the bout's winner and finish are marked on the premise's route or stalling it; run, the
  // week's report names the premise opened; the feud's row shows it beside the heat and its fold its weeks marked (the
  // first, booked here, on its route; the booker's later weeks keep to it where his ideas allow, so they may stall it or
  // neither); and at week 4's Saturday the bill sells it.
  // Retired (D209): Book a Feud's Pairs for a premise tab (the roster's strong and fair fits) and the preview's three
  // premise cards side by side (each one's why, how to book it, what stalls it and the payoff) went with the Book a feud
  // panel; Start a feud's premise is a choice among the three, each with its fit.
  {
    const { ctx, page, errors } = await fresh(browser);
    await page.click('#new-game');
    await page.click('#scenario-sandbox-year');
    await page.click('#customize summary');
    await page.fill('#seed', '3');
    await page.click('#start-scenario');
    await page.waitForSelector('#draft-start', { timeout: 60000 });
    await page.click('#draft-start');
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    if (await page.$('#intro-close')) await page.click('#intro-close');
    await page.click('#confirm-owner');
    await page.waitForSelector('#run-booker, #approve-run', { timeout: 60000 });
    const desk = await page.evaluate(() => ({ rows: [...document.querySelectorAll('#premise-desk > div[id^="pd-"]')].map((e) => ({ id: e.id, text: e.textContent })) }));
    // The booker's picks: the pair chosen here keeps clear of them, so his stand.
    const busy = desk.rows.flatMap((r) => r.id.split('-').slice(1));
    await page.click('#tab-feuds');
    await page.click('#feud-start');
    await page.waitForSelector('#feud-start-table');
    const ids = await page.$$eval('#feud-start-table tbody button[id^="feud-start-pick-"]', (bs) => bs.map((b) => b.id));
    let a = null, b = null, opts = [], weak = null;
    for (const id of ids.filter((x) => !busy.some((w) => x.includes(w))).slice(0, 20)) {
      await page.click('#' + id);
      await page.waitForSelector('#feud-start-form');
      [a, b] = id.replace('feud-start-pick-', '').split('-');
      opts = await page.$$eval(`#feud-premise-${a}-${b} option`, (os) => os.map((o) => ({ v: o.value, text: o.textContent })));
      weak = opts.find((o) => / · weak fit$/.test(o.text))?.v ?? null;
      if (weak) break;
      await page.click('#feud-start-cancel');
    }
    let chosen = null, bout = null, fin = [], placed = null;
    if (weak) {
      await page.selectOption(`#feud-premise-${a}-${b}`, weak);
      chosen = await page.evaluate((k) => ({ value: document.querySelector(`#feud-premise-${k}`)?.value ?? '', focus: document.activeElement?.id }), `${a}-${b}`);
      await page.click('#feud-start-go');
      await page.waitForSelector(`#feud-toggle-${a}-${b}`);
      await page.click(`#feud-book-${a}-${b}`);
      if (await page.$('#feud-ask')) {
        const r = await page.$$eval('#feud-ask-list button[id^="feud-replace-"]', (bs) => bs.map((x) => x.id));
        await page.click('#' + r.at(-1));
        if (await page.$('#feud-replace-confirm')) await page.click('#feud-replace-confirm');
      }
      await page.waitForSelector('#step-winner', { timeout: 30000 });
      bout = await page.evaluate(() => ({ line: document.querySelector('#premise-bout')?.textContent ?? '', win: [...document.querySelectorAll('#step-winner .premise-mark')].map((e) => e.textContent),
        on: [...document.querySelectorAll('#step-winner [aria-pressed="true"]')].map((e) => e.textContent) }));
      fin = await page.$$eval('#step-finish .premise-mark', (es) => es.map((e) => e.textContent));
      placed = await page.evaluate(() => ({ winner: document.querySelector('#step-winner [aria-pressed="true"] .premise-mark')?.textContent ?? '', finish: document.querySelector('#step-finish [aria-pressed="true"] .premise-mark')?.textContent ?? '' }));
      await page.click('#complete-card');
      await page.waitForSelector('#loop-card:not(.builder)', { timeout: 60000 });
    }
    await toWeek(page);
    await deskOpen(page);
    const mine = await page.evaluate(() => [...document.querySelectorAll('#premise-desk > div[id^="pd-"]')].map((e) => ({ text: e.textContent, open: e.querySelector('.premise-open')?.textContent ?? '' })).find((x) => /your pick/.test(x.text)) ?? { text: '', open: '' });
    await runCards(page);
    await page.waitForSelector('#results-continue, #recap, .front-page', { timeout: 120000 });
    const rep = (await saved(page)).reports.at(-1).premises ?? [];
    if (await page.$('#results-continue')) await page.click('#results-continue');
    await playAheadTo(page, 'Week 4', '#confirm-owner');
    await page.click('#tab-feuds');
    const label = a ? await page.$eval(`#feud-toggle-${a}-${b}`, (t) => t.closest('tr').querySelector('.feud-premise')?.textContent ?? '').catch(() => '') : '';
    if (a && (await page.$(`#feud-toggle-${a}-${b}`)) && !(await page.$(`#feud-fold-${a}-${b}`))) await page.click(`#feud-toggle-${a}-${b}`);
    const strip = await page.evaluate(() => [...document.querySelectorAll('.fp-premise')].map((e) => ({ id: e.id, head: e.querySelector('p')?.textContent ?? '', weeks: [...e.querySelectorAll('.premise-weeks li')].map((l) => l.className) })));
    await page.click('#tab-home');
    await page.click('#confirm-owner');
    await page.waitForSelector('#view-bill');
    await page.click('#view-bill');
    await page.waitForSelector('#file-dialog.show-file[open]');
    const poster = await page.$$eval('#sf-poster .sf-premise', (es) => es.map((e) => e.textContent));
    await page.click('#dialog-close');
    await ctx.close();
    const MARK = /^(keeps .+ on its route|stalls .+|doesn't move .+)$/;
    check(desk.rows.length >= 1 && desk.rows.every((r) => /sold as .+(Strong|Fair) fit· the booker's pick/.test(r.text))
      && opts.length === 5 && opts.filter((o) => / · (strong|fair|weak) fit$/.test(o.text)).length === 3 && weak !== null
      && chosen !== null && chosen.value === weak && chosen.focus === `feud-premise-${a}-${b}`
      && bout !== null && /^Sold as (Cut Him Down to Size|Last Word|The Old Guard)\. /.test(bout.line) && bout.win.length === 2 && [...bout.win, ...fin].every((x) => MARK.test(x))
      && fin.length === 3 && fin.some((x) => /on its route/.test(x)) && [...bout.win, ...fin].some((x) => /^(stalls|doesn't move) /.test(x)) && /on its route/.test(placed.winner) && /on its route/.test(placed.finish)
      && /Weak fit· your pick/.test(mine.text) && /^A weak fit opens weaker/.test(mine.open)
      && rep.some((x) => x.opened && x.verdict === 'route' && x.ids.includes(a) && x.ids.includes(b)) && label.length > 0
      && strip.some((s) => s.id === `fp-premise-${a}-${b}` && /^Sold as .+ · weak fit · \d+ weeks? on its route/.test(s.head) && s.weeks.length >= 3 && /route/.test(s.weeks[0]) && s.weeks.every((w) => /^premise-mark (route|stall|neither)$/.test(w)))
      && poster.some((x) => /\?$/.test(x)) && errors.length === 0,
      `feud premises on the page: the week's premises at the Cards, three premises with their fits in Start a feud, a weak fit chosen opens weaker, Book this feud's bout marks route and stall, the week's report, the feud's row and its weeks, and the poster's line (${JSON.stringify({ desk, opts, chosen, bout, fin, placed, mine, rep, label, strip, poster, errors })})`);
  }
  // 117. The 0.38.0 review's P1 (I245): Road to December, territory 9, the office's proposals through week 43. At week 44
  // the booker used to hold the touring giant on a roster one bout short and propose three bouts where the rules need
  // four, so the week stopped on "Something went wrong" with no way to book it. He now spends the date, and the cards open.
  {
    const { ctx, page, errors } = await fresh(browser);
    await page.goto(PAGE);
    await newRun(page, 9);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    if (await page.$('#intro-close')) await page.click('#intro-close');
    await playAheadTo(page, 'Week 44', '#recap');
    await toWeek(page);
    const week = await page.textContent('#mast-week');
    await page.click('#confirm-owner');
    await page.waitForSelector('#week-choice, #loop-card, #restart-week', { timeout: 60000 });
    const broken = await page.$('#restart-week');
    const giant = await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('payoff-road-to-december')); return s?.scenario?.attraction ?? null; });
    check(Number(week) === 44 && !broken && giant !== null && errors.length === 0,
      `Road to December territory 9 reaches week 44's cards on the office's proposals: the booker spends the giant's date rather than leave the card a bout short (${JSON.stringify({ week, broken: !!broken, giant, errors })})`);
    await ctx.close();
  }

  // 118. TV Presence (D178, the leverage plan's slices 2a and 2b): a new Channel 6 run starts under the Presence rules
  // with the style rules, and its letter names the proven draw and the one nobody books on top. The overlooked
  // performer's Talent File gives the office's read of his Presence: a letter range before he's been on the air, its
  // reason, a guess until the camera has seen him. At the broadcast desk the speakers carry their reads; after two
  // episodes the Books show who the home town knows week by week, with the weeks each was on, and who draws where.
  {
    const { ctx, page, errors } = await fresh(browser);
    await page.goto(PAGE);
    await page.click('#new-game');
    await page.click('#scenario-channel-6');
    await page.click('#start-scenario');
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    const intro = await page.$eval('#intro-presence', (e) => e.textContent).catch(() => '');
    if (await page.$('#intro-close')) await page.click('#intro-close');
    const run = await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('payoff-road-to-december')); const nm = (id) => { const w = id ? s.world.wrestlers[id] : null; return w ? (w.ringName ?? w.name) : null; }; return { rules: s?.world?.presence ?? null, tv: !!s?.world?.tv?.presence, breakout: s.scenario.breakout ?? null, draw: s.scenario.draw ?? null, name: nm(s.scenario.breakout), drawName: nm(s.scenario.draw), towns: s.world.towns.length }; });
    await page.click('#tab-roster');
    const clicked = await page.evaluate((name) => { const b = [...document.querySelectorAll('#view-roster button.name')].find((x) => x.textContent.trim() === name); if (b) b.click(); return !!b; }, run.name);
    await page.waitForSelector('#card-presence', { timeout: 10000 }).catch(() => {});
    const file = await page.evaluate(() => ({ grade: document.querySelector('#card-presence .tf-v')?.textContent ?? '', note: document.querySelector('#file-presence')?.textContent ?? '' }));
    await page.keyboard.press('Escape');
    // To the first broadcast week, then two episodes on the booker's picks.
    const week = () => page.evaluate(() => JSON.parse(localStorage.getItem('payoff-road-to-december')).world.week);
    for (let k = 0; k < 6 && (await week()) + 1 < 14; k++) {
      await page.click('#tab-home');
      await page.click('#play-ahead summary');
      await page.selectOption('#play-target', await page.$$eval('#play-target option', (os) => os.at(-1).value));
      await page.click('#play-go');
      await page.waitForSelector('#recap', { timeout: 180000 });
    }
    const desks = [];
    for (let k = 0; k < 2; k++) {
      await page.click('#tab-home');
      await page.click('#confirm-owner');
      await runCards(page);
      await page.waitForSelector('#broadcast', { timeout: 60000 });
      desks.push(await page.evaluate(() => ({ speakers: [...document.querySelectorAll('#broadcast-speakers .bc-row .bc-effect')].map((e) => e.textContent), stakes: document.querySelector('#broadcast-stakes')?.textContent ?? '' })));
      await page.click('#broadcast-air');
      await page.waitForSelector('#run-week', { timeout: 60000 });
      await page.click('#run-week');
      await page.waitForSelector('#see-results, #results-continue', { timeout: 120000 });
      if (await page.$('#results-continue')) await page.click('#results-continue');
      if (await page.$('#see-results')) await page.click('#see-results');
    }
    await page.click('#tab-books');
    const books = await page.evaluate(() => ({
      chart: !!document.querySelector('#kc-figure svg'), lines: document.querySelectorAll('#kc-figure .kc-line').length, dots: document.querySelectorAll('#kc-figure .kc-dot').length,
      legend: document.querySelector('#tv-known-chart .kc-legend')?.textContent ?? '', exposure: document.querySelector('#kc-exposure')?.textContent ?? '', towns: document.querySelectorAll('#tv-known-chart .kc-towns button').length,
      rows: document.querySelectorAll('#draws-table tr[id^="draws-"]').length, crossover: document.querySelector('#draws-crossover')?.textContent ?? '' }));
    const both = !!books.crossover;
    check(run.rules?.version === 1 && run.tv && run.breakout && clicked && /^[A-F][+-]?(–[A-F][+-]?)?$/.test(file.grade)
      && /^TV Presence [A-F][+-]?( to [A-F][+-]?)? · (the mask reads on a small screen|\w+ look carries on camera|the camera likes \w+|a talker the camera flattens|nothing that stands out on a small screen) · a guess until the camera has seen it$/.test(file.note.trim())
      && intro.includes(run.drawName) && intro.includes(run.name) && /nobody books on top/.test(intro)
      && desks.length === 2 && desks.every((d) => d.speakers.some((t) => /TV Presence [A-F]/.test(t)) && d.speakers.some((t) => /the best read on the card/.test(t)))
      && books.chart && books.lines >= 1 && books.lines <= 3 && books.dots >= 1 && /on the air that week/.test(books.legend) && /is a town/.test(books.exposure) && books.towns >= 2
      && books.rows === run.towns && (!both || (books.crossover.includes(run.name) && /draws|about the same/.test(books.crossover))) && errors.length === 0,
      `a new Channel 6 run is under the Presence rules: the letter names its two men, the Talent File reads Presence, the desk carries the reads, the Books chart who the home town knows and who draws where (${JSON.stringify({ run, intro: intro.slice(0, 200), clicked, file, desks: desks.map((d) => d.speakers), books, errors })})`);
    await ctx.close();
  }

  // 119. The office's paper (D179 slice 1): Road to December, played on the office's proposals for a week. The Roster's
  // Pay/wk opens the wrestler's check and pay envelope: the check numbered from 1001, to his legal name, in words and
  // figures for what the week paid him; the slip's guarantee and payoff lines summing to the total. Closing returns to
  // the figure. His Talent File keeps the latest check, and the week's file in the Books lists its envelopes.
  {
    const { ctx, page, errors } = await fresh(browser);
    await page.goto(PAGE);
    await newRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    if (await page.$('#intro-close')) await page.click('#intro-close');
    await page.click('#play-ahead summary');
    await page.selectOption('#play-target', await page.$eval('#play-target option', (o) => o.value));
    await page.click('#play-go');
    await page.waitForSelector('#recap', { timeout: 120000 });
    await page.click('#tab-roster');
    const top = await page.$$eval('button.pay-open', (bs) => bs.map((b) => ({ id: b.id, v: Number(b.textContent.replace(/[$,]/g, '')) })).sort((a, b) => b.v - a.v)[0] ?? null);
    let paper = null, back = null, file = null, week = null;
    if (top) {
      await page.click(`#${top.id}`);
      await page.waitForSelector('.pay-paper');
      const cents = (t) => Math.round(Number(t.replace(/[^0-9.]/g, '')) * 100);
      paper = await page.evaluate(() => ({
        tab: document.querySelector('#card-tab')?.textContent ?? '', no: Number(document.querySelector('.pp-no b')?.textContent),
        amount: document.querySelector('.pp-fig')?.textContent ?? '', words: document.querySelector('.pp-words')?.textContent ?? '',
        payee: document.querySelector('.pp-name')?.textContent ?? '', week: document.querySelector('.pp-env-week')?.textContent ?? '',
        rows: [...document.querySelectorAll('.pp-slip tr')].map((r) => [r.querySelector('th').textContent, r.querySelector('td').textContent]),
      }));
      paper.sum = paper.rows.filter(([k]) => !/^TOTAL/.test(k)).reduce((a, [, v]) => a + cents(v), 0);
      paper.total = cents(paper.rows.find(([k]) => /^TOTAL/.test(k))?.[1] ?? '0');
      paper.figure = cents(paper.amount);
      // On a phone the check and envelope fit the dialog: nothing runs off the side.
      await page.setViewportSize({ width: 390, height: 844 });
      paper.phone = await page.evaluate(() => { const d = document.getElementById('file-dialog'); return d.scrollWidth <= d.clientWidth; });
      await page.setViewportSize({ width: 1100, height: 900 });
      await page.click('#dialog-close');
      // The dialog hands focus back on the next tick: wait for it rather than race it.
      await page.waitForFunction((id) => document.activeElement?.id === id, top.id, { timeout: 3000 }).catch(() => {});
      back = await page.evaluate(() => document.activeElement?.id ?? '');
      const who = top.id.replace(/^pay-/, '');
      await page.click(`button.name[data-wrestler="${who}"]`);
      await page.waitForSelector('#card-pay-last');
      await page.click('#card-pay-last summary');
      file = await page.evaluate(() => ({ open: !!document.querySelector('#card-pay-last[open] .pp-check'), kept: document.querySelector('#card-keepsakes')?.textContent ?? '' }));
      await page.click('#dialog-close');
      await page.click('#tab-books');
      await page.click('[id^="books-week-"]');
      await page.waitForSelector('#pay-week');
      week = await page.evaluate(() => ({ note: document.querySelector('#pay-week .note')?.textContent ?? '', items: document.querySelectorAll('#pay-week .pp-item').length }));
    }
    check(!!top && /Pay Envelope/.test(paper.tab) && paper.no >= 1001 && paper.figure === paper.total && paper.sum === paper.total && Math.abs(paper.total / 100 - top.v) <= 0.5
      && paper.phone && /\d\d\/100/.test(paper.words) && paper.payee.length > 0 && /Circuit, week ending /.test(paper.week) && paper.rows.some(([k]) => /^(GUARANTEE|RETAINER)/.test(k)) && paper.rows.some(([k]) => /^PAYOFF/.test(k))
      && back === top.id && file.open && /largest check/i.test(file.kept) && week.items >= 2 && /checks, No\. 1001–\d+, \$[\d,]+\.\d\d in all/.test(week.note) && errors.length === 0,
      `the office's paper: last week's Pay/wk opens the check and the pay envelope (numbered, in words and figures, the slip summing to the total), closes back to the figure, and the Talent File and the week's file keep it (${JSON.stringify({ top, paper, back, file, week })})`);
    await ctx.close();
  }

  // 120. This Week as one sheet (D180, I249): the Office as one ruled form with the December budget a compact grid, the
  // bar's left side only the changes, Reset only when there's something to reset, Review cards as the one primary with
  // Delegate… beside it, and no icons on the tabs or the steps. Review cards commits nothing: the Office folds to its
  // line with Change, which reopens it as it was set; the owner's bout survives the change and the booker's are booked
  // again. After the week, the results line: the headline, then the house and the money on one line.
  {
    const { ctx, page, errors } = await fresh(browser);
    await newRun(page, 1);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    if (await page.$('#intro-close')) await page.click('#intro-close');
    const office = await page.evaluate(() => ({
      primary: document.querySelector('#confirm-owner').textContent.trim(),
      reset: !!document.querySelector('#reset-owner'),
      status: (document.querySelector('#owner-commit-line')?.textContent ?? '').trim(),
      icons: [...document.querySelectorAll('nav.frame-tabs svg, .steps svg')].filter((x) => !x.closest('.mark')).length,
      grid: [...document.querySelectorAll('#budget-grid tr:first-child th')].map((t) => t.textContent.trim()),
      rail: window.getComputedStyle(document.querySelector('#budget-set')).borderLeftWidth,
      menu: !!document.querySelector('.action-bar #delegate-menu:not([open])') && !document.querySelector('#delegate-run').checkVisibility(),
      beside: [...document.querySelectorAll('.ab-actions > *')].slice(-2).map((e) => e.id).join(' '),
    }));
    const prices = await priceListOf(page, '#price');
    const pick = prices[prices.indexOf(await priceOf(page, '#price')) + 1];
    await pickPrice(page, '#price', pick);
    const changed = { reset: !!(await page.$('#reset-owner')), status: await page.textContent('#owner-commit-line') };
    await page.click('#confirm-owner');
    await page.waitForSelector('#office-fold', { timeout: 60000 });
    const fold = await page.textContent('#office-line');
    await buildLoop(page);
    const pair = await page.$eval('[id^="match-"]', (b) => b.id);
    await page.click('#' + pair);
    await pickDetails(page);
    if (!(await page.$('#step-minutes .step-opt[aria-pressed="true"]'))) await page.click('#step-minutes .step-opt:has(.booker-call), #step-minutes .step-opt');
    await callFeud(page);
    await page.click('#lock-bout');
    const week = (await saved(page)).world.week;
    await page.click('#change-office');
    await page.waitForSelector('#price');
    const reopened = { price: await priceOf(page, '#price'), reset: !!(await page.$('#reset-owner')), week: (await saved(page)).world.week };
    await pickPrice(page, '#price', prices[prices.indexOf(pick) - 1]);
    await page.click('#confirm-owner');
    await page.waitForSelector('#office-fold', { timeout: 60000 });
    const notice = (await page.$('#cards-notice')) ? await page.textContent('#cards-notice') : '';
    const slot = (await saved(page)).build?.loop?.slots?.[0]?.wrestlers ?? [];
    const kept = slot.length === 2 && pair.includes(slot[0]) && pair.includes(slot[1]);
    await page.click('#delegate-menu > summary');
    const opened = await page.isVisible('#complete-delegate');
    await page.setViewportSize({ width: 390, height: 844 });
    const phone = await page.evaluate(() => document.scrollingElement.scrollWidth <= 390);
    await page.setViewportSize({ width: 1100, height: 900 });
    await page.keyboard.press('Escape');
    const escClosed = !(await page.$('#delegate-menu[open]')) && (await page.evaluate(() => document.activeElement?.classList.contains('dm-summary')));
    await page.click('#complete-delegate');
    await page.waitForSelector('#run-week', { timeout: 60000 });
    await page.click('#run-week');
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    const line = { head: await page.textContent('#lw-headline'), figures: await page.textContent('#lw-figures') };
    check(office.primary === 'Review cards' && !office.reset && (office.status === '' || /^\$[\d,]+ committed to December$/.test(office.status)) && office.icons === 0 && office.grid.join('/') === 'Item/Committed/Change/Effect' && office.rail === '0px'
      && office.menu && office.beside === 'delegate-menu confirm-owner' && changed.reset && /^Tickets \$[\d.]+ → \$[\d.]+/.test(changed.status)
      && fold.startsWith(`$${(pick / 100).toFixed(2)}`) && /admission/.test(fold) && !/no signings/.test(fold) && reopened.price === pick && reopened.reset && reopened.week === week
      && kept && /kept as you booked it/.test(notice) && opened && phone && escClosed
      && line.head.trim().length > 0 && /^[\d,]+ paid · [+−]\$[\d,]+ net$/.test(line.figures.trim()) && errors.length === 0,
      `This Week as one sheet: the Office's grid, bar and Delegate…; Review cards commits nothing, Change reopens the Office as set and keeps the owner's bout; the results line (${JSON.stringify({ office, changed, fold, reopened, notice, kept, opened, phone, escClosed, line })}; ${errors.join('; ')})`);
    await ctx.close();
  }

  // 121. Release 1 of the finishing plan (D181, I250), its acceptance path: a fresh week from a new run, saying what
  // each button commits (the Office's "Tickets $a → $b · $X committed to December"; Booker finishes card's "{Booker}
  // books all 6." and then "Keeps your 1 locked bout. {Booker} fills the other 5."); a reload, and Continue lands on
  // the stage it left; Open bout opens the bout record (your call and what came of it, then its nights) and closes back to the recap; the
  // Feuds table gives each running feud's next payoff date once, and a row's fold that names one names the same date; the
  // headliner shortlist (on This week from D209) has Lay it out land on Start a feud for that pair, ending at the
  // Lamplight Classic.
  // Retired (D209): the feud detail's own next payoff date (the Running feuds panel's) and the shortlist's start week in
  // the planner. The panel went; under the feud rules a feud started from the table starts this week.
  {
    const { ctx, page, errors } = await fresh(browser);
    await newRun(page, 1);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    if (await page.$('#intro-close')) await page.click('#intro-close');
    const prices = await priceListOf(page, '#price');
    await pickPrice(page, '#price', prices[prices.indexOf(await priceOf(page, '#price')) + 1]);
    const office = (await page.textContent('#owner-commit-line')).trim();
    await page.click('#confirm-owner');
    await buildLoop(page);
    const before = (await page.textContent('#handoff-line').catch(() => '')).trim();
    const pair = await page.$eval('[id^="match-"]', (b) => b.id);
    await page.click('#' + pair);
    await pickDetails(page);
    if (!(await page.$('#step-minutes .step-opt[aria-pressed="true"]'))) await page.click('#step-minutes .step-opt:has(.booker-call), #step-minutes .step-opt');
    await callFeud(page);
    await page.click('#lock-bout');
    const after = (await page.textContent('#handoff-line').catch(() => '')).trim();
    await page.click('#complete-card');
    await page.waitForSelector('#loop-card:not(.builder)', { timeout: 60000 });
    await runCards(page);
    await page.waitForSelector('#fp-calls', { timeout: 60000 });
    const stage = async () => page.evaluate(() => ({ results: !!document.querySelector('#results-screen'), office: !!document.querySelector('#confirm-owner'), week: document.querySelector('#mast-week')?.textContent ?? '' }));
    const left = await stage();
    await page.reload();
    await continueRun(page);
    await page.waitForSelector('#fp-calls, #confirm-owner', { timeout: 60000 });
    const resumed = await stage();
    // Open bout: the record over the results, and back.
    const opener = await page.$eval('#fp-calls .open-bout', (b) => b.id).catch(() => '');
    const bout = { opener, call: '', summary: true, nights: 0, label: '', back: '' };
    if (opener) {
      await page.click('#' + opener);
      await page.waitForSelector('#bout-file');
      bout.call = await page.textContent('#bout-call').catch(() => '');
      bout.summary = await page.evaluate(() => !!document.querySelector('#bout-summary')); // the call already says what came of it
      bout.nights = (await page.$$('#bout-nights tr')).length - 1;
      bout.label = (await page.textContent('#dialog-close')).trim();
      await page.click('#dialog-close');
      await page.waitForFunction((id) => document.activeElement?.id === id, opener, { timeout: 5000 }).catch(() => {});
      bout.back = await page.evaluate(() => document.activeElement?.id ?? '');
    }
    if (await page.$('#results-continue')) await page.click('#results-continue');
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    // The table's next payoff date, once a row, and the fold's where its call names one.
    await page.click('#tab-feuds');
    await page.waitForSelector('#feuds-board');
    const board = await page.$$eval('#feuds-board tbody tr[id^="feud-row-"]', (rs) => rs.map((r) => ({ pair: r.id.replace('feud-row-', ''), names: r.querySelector('td')?.textContent ?? '',
      next: r.querySelector('.feud-next')?.textContent ?? '', times: (r.textContent.match(/Next payoff date/g) ?? []).length })).filter((x) => x.next));
    const detail = [];
    for (const b of board) {
      await page.click(`#feud-toggle-${b.pair}`);
      const fold = await page.textContent(`#feud-fold-${b.pair}`);
      const named = fold.match(/Next payoff date: ([^,]+),/);
      detail.push({ pair: b.pair, next: named ? `Next payoff date · ${named[1]}` : null });
      await page.click(`#feud-toggle-${b.pair}`);
    }
    const agree = board.length > 0 && board.every((b) => b.times === 1) && detail.every((d) => d.next === null || d.next === board.find((b) => b.pair === d.pair).next);
    const words = await page.textContent('#view-feuds');
    // The headliner shortlist, on This week: Lay it out on a pairing not yet running.
    await toWeek(page);
    const lay = await page.$$eval('[id^="open-feud-"]', (bs) => bs.filter((b) => b.textContent === 'Lay it out').map((b) => b.id)[0] ?? '');
    const planner = { lay, end: '', start: '' };
    if (lay) {
      const pair = lay.replace('open-feud-', '');
      await page.click('#' + lay);
      await page.waitForSelector('#feud-start-form');
      planner.end = await page.$eval(`#feud-start-form #feud-end-${pair}`, (s) => s.selectedOptions[0]?.textContent ?? '').catch(() => '');
      planner.start = await page.$$eval('#feud-start-form .note', (ns) => ns.map((n) => n.textContent).find((x) => /^Starts week/.test(x)) ?? '');
    }
    await ctx.close();
    check(/^Tickets \$[\d.]+ → \$[\d.]+ · \$[\d,]+ committed to December$/.test(office)
      && /^.+ books all \d+\.$/.test(before) && /^Keeps your 1 locked bout\. .+ fills the other \d+\.$/.test(after)
      && left.results === resumed.results && left.office === resumed.office && left.week === resumed.week
      && !!opener && /^(Your|You approved)[^:]*: \S/.test(bout.call) && !bout.summary && bout.nights >= 1 && bout.label === 'Back to the results' && bout.back === opener
      && agree && !/Can end|Ready by December|Too late for December|Stale by then/.test(words)
      && !!lay && /Lamplight Classic/.test(planner.end) && (planner.start === '' || /^Starts week \d+, the shortlist's best start/.test(planner.start)) && errors.length === 0,
      `release 1's acceptance path: the commit lines, Continue after a reload, Open bout and back, one payoff date a row on the table and the same in its fold, Lay it out to Start a feud ending at the Classic (${JSON.stringify({ office, before, after, left, resumed, bout, board: board.slice(0, 3), detail: detail.slice(0, 3), planner })}; ${errors.join('; ')})`);
  }
  // 122. Ring styles that fit (D182 release 3, I253): a fresh Road run's loop card, The Phantom Terror (Power) against
  // "Flash" Earl Radford (Aerial). The booker's forecast names the fit and what the length gives it (none at 6 minutes,
  // time for it at 18), and the finish step carries it whichever finish; a pair whose styles don't fit shows neither.
  {
    const { ctx, page, errors } = await fresh(browser);
    await newRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    await page.click('#confirm-owner');
    await buildLoop(page);
    await page.click('#match-C0007-C0016');
    await pickDetails(page);
    await page.fill('#bout-minutes', '6');
    const short = await page.textContent('#bout-fit').catch(() => '');
    await page.fill('#bout-minutes', '18');
    const full = await page.textContent('#bout-fit').catch(() => '');
    const fin = await page.textContent('#fit-finish').catch(() => '');
    if (await page.$('#change-feud')) await page.click('#change-feud');
    await openList(page);
    await page.click('#match-C0004-C0011');
    await pickDetails(page);
    const other = { fit: !!(await page.$('#bout-fit')), fin: !!(await page.$('#fit-finish')) };
    await ctx.close();
    const words = /Their styles fit: The Phantom Terror's power against "Flash" Earl Radford's speed should make the finish a moment/;
    check(words.test(short) && /6 minutes gives it no room\.$/.test(short.trim()) && words.test(full) && /there's time for it\.$/.test(full.trim())
      && words.test(fin) && /whichever finish you choose/.test(fin) && !other.fit && !other.fin && errors.length === 0,
      `a pair whose styles fit: the forecast names it and what the length gives it, the finish step carries it, and a pair that doesn't fit shows neither (${short.trim()} | ${full.trim()} | ${JSON.stringify(other)})`);
  }

  // 123. A payoff settles something (D187, I260): a new sandbox run carries the settled rules. Played ahead show by show
  // until the booker has blown a feud off clean, that pair's bout says what was settled, what the crowd holds back and
  // what reopens it.
  {
    const { ctx, page, errors } = await fresh(browser);
    await page.click('#new-game');
    await page.click('#scenario-sandbox-year');
    await page.click('#start-scenario');
    await page.waitForSelector('#draft-start', { timeout: 60000 });
    await page.click('#draft-start');
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    if (await page.$('#intro-close')) await page.click('#intro-close');
    const rules = await page.evaluate(() => JSON.parse(localStorage.getItem('payoff-road-to-december')).world.settledMemory ?? null);
    let settled = [];
    for (let k = 0; k < 10 && !settled.length; k++) {
      await toWeek(page);
      await page.click('#play-ahead summary');
      await page.click('#play-go');
      await page.waitForSelector('#recap', { timeout: 120000 });
      const recap = await page.textContent('#recap');
      if (/Channel 6's offer (is in the Inbox|needs your answer)/.test(recap)) { await toWeek(page); await page.click('#tv-decline'); await page.click('#confirm-owner'); }
      settled = await page.evaluate(() => {
        const w = JSON.parse(localStorage.getItem('payoff-road-to-december')).world;
        const on = new Set((w.promotion?.roster ?? []).filter((id) => w.wrestlers[id]?.status === 'active'));
        return w.relationships.filter((r) => r.settled && on.has(r.a) && on.has(r.b)).map((r) => [r.a, r.b, r.settled.week]);
      });
    }
    await toWeek(page);
    if (await page.$('#confirm-owner')) await page.click('#confirm-owner');
    await buildLoop(page);
    let line = '', pair = null;
    for (const [a, b] of settled) {
      if (!(await page.$(`#match-${a}-${b}`))) continue;
      await page.click(`#match-${a}-${b}`);
      await pickDetails(page);
      line = await page.textContent('#bout-settled').catch(() => '');
      pair = [a, b];
      break;
    }
    await ctx.close();
    check(rules?.version === 1 && settled.length > 0 && !!pair
      && /^ ?Settled (last week|\d+ weeks ago): .+ beat .+ clean in the blowoff\. The crowd pays about \d+% less to see it again; that fades over the months, and a turn or a new champion between them reopens it\.$/.test(line.trim() ? ` ${line.trim()}` : '')
      && errors.length === 0,
      `a settled pair's bout says what was settled, what the crowd holds back and what reopens it (${JSON.stringify({ rules, settled: settled.length, pair, line: line.trim() })})`);
  }


  // 124. New Game shows the level and Start (D189): the philosophy, the guide and a territory by number sit behind
  // Customize; Random territory picks one, says which, and the run starts there.
  {
    const { ctx, page, errors } = await fresh(browser);
    await page.click('#new-game');
    await page.click('#scenario-sandbox-year');
    const shown = async () => page.evaluate(() => Object.fromEntries(['#difficulty', '#random-territory', '#start-scenario', '#feature-style', '#roster-style', '#guide-on', '#seed', '#territory-choice']
      .map((s) => { const e = document.querySelector(s); return [s, !!e && e.checkVisibility()]; })));
    const before = await shown();
    const closed = await page.evaluate(() => document.querySelector('#customize')?.open === false && document.querySelector('#customize summary')?.textContent === 'Customize');
    await page.click('#random-territory');
    const line = (await page.textContent('#territory-choice')).trim(), focus = await page.evaluate(() => document.activeElement?.id), after = await shown();
    const n = Number((/^Territory (\d+) · picked at random$/.exec(line) ?? [])[1]);
    await page.click('#customize summary');
    const opened = await shown(), seed = await page.inputValue('#seed');
    await page.click('#start-scenario');
    await page.waitForSelector('#draft-start', { timeout: 60000 });
    await page.click('#draft-start');
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    const started = await page.evaluate(() => JSON.parse(localStorage.getItem('payoff-road-to-december')).world.identity.seed);
    await ctx.close();
    check(before['#difficulty'] && before['#random-territory'] && before['#start-scenario'] && !before['#feature-style'] && !before['#roster-style'] && !before['#guide-on'] && !before['#seed'] && !before['#territory-choice'] && closed
      && n >= 1 && n <= 99999 && n !== 2 && focus === 'random-territory' && after['#territory-choice'] && !after['#seed']
      && opened['#feature-style'] && opened['#roster-style'] && opened['#guide-on'] && opened['#seed'] && seed === String(n) && started === n && errors.length === 0,
      `New Game shows the level, Random territory and Start; Customize holds the rest; a random territory is named and played (${JSON.stringify({ before, closed, line, focus, seed, started })})`);
  }

  // 125. The Cards as a running order (D191), at 1280×720: the circuit and the week's dates head it, one line holds the
  // admission (no "no signings") and the week's date to watch, the main event is billed with the booker's note, most of
  // the card is on the first screen above the bar (the main event and the rows after it, promo rows among them), the bar has one primary beside Delegate… and More… (which holds
  // Review changes and Restore), and the bouts' forecasts and his reasons are in Forecast details.
  {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    const page = shimResults(await ctx.newPage());
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.goto(PAGE);
    await page.evaluate(() => { localStorage.setItem('payoff-guide-done', '1'); localStorage.setItem('payoff-seen-blowoff', '1'); localStorage.setItem('payoff-seen-range', '1'); });
    await page.reload();
    await page.click('#new-game');
    await page.click('#scenario-vacant-belt');
    // Easy, where the booker speaks for a town from the first week.
    await page.click('label[for="difficulty-easy"]');
    await page.click('#customize summary');
    await page.fill('#seed', '5');
    await page.click('#start-scenario');
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    if (await page.$('#intro-close')) await page.click('#intro-close');
    await page.click('#confirm-owner');
    await page.waitForSelector('#run-booker, #approve-run', { timeout: 60000 });
    // The Cards open on the call of the main event (BACKLOG 78); its Lock leaves the booker's running order.
    if (await page.$('#call-lock')) { await takeCall(page); await page.waitForSelector('#approve-run:not([hidden])', { timeout: 60000 }); }
    // The running order is the Card tab's (hub T5): open it before reading it.
    await deskOpen(page);
    await page.evaluate(() => window.scrollTo(0, 0));
    const sheet = await page.evaluate(() => {
      const bar = document.querySelector('#action-bar')?.getBoundingClientRect().top ?? window.innerHeight;
      const bouts = [...document.querySelectorAll('#loop-card .bout')];
      // Under the promo rules the promo rows share the running order (D211), so the first screen counts rows, not bouts.
      const seen = [...document.querySelectorAll('#loop-card .bout, #loop-card .promo-row')].filter((b) => { const r = b.getBoundingClientRect(); return r.top >= 0 && r.top + 24 <= bar; }).length;
      const vis = (s) => { const e = document.querySelector(s); return !!e && e.checkVisibility(); };
      return {
        title: document.querySelector('#desk-title')?.textContent ?? '', dates: document.querySelector('.show-dates')?.textContent ?? '',
        office: document.querySelector('#office-line')?.textContent ?? '', prio: document.querySelector('#office-priority')?.textContent ?? '',
        main: document.querySelector('#loop-card .bout.main .slot')?.textContent ?? '', mainTop: document.querySelector('#loop-card .bout.main')?.getBoundingClientRect().top ?? 9999,
        says: document.querySelector('#booker-crowds')?.closest('.bout')?.classList.contains('bout') ?? false, bouts: bouts.length, seen, bar,
        faces: document.querySelectorAll('.lineup .pair-faces').length, aboveNotes: !!document.querySelector('#week-choice #style-call, #week-choice #crowd-call'),
        callInDetails: !!document.querySelector('#loop-details #style-call'), fcInDetails: !!document.querySelector('#loop-details [id$="-fc"]'), fcVisible: vis('#loop-details [id$="-fc"]'),
        // The bar's own primary, else the week button's (hub T4: Run the week left the bar for it).
        primaries: ((p) => p.length ? p : [document.querySelector('[data-week-button]')?.id].filter(Boolean))([...document.querySelectorAll('#action-bar .primary')].filter((b) => !b.hidden).map((b) => b.id)), more: vis('#cards-more > summary'), reviewHidden: !vis('#approve-cards'),
        bookMain: document.querySelector('#book-main')?.closest('#action-bar') !== null && /Book a different main event/.test(document.querySelector('#book-main')?.textContent ?? ''), promo: document.querySelectorAll('#loop-card .promo-row').length,
      };
    });
    await page.click('#cards-more > summary');
    const menu = { review: (await page.textContent('#approve-cards')).trim(), reset: (await page.textContent('#reset-cards')).trim(), shown: await page.isVisible('#approve-cards') };
    await ctx.close();
    check(/Circuit$/.test(sheet.title) && /^[A-Z][a-z]+ \d+–(\d+|[A-Z][a-z]+ \d+), \d{4}$/.test(sheet.dates) && /^\$\d\.\d\d admission$/.test(sheet.office) && !/signings/.test(sheet.office)
      && /^Vacant title · [A-Z][a-z]+ \d+/.test(sheet.prio) && sheet.main === 'Main event' && sheet.mainTop < 450 && sheet.says && sheet.seen >= 4 && sheet.faces === 0 && !sheet.aboveNotes
      && sheet.callInDetails && sheet.fcInDetails && !sheet.fcVisible && sheet.primaries.length === 1 && sheet.more && sheet.reviewHidden && sheet.bookMain && sheet.promo > 0
      && menu.review === 'Review changes' && /^Restore .+'s card$/.test(menu.reset) && menu.shown && errors.length === 0,
      `the Cards open on the show and its running order: one line for the office, the main event billed, most of the card above the bar, one primary, More… for the rest (${JSON.stringify({ ...sheet, menu })})`);
  }
  // 126. A roster draft survives a refresh (save test, 0.46.0): every pick is kept apart from any campaign, the title
  // screen offers Resume roster draft with what it holds, and starting the run clears it.
  {
    const { ctx, page, errors } = await fresh(browser);
    await page.click('#new-game');
    await page.click('#scenario-sandbox-year');
    await page.click('label[for="difficulty-easy"]');
    await page.click('#customize summary');
    await page.fill('#seed', '4');
    await page.click('#start-scenario');
    await page.waitForSelector('#draft-table', { timeout: 60000 });
    const firstOn = await page.$$eval('#draft-table input[type=checkbox]', (xs) => xs.find((x) => x.checked).id);
    await page.click('#' + firstOn);
    const picks = () => page.$$eval('#draft-table input[type=checkbox]', (xs) => xs.filter((x) => x.checked).map((x) => x.id).sort().join());
    const before = { picks: await picks(), left: (await page.textContent('#draft-left')).trim() };
    await page.reload();
    await page.waitForSelector('#resume-draft');
    const title = { note: (await page.textContent('#resume-draft-detail')).trim(), primary: /primary/.test(await page.getAttribute('#resume-draft', 'class')), newGame: /primary/.test(await page.getAttribute('#new-game', 'class')) };
    await page.click('#resume-draft');
    await page.waitForSelector('#draft-table', { timeout: 60000 });
    const after = { picks: await picks(), left: (await page.textContent('#draft-left')).trim() };
    await page.click('#draft-start');
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    await page.reload();
    await page.waitForSelector('#continue');
    const cleared = !(await page.$('#resume-draft'));
    check(before.picks.split(',').length === 13 && after.picks === before.picks && after.left === before.left && !/^\$0 /.test(after.left)
      && /territory 4 · 13 picks · \$[\d,]+ left · Easy/.test(title.note) && title.primary && !title.newGame && cleared && errors.length === 0,
      `a refreshed roster draft resumes from the title screen with its picks and allowance, and starting the run clears it (${title.note}; ${after.left})`);
    await ctx.close();
  }

  // 127. Picture cards (D194, I265): the first Saturday issues the opening series, six cards with the main event's pair
  // first, kept with the save; the Books' checklist lists them by number and opens the Show File on the cards, each
  // front turns over to its back (the billing, the issue and the sponsor), and the wrestler's file shows the printing.
  {
    const { ctx, page, errors } = await fresh(browser);
    await newRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    await playTo(page, 44);
    const s = await saved(page);
    const cards = s.cards ?? [], bill = (s.bills ?? []).at(-1);
    const main = bill?.bouts[0]?.ids ?? [];
    const issue = cards.length === 6 && cards.every((c, i) => c.no === i + 1 && c.kind === 'portrait' && c.week === bill.week) && cards[0].id === main[0] && cards[1].id === main[1]
      && new Set(cards.map((c) => c.id)).size === 6;
    if (await page.$('#file-dialog[open]')) await page.keyboard.press('Escape');
    await page.click('#tab-books');
    await page.waitForSelector('#rec-cards');
    const rows = await page.$$eval('#rec-cards .rec-row', (els) => els.length);
    await page.click('#rec-card-1-show');
    await page.waitForSelector('#file-dialog.show-file[open] #sf-cards');
    const sheet = await page.evaluate(() => ({
      pressed: document.querySelector('#sf-cards-tab')?.getAttribute('aria-pressed'), items: document.querySelectorAll('.pc-item').length,
      label: document.querySelector('.pc-item svg.pc-front')?.getAttribute('aria-label') ?? '', lede: document.querySelector('.pc-lede')?.textContent ?? '' }));
    await page.click('#pc-1');
    const back = await page.textContent('#pc-back-1');
    const focus = await page.evaluate(() => document.activeElement?.id);
    await page.keyboard.press('Escape');
    if (await page.$('#file-dialog[open]')) await page.keyboard.press('Escape');
    await page.click('#rec-card-1-name');
    await page.waitForSelector('#card-printings');
    const prints = await page.textContent('#card-printings');
    check(issue && rows === 6 && sheet.pressed === 'true' && sheet.items === 6 && sheet.label.startsWith(`Picture card No. 1: ${cards[0].name}`) && /6 picture cards/.test(sheet.lede)
      && back.includes('Picture Card No. 1') && back.includes(cards[0].from) && /Compliments of /.test(back) && focus === 'pc-1' && /No\. 1/.test(prints) && errors.length === 0,
      `the first Saturday issues six picture cards, listed in the Books, turned over in the Show File, and in the wrestler's file (${JSON.stringify({ issue, rows, sheet, back: back.slice(0, 120), focus, prints: prints.slice(0, 60) })})`);
    await ctx.close();
  }
  // 128. Three Saturdays (D192): the manager's wire, his terms and the three endings at the takeover; the Office moves his
  // last date and the Saturday after to Millbrook and takes the counteroffer, said on the commit line and the folded
  // office; This week shows him in person (his panel left the Feuds tab, D209). Played week by week on the booker's cards: his card line says his cut and his manager's rule, the results say his gate and cut, his last date offers
  // the loss to a local who faced him and the Cards say the manager's answer; the finale has his dates by the books.
  {
    const { ctx, page, errors } = await fresh(browser);
    await page.click('#new-game');
    await page.click('#scenario-three-saturdays');
    const ng = await page.evaluate(() => ({ title: document.querySelector('#scenario-title')?.textContent ?? '', victory: [...document.querySelectorAll('.victory li')].map((e) => e.textContent) }));
    await page.click('#start-scenario');
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    const sat0 = await goalsRead(page, () => ({ goals: [...document.querySelectorAll('#sat-goals .goal')].map((g) => g.textContent),
      goalBases: [...document.querySelectorAll('#sat-goals .goal > span')].map((g) => { const c = g.cloneNode(true); c.querySelector('.goal-progress')?.remove(); return c.textContent; }) }), '#sat-goals');
    const start = await page.evaluate((sat) => ({ ...sat, wire: document.querySelector('#intro-telegram')?.textContent ?? '', terms: document.querySelector('#intro-terms')?.textContent ?? '',
      endings: document.querySelectorAll('#intro-endings li').length, endingTexts: [...document.querySelectorAll('#intro-endings li')].map((e) => e.textContent), intro: document.querySelector('#intro')?.textContent ?? '',
      accountant: !!document.querySelector('#intro-accountant'), champ: !!document.querySelector('#intro-champ'), booker: document.querySelector('#intro-booker')?.textContent ?? '',
      mast: document.querySelector('#mast-sat')?.textContent ?? '',
      visitor: document.querySelector('#visitor-terms')?.textContent ?? '', counter: !!document.querySelector('#visitor-counter'), dates: document.querySelectorAll('#visitor-dates select').length,
      slip: document.querySelector('#sat-slip')?.textContent ?? '', slipGo: document.querySelector('#sat-slip-go')?.textContent ?? '', slipNote: document.querySelector('#sat-slip .note')?.textContent ?? '',
      prioKind: document.querySelector('#office-priority')?.getAttribute('data-kind') ?? '', eff: document.querySelector('#sat-price')?.getAttribute('aria-valuetext') ?? '' }), sat0);
    await page.click('#intro-see-terms');
    const seeTerms = await page.evaluate(() => document.activeElement?.id ?? '');
    const champ = await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('payoff-road-to-december')); const c = s.scenario.champion; return !!c && s.world.promotion.roster.includes(c); });
    // One endings function: the opening's lines are the goals' lines, short of each goal's progress in parentheses.
    const sameEndings = start.endingTexts.length === 3 && start.endingTexts.every((t, i) => start.goalBases[i] === t);
    if (await page.$('#intro-close')) await page.click('#intro-close');
    // The booking slip (TEXT-PLAN §2): the live issue's action and deadline, one click to his terms.
    await page.click('#sat-slip-go');
    const slipFocus = await page.evaluate(() => document.activeElement?.id ?? '');
    const termsPrice = /A full Harbor City house at (\$\d\.\d\d) pays him \$[\d,]+\./.exec(start.visitor)?.[1];
    await page.selectOption('#visitor-town-27', '1');
    await page.selectOption('#visitor-town-28', '1');
    await page.check('#visitor-counter');
    const commit = await page.textContent('#owner-commit-line');
    await page.click('#confirm-owner');
    await page.waitForSelector('#run-booker, #approve-run', { timeout: 60000 });
    const fold = await page.textContent('#office-line');
    const cardsPrio = (await page.textContent('.office-priority').catch(() => '')) ?? '';
    await toWeek(page);
    await page.waitForSelector('#visitor-panel');
    const panel = await page.textContent('#visitor-panel');
    check(/Three Saturdays/.test(ng.title) && ng.victory.length === 4 && /AVAILABLE THREE SATURDAYS STOP/.test(start.wire) && /\$1,000 a date, plus 15% of each gate over \$7,000\. His manager's counter is open until Sat\. June 21\./.test(start.terms) && start.endings === 3
      && /^The money: \$[\d,]+ over three full Harbor City houses without him \(\$[\d,]+\)$/.test(start.endingTexts[0] ?? '') && /^Millbrook: /.test(start.endingTexts[2] ?? '') && sameEndings
      && !/made its name on weeknight cards/.test(start.intro) && !start.accountant && !start.champ && /^“Put .+ across from him\. Whoever stands/.test(start.booker) && seeTerms === 'visitor-counter'
      && start.goals.length === 3 && /To his first Saturday/.test(start.mast) && start.counter && start.dates === 4
      && /· Sat\. June 21/.test(start.slip) && start.slipGo === 'Review terms' && start.slipNote === 'Counter closes Sat. June 21' && start.prioKind !== 'visitor' && slipFocus === 'visitor-counter'
      && !!termsPrice && start.eff.includes(termsPrice) && /first date is week 25/.test(cardsPrio)
      && /week 27's Saturday in Millbrook/i.test(commit) && /take .+'s counteroffer/.test(commit) && /week 28's Saturday in Millbrook/.test(fold) && /July 5 in Millbrook/.test(panel) && errors.length === 0,
      `Three Saturdays opens on the manager's wire, his terms and three endings, and the Office moves his dates and takes the counter (${JSON.stringify({ ng, start, slipFocus, termsPrice, cardsPrio, commit, fold, panel })})`);
    const seen = { lines: [], results: [], loss: '', lossFocus: '', reply: '', paper: null, slips: {} };
    for (let wk = 23; wk <= 28; wk++) {
      if (wk > 23) {
        await page.waitForSelector('#confirm-owner, #end-goals', { timeout: 120000 });
        if (await page.$('#end-goals')) break;
        seen.slips[wk] = await page.evaluate(() => [document.querySelector('#sat-slip-go')?.textContent ?? '', document.querySelector('#sat-slip .note')?.textContent ?? '']);
        const loss = await page.$('#visitor-loss');
        if (loss) {
          seen.loss = await loss.textContent();
          // The slip's button lands on the week's live ask: the loss question, not a town's select.
          if (await page.$('#sat-slip-go')) { await page.click('#sat-slip-go'); seen.lossFocus = await page.evaluate(() => document.activeElement?.id ?? ''); }
          const ids = await page.$$eval('#visitor-loss input[type=radio]', (rs) => rs.map((r) => r.id));
          if (ids[1]) await page.check(`#${ids[1]}`);
        }
        await page.click('#confirm-owner');
        await page.waitForSelector('#run-booker, #approve-run', { timeout: 60000 });
      }
      seen.reply ||= (await page.textContent('#manager-reply').catch(() => '')) ?? '';
      const line = (await page.textContent('.attraction-line, #attraction-line').catch(() => '')) ?? '';
      if (/^In person: /.test(line)) seen.lines.push(line);
      await page.click((await page.isVisible('#approve-run')) ? '#approve-run' : '#run-booker');
      await page.waitForSelector('#results-continue, #end-goals', { timeout: 120000 });
      const res = await page.textContent('#visitor-lines').catch(() => '');
      if (res) seen.results.push(res);
      // The front page has the week's lines; the night-by-night card under it doesn't say them again (the text pilot).
      if (res) seen.twice = (seen.twice ?? 0) + await page.$$eval('#results-screen [id^="night-"][id$="-lines"]', (es) => es.length);
      // His first date's Show File (I269): the accountant's settlement, the Courier's line and his guest card.
      if (res && !seen.paper && await page.$('#results-bill')) {
        await page.click('#results-bill');
        await page.waitForSelector('#sf-settlement', { timeout: 10000 }).catch(() => {});
        const settle = await page.$$eval('#sf-settlement tr', (rs) => rs.map((r) => r.id));
        const courier = (await page.textContent('#sf-clip-visitor').catch(() => '')) ?? '';
        await page.click('#sf-cards-tab').catch(() => {});
        const cards = await page.$$eval('.pc-item .pc-turn', (bs) => bs.map((b) => b.getAttribute('aria-label') ?? ''));
        seen.paper = { settle, courier, guests: cards.filter((x) => /guest star/.test(x)).length, lede: (await page.textContent('.pc-lede').catch(() => '')) ?? '' };
        await page.keyboard.press('Escape');
        await page.waitForSelector('#file-dialog', { state: 'hidden', timeout: 10000 }).catch(() => {});
      }
    }
    await page.waitForSelector('#end-goals', { timeout: 120000 });
    const end = await page.evaluate(() => ({ heading: document.querySelector('#desk-title')?.textContent ?? '', goals: [...document.querySelectorAll('#end-goals .goal')].map((g) => g.textContent),
      dates: document.querySelectorAll('#end-dates tr').length, total: !!document.querySelector('#end-dates-total'), courier: document.querySelector('#end-courier')?.textContent ?? '',
      money: document.querySelector('#end-money')?.textContent ?? '', final: document.querySelector('#end-final')?.textContent ?? '' }));
    check(seen.lines.length === 3 && seen.lines.every((l) => /His cut: /.test(l) && /He doesn't work for the belt\./.test(l) && /“He can have the Saturdays\. He doesn't get near the belt\.”/.test(l) === champ) && seen.results.filter((r) => / paid \$[\d,]+; his cut \$/.test(r)).length === 3 && !seen.twice
      && seen.slips[24]?.[0] === 'Review his dates' && seen.slips[24]?.[1] === 'Towns set by Sat. June 21' && seen.slips[27]?.[1] === 'His manager hears a loss ask this week'
      && /He puts a local over once, on the last date/.test(seen.loss) && /^visitor-loss-/.test(seen.lossFocus) && /manager (agreed|said no)/.test(seen.reply)
      && end.goals.length === 3 && end.dates === 5 && end.total && /The first house without .+, against [\d,]+ a Saturday while he was here\./.test(end.courier) && /Millbrook/.test(end.final) && /over full houses without him/.test(end.money) && end.heading.length > 0 && errors.length === 0,
      `his dates are played on the booker's cards: his card line, his gate and cut in the results, the loss asked at his last date and answered, and the finale's books (${JSON.stringify({ champ, seen, end })})`);
    const pp = seen.paper ?? {};
    check(pp.settle?.[0] === 'sf-settle-gate' && pp.settle?.includes('sf-settle-guarantee') && pp.settle?.at(-1) === 'sf-settle-net' && /drew [\d,]+ to .+, the first of his three Saturdays here\./.test(pp.courier)
      && pp.guests === 1 && /a guest card for /.test(pp.lede),
      `his first date's Show File has the accountant's settlement, the Courier's line and his guest card (${JSON.stringify(pp)})`);
    await ctx.close();
    const easy = await fresh(browser);
    await easy.page.click('#new-game');
    await easy.page.click('#scenario-three-saturdays');
    await easy.page.click('label[for="difficulty-easy"]');
    await easy.page.click('#start-scenario');
    await easy.page.waitForSelector('#confirm-owner', { timeout: 60000 });
    const easyBooker = (await easy.page.textContent('#intro-booker').catch(() => '')) ?? '';
    await easy.ctx.close();
    check(/send his second date to Millbrook/.test(easyBooker) && easy.errors.length === 0, `on Easy the booker's opening line is the star plan's hedge (${easyBooker})`);
  }
  // 129. Three Saturdays' acceptance (D192 step 5, I270): on territory 2, where `sim saturdays` won each approach before the
  // finishes rules, each is played through the page to its own ending and no other. Money ($4,500 over full houses under the hall rules, I285): Saturday's price $3.50 on his dates (I289) and
  // back to the takeover's price for the Saturday after. A local star: the prospect against him on each date
  // (he wins dirty, the prospect by DQ, then clean with the loss asked), and on top of the Saturday after. Each date
  // takes the booker's length: once the owner picks the finish, his call is the length he'd book with it (BACKLOG 77), not
  // the 20 minutes of the falls he'd have called on an open bout, which a straight match can't carry (1.4★, under the 1.6★
  // his manager asks before he'll put a local over). A town: his last date and the Saturday after in Millbrook.
  for (const approach of ['money', 'star', 'town']) {
    const { ctx, page, errors } = await fresh(browser);
    await page.click('#new-game');
    await page.click('#scenario-three-saturdays');
    await page.click('#customize summary');
    await page.fill('#seed', '2');
    await page.click('#start-scenario');
    const bookBig = async (winner, loser, finish, first = false) => {
      // On the call (BACKLOG 78) the owner books every bout by hand from the call itself.
      if (await page.$('#call-book-all')) await page.click('#call-book-all');
      await page.click('#card-tab-big');
      if (!(await page.$('#big-card.builder'))) { if (await page.$('#build-big')) await page.click('#build-big'); else if (await page.$('#book-main')) await page.click('#book-main'); }
      await page.waitForSelector('#bout-title');
      await page.click('#pick-wrestlers');
      await page.selectOption('#bout-a', winner);
      await page.selectOption('#bout-b', loser);
      await page.click(`#winner-${winner}`);
      if (await page.$('#change-finish')) await page.click('#change-finish');
      await page.click(`#finish-${finish}`);
      // The booker's length (a selector list would click whichever option comes first on the page).
      const callOpt = await page.$('#step-minutes .step-opt:has(.booker-call)');
      const call = callOpt ? await callOpt.getAttribute('id') : null;
      if (!(await page.$('#step-minutes .step-opt[aria-pressed="true"]'))) await page.click(call ? `#${call}` : '#step-minutes .step-opt');
      // The stipulation the booker would leave with the owner's finish, and the length he'd book with it (BACKLOG 77).
      if (first) seen.first = { call, ...(await page.evaluate(() => ({ stip: document.querySelector('#step-stip summary .note')?.textContent ?? '', minutes: document.querySelector('#step-minutes .step-opt[aria-pressed="true"]')?.id ?? '' }))) };
      await callFeud(page);
      await page.click('#lock-bout');
      await page.click('#complete-card');
      await page.waitForSelector('#big-card:not(.builder)', { timeout: 60000 });
    };
    let ids = null, price0 = null, top = '';
    const seen = { reply: '', dates: [] };
    for (let wk = 23; wk <= 28; wk++) {
      await page.waitForSelector('#confirm-owner, #end-goals', { timeout: 120000 });
      if (await page.$('#end-goals')) break;
      if (await page.$('#intro-close')) await page.click('#intro-close');
      if (wk === 23) { price0 = await priceOf(page, '#price'); top = priceText((await priceListOf(page, '#price')).at(-1)); }
      // Under the admission rules (D199) his dates are Saturdays at Saturday's own price; the road keeps the office's.
      if (approach === 'money' && wk >= 25) await pickPrice(page, '#sat-price', wk <= 27 ? '350' : price0);
      if (approach === 'town' && wk === 23) { await page.selectOption('#visitor-town-27', '1'); await page.selectOption('#visitor-town-28', '1'); }
      if (approach === 'star' && wk === 27) await page.check(`#visitor-loss-${ids.p}`);
      await page.click('#confirm-owner');
      await page.waitForSelector('#run-booker, #approve-run', { timeout: 60000 });
      seen.reply ||= (await page.textContent('#manager-reply').catch(() => '')) ?? '';
      if (approach === 'star' && wk >= 25) await bookBig(wk === 25 ? ids.v : ids.p, wk === 25 ? ids.p : wk === 28 ? ids.c : ids.v, wk === 25 ? 'dirty' : wk === 26 ? 'dq' : 'clean', wk === 25);
      await runCards(page);
      await page.waitForSelector('#results-continue, #end-goals', { timeout: 120000 });
      const res = await page.textContent('#visitor-lines').catch(() => '');
      if (res) seen.dates.push(res);
      ids ??= await page.evaluate(() => { const x = JSON.parse(localStorage.getItem('payoff-road-to-december')).scenario; return { v: x.visitor, p: x.prospect, c: x.champion }; });
    }
    await page.waitForSelector('#end-goals', { timeout: 120000 });
    const end = await page.evaluate(() => ({ heading: document.querySelector('#desk-title')?.textContent ?? '', met: [...document.querySelectorAll('#end-goals .goal.met')].map((g) => g.textContent) }));
    const want = { money: /His dates net \$4,500 more/, star: /A local who faced him headlines/, town: /A Millbrook Saturday of its own/ }[approach];
    const heading = { money: /money/, star: /a local star/, town: /Millbrook crowd/ }[approach];
    const firstMin = Number((seen.first?.minutes ?? '').replace('minutes-', ''));
    check(top === '$4.00' && end.met.length === 1 && want.test(end.met[0]) && heading.test(end.heading) && (approach !== 'star' || /manager agreed/.test(seen.reply)) && errors.length === 0
      && (approach !== 'star' || (/the booker's call: None/.test(seen.first?.stip ?? '') && seen.first?.minutes === seen.first?.call && firstMin > 0 && firstMin < 20)),
      `Three Saturdays' ${approach} approach, played through the page on territory 2, meets its own ending and no other (${JSON.stringify({ top, end, seen })})`);
    await ctx.close();
  }

  // 130. Signature moves parked (D203): a new sandbox run starts without the move rules. A roster man's talent file names
  // his move under "Signature move", with no grades; the main event's bout has no fourth step; the week's results, the
  // Courier and the program say nothing of moves. A genuine save under the rules (the 0.52.0 Bids fixture) loads, keeps
  // them, shows only the name in the file, and plays a week with no move surface.
  {
    const { ctx, page, errors } = await fresh(browser);
    await page.click('#new-game');
    await page.click('#scenario-sandbox-year');
    await page.click('#start-scenario');
    await page.waitForSelector('#draft-start', { timeout: 60000 });
    await page.click('#draft-start');
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    if (await page.$('#intro-close')) await page.click('#intro-close');
    const rules = await page.evaluate(() => JSON.parse(localStorage.getItem('payoff-road-to-december')).world.moves ?? null);
    const fileOf = async () => {
      await page.click('#tab-roster');
      await page.evaluate(() => document.querySelector('#view-roster button.name')?.click());
      await page.waitForSelector('#card-move', { timeout: 10000 });
      const f = await page.evaluate(() => ({ heading: document.querySelector('#card-move h3, #card-move h4, #card-move .tf-h')?.textContent ?? document.querySelector('#card-move')?.textContent.slice(0, 20) ?? '',
        name: document.querySelector('#card-move-name')?.textContent ?? '', grades: document.querySelectorAll('#card-move .tf-grade, #card-move .grade, [id^="move-switch-"]').length }));
      await page.keyboard.press('Escape');
      return f;
    };
    const file = await fileOf();
    await toWeek(page);
    await page.click('#confirm-owner');
    await buildLoop(page);
    const pair = await page.$$eval('[id^="match-"]', (els) => els.map((e) => e.id).find((x) => /^match-[^-]+-[^-]+$/.test(x)) ?? '');
    await page.click(`#${pair}`);
    await pickDetails(page);
    if (!(await page.$('#step-minutes .step-opt[aria-pressed="true"]'))) await page.click('#step-minutes .step-opt:has(.booker-call), #step-minutes .step-opt');
    const step = !!(await page.$('#step-moves'));
    await callFeud(page);
    await page.click('#lock-bout');
    await page.click('#complete-card');
    await page.waitForSelector('#loop-card:not(.builder)', { timeout: 60000 });
    await runCards(page);
    await page.waitForSelector('#results-continue', { timeout: 120000 });
    const paper = await page.evaluate(() => document.querySelectorAll('#move-lines, [id$="-move-lines"], .sf-clip-fall, [id^="sf-p-move-"]').length);
    const after = await saved(page);
    await ctx.close();
    // A save under the rules.
    const old = await fresh(browser);
    const fixture = fs.readFileSync(path.join(__dirname, '..', 'test', 'fixtures', 'tv-bids-0.52.0.json'), 'utf8');
    await old.page.evaluate((t) => localStorage.setItem('payoff-road-to-december', t), fixture);
    await old.page.reload();
    await continueRun(old.page);
    await old.page.waitForSelector('#confirm-owner', { timeout: 120000 });
    if (await old.page.$('#intro-close')) await old.page.click('#intro-close');
    const oldFile = await (async () => { const pg = old.page;
      await pg.click('#tab-roster');
      await pg.evaluate(() => document.querySelector('#view-roster button.name')?.click());
      await pg.waitForSelector('#card-move', { timeout: 10000 });
      const f = await pg.evaluate(() => ({ name: document.querySelector('#card-move-name')?.textContent ?? '', grades: document.querySelectorAll('#card-move .tf-grade, #card-move .grade, [id^="move-switch-"]').length }));
      await pg.keyboard.press('Escape');
      return f; })();
    // One week played; its results name no move (the spec: no move named in any run, saved runs under the rules too): no
    // "beat X with his knee drop" night line, no "With his knee drop, 12 min" caption. (A guard: this fixture's main
    // events went six weeks without one won by a move, so it can't show the line; the code no longer reads `fall`.)
    let stepOld = false, oldPaper = 0, oldWith = [], oldSave;
    {
      await toWeek(old.page);
      await old.page.click('#confirm-owner');
      for (let k = 0; k < 12; k++) {
        await old.page.waitForSelector('#broadcast-air, #run-booker, #approve-run, #run-week, #results-continue', { timeout: 120000 });
        if (await old.page.$('#results-continue')) break;
        stepOld ||= !!(await old.page.$('#step-moves'));
        if (await old.page.$('#run-week')) { await old.page.click('#run-week'); continue; }
        if (await old.page.$('#broadcast-air')) { await old.page.click('#broadcast-air'); continue; }
        await runCards(old.page);
      }
      oldPaper += await old.page.evaluate(() => document.querySelectorAll('#move-lines, [id$="-move-lines"], .sf-clip-fall, [id^="sf-p-move-"]').length);
      oldWith.push(...await old.page.evaluate(() => (document.body.innerText.match(/beat [^\n.,]{1,60}? with (?:his|her) [a-z][^\n,.]*|With (?:his|her) [a-z][^\n,]*, \d+ min/g) ?? [])));
      oldSave = await saved(old.page);
    }
    await old.ctx.close();
    const named = (x) => /^[A-Z][A-Za-z' -]+$/.test(x.trim());
    check(rules === null && /Signature move/.test(file.heading) && named(file.name) && file.grades === 0 && !step && paper === 0 && after.world.moves === undefined && errors.length === 0
      && oldSave.world.moves?.version === 1 && oldSave.world.week === 41 && named(oldFile.name) && oldFile.grades === 0 && !stepOld && oldPaper === 0 && oldWith.length === 0 && old.errors.length === 0,
      `a new sandbox run has no move rules: the file names the move and nothing more, no fourth step, nothing on the paper; a 0.52.0 save under the rules keeps them and shows only the name (${JSON.stringify({ rules, file, step, paper, oldFile, stepOld, oldPaper, oldWith, errors: [...errors, ...old.errors] })})`);
  }

  // 131. Parked with signature moves (docs/BACKLOG.md, Parking lot): the acceptance run (D196 step 5, I275), a man
  // switched to Stan's other idea winning a blowoff with it and printed "Master of the ...", needs the move rules a new
  // game no longer starts with.

  // 132. The Television Bids page (D197 step 3). New Game offers it; the takeover's letter has both offers, the three
  // endings and the Classic's line; the Office shows the three letters with the priority to answer. Run A: a counter on
  // the network's slot goes out alone, its answer comes back on the letter, then the network is taken at the deadline
  // with a Saturday in its new market, which the Office then puts first that week. Run B: the challenger's hour is taken
  // at the letters; the next week's broadcast desk offers the hour's second bout; the bids panel (on This week since
  // D209, no longer the Feuds tab), the Books' deal line, and a played-out finale with the Classic, the money and the
  // deal.
  {
    const handWeek = async (page) => {
      if (await page.$('#confirm-owner')) await page.click('#confirm-owner');
      let desk = null;
      for (let k = 0; k < 12; k++) {
        await page.waitForSelector('#broadcast-air, #run-booker, #approve-run, #run-week, #results-continue, #end-goals', { timeout: 120000 });
        if (await page.$('#results-continue, #end-goals')) break;
        if (await page.$('#run-week')) { await page.click('#run-week'); continue; }
        if (await page.$('#broadcast-air')) {
          desk ??= await page.evaluate(() => ({ lead: document.querySelector('#broadcast .lead')?.textContent ?? '', second: document.querySelectorAll('#broadcast-second input[type=radio]').length,
            secondOn: document.querySelector('#broadcast-second input:checked')?.id ?? null }));
          await page.click('#broadcast-air');
          continue;
        }
        await runCards(page);
      }
      await page.waitForSelector('#results-continue, #end-goals', { timeout: 120000 });
      // Read in place: the shim's read of a missing element continues past the results (onto the next week's call).
      const lines = await page.evaluate(() => document.querySelector('#bids-lines')?.textContent ?? '');
      const all = (await page.evaluate(() => document.querySelector('main')?.textContent ?? document.body.textContent)) ?? '';
      return { desk, lines, all };
    };
    // A week with no letter to answer opens on the call (BACKLOG 78): the Office is reopened, as the run reads it.
    const next = async (page) => {
      if (await page.$('#results-continue')) await page.click('#results-continue');
      await page.waitForSelector('#confirm-owner, #end-goals, #office-change', { timeout: 120000 });
      await takeRenewals(page);
      if (await page.$('#intro-close')) await page.click('#intro-close');
      if (!(await page.$('#end-goals'))) await openOffice(page);
    };
    // Run A: counter, the answer, the network with its market.
    {
      const { ctx, page, errors } = await fresh(browser);
      await page.click('#new-game');
      const entry = await page.textContent('label[for="scenario-tv-bids"]');
      await page.click('#scenario-tv-bids');
      await page.click('#start-scenario');
      await page.waitForSelector('#confirm-owner', { timeout: 60000 });
      const intro = await page.evaluate(() => ({ offers: document.querySelectorAll('#intro-offers li').length, endings: document.querySelectorAll('#intro-endings li').length,
        classic: document.querySelector('#intro-classic')?.textContent ?? '', booker: !!document.querySelector('#intro-booker') }));
      if (await page.$('#intro-close')) await page.click('#intro-close');
      const goals0 = await goalsRead(page, () => ({ goals: document.querySelectorAll('#bids-goals .goal').length, house: document.querySelector('#bids-goal-house')?.textContent ?? '', money: document.querySelector('#bids-goal-money')?.textContent ?? '' }), '#bids-goals');
      const office = await page.evaluate((g) => ({ ...g, mast: document.querySelector('#mast-bids')?.textContent ?? '',
        letters: [...document.querySelectorAll('#bids .bid-letter')].map((e) => e.id), prio: document.querySelector('#office-priority')?.dataset.kind ?? null,
        radios: [...document.querySelectorAll('#bids-answer input')].map((e) => e.id), checked: document.querySelector('#bids-answer input:checked')?.id ?? null,
        // The new market apart from the circuit's reach (backlog 67).
        market: ['challenger', 'network', 'local'].map((k) => document.querySelector(`#bid-${k}-market`)?.textContent ?? '') }), goals0);
      // The paper (step 4): the Office's letter opens the letter itself in the Inbox, on its letterhead (Parking lot 73).
      await page.click('#bid-challenger-read');
      const read = await page.evaluate(() => ({ focused: document.activeElement?.id ?? '', head: document.querySelector('#inbox-bids-offer-challenger .lh-name')?.textContent ?? '',
        body: document.querySelector('#inbox-bids-offer-challenger .body')?.textContent ?? '', n: document.querySelectorAll('[id^="inbox-bids-offer-"]').length }));
      await toWeek(page);
      await page.click('#bids-counter');
      const opts = await page.$$eval('#bids-counter-term option', (os) => os.map((o) => o.value));
      const slot = opts.find((v) => v.startsWith('network:')) ?? opts[0];
      await page.selectOption('#bids-counter-term', slot);
      const help = await page.textContent('#bids-counter-help');
      const w40 = await handWeek(page);
      await next(page);
      const answer = (await page.textContent('#bid-network-answer').catch(() => '')) ?? '';
      const radios41 = await page.$$eval('#bids-answer input', (es) => es.map((e) => e.id));
      const deadline = (await page.textContent('#bids-deadline').catch(() => '')) ?? '';
      await page.click('#bids-network');
      const weeks = await page.$$eval('#bids-market option', (os) => os.map((o) => o.value).filter(Boolean));
      await page.selectOption('#bids-market', weeks[0]);
      const mhelp = await page.textContent('#bids-market-help');
      const mlabels = await page.$$eval('#bids-market option', (os) => os.filter((o) => o.value).map((o) => o.textContent));
      const mfloor = (await page.textContent('#bids-market-floor').catch(() => '')) ?? '';
      const mfloorWarn = await page.$eval('#bids-market-floor', (e) => e.classList.contains('warn')).catch(() => null);
      const w41 = await handWeek(page);
      await next(page);
      const prio42 = await page.evaluate(() => ({ kind: document.querySelector('#office-priority')?.dataset.kind ?? null, text: document.querySelector('#office-priority')?.textContent ?? '' }));
      await page.click('#tab-inbox');
      const mail42 = await page.$$eval('[id^="inbox-bids-"]', (es) => es.map((e) => e.id));
      await toWeek(page);
      const s = await saved(page);
      check(/Two networks want your telecast/.test(entry) && intro.offers === 2 && intro.endings === 3 && /\$[\d,]+/.test(intro.classic) && intro.booker
        && /answer/i.test(office.mast) && office.goals === 4 && office.letters.join() === 'bid-challenger,bid-network,bid-local' && /Port Adair not reached/.test(office.market[0]) && /Port Adair, \w+: its Saturday can be booked once you sign/.test(office.market[1]) && /Port Adair not reached/.test(office.market[2]) && office.prio === 'bids'
        && office.radios.join() === 'bids-challenger,bids-network,bids-local,bids-counter,bids-wait' && office.checked === 'bids-wait' && /\$[\d,]+/.test(office.house) && /Money: \$26,000 net/.test(office.money)
        && /22\.5/.test(help) && /countered the Meridian/i.test(w40.lines) && /(agreed to|turned the counter down)/.test(w40.lines) && answer.length > 0
        && !radios41.includes('bids-counter') && !radios41.includes('bids-wait') && /last week to answer/.test(deadline)
        && weeks.length > 0 && /Port Adair|never run/.test(mhelp)
        && / · before the first broadcast$/.test(mlabels[0]) && mlabels.slice(1).every((l, k) => l.endsWith(` · after ${Number(weeks[k + 1]) - Number(weeks[0])} broadcast${Number(weeks[k + 1]) - Number(weeks[0]) === 1 ? '' : 's'}`))
        && /^Nobody there knows the faces before the first broadcast: about [\d,]+ of 3,000 at \$\d\.\d\d \(15% of the hall at \$1\.50\), a gate of about \$[\d,]+ against the hall's \$810: a loss before anyone is paid\. A later date gives the broadcasts time: week \d+ comes after [3-9] broadcasts\.$/.test(mfloor) && mfloorWarn === true && /took the Meridian Broadcasting Company's offer/.test(w41.lines) && /booked a Saturday in Port Adair/.test(w41.lines)
        && (Number(weeks[0]) > 42 || (prio42.kind === 'bids-market' && /Port Adair/.test(prio42.text)))
        && s.world.bids?.chosen?.offer === 'network' && s.world.bids?.market?.week === Number(weeks[0])
        && read.focused === 'inbox-bids-offer-challenger' && /Keystone Television Network/.test(read.head) && /26 weeks at \$1,100 a week/.test(read.body) && read.n === 2
        && ['inbox-bids-welcome-network', 'inbox-bids-regret-challenger', 'inbox-bids-local', 'inbox-bids-counter'].every((x) => mail42.includes(x)) && errors.length === 0,
        `Television Bids, run A: the entry, the letter, the Office's three letters and the letters themselves in the Inbox; a counter goes out alone and its answer comes back; the network is taken at the deadline with Port Adair's Saturday (each week naming the broadcasts before it, the first week's warning what it draws), and its welcome and the others' letters follow (${JSON.stringify({ entry, intro, office, read, mail42, opts, help, w40: w40.lines, answer, radios41, deadline, weeks, mhelp, mlabels, mfloor, mfloorWarn, w41: w41.lines, prio42, bids: s.world.bids, errors })})`);
      await ctx.close();
    }
    // Run B: the challenger's hour, its second bout, the bids panel on This week, the Books, the finale.
    {
      const { ctx, page, errors } = await fresh(browser);
      await page.click('#new-game');
      await page.click('#scenario-tv-bids');
      await page.click('#start-scenario');
      await page.waitForSelector('#confirm-owner', { timeout: 60000 });
      if (await page.$('#intro-close')) await page.click('#intro-close');
      await page.click('#bids-challenger');
      const commit = (await page.textContent('#owner-commit-line').catch(() => '')) ?? '';
      const w40 = await handWeek(page);
      await next(page);
      const gone = !(await page.$('#bids'));
      const w41 = await handWeek(page);
      await next(page);
      await toWeek(page);
      await page.toStep('#bids-panel');
      const panel = await page.evaluate(() => ({ status: document.querySelector('#bids-status')?.textContent ?? '', classic: document.querySelector('#bids-classic')?.textContent ?? '',
        given: document.querySelector('#bids-given, #bids-given-none')?.textContent ?? '', face: document.querySelector('#bids-face')?.textContent ?? '',
        listing: document.querySelector('#bids-listings-clip tr.ours')?.textContent ?? '', head: document.querySelector('#bids-listings-clip .sf-clip-head')?.textContent ?? '' }));
      await page.click('#tab-books');
      const books = (await page.textContent('#tv-network').catch(() => '')) ?? '';
      await toWeek(page);
      await playAheadTo(page, '', '#end-goals');
      for (let k = 0; k < 12 && !(await page.$('#end-goals')); k++) {
        await page.waitForSelector('#confirm-owner, #end-goals', { timeout: 120000 });
        if (await page.$('#end-goals')) break;
        await handWeek(page);
        if (await page.$('#end-goals')) break;
        await next(page);
      }
      await page.waitForSelector('#end-goals', { timeout: 120000 });
      const end = await page.evaluate(() => ({ heading: document.querySelector('#desk-title')?.textContent ?? '', classic: document.querySelector('#end-classic')?.textContent ?? '',
        money: document.querySelector('#end-money')?.textContent ?? '', deal: document.querySelector('#end-deal')?.textContent ?? '', goals: document.querySelectorAll('#end-goals .goal').length,
        acct: [...document.querySelectorAll('#end-accountant tr')].map((r) => r.id), notes: document.querySelector('#acct-notes')?.textContent ?? '', net: document.querySelector('#acct-net td')?.textContent ?? '',
        listing: document.querySelector('#end-listings tr.ours')?.textContent ?? '' }));
      check(/Keystone/.test(commit) && /took the Keystone Television Network's offer/.test(w40.lines) && gone
        && w41.desk && /^The Keystone Television Network goes out live .*broadcast 1 of the network deal.*two bouts/.test(w41.desk.lead) && w41.desk.second >= 2 && w41.desk.secondOn !== null
        && /Keystone/.test(panel.status) && /\$[\d,]+/.test(panel.classic) && panel.given.length > 0 && panel.face.length > 0
        && /^7:00Wrestling.* from Harbor City: .+ vs\. .+; .+ vs\. .+\./.test(panel.listing) && panel.head === 'Television · WHQZ'
        && ['acct-local-fees', 'acct-local-production', 'acct-network-fees', 'acct-network-production', 'acct-after', 'acct-net'].every((x) => end.acct.includes(x)) && /^\$[\d,]+$/.test(end.net)
        && /The Classic drew [\d,]+ for \$[\d,]+, against the line of \$8,000\./.test(end.notes) && /Port Adair: no Saturday was run there\./.test(end.notes) && /^7:00Wrestling/.test(end.listing)
        && /Keystone/.test(books) && /guaranteed/.test(books)
        && /^The deal left /.test(end.heading) && /\$[\d,]+/.test(end.classic) && /\$26,000 wanted/.test(end.money) && /Keystone/.test(end.deal) && end.goals >= 4 && errors.length === 0,
        `Television Bids, run B: the challenger's hour taken at the letters; the hour's second bout on the desk; the bids panel on This week and its listings clipping; the Books' deal line; the finale with the accountant's report and the listings (${JSON.stringify({ commit, w40: w40.lines, gone, desk: w41.desk, panel, books, end, errors })})`);
      await ctx.close();
    }
  }
  // 133. The Television Bids' acceptance (D197 step 5): on territory 21, where `sim bids` meets each ending by its own
  // route, each is played through the page to its finale. Money: the Meridian network's half-hour, no new market, the
  // booker's picks on the air. A face: the Keystone hour with the office's prospect (the camera's favourite among the
  // bottom third by Star Power) talking every week and his bout as the hour's second. Port Adair: the network with its
  // Saturday in week 50, the loop card's main event and its biggest star on the air. The money ending's bar is $26,000
  // under the feud rules every new game has (D209; $28,000 before).
  {
    const ROUTES = [
      { key: 'money', take: '#bids-network', market: false, air: 'booker', want: /The deal nets \$26,000 or more/, not: [/known in 3 towns/, /A Saturday in Port Adair/] },
      { key: 'face', take: '#bids-challenger', market: false, air: 'prospect', want: /known in 3 towns/, not: [/A Saturday in Port Adair/] },
      { key: 'market', take: '#bids-network', market: true, air: 'stars', want: /A Saturday in Port Adair draws 1,300/, not: [/known in 3 towns/] },
    ];
    for (const r of ROUTES) {
      const { ctx, page, errors } = await fresh(browser);
      await page.click('#new-game');
      await page.click('#scenario-tv-bids');
      await page.click('#customize summary');
      await page.fill('#seed', '21');
      await page.click('#start-scenario');
      await page.waitForSelector('#confirm-owner', { timeout: 60000 });
      if (await page.$('#intro-close')) await page.click('#intro-close');
      // The prospect, as the harness picks him at the letters.
      const prospect = await page.evaluate(() => {
        const w = JSON.parse(localStorage.getItem('payoff-road-to-december')).world;
        const act = w.promotion.roster.filter((id) => w.wrestlers[id]?.status === 'active' && !w.wrestlers[id]?.attraction);
        const sp = [...act].sort((a, b) => w.wrestlers[a].starPower - w.wrestlers[b].starPower || (a < b ? -1 : 1));
        const low = sp.slice(0, Math.max(1, Math.floor(sp.length / 3)));
        return [...low].sort((a, b) => w.wrestlers[b].grades.persona.value - w.wrestlers[a].grades.persona.value || (a < b ? -1 : 1))[0] ?? null;
      });
      await page.click(r.take);
      if (r.market) await page.selectOption('#bids-market', '50');
      const refused = [];
      const aired = { weeks: 0, prospectTalked: 0, prospectSecond: 0, main: 0, starTalked: 0 };
      // The desk on a network week: the route's pick, from the card's bouts as the desk lists them.
      const desk = async () => {
        const lead = (await page.textContent('#broadcast .lead')) ?? '';
        if (r.air === 'booker' || !/Keystone|Meridian/.test(lead)) return;
        aired.weeks++;
        if (!(await page.$('#broadcast-more[open]'))) await page.click('#broadcast-more summary');
        const card = await page.evaluate(() => {
          const w = JSON.parse(localStorage.getItem('payoff-road-to-december')).world;
          const byName = new Map(Object.entries(w.wrestlers).map(([id, x]) => [x.ringName ?? x.name, id]));
          const bouts = [...document.querySelectorAll('#broadcast-bout input[name="bc-bout"]')].filter((i) => i.id !== 'bc-bout-none').map((i) => {
            const names = (i.closest('label').querySelector('.bc-what b')?.textContent ?? '').split(' vs ');
            return { id: i.id.slice('bc-bout-'.length), on: i.checked, ws: names.map((n) => byName.get(n) ?? null) };
          });
          return { bouts, sp: Object.fromEntries(Object.entries(w.wrestlers).map(([id, x]) => [id, x.starPower])),
            voices: [...document.querySelectorAll('#bc-voice option')].map((o) => o.value) };
        });
        const talk = async (id) => {
          if (card.voices.includes(id)) await page.selectOption('#bc-voice', id);
          else if (await page.$(`#bc-speaker-${id}`)) await page.check(`#bc-speaker-${id}`);
          else return false;
          return true;
        };
        if (r.air === 'prospect') {
          const m = card.bouts.find((b) => b.ws.includes(prospect));
          if (!m) return;
          if (await talk(prospect)) aired.prospectTalked++;
          const base = card.bouts.find((b) => b.on);
          if (m.id !== base?.id && (await page.$(`#bc-second-${m.id}`))) { await page.check(`#bc-second-${m.id}`); aired.prospectSecond++; }
        } else {
          const main = card.bouts.at(-1);
          await page.check(`#bc-bout-${main.id}`);
          aired.main++;
          const star = [...new Set(card.bouts.flatMap((b) => b.ws).filter(Boolean))].sort((a, b) => (card.sp[b] ?? 0) - (card.sp[a] ?? 0) || (a < b ? -1 : 1))[0];
          if (star && (await talk(star))) aired.starTalked++;
        }
      };
      for (let wk = 40; wk <= 52 && !(await page.$('#end-goals')); wk++) {
        await page.waitForSelector('#confirm-owner, #end-goals', { timeout: 120000 });
        if (await page.$('#end-goals')) break;
        await page.click('#confirm-owner');
        for (let k = 0; k < 12; k++) {
          await page.waitForSelector('#refusal-card, #broadcast-air, #run-booker, #approve-run, #call-lock, #run-week, #results-continue, #end-goals', { timeout: 120000 });
          if (await page.$('#results-continue, #end-goals')) break;
          // A refusal: the booker's advice, as the harness's owner policy answers.
          if (await page.$('#refusal-card')) { refused.push(wk); await page.click('button[id^="refusal-"].suggested'); continue; }
          if (await page.$('#run-week')) { await page.click('#run-week'); continue; }
          if (await page.$('#broadcast-air')) { await desk(); await page.click('#broadcast-air'); continue; }
          await runCards(page);
        }
        await page.waitForSelector('#results-continue, #end-goals', { timeout: 120000 });
        if (await page.$('#end-goals')) break;
        if (await page.$('#results-continue')) await page.click('#results-continue');
        await page.waitForSelector('#confirm-owner, #end-goals', { timeout: 120000 });
        await takeRenewals(page);
        if (await page.$('#intro-close')) await page.click('#intro-close');
      }
      await page.waitForSelector('#end-goals', { timeout: 120000 });
      const end = await page.evaluate(() => ({ heading: document.querySelector('#desk-title')?.textContent ?? '',
        met: [...document.querySelectorAll('#end-goals .goal.met')].map((g) => g.textContent), all: [...document.querySelectorAll('#end-goals .goal')].map((g) => g.textContent),
        net: document.querySelector('#acct-net td')?.textContent ?? '' }));
      const s = await saved(page);
      const ok = end.met.some((m) => r.want.test(m)) && end.met.some((m) => /The Classic grosses/.test(m)) && r.not.every((x) => !end.met.some((m) => x.test(m)))
        && (r.air !== 'prospect' || (aired.weeks > 0 && aired.prospectTalked > 0)) && (r.air !== 'stars' || (aired.main === aired.weeks && aired.weeks > 0))
        && (r.market ? s.world.bids?.market?.week === 50 : !s.world.bids?.market) && errors.length === 0;
      check(ok, `Television Bids' ${r.key} ending, played through the page on territory 21, meets its own ending (${JSON.stringify({ prospect, aired, refused, end, errors })})`);
      await ctx.close();
    }
  }
  // 134. Hall rent (D198, I285): a new year from scratch opens with $50,000 under the hall rules ($0.27 a seat, no share
  // of the gate). The Office shows each loop town's break-even house beside the price, and it moves with the price; the
  // letterhead's territory lists each hall's seats and rent. The week's report puts each night's profit or loss beside its
  // gate as the books settled it, marked where the night lost money, even when its gate covered the hall (the 0.53.0
  // review), and inside the night its working with the rent; a big Saturday's box office shows the rent, what the gate
  // left and the night. A save from before the rules (0.52.0) keeps the flat rent: no break-even line, the flat rent's
  // words, and its next week settles at $250 and a tenth of the gate.
  {
    const { ctx, page, errors } = await fresh(browser);
    await page.click('#new-game');
    await page.click('#scenario-sandbox-year');
    await page.click('#start-scenario');
    await page.waitForSelector('#draft-start', { timeout: 60000 });
    await page.click('#draft-start');
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    if (await page.$('#intro-close')) await page.click('#intro-close');
    const start = await page.evaluate(() => { const w = JSON.parse(localStorage.getItem('payoff-road-to-december')).world; return { halls: w.halls ?? null, cash: w.promotion.cash, towns: w.towns.map((t) => [t.name, t.capacity]) }; });
    // The rent table in the price row's detail (the text pilot): Town, Seats, Paid needed, Rent.
    const hallRowsOf = () => page.$$eval('#price-halls tbody tr', (rs) => rs.map((r) => [...r.children].map((c) => c.textContent)));
    const need = (rows, name) => Number((rows.find((r) => r[0] === name)?.[2] ?? 'NaN').replace(/,/g, ''));
    const p0 = Number(await priceOf(page, '#price'));
    const line0 = await hallRowsOf();
    // The whole table shows once opened: nothing in the price row is clamped (I287).
    // The halls sit in the one Forecast details since the UI polish pass (#price-halls is no longer a disclosure).
    if (await page.$('#price-assumptions:not([open])')) await page.click('#price-assumptions > summary');
    const unclipped = await page.evaluate(() => { const n = document.querySelector('#price-row'), l = document.querySelector('#price-halls table'); return !!n && !!l && n.scrollHeight <= n.clientHeight + 1 && l.getBoundingClientRect().bottom <= n.getBoundingClientRect().bottom + 1; });
    const p1 = Number((await priceListOf(page, '#price')).find((v) => Number(v) > p0) ?? p0);
    await pickPrice(page, '#price', String(p1));
    const line1 = await hallRowsOf();
    const harbor = start.towns[0];
    const breakEven = (p) => Math.ceil((Math.round(0.27 * harbor[1]) * 100) / p);
    await pickPrice(page, '#price', String(p0));
    // The letterhead's territory.
    await page.click('#mast-crest');
    await page.waitForSelector('#promotion-card');
    const territory = await page.$$eval('#promo-territory-table tbody tr', (rs) => rs.map((r) => [...r.children].map((c) => c.textContent)));
    const territoryNote = (await page.textContent('#promo-territory-note')) ?? '';
    await page.click('#dialog-close');
    // A week on the booker's cards, as the Television Bids' check plays one: a refusal takes his advice.
    const playWeek = async () => {
      await page.click('#confirm-owner');
      for (let k = 0; k < 12; k++) {
        await page.waitForSelector('#refusal-card, #run-booker, #approve-run, #run-week, #results-continue', { timeout: 120000 });
        if (await page.$('#results-continue')) break;
        if (await page.$('#refusal-card')) { await page.click('button[id^="refusal-"].suggested'); continue; }
        if (await page.$('#run-week')) { await page.click('#run-week'); continue; }
        await runCards(page);
      }
      await page.waitForSelector('#results-continue', { timeout: 120000 });
    };
    // The weeks to the first big Saturday on the booker's cards: each night's profit or loss beside its gate, and inside the
    // night its working with the hall's rent (the 0.53.0 review).
    const nights = [];
    let box = null;
    for (let wk = 0; wk < 6 && !box; wk++) {
      await toWeek(page);
      await page.waitForSelector('#confirm-owner', { timeout: 120000 });
      await playWeek();
      const s = await saved(page);
      const shows = s.world.history.at(-1).shows;
      const shown = await page.$$eval('.night-net', (es) => es.map((e) => ({ id: e.id, text: e.textContent, bad: e.classList.contains('bad') })));
      const books = await page.$$eval('.night-books', (es) => es.map((e) => ({ id: e.id, rent: e.querySelector('.nb-rent')?.textContent ?? '', net: e.querySelector('.nb-net')?.textContent ?? '' })));
      const money = s.reports.at(-1).nights.map((n) => ({ town: n.townId, money: n.money, gate: n.gate }));
      nights.push({ shows: shows.map((x) => ({ town: x.townId, cap: x.capacity, rent: x.rent, gate: x.gate })), shown, books, money });
      if (await page.$('#results-bill')) {
        await page.click('#results-bill');
        await page.waitForSelector('#file-dialog.show-file[open]');
        box = await page.evaluate(() => ({ gate: document.querySelector('#sf-gate td')?.textContent ?? '', rent: document.querySelector('#sf-rent td')?.textContent ?? '', after: document.querySelector('#sf-after-rent td')?.textContent ?? '', night: document.querySelector('#sf-night td')?.textContent ?? '' }));
        box.net = s.reports.at(-1).nights.find((n) => n.kind !== 'loop')?.money?.net;
        box.gateC = s.reports.at(-1).nights.find((n) => n.kind !== 'loop')?.gate;
        await page.click('#dialog-close');
      }
      await page.click('#results-continue');
      await page.waitForSelector('#confirm-owner, #renewal-accept', { timeout: 120000 });
      await takeRenewals(page);
      if (await page.$('#intro-close')) await page.click('#intro-close');
    }
    const usd = (c) => `$${Math.round(c / 100).toLocaleString('en-US')}`;
    const signed = (c) => `${c < 0 ? '−' : '+'}${usd(Math.abs(c))}`;
    // Figures shown to be added up: whole dollars when all of them are, else all to the cent (the 0.54.0 packet).
    const usdOf = (...xs) => (xs.every((x) => x % 100 === 0) ? usd : (c) => `$${(c / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`);
    const nightUsd = (m) => usdOf(m.gate, m.money.concessions, m.money.payoffs, m.money.rent, m.money.travel, m.money.production, m.money.fee, m.money.net);
    const signedBy = (f, c) => `${c < 0 ? '−' : '+'}${f(Math.abs(c))}`;
    const nightsOk = nights.length > 0 && nights.every((n) => n.shows.length > 0 && n.shown.length === n.shows.length && n.books.length === n.shows.length && n.money.length === n.shows.length
      && n.shows.every((x) => x.rent === Math.round(0.27 * x.cap) * 100 && n.money.some((m) => m.town === x.town && m.money.rent === x.rent))
      && n.money.every((m, k) => n.shown[k].text.includes(`${signed(m.money.net)} on the night`) && n.shown[k].bad === (m.money.net < 0)
        && n.books[k].rent === `hall ${nightUsd(m)(m.money.rent)}` && n.books[k].net === `${signedBy(nightUsd(m), m.money.net)} on the night`));
    // The losses D198 meant to show: a night that lost money is marked, though its gate covered the hall.
    const losses = nights.flatMap((n) => n.money.map((m, k) => ({ ...m, shown: n.shown[k], gate: n.shows.find((x) => x.town === m.town)?.gate ?? 0 }))).filter((m) => m.money.net < 0);
    const lossShown = losses.length > 0 && losses.every((m) => m.shown.bad) && losses.some((m) => m.gate >= m.money.rent);
    const bigShow = nights.flatMap((n) => n.shows).filter((x) => x.cap === harbor[1]).at(-1);
    // A save from 0.52.0: no hall rules.
    await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('payoff-road-to-december')); s.engine = '0.52.0'; s.world.halls = undefined; localStorage.setItem('payoff-road-to-december', JSON.stringify(s)); });
    await page.reload();
    await continueRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 120000 });
    if (await page.$('#intro-close')) await page.click('#intro-close');
    const oldLine = !!(await page.$('#price-halls'));
    await page.click('#mast-crest');
    await page.waitForSelector('#promotion-card');
    const oldNote = (await page.textContent('#promo-territory-note')) ?? '';
    await page.click('#dialog-close');
    await playWeek();
    const old = await saved(page);
    const oldRents = old.world.history.at(-1).shows.map((x) => x.rent - (25000 + Math.round(x.gate / 10)));
    const oldShown = await page.$$eval('.night-rent', (es) => es.length);
    await ctx.close();
    check(start.halls?.version === 1 && start.halls.perSeat === 0.27 && start.halls.gateShare === 0 && start.cash === 5_000_000
      && need(line0, harbor[0]) === breakEven(p0) && need(line1, harbor[0]) === breakEven(p1) && p1 > p0 && need(line1, harbor[0]) < need(line0, harbor[0]) && line0.length > 0 && line0.every((r) => r.length === 4) && unclipped
      && territory.length === start.towns.length && territory.every(([n, seats, r], k) => n === start.towns[k][0] && seats === start.towns[k][1].toLocaleString('en-US') && r === usd(Math.round(0.27 * start.towns[k][1]) * 100))
      && /\$0\.27 a seat a show/.test(territoryNote) && nightsOk && lossShown
      && !!box && typeof box.net === 'number' && ((f) => box.night === signedBy(f, box.net) && box.rent === `−${f(Math.round(0.27 * harbor[1]) * 100)}` && box.gate === f(box.gateC) && !!bigShow && box.after.replace(/^−/, '') === f(Math.abs(bigShow.gate - bigShow.rent)))(usdOf(box.gateC, Math.round(0.27 * harbor[1]) * 100, box.net)) && box.after.startsWith('−') === (bigShow.gate < bigShow.rent)
      && !oldLine && /Every hall rents for \$250 a show and 10% of the gate/.test(oldNote) && !old.world.halls && oldRents.every((d) => Math.abs(d) <= 1) && oldShown === 0 && errors.length === 0,
      `a year from scratch opens with $50,000 under the hall rules; the Office's break-even house moves with the price; the territory lists each hall's rent; each night's report shows its profit or loss beside the gate, a losing night marked though its gate covered the hall, and inside it the rent the books charged; the big Saturday's box office shows the rent and the night; a 0.52.0 save keeps the flat rent (${JSON.stringify({ start, line0, unclipped, line1, p0, p1, territory, territoryNote, nights: nights.map((n) => n.shown.length), losses: losses.length, box, bigShow, oldLine, oldNote, oldRents, errors })})`);
  }
  // 135. Saturday's own price (D199): a New Game is under the admission rules. The Office shows a Saturday price beside
  // the road's, following the road until it's set. Set in a big show's week, Saturday charges it and the loop keeps the
  // road's price; the commit line, the books and the bill say so. It holds the next week, and "Same as the road" sets it
  // back. A rebuild by replaying the decisions charges the same prices. A save from 0.53.0 has one price.
  {
    const { ctx, page, errors } = await fresh(browser);
    await page.click('#new-game');
    await page.click('#scenario-sandbox-year');
    await page.click('#start-scenario');
    await page.waitForSelector('#draft-start', { timeout: 60000 });
    await page.click('#draft-start');
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    if (await page.$('#intro-close')) await page.click('#intro-close');
    const start = await page.evaluate(() => { const w = JSON.parse(localStorage.getItem('payoff-road-to-december')).world; return { admission: w.admission ?? null, sat: w.promotion.saturdayPrice ?? null }; });
    const label0 = ((await page.textContent('#sat-row .label').catch(() => '')) ?? '').trim();
    const road0 = ((await page.$eval('#price-label', (e) => e.firstChild?.textContent ?? '')) ?? '').trim();
    const follow0 = await priceOf(page, '#sat-price').catch(() => null);
    const line0 = (await page.textContent('#sat-line').catch(() => '')) ?? '';
    const playWeek = async () => {
      await page.click('#confirm-owner');
      for (let k = 0; k < 12; k++) {
        await page.waitForSelector('#refusal-card, #run-booker, #approve-run, #run-week, #results-continue', { timeout: 120000 });
        if (await page.$('#results-continue')) break;
        if (await page.$('#refusal-card')) { await page.click('button[id^="refusal-"].suggested'); continue; }
        if (await page.$('#run-week')) { seen.receipt = ((await page.textContent('#receipt').catch(() => '')) ?? '').replace(/\s+/g, ' '); await page.click('#run-week'); continue; }
        seen.fold = ((await page.textContent('#office-line').catch(() => '')) ?? '') || seen.fold;
        await runCards(page);
      }
      await page.waitForSelector('#results-continue', { timeout: 120000 });
    };
    const nextWeek = async () => {
      await page.click('#results-continue');
      await page.waitForSelector('#confirm-owner, #renewal-accept', { timeout: 120000 });
      await takeRenewals(page);
      if (await page.$('#intro-close')) await page.click('#intro-close');
      await toWeek(page);
      await openOffice(page); // a week with nothing owed opens on the call (BACKLOG 78): the Saturday price is at the Office
      await page.waitForSelector('#confirm-owner', { timeout: 120000 });
    };
    const thisSaturday = () => page.evaluate(() => document.querySelector('#sat-line')?.dataset.this === 'true');
    // The folded Office on the Cards and the Ready receipt, as the week went (the 0.54.0 review: both prices).
    let seen = { fold: '', receipt: '' };
    // To the first big show's week, playing the booker's cards.
    for (let k = 0; k < 6 && !(await thisSaturday()); k++) { await playWeek(); await nextWeek(); }
    const satWeek = (await saved(page)).world.week + 1;
    const road = Number(await priceOf(page, '#price'));
    const want = road + 75;
    await pickPrice(page, '#sat-price', String(want));
    const commit = (await page.textContent('#owner-commit-line')) ?? '';
    const effSet = (await page.getAttribute('#sat-price', 'aria-valuetext').catch(() => '')) ?? '';
    const lineSet = (await page.textContent('#sat-line')) ?? '';
    const noteSet = (await page.textContent('#sat-note').catch(() => '')) ?? '';
    const expectedSet = (await page.textContent('#sat-expected').catch(() => '')) ?? '';
    // What the estimate assumes is a detail a phone can open, not a tooltip (the text pilot's final review).
    const whySet = (await page.textContent('#sat-why').catch(() => '')) ?? '';
    const coverSet = !!(await page.$('#sat-cover'));
    const [, satTown, satSeats, satNeed, satRentShown] = lineSet.match(/^Sat\. [A-Z][a-z]+ \d+ · ([^,]+), ([\d,]+) seats · covers the hall at ([\d,]+) paid \(\$([\d,]+)\)/) ?? [];
    const satCap = Number((satSeats ?? '0').replace(/,/g, '')), satRent = Math.round(0.27 * satCap);
    const s0Houses = await page.evaluate((name) => { const w = JSON.parse(localStorage.getItem('payoff-road-to-december')).world; const t = w.towns.find((x) => x.name === name); return !!t && w.history.some((wk) => wk.shows.some((x) => x.kind !== 'loop' && x.townId === t.id)); }, satTown);
    seen = { fold: '', receipt: '' };
    await playWeek();
    const satSeen = seen;
    const s1 = await saved(page);
    const shows = s1.world.history.at(-1).shows;
    const bill = (s1.bills ?? []).find((b) => b.week === satWeek);
    await nextWeek();
    const kept = await priceOf(page, '#sat-price');
    await pickPrice(page, '#sat-price', '');
    const commitBack = (await page.textContent('#owner-commit-line')) ?? '';
    await pickPrice(page, '#sat-price', String(want));
    const logged = (await saved(page)).log.filter((e) => e.answers && e.answers.owner && e.answers.owner.saturdayPrice !== undefined).map((e) => e.answers.owner.saturdayPrice);
    // A rebuild by replaying the decisions charges the same prices.
    const before = (await saved(page)).world.history.map((x) => x.shows.map((y) => y.price).join(',')).join('|');
    await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('payoff-road-to-december')); s.engine = '0.16.0'; localStorage.setItem('payoff-road-to-december', JSON.stringify(s)); });
    await page.reload();
    await page.click('#load-game');
    await page.click('#load-auto');
    await page.waitForSelector('#confirm-owner', { timeout: 120000 });
    const rebuilt = await saved(page);
    const after = rebuilt.world.history.map((x) => x.shows.map((y) => y.price).join(',')).join('|');
    // A save from 0.53.0: no admission rules, one price.
    await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('payoff-road-to-december')); s.engine = '0.53.0'; delete s.world.admission; delete s.world.promotion.saturdayPrice; delete s.world.promotion.saturdayBy; if (s.answers?.owner) delete s.answers.owner.saturdayPrice; s.draft = null; localStorage.setItem('payoff-road-to-december', JSON.stringify(s)); });
    await page.reload();
    await continueRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 120000 });
    if (await page.$('#intro-close')) await page.click('#intro-close');
    const oldRow = !!(await page.$('#sat-row'));
    const oldLabel = ((await page.$eval('#price-label', (e) => e.firstChild?.textContent ?? '')) ?? '').trim();
    await ctx.close();
    const money = (c) => `$${(c / 100).toFixed(2)}`;
    const big = shows.filter((x) => x.kind !== 'loop'), loop = shows.filter((x) => x.kind === 'loop');
    check(start.admission?.version === 1 && start.sat === null && label0 === 'Saturday price' && road0 === 'Road price' && follow0 === 'office' && line0.length > 0
      && !!satTown && effSet === money(want) && commit.includes(`Saturday the road's price → ${money(want)}`) && noteSet === `Saturday admission ${money(want)} · road ${money(road)} (was the road's ${money(road)})`
      && /^(~[\d,]+ paid · ~\$[\d,]+ at the gate|[\d,]+(–[\d,]+)? paid|at least [\d,]+ paid, up to a full house|No estimate: the office has no Saturday in [A-Z][\w ]+ on its books\.)$/.test(expectedSet)
      && expectedSet.startsWith('No estimate') === !s0Houses
      && (expectedSet.startsWith('No estimate') || /^What it assumes(Every Saturday there on record sold out\. )?If the card draws like its Saturday in week \d+\.$/.test(whySet))
      && satCap > 0 && !coverSet && satNeed === Math.ceil(satRent * 100 / want).toLocaleString('en-US') && satRentShown === satRent.toLocaleString('en-US')
      && satSeen.fold.includes(`Saturday admission ${money(want)} · road ${money(road)}`) && (satSeen.receipt === '' || satSeen.receipt.includes(`Saturday admission ${money(want)} · road ${money(road)}`))
      && big.length === 1 && big[0].price === want && loop.length > 0 && loop.every((x) => x.price === road)
      && s1.world.promotion.saturdayPrice === want && !!bill && bill.price === want
      && kept === String(want) && commitBack.includes(`Saturday ${money(want)} → the road's price`) && logged.includes(want)
      && after === before && rebuilt.engine !== '0.16.0' && rebuilt.world.promotion.saturdayPrice === want
      && !oldRow && oldLabel === 'Ticket price' && errors.length === 0,
      `a New Game prices Saturday apart from the road: set at the Office, Saturday charges it and the loop the road's, it holds, "Same as the road" sets it back, a rebuild charges the same, and a 0.53.0 save has one price (${JSON.stringify({ start, label0, road0, follow0, line0, satWeek, road, want, effSet, commit, lineSet, noteSet, expectedSet, coverSet, satSeen, s0Houses, shows: shows.map((x) => [x.kind, x.price]), bill: bill && bill.price, kept, commitBack, logged, same: after === before, rebuiltSat: rebuilt.world.promotion.saturdayPrice, oldRow, oldLabel, errors })})`);
  }

  // 136. A genuine 0.52.0 save (the 0.53.0 review): Television Bids on territory 2 with its first week played, recorded
  // from the 0.52.0 page (packages/web/test/fixtures/tv-bids-0.52.0.json). It continues as it is on this version, under
  // its own rules: no hall rules (the flat rent), no admission rules (one ticket price), and plays on.
  {
    const { ctx, page, errors } = await fresh(browser);
    const fixture = fs.readFileSync(path.join(__dirname, '..', 'test', 'fixtures', 'tv-bids-0.52.0.json'), 'utf8');
    await page.evaluate((t) => localStorage.setItem('payoff-road-to-december', t), fixture);
    await page.reload();
    await continueRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 120000 });
    if (await page.$('#intro-close')) await page.click('#intro-close');
    const office = await page.evaluate(() => ({ week: document.querySelector('#mast-week')?.textContent ?? '', satRow: !!document.querySelector('#sat-row'),
      label: (document.querySelector('#price-label')?.textContent ?? '').trim(), bids: !!document.querySelector('#bids'), rebuilt: /rebuilt on this version/.test(document.querySelector('#app')?.textContent ?? '') }));
    const s0 = await saved(page);
    // Its deadline week, left unanswered (it stays with Channel 6), played as the office books it.
    await page.click('#confirm-owner');
    for (let k = 0; k < 12; k++) {
      await page.waitForSelector('#broadcast-air, #run-booker, #approve-run, #run-week, #results-continue', { timeout: 120000 });
      if (await page.$('#results-continue')) break;
      if (await page.$('#run-week')) { await page.click('#run-week'); continue; }
      if (await page.$('#broadcast-air')) { await page.click('#broadcast-air'); continue; } // Channel 6's broadcast, the booker's pick
      await runCards(page);
    }
    const s1 = await saved(page);
    const rents = (s1.reports ?? []).length;
    await ctx.close();
    check(office.week === '41' && !office.satRow && office.label === 'Ticket price' && office.bids && !office.rebuilt
      && s0.world.identity.engineVersion === '0.52.0' && !s0.world.halls && !s0.world.admission && s1.world.week === 41 && !s1.world.halls && !s1.world.admission && errors.length === 0,
      `a genuine 0.52.0 Television Bids save continues on its own rules (one price, the flat rent) and plays on (${JSON.stringify({ office, week1: s1.world.week, reports: rents, errors })})`);
  }
  // 137. A genuine 0.53.0 save with Port Adair booked (the 0.54.0 review): Television Bids on territory 2, the network
  // taken in week 40 with Port Adair's Saturday in week 50, week 41 played, recorded from the 0.53.0 page
  // (packages/web/test/fixtures/tv-bids-0.53.0.json). It continues on its own rules (the hall rules, one ticket price) and
  // plays to Port Adair: one price on every night of every week, Port Adair's Saturday included, the hall's rent by its seats.
  {
    const { ctx, page, errors } = await fresh(browser);
    const fixture = fs.readFileSync(path.join(__dirname, '..', 'test', 'fixtures', 'tv-bids-0.53.0.json'), 'utf8');
    await page.evaluate((t) => localStorage.setItem('payoff-road-to-december', t), fixture);
    await page.reload();
    await continueRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 120000 });
    await openOffice(page);
    if (await page.$('#intro-close')) await page.click('#intro-close');
    const office = await page.evaluate(() => ({ week: document.querySelector('#mast-week')?.textContent ?? '', satRow: !!document.querySelector('#sat-row'),
      label: (document.querySelector('#price-label')?.textContent ?? '').trim(), rebuilt: /rebuilt on this version/.test(document.querySelector('#app')?.textContent ?? '') }));
    for (let k = 0; k < 9 && (await saved(page)).world.week < 50; k++) if ((await playOfficeWeek(page)) === null) break;
    const s = await saved(page);
    const weeks = s.world.history.filter((x) => x.week > 41).map((x) => ({ week: x.week, prices: [...new Set(x.shows.map((y) => y.price))] }));
    const port = pricesOf(s, 50);
    await ctx.close();
    check(office.week === '42' && !office.satRow && office.label === 'Ticket price' && !office.rebuilt
      && s.world.identity.engineVersion === '0.53.0' && !!s.world.halls && !s.world.admission && s.world.promotion.saturdayPrice === undefined
      && s.world.week === 50 && weeks.length >= 8 && weeks.at(-1).week === 50 && weeks.every((x) => x.prices.length === 1)
      && port.big.length === 1 && port.big[0].town === 'T-M' && port.big[0].price === port.loop[0] && port.loop.length === 1
      && port.big[0].rent === Math.round(0.27 * port.big[0].capacity) * 100 && errors.length === 0,
      `a genuine 0.53.0 Television Bids save with Port Adair booked plays to Port Adair on its own rules: one price every night, Port Adair's included, and the hall's rent by its seats (${JSON.stringify({ office, week: s.world.week, weeks, port, errors })})`);
  }

  // 138. A genuine 0.54.0 save with Saturday's own price committed before the Classic (the 0.54.0 review): Television Bids
  // on territory 2, the network with Port Adair in week 44 at its own $1.75 (the road $2.00), Harbor City's week-47 Saturday
  // back at the road's ("Same as the road" in week 45), and $2.50 set for the Classic in week 50 (the road $2.25), recorded
  // from the 0.54.0 page (packages/web/test/fixtures/tv-bids-0.54.0-classic.json). The price is the owner's (an older
  // world's), so the office leaves it: the Office shows both prices and what the office would charge on Harbor City's
  // record, and the Classic charges $2.50 and the loop the road's: Port Adair and the Classic each at their own price.
  {
    const { ctx, page, errors } = await fresh(browser);
    const fixture = fs.readFileSync(path.join(__dirname, '..', 'test', 'fixtures', 'tv-bids-0.54.0-classic.json'), 'utf8');
    await page.evaluate((t) => localStorage.setItem('payoff-road-to-december', t), fixture);
    await page.reload();
    await continueRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 120000 });
    await openOffice(page);
    if (await page.$('#intro-close')) await page.click('#intro-close');
    const office = await page.evaluate(() => ({ week: document.querySelector('#mast-week')?.textContent ?? '', satRow: !!document.querySelector('#sat-row'),
      sat: document.querySelector('#sat-price')?.getAttribute('data-value') ?? null, road: document.querySelector('#price')?.getAttribute('data-value') ?? null,
      note: document.querySelector('#sat-note')?.textContent ?? '', line: document.querySelector('#sat-line')?.textContent ?? '', this: document.querySelector('#sat-line')?.dataset.this ?? '',
      office: document.querySelector('#sat-office')?.textContent ?? '' }));
    const receipt = await playOfficeWeek(page);
    const s = await saved(page);
    const port = pricesOf(s, 44), hc = pricesOf(s, 47), classic = pricesOf(s, 51);
    await ctx.close();
    check(office.week === '51' && office.satRow && office.sat === '250' && office.road === '225' && office.note.startsWith('Saturday admission $2.50 · road $2.25')
      && /^Sat\. .+ · Harbor City/.test(office.line) && office.this === 'true' && office.office === "The office would charge $2.00 on its record there. Yours stands until you choose the office's price."
      && (receipt === null || receipt === '' || receipt.includes('Saturday admission $2.50 · road $2.25'))
      && port.big.length === 1 && port.big[0].town === 'T-M' && port.big[0].price === 175 && port.loop.join() === '200'
      && hc.big.length === 1 && hc.big[0].price === 200 && hc.loop.join() === '200'
      && classic.big.length === 1 && classic.big[0].town === 'T-A' && classic.big[0].price === 250 && classic.loop.join() === '225'
      && s.world.identity.engineVersion === '0.54.0' && s.world.admission?.version === 1 && errors.length === 0,
      `a genuine 0.54.0 Television Bids save with Saturday's own price set before the Classic: the Office shows both prices, the Classic charges $2.50 and the loop the road's $2.25, after Port Adair at its own $1.75 (${JSON.stringify({ office, receipt, port, hc, classic, errors })})`);
  }

  // 139. Saturday's own price over the calendar (the 0.54.0 review): on a New Game, a price set in week 1 holds through the
  // loop weeks; "Same as the road" chosen in week 4 is executed (week 4's Saturday charges the road's) and the setting is
  // gone; the road then goes up in week 5, and week 8's Saturday follows it, the owner's choice standing over the office's
  // record. A price set in week 9 charges at week 12's Saturday and, across the five weeks to week 17's (weeks 13–16 have
  // none), is still there and charged, while the loops charge the road's price as the office's proposal moves it.
  {
    const { ctx, page, errors } = await fresh(browser);
    await page.click('#new-game');
    await page.click('#scenario-sandbox-year');
    await page.click('#start-scenario');
    await page.waitForSelector('#draft-start', { timeout: 60000 });
    await page.click('#draft-start');
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    if (await page.$('#intro-close')) await page.click('#intro-close');
    const weekNow = async () => (await saved(page)).world.week + 1;
    const road0 = Number(await priceOf(page, '#price'));
    const want = road0 + 75;
    await pickPrice(page, '#sat-price', String(want));
    const steps = {};
    while ((await weekNow()) < 4) await playOfficeWeek(page);
    steps.held = { sat: await priceOf(page, '#sat-price'), saved: (await saved(page)).world.promotion.saturdayPrice ?? null, loops: [] };
    { const s3 = await saved(page); steps.held.loops = [1, 2, 3].map((wk) => pricesOf(s3, wk).loop.join()); }
    await pickPrice(page, '#sat-price', '');
    await playOfficeWeek(page);
    const s4 = await saved(page);
    steps.reset = { w4: pricesOf(s4, 4), saved: s4.world.promotion.saturdayPrice ?? null, sat: await priceOf(page, '#sat-price') };
    const road1 = road0 + 25;
    await pickPrice(page, '#price', String(road1));
    while ((await weekNow()) < 8) await playOfficeWeek(page);
    steps.follow = { sat: await priceOf(page, '#sat-price'), note: (await page.textContent('#sat-note').catch(() => '')) ?? '' };
    await playOfficeWeek(page);
    const s8 = await saved(page);
    steps.w8 = pricesOf(s8, 8);
    const want2 = road1 + 50;
    await pickPrice(page, '#sat-price', String(want2));
    while ((await weekNow()) < 13) await playOfficeWeek(page);
    const s12 = await saved(page);
    steps.w12 = pricesOf(s12, 12);
    const held = [];
    while ((await weekNow()) < 17) { held.push(await priceOf(page, '#sat-price')); await playOfficeWeek(page); }
    held.push(await priceOf(page, '#sat-price'));
    const line17 = ((await page.textContent('#sat-line').catch(() => '')) ?? '') + ((await page.$eval('#sat-line', (e) => e.dataset.this).catch(() => '')) === 'true' ? ' [this]' : '');
    await playOfficeWeek(page);
    const s17 = await saved(page);
    steps.gap = { held, line17, w17: pricesOf(s17, 17), between: [13, 14, 15, 16].map((wk) => pricesOf(s17, wk).big.length), houses: s17.world.promotion.saturdayHouses?.['T-A'] ?? null };
    // "The office's price" hands Saturday back (the 0.57.0 review): saved as the office's, and shown as it from then on.
    await pickPrice(page, '#sat-price', 'office');
    const officeOpt = ((await page.textContent('#sat-by-office')) ?? '').trim();
    await playOfficeWeek(page);
    steps.office = { opt: officeOpt, by: (await saved(page)).world.promotion.saturdayBy ?? null, sel: await priceOf(page, '#sat-price') };
    await ctx.close();
    check(steps.held.sat === String(want) && steps.held.saved === want && steps.held.loops.length === 3 && steps.held.loops.every((x) => x === String(road0))
      && steps.reset.w4.big.length === 1 && steps.reset.w4.big[0].price === road0 && steps.reset.w4.loop.join() === String(road0) && steps.reset.saved === null && steps.reset.sat === ''
      && steps.follow.sat === '' && steps.w8.big.length === 1 && steps.w8.big[0].price === road1 && steps.w8.loop.join() === String(road1)
      && steps.w12.big.length === 1 && steps.w12.big[0].price === want2 && steps.w12.loop.length === 1 && steps.w12.loop[0] !== want2
      && steps.gap.held.length === 5 && steps.gap.held.every((x) => x === String(want2)) && /^Sat\. .+ \[this\]$/.test(steps.gap.line17)
      && steps.gap.between.every((n) => n === 0) && steps.gap.w17.big.length === 1 && steps.gap.w17.big[0].price === want2 && steps.gap.w17.loop.length === 1 && steps.gap.w17.loop[0] !== want2
      && Array.isArray(steps.gap.houses) && steps.gap.houses.length <= 2 && steps.gap.houses.at(-1)?.price === want2
      && /^The office's price \(\$\d+\.\d\d\)$/.test(steps.office.opt) && steps.office.by === 'office' && steps.office.sel === 'office' && errors.length === 0,
      `Saturday's own price over the calendar: set, held through the loop weeks, reset with "Same as the road" and executed, the road raised and followed, a price that survives the five weeks from week 12's Saturday to week 17's, and handed back to the office (${JSON.stringify({ road0, want, road1, want2, steps, errors })})`);
  }
  // 140. The belt raise (D200): a vacant title won on the big night gets the ring shot on the week's results. Behind the
  // Show File that opens after a big show it waits as its still; closed, it plays once, from when it's on screen: the
  // referee raises the hand, then the belt goes up and a glint crosses it, the house reacting at the raise. Continue is
  // there throughout; a click settles it to its last pose; a reload shows the still, recorded in the save; with reduced
  // motion it's the still from the start.
  {
    const { ctx, page, errors } = await fresh(browser);
    await page.click('#new-game');
    await page.click('#scenario-sandbox-year');
    await page.click('#start-scenario');
    await page.waitForSelector('#draft-start', { timeout: 60000 });
    await page.click('#draft-start');
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    await page.click('#intro-close');
    await page.click('#play-ahead summary');
    await page.click('#play-go');
    await page.waitForSelector('#recap');
    await page.click('#confirm-owner');
    await page.waitForSelector('#card-tab-big', { timeout: 60000 });
    await page.click('#card-tab-big');
    await page.waitForSelector('#big-card .bout.main');
    await page.selectOption('#big-card .bout.main select[id$="-finish"]', 'clean');
    await runCards(page);
    await page.waitForSelector('#sf-continue', { timeout: 120000 });
    const behind = await page.evaluate(() => ({ there: !!document.querySelector('#ring-moment'), anim: !!document.querySelector('#ring-moment .pv-anim') }));
    await page.click('#sf-continue');
    await page.waitForSelector('#file-dialog', { state: 'detached' });
    await page.waitForSelector('#ring-moment');
    const shot = await page.evaluate(() => {
      const f = document.querySelector('#ring-moment');
      return { kind: f.dataset.kind, key: f.dataset.key, anim: !!f.querySelector('.ring-pic.pv-anim'), label: f.querySelector('svg').getAttribute('aria-label'), head: f.querySelector('#rm-head')?.textContent ?? '',
        line: f.querySelector('#rm-line')?.textContent ?? '', poses: f.querySelectorAll('.rs-pose').length, continueOn: !!document.querySelector('#results-continue:not([disabled])') };
    });
    await page.$eval('#ring-moment', (e) => e.scrollIntoView({ block: 'center' }));
    await page.waitForFunction(() => !document.querySelector('#ring-moment .pv-wait'), null, { timeout: 5000 }).catch(() => {});
    // Every animation of the shot held at a moment from its start (the lead-in --rs0 included): which pose shows, and
    // whether the house has its arms up yet.
    const at = (t) => page.evaluate((t) => {
      const pic = document.querySelector('#ring-moment .ring-pic');
      const rs0 = parseFloat(window.getComputedStyle(pic).getPropertyValue('--rs0')) || 0;
      for (const a of pic.getAnimations({ subtree: true })) { a.pause(); a.currentTime = (rs0 + t) * 1000; }
      const op = (e) => Number(window.getComputedStyle(e).opacity);
      return { rs0, poses: [...pic.querySelectorAll('.rs-pose')].map(op), arms: Math.max(0, ...[...pic.querySelectorAll('.rs-sec .rs-arms')].map(op)), glint: op(pic.querySelector('.rs-glint')) };
    }, t);
    const waiting = await page.evaluate(() => !!document.querySelector('#ring-moment .pv-wait'));
    const frames = { start: await at(0.1), raise: await at(0.5), aloft: await at(0.75), held: await at(3) };
    await page.click('#ring-moment');
    const settled = await page.evaluate(() => ({ anim: document.querySelectorAll('#ring-moment .pv-anim').length, poses: [...document.querySelectorAll('#ring-moment .rs-pose')].map((e) => Number(window.getComputedStyle(e).opacity)) }));
    await page.reload();
    await continueRun(page);
    await page.waitForSelector('#ring-moment', { timeout: 60000 });
    const again = await page.evaluate(() => ({ anim: document.querySelectorAll('#ring-moment .pv-anim').length, final: Number(window.getComputedStyle(document.querySelector('#ring-moment .rs-final')).opacity) }));
    const rec = (await saved(page)).revealed ?? [];
    await ctx.close();
    // Reduced motion: the still, with nothing moving.
    const rm = await fresh(browser);
    await rm.page.emulateMedia({ reducedMotion: 'reduce' });
    await rm.page.click('#new-game');
    await rm.page.click('#scenario-sandbox-year');
    await rm.page.click('#start-scenario');
    await rm.page.waitForSelector('#draft-start', { timeout: 60000 });
    await rm.page.click('#draft-start');
    await rm.page.waitForSelector('#confirm-owner', { timeout: 60000 });
    await rm.page.click('#intro-close');
    await rm.page.click('#play-ahead summary');
    await rm.page.click('#play-go');
    await rm.page.waitForSelector('#recap');
    await rm.page.click('#confirm-owner');
    await rm.page.waitForSelector('#card-tab-big', { timeout: 60000 });
    await rm.page.click('#card-tab-big');
    await rm.page.waitForSelector('#big-card .bout.main');
    await rm.page.selectOption('#big-card .bout.main select[id$="-finish"]', 'clean');
    await runCards(rm.page);
    await rm.page.waitForSelector('#ring-moment', { timeout: 120000 });
    const still = await rm.page.evaluate(() => ({ motion: document.documentElement.dataset.motion, running: document.querySelector('#ring-moment .ring-pic').getAnimations({ subtree: true }).length,
      poses: [...document.querySelectorAll('#ring-moment .rs-pose')].map((e) => Number(window.getComputedStyle(e).opacity)) }));
    await rm.ctx.close();
    const only = (ps, k) => ps.every((o, i) => (i === k ? o === 1 : o === 0));
    check(behind.there && !behind.anim && shot.kind === 'belt' && /^\d+:Sat:/.test(shot.key) && shot.anim && shot.poses === 3 && shot.continueOn && !waiting
      && /holds the Heavyweight Championship over (his|her) head while the referee raises (his|her) hand/.test(shot.label) && /, Heavyweight Championship$/.test(shot.head) && /^Won the vacant title against .+, clean, \d+ min\.$/.test(shot.line)
      && only(frames.start.poses, 0) && frames.start.arms === 0 && frames.start.glint === 0 && only(frames.raise.poses, 1) && frames.raise.arms > 0 && frames.raise.glint === 0 && only(frames.aloft.poses, 2) && frames.aloft.glint === 1 && only(frames.held.poses, 2) && frames.held.glint === 0 && frames.held.arms === 1
      && settled.anim === 0 && only(settled.poses, 2) && again.anim === 0 && again.final === 1 && rec.some((k) => k.startsWith(`ring:${shot.key}:`))
      && still.motion === 'off' && still.running === 0 && only(still.poses, 2) && errors.length === 0 && rm.errors.length === 0,
      `the belt raise: held behind the Show File, played once when seen (hand raised, then the belt aloft with a glint, the house up at the raise), skippable, Continue there throughout, the still after a reload and under reduced motion (${JSON.stringify({ behind, shot, waiting, frames, settled, again, rec: rec.filter((k) => k.startsWith('ring:')), still })})`);
  }
  // 141. A finish the referee calls off (D200): the same crowning night booked as a disqualification keeps the belt
  // vacant, so there is no belt raise; the ring shows the main event's finish as it was settled: the referee steps in and
  // waves it off, no one's hand raised, the house in short bursts with fists among the cheers. Its words beside it say
  // what happened. At a phone's width it sits under its words' column without pushing the page sideways.
  {
    const { ctx, page, errors } = await fresh(browser);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.click('#new-game');
    await page.click('#scenario-sandbox-year');
    await page.click('#start-scenario');
    await page.waitForSelector('#draft-start', { timeout: 60000 });
    await page.click('#draft-start');
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    await page.click('#intro-close');
    if (!(await page.isVisible('#play-go'))) await page.click('#delegate-menu > summary').catch(() => {});
    if (!(await page.isVisible('#play-go'))) await page.click('#play-ahead summary');
    await page.click('#play-go');
    await page.waitForSelector('#recap');
    await page.click('#confirm-owner');
    await page.waitForSelector('#card-tab-big', { timeout: 60000 });
    await page.click('#card-tab-big');
    await page.waitForSelector('#big-card .bout.main');
    await page.selectOption('#big-card .bout.main select[id$="-finish"]', 'dq');
    await runCards(page);
    await page.waitForSelector('#sf-continue', { timeout: 120000 });
    await page.click('#sf-continue');
    await page.waitForSelector('#file-dialog', { state: 'detached' });
    await page.waitForSelector('#ring-moment');
    await page.$eval('#ring-moment', (e) => e.scrollIntoView({ block: 'center' }));
    await page.waitForFunction(() => !document.querySelector('#ring-moment .pv-wait'), null, { timeout: 5000 }).catch(() => {});
    const shot = await page.evaluate(() => {
      const f = document.querySelector('#ring-moment'), pic = f.querySelector('.ring-pic');
      const hit = parseFloat(window.getComputedStyle(f.querySelector('svg')).getPropertyValue('--hit')) || 0;
      const rs0 = parseFloat(window.getComputedStyle(pic).getPropertyValue('--rs0')) || 0;
      const at = (t) => { for (const a of pic.getAnimations({ subtree: true })) { a.pause(); a.currentTime = (rs0 + t) * 1000; } return [...pic.querySelectorAll('.rs-pose')].map((e) => Number(window.getComputedStyle(e).opacity)); };
      const early = at(0.1), later = at(hit + 0.05), held = at(3);
      const r = f.getBoundingClientRect(), art = pic.getBoundingClientRect();
      return { kind: f.dataset.kind, label: f.querySelector('svg').getAttribute('aria-label'), head: f.querySelector('#rm-head').textContent, line: f.querySelector('#rm-line').textContent, lab: f.querySelector('.label').textContent,
        poses: f.querySelectorAll('.rs-pose').length, fists: f.querySelectorAll('.rs-fist').length, early, later, held, hit,
        fits: document.documentElement.scrollWidth <= window.innerWidth, width: Math.round(r.width), artWidth: Math.round(art.width), continueOn: !!document.querySelector('#results-continue:not([disabled])') };
    });
    const champ = (await saved(page)).world.promotion?.title?.holder ?? null;
    await ctx.close();
    const only = (ps, k) => ps.every((o, i) => (i === k ? o === 1 : o === 0));
    check(shot.kind === 'called_off' && champ === null && shot.poses === 3 && shot.fists > 0 && /^Saturday's main event$/.test(shot.lab)
      && / and /.test(shot.head) && !/ beat /.test(shot.head) && /won by disqualification, \d+ min\.$|^A disqualification, \d+ min\.$/.test(shot.line)
      && /the referee steps between .+ and .+ and waves it off; no one's hand is raised/.test(shot.label) && /burst/.test(shot.label)
      && only(shot.early, 0) && only(shot.later, 1) && only(shot.held, 2) && shot.fits && shot.artWidth >= 320 && shot.continueOn && errors.length === 0,
      `a DQ keeps the belt vacant and the ring shows the referee calling it off, no one raised, the house in bursts, at a phone's width (${JSON.stringify({ shot, champ, errors })})`);
  }
  // 142. Easy's advice in the Television Bids (D201): on territory 21 on Easy the Office's plans sit with the letters, one
  // recommended with its reason (the face, while the hour with the fourth station reaches three towns). Following it
  // through the page (each week's answer as the plan gives it, the plan's pick on the air, except week 41's, when the
  // network is signed but not yet on the air and the station airs the booker's pick, as in the harness) sends the counter for the
  // fourth station; refused, the advice turns to the new market, takes the network, books Port Adair's Saturday at the
  // last call and wins at the Classic, as `sim bids`' advice policy does on that seed. Normal lists the plans with no
  // pick; Hard shows none.
  {
    for (const lvl of ['standard', 'hard']) {
      const { ctx, page, errors } = await fresh(browser);
      await page.click('#new-game');
      await page.click('#scenario-tv-bids');
      await page.click(`label[for="difficulty-${lvl}"]`);
      await page.click('#customize summary');
      await page.fill('#seed', '21');
      await page.click('#start-scenario');
      await page.waitForSelector('#confirm-owner', { timeout: 60000 });
      if (await page.$('#intro-close')) await page.click('#intro-close');
      const v = await page.evaluate(() => ({ plans: [...document.querySelectorAll('#bids-plans .bid-plan')].map((e) => e.id), rec: !!document.querySelector('#bids-recommend'), badge: !!document.querySelector('#bids-plans .bid-plan.suggested') }));
      check(lvl === 'hard' ? v.plans.length === 0 : v.plans.length === 3 && !v.rec && !v.badge && errors.length === 0, `Television Bids on ${lvl}: ${lvl === 'hard' ? 'no plans' : 'the three plans with no pick'} at the letters (${JSON.stringify({ v, errors })})`);
      await ctx.close();
    }
    const { ctx, page, errors } = await fresh(browser);
    await page.click('#new-game');
    await page.click('#scenario-tv-bids');
    await page.click('label[for="difficulty-easy"]');
    await page.click('#customize summary');
    await page.fill('#seed', '21');
    await page.click('#start-scenario');
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    if (await page.$('#intro-close')) await page.click('#intro-close');
    const seen = { recommended: [], answered: [], planPicks: 0, airWeeks: 0, noPick: [], market: null, priority: [], counterDesk: null, badges: [], lines: [], boxes: [], desks: [], avgCounter: null };
    for (let wk = 40; wk <= 52 && !(await page.$('#end-goals')); wk++) {
      await page.waitForSelector('#confirm-owner, #end-goals', { timeout: 120000 });
      if (await page.$('#end-goals')) break;
      // The plans box says the last episodes' average once, in its lead, and no plan's note repeats its Deal line.
      if (await page.$('#bids-plans')) seen.boxes.push(await page.evaluate((wk) => {
        const box = document.querySelector('#bids-plans'), avg = document.querySelector('#bids-average');
        return { wk, count: (box.textContent.match(/averaged/g) ?? []).length, inLead: !!avg && /averaged/.test(avg.textContent),
          inCard: [...box.querySelectorAll('.bid-plan')].some((e) => /averaged/.test(e.textContent)), notes: [...box.querySelectorAll('.bid-plan .row .note')].map((e) => e.textContent) };
      }, wk));
      if (await page.$('#bids-recommend')) {
        seen.recommended.push([wk, await page.textContent('#bids-recommend')]);
        const use = await page.$('#bids-plans .bid-plan.suggested button[id$="-use"]');
        if (use) { seen.answered.push([wk, await use.getAttribute('id')]); await use.click(); }
      }
      // With a counter drafted, its help doesn't say the average the plans' lead already gives: once on the screen.
      if (await page.$('#bids-counter-help')) seen.avgCounter ??= await page.evaluate(() => (document.querySelector('#bids').textContent.match(/averaged/g) ?? []).length);
      if (await page.$('#bids-market-plan-use')) {
        seen.market = wk;
        await page.click('#bids-market-plan-use');
        // The 0.57.0 review: one estimate at Saturday's draft price. Raised past what the house will bear, the row says how
        // short it falls at the last call and the plan no longer books it (nor, closed at that price, states its own
        // estimate); put back, it does again.
        // The 0.58.0 review: once booked as the plan says, a status in place of the same imperative.
        seen.marketSet = (await page.textContent('#bids-market-plan-set').catch(() => null)) ?? null;
        const est = async () => ({ draw: (await page.textContent('#bids-market-draw').catch(() => '')) ?? '', use: !!(await page.$('#bids-market-plan-use')), set: !!(await page.$('#bids-market-plan-set')),
          plan: await page.evaluate(() => document.body.textContent.match(/would draw about ([\d,]+) today/)?.[1] ?? null) });
        const price0 = await priceOf(page, '#sat-price');
        const before = await est();
        const top = (await priceListOf(page, '#sat-price')).at(-1);
        await pickPrice(page, '#sat-price', top);
        const raised = await est();
        await pickPrice(page, '#sat-price', price0);
        seen.lastCall = { price0, top, before, raised, back: await est() };
      }
      const pr = await page.evaluate(() => document.body.innerText.match(/Following the Office's plan: [^.]+\.[^]{0,80}/)?.[0] ?? null);
      if (pr) seen.priority.push(wk);
      // The Office's plans, said once: the top line is the plan's status, its figures in the plans box.
      // After the letters, the figures live beside the new market's control while #bids shows, else on this line.
      seen.lines.push(...await page.$$eval('.office-priority[data-kind="bids-plan"]', (els, wk) => els.map((e) => { const c = e.cloneNode(true); c.querySelectorAll('button').forEach((b) => b.remove()); return [wk, c.textContent.trim(), !!document.querySelector('#bids')]; }), wk));
      await page.click('#confirm-owner');
      for (let k = 0; k < 12; k++) {
        await page.waitForSelector('#refusal-card, #broadcast-air, #run-booker, #approve-run, #call-lock, #run-week, #results-continue, #end-goals', { timeout: 120000 });
        if (await page.$('#results-continue, #end-goals')) break;
        if (await page.$('#refusal-card')) { await page.click('button[id^="refusal-"].suggested'); continue; }
        if (await page.$('#run-week')) { await page.click('#run-week'); continue; }
        if (await page.$('#broadcast-air')) {
          seen.airWeeks++;
          // The counter week (TEXT-PLAN §4): the target on the desk, each choice's audience against it.
          if (wk === 40) seen.counterDesk ??= await page.evaluate(() => ({ target: document.querySelector('#broadcast-target')?.textContent ?? '', outs: [...document.querySelectorAll('.bc-option .bc-o-outlook')].map((e) => e.textContent) }));
          // The plan's block is one line; its bout and speaker carry the badge where they're listed. When no choice above the
          // fold airs the plan's bout, the block names the bout once (not its speaker, badged in Who talks) and the fold stays
          // shut; the words before the first choice are logged against the 60-word target.
          const pre = await page.evaluate(() => {
            const blk = document.querySelector('#broadcast-plan');
            if (!blk) return null;
            let words = 0;
            for (const c of document.querySelector('#broadcast').children) {
              if (c.id === 'broadcast-options') break;
              const t = c.tagName === 'DETAILS' && !c.open ? c.querySelector('summary').innerText : c.innerText;
              words += (t.match(/\S+/g) ?? []).length;
            }
            return { what: !!blk.querySelector('.bc-o-what'), whatText: blk.querySelector('.bc-o-what')?.textContent ?? '', vs: / vs /.test(blk.textContent), ps: blk.querySelectorAll('p').length, words,
              inOptions: !!document.querySelector('.bc-option #bc-plan-badge'), foldOpen: !!document.querySelector('#broadcast-more')?.open, foldBadge: !!document.querySelector('#bc-plan-bout-more-badge') };
          });
          if (await page.$('#broadcast-plan-use[aria-pressed="false"]')) await page.click('#broadcast-plan-use');
          if (await page.$('#broadcast-plan-use[aria-pressed="true"]')) seen.planPicks++; else seen.noPick.push(wk);
          if (pre) seen.desks.push({ wk, ...pre, ...await page.evaluate(() => {
            const sp = document.querySelector('#bc-plan-speaker-badge'), sec = document.querySelector('#broadcast-second');
            const c = document.querySelector('input[name="bc-second"]:checked'), b = document.querySelector('#bc-plan-second-badge');
            return { speaker: !!sp && !!sp.closest('label')?.querySelector('input')?.checked,
              second: !sec || (c && c.id !== 'bc-second-none' ? !!b && b.closest('label')?.querySelector('input') === c : !b) };
          }) });
          // The plan's badge sits on the option airing the plan's bout, or nowhere when none does.
          if (await page.$('#broadcast-plan-use')) seen.badges.push(await page.evaluate(() => { const b = document.querySelector('#bc-plan-badge'); return b ? (b.closest('.bc-option')?.getAttribute('aria-pressed') === 'true' ? 'on' : 'wrong') : 'none'; }));
          await page.click('#broadcast-air');
          continue;
        }
        await runCards(page);
      }
      await page.waitForSelector('#results-continue, #end-goals', { timeout: 120000 });
      if (await page.$('#end-goals')) break;
      if (await page.$('#results-continue')) await page.click('#results-continue');
      await page.waitForSelector('#confirm-owner, #end-goals', { timeout: 120000 });
      await takeRenewals(page);
      if (await page.$('#intro-close')) await page.click('#intro-close');
    }
    await page.waitForSelector('#end-goals', { timeout: 120000 });
    const end = await page.evaluate(() => ({ heading: document.querySelector('#desk-title')?.textContent ?? '', won: !!document.querySelector('#desk-title.won'),
      met: [...document.querySelectorAll('#end-goals .goal.met')].map((g) => g.textContent) }));
    const s = await saved(page);
    const ok = /The Office recommends: A face/.test(seen.recommended[0]?.[1] ?? '') && /The Office recommends: The new market/.test(seen.recommended[1]?.[1] ?? '')
      && seen.answered[0]?.[1] === 'bids-plan-face-use' && seen.answered[1]?.[1] === 'bids-plan-market-use'
      && s.world.bids?.counter?.term === 'station' && s.world.bids?.counter?.agreed === false && s.world.bids?.chosen?.offer === 'network'
      && seen.market !== null && s.world.bids?.market?.week === 50 && s.bidsAdvice?.plan === 'market'
      && seen.marketSet === 'Week 50 selected · confirm at the Office.'
      && ((lc) => !!lc && /^With .+ on top(?: and .+ below)?, as they're known there today: about [\d,]+ of [\d,]+ at \$\d\.\d\d\. The ending needs 1,300\.$/.test(lc.before.draw)
        && (lc.before.plan === null || lc.before.draw.match(/about ([\d,]+)/)?.[1] === lc.before.plan) && !lc.before.use && lc.before.set
        && /[\d,]+ short at this price\. Last chance to book\./.test(lc.raised.draw) && !/lost/i.test(lc.raised.draw)
        && (lc.raised.plan === null || lc.raised.draw.match(/about ([\d,]+)/)?.[1] === lc.raised.plan) && !lc.raised.use && !lc.raised.set && lc.back.draw === lc.before.draw && lc.back.set)(seen.lastCall)
      && seen.counterDesk?.target === 'This week\'s audience answers your counter: 22.5 or better.' && seen.counterDesk.outs.length > 0 && seen.counterDesk.outs.every((o) => /, (short of|can reach|clears) 22\.5$/.test(o))
      && seen.badges.length > 0 && !seen.badges.includes('wrong')
      && seen.planPicks + seen.noPick.length === seen.airWeeks && seen.planPicks >= 10 && seen.noPick.every((x) => x === 41) && seen.priority.length > 0
      && seen.lines.length > 0 && seen.lines.every(([, t, homed]) => !/\.\.|\. \./.test(t) && (/^(This week · |Coming up · |Heads up · )?(Money|A face|The new market)( · (on track|behind|out of reach))?(\.|$)/.test(t) || /can't make its ending|No plan can make|On the deal you took/.test(t))
        // Homed, a status line is the status alone (its figures and its fix are beside the plan's control), or the last call.
        && (!homed || /can't make its ending|No plan can make/.test(t) || /^(This week · |Coming up · |Heads up · )?(On the deal you took: )?(Money|A face|The new market)( · (on track|behind|out of reach))?(\. Book .+: this is the last call\.)?$/.test(t))
        && (!homed || !/averaged|would draw about|known well enough|On pace for|drew [\d,]+ in week|The plan wants/.test(t)))
      && seen.boxes.length >= 2 && seen.boxes.every((x) => x.count <= 1 && x.inLead === (x.count === 1) && !x.inCard && !x.notes.some((n) => /^(Take|Counter|Stay with)/.test(n)))
      && seen.boxes.some((x) => x.count === 1)
      && seen.desks.length >= 8 && seen.desks.every((x) => (x.inOptions ? !x.what && !x.vs && x.ps === 1 : x.what && / vs /.test(x.whatText) && !/talks|interview/.test(x.whatText) && x.ps === 2 && !x.foldOpen && x.foldBadge) && x.speaker && x.second)
      && seen.desks.some((x) => !x.inOptions) && seen.avgCounter === 1
      && seen.lines.some(([w, t]) => w >= 43 && / · (on track|behind|out of reach)/.test(t))
      && end.won && end.met.some((m) => /A Saturday in Port Adair draws/.test(m)) && errors.length === 0;
    check(ok, `Television Bids on Easy, following the Office's advice on territory 21: face recommended, the station refused, the new market taken and won (${JSON.stringify({ seen, end, bids: { counter: s.world.bids?.counter, chosen: s.world.bids?.chosen, market: s.world.bids?.market }, mem: s.bidsAdvice, errors })})`);
    await ctx.close();
  }
  // 143. Easy's advice in Three Saturdays (D202): on territory 16 on Easy the Office's plans sit with his terms, the star
  // plan recommended from the takeover. Following it through the page (each week's word as the plan gives it, the plan's
  // main event booked on Saturday's card and the booker finishing the rest) puts the prospect against him and sends his
  // second date to Millbrook before they meet (the hedge); his manager won't put the prospect over, so at the checkpoint
  // after his first date the advice turns to Millbrook, moves the Saturday after there and wins in Millbrook, as
  // `sim saturdays`' advice policy does on that seed (its main event booked on top of the booker's card, the rest as he
  // booked it, as the harness does). Normal lists the plans with no pick; Hard shows none.
  {
    for (const lvl of ['standard', 'hard']) {
      const { ctx, page, errors } = await fresh(browser);
      await page.click('#new-game');
      await page.click('#scenario-three-saturdays');
      await page.click(`label[for="difficulty-${lvl}"]`);
      await page.click('#customize summary');
      await page.fill('#seed', '16');
      await page.click('#start-scenario');
      await page.waitForSelector('#confirm-owner', { timeout: 60000 });
      if (await page.$('#intro-close')) await page.click('#intro-close');
      const v = await page.evaluate(() => ({ plans: [...document.querySelectorAll('#sat-plans .bid-plan')].map((e) => e.id), rec: !!document.querySelector('#sat-recommend'), badge: !!document.querySelector('#sat-plans .bid-plan.suggested') }));
      check(lvl === 'hard' ? v.plans.length === 0 : v.plans.length === 3 && !v.rec && !v.badge && errors.length === 0, `Three Saturdays on ${lvl}: ${lvl === 'hard' ? 'no plans' : 'the three plans with no pick'} at the takeover (${JSON.stringify({ v, errors })})`);
      await ctx.close();
    }
    const { ctx, page, errors } = await fresh(browser);
    await page.click('#new-game');
    await page.click('#scenario-three-saturdays');
    await page.click('label[for="difficulty-easy"]');
    await page.click('#customize summary');
    await page.fill('#seed', '16');
    await page.click('#start-scenario');
    const seen = { recommended: [], answered: [], booked: [], priority: [], reply: '', lines: [] };
    for (let wk = 23; wk <= 28; wk++) {
      await page.waitForSelector('#confirm-owner, #end-goals', { timeout: 120000 });
      if (await page.$('#end-goals')) break;
      if (await page.$('#intro-close')) await page.click('#intro-close');
      if (await page.$('#sat-recommend')) seen.recommended.push([wk, await page.textContent('#sat-recommend')]);
      const use = await page.$('#sat-plans .bid-plan.suggested button[id$="-use"]');
      if (use) { seen.answered.push([wk, await use.getAttribute('id')]); await use.click(); }
      if (await page.evaluate(() => /Following the Office's plan/.test(document.body.innerText))) seen.priority.push(wk);
      seen.lines.push(...await page.$$eval('.office-priority[data-kind="sat-plan"]', (els, wk) => els.map((e) => { const c = e.cloneNode(true); c.querySelectorAll('button').forEach((b) => b.remove()); return [wk, c.textContent.trim()]; }), wk));
      await page.click('#confirm-owner');
      for (let k = 0; k < 8; k++) {
        await page.waitForSelector('#refusal-card, #run-booker, #approve-run, #run-week, #results-continue, #end-goals', { timeout: 120000 });
        if (await page.$('#results-continue, #end-goals')) break;
        if (await page.$('#refusal-card')) { await page.click('button[id^="refusal-"].suggested'); continue; }
        if (await page.$('#run-week')) { await page.click('#run-week'); continue; }
        seen.reply ||= (await page.textContent('#manager-reply').catch(() => '')) ?? '';
        if (await page.$('#sat-plan-book')) {
          seen.booked.push([wk, await page.textContent('#sat-plan-card')]);
          await page.click('#sat-plan-book');
          await page.waitForSelector('#sat-plan-booked', { timeout: 60000 });
          await page.click('#approve-run');
          continue;
        }
        await runCards(page);
      }
      await page.waitForSelector('#results-continue, #end-goals', { timeout: 120000 });
      if (await page.$('#end-goals')) break;
      if (await page.$('#results-continue')) await page.click('#results-continue');
      await takeRenewals(page);
    }
    await page.waitForSelector('#end-goals', { timeout: 120000 });
    const end = await page.evaluate(() => ({ heading: document.querySelector('#desk-title')?.textContent ?? '', won: !!document.querySelector('#desk-title.won'),
      met: [...document.querySelectorAll('#end-goals .goal.met')].map((g) => g.textContent) }));
    const s = await saved(page);
    const sats = (s.world.saturdays ?? []).map((x) => [x.week, x.townIndex]);
    const ok = /The Office recommends: A local star/.test(seen.recommended[0]?.[1] ?? '') && seen.recommended.some(([w, t]) => w === 26 && /The Office recommends: Millbrook/.test(t) && /won't put/.test(t) && /one of his dates is there already/.test(t))
      && seen.answered.some(([w, id]) => w <= 25 && id === 'sat-plan-star-use') && seen.answered.some(([w, id]) => w === 26 && id === 'sat-plan-town-use')
      && seen.booked.some(([w, t]) => w === 25 && /wins dirty/.test(t)) && sats.some(([w, t]) => w === 26 && t === 1) && sats.some(([w, t]) => w === 28 && t === 1)
      && s.satAdvice?.plan === 'town' && seen.priority.length > 0
      && seen.lines.length > 0 && seen.lines.every(([, t]) => !/\.\.|\. \./.test(t) && (/^(This week · |Coming up · |Heads up · )?(Money|A local star|Millbrook)( · (on track|behind|out of reach))?(\.|$)/.test(t) || /won't put|can't make its ending/.test(t))
        && !/forecasts|on pace for|rated .* before|wants .* before|of his dates is in|None of his dates|The ending still needs/.test(t))
      && end.won && end.met.some((m) => /A Millbrook Saturday of its own/.test(m)) && errors.length === 0;
    check(ok, `Three Saturdays on Easy, following the Office's advice on territory 16: the star plan with his second date in Millbrook, refused, then Millbrook and won there (${JSON.stringify({ seen, end, sats, mem: s.satAdvice, errors })})`);
    await ctx.close();
  }

  // 144. Following a plan the player chose (the 0.57.0 review): on territory 21 on Easy the Office recommends the face,
  // and the player picks the new market instead. The plans box then says it is following the player's plan (marked
  // Chosen, the recommendation still named), and the Office remembers
  // that plan, not its recommendation. Taking the hour by hand, a deal the market plan doesn't use, the Office says what
  // that deal leaves open and still remembers the plan the player chose. At 390px, Saturday's figures and the new market's
  // lines are never cut off.
  {
    const { ctx, page, errors } = await fresh(browser);
    await page.click('#new-game');
    await page.click('#scenario-tv-bids');
    await page.click('label[for="difficulty-easy"]');
    await page.click('#customize summary');
    await page.fill('#seed', '21');
    await page.click('#start-scenario');
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    if (await page.$('#intro-close')) await page.click('#intro-close');
    const seen = {};
    const clipped = () => page.evaluate(() => [...document.querySelectorAll('#sat-now, #price-row, #price-now, #bids-market-help, #bids-market-floor, #bids-market-draw, #bids-market-plan')]
      .filter((e) => e.scrollHeight > e.clientHeight + 1).map((e) => e.id));
    await page.setViewportSize({ width: 390, height: 844 });
    seen.narrow = { clipped: await clipped(), sat: !!(await page.$('#sat-now')) };
    await page.setViewportSize({ width: 1100, height: 900 });
    seen.rec = (await page.textContent('#bids-recommend')) ?? '';
    await page.click('#bids-plan-market-use');
    // The page's visible text (innerText): its script holds the same words in templates.
    seen.picked = await page.evaluate(() => ({ lead: document.querySelector('#bids-recommend')?.innerText ?? '', chosen: [...document.querySelectorAll('#bids-plans .bid-plan')].filter((e) => [...e.querySelectorAll('.badge')].some((x) => x.textContent === 'Chosen')).map((e) => e.id),
      pressed: [...document.querySelectorAll('#bids-plans button[aria-pressed="true"]')].map((e) => e.id) }));
    await playOfficeWeek(page);
    seen.w41 = { mem: (await saved(page)).bidsAdvice ?? null };
    await page.click('label[for="bids-challenger"]');
    await playOfficeWeek(page);
    const s42 = await saved(page);
    seen.w42 = { chosen: s42.world.bids?.chosen?.offer ?? null, mem: s42.bidsAdvice ?? null, why: await page.evaluate(() => document.body.innerText.match(/On the deal you took: [^\n.]+/)?.[0] ?? null) };
    await page.setViewportSize({ width: 390, height: 844 });
    seen.narrow42 = await clipped();
    await ctx.close();
    check(seen.narrow.sat && seen.narrow.clipped.length === 0 && seen.narrow42.length === 0 && /The Office recommends: A face/.test(seen.rec)
      && /^Following the Office's plan: The new market\. You chose it\. The Office recommends A face: /.test(seen.picked.lead) && seen.picked.chosen.join() === 'bids-plan-market' && seen.picked.pressed.join() === 'bids-plan-market-use' && seen.w41.mem?.plan === 'market'
      && seen.w42.chosen === 'challenger' && seen.w42.mem === null && /^On the deal you took: (A face|Money) · (on track|behind|out of reach)/.test(seen.w42.why ?? '') && errors.length === 0,
      `Television Bids on Easy: the plan the player chose is the one followed and remembered, a deal taken by hand is answered with what it leaves open, and nothing is cut off at 390px (${JSON.stringify({ seen, errors })})`);
  }

  // 145. A genuine 0.57.0 save (the 0.58.0 review's P1): Three Saturdays on territory 16 on Easy, week 23 played, no plan
  // ever chosen, recorded from the 0.57.0 page (packages/web/test/fixtures/three-saturdays-0.57.0.json). It loads as it is,
  // not rebuilt, with or without its decision log; the recommendation 0.57.0 kept as `satAdvice` isn't read as the owner's
  // choice, so the Office recommends rather than follows; and the next week plays on.
  {
    const fixture = fs.readFileSync(path.join(__dirname, '..', 'test', 'fixtures', 'three-saturdays-0.57.0.json'), 'utf8');
    const open057 = async (text) => {
      const { ctx, page, errors } = await fresh(browser);
      await page.evaluate((t) => localStorage.setItem('payoff-road-to-december', t), text);
      await page.reload();
      const offer = await page.evaluate(() => ({ cont: !!document.querySelector('#continue'), rebuild: /Rebuild/.test(document.querySelector('#app')?.innerText ?? '') }));
      if (offer.cont) await continueRun(page);
      return { ctx, page, errors, offer };
    };
    const { ctx, page, errors, offer } = await open057(fixture);
    await page.waitForSelector('#confirm-owner', { timeout: 120000 });
    if (await page.$('#intro-close')) await page.click('#intro-close');
    const at = await page.evaluate(() => ({ week: document.querySelector('#mast-week')?.textContent ?? '', priority: document.querySelector('#office-priority')?.innerText ?? '',
      rebuilt: /rebuilt on this version/.test(document.querySelector('#app')?.innerText ?? '') }));
    const s0 = await saved(page);
    const played = await playOfficeWeek(page);
    const s1 = await saved(page);
    await ctx.close();
    const raw = JSON.parse(fixture); delete raw.log;
    const bare = await open057(JSON.stringify(raw));
    const bareOk = bare.offer.cont && !bare.offer.rebuild && !!(await bare.page.waitForSelector('#confirm-owner', { timeout: 120000 }).catch(() => null)) && bare.errors.length === 0;
    await bare.ctx.close();
    check(offer.cont && !offer.rebuild && at.week === '24' && !at.rebuilt && s0.satAdvice === undefined && !/Following the Office's plan/.test(at.priority)
      && played !== null && s1.world.week === 24 && bareOk && errors.length === 0,
      `a genuine 0.57.0 Three Saturdays save loads as it is (with or without its log), its kept recommendation not read as the owner's choice, and plays on (${JSON.stringify({ offer, at, satAdvice: s0.satAdvice ?? null, week: s1.world.week, bareOk, errors })})`);
  }

  // 146. Changing plans in Three Saturdays (the 0.58.0 review): on territory 16 on Easy, week 23, the owner sets
  // Millbrook's plan (his second date, week 26, and week 28 moved there: a new game takes the finishes rules, D207),
  // with the Office's recommendation named apart from his plan; then A local star's, which withdraws Millbrook's week-28
  // move and keeps its own week-26 hedge. Changing a
  // date the plan set marks it Edited, naming the change; putting it back clears the mark. The week played under it
  // remembers the plan and logs the pick; a plan picked the next week, not yet played, and the plan before it both
  // survive a rebuild by replaying the log.
  {
    const { ctx, page, errors } = await fresh(browser);
    await page.click('#new-game');
    await page.click('#scenario-three-saturdays');
    await page.click('label[for="difficulty-easy"]');
    await page.click('#customize summary');
    await page.fill('#seed', '16');
    await page.click('#start-scenario');
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    if (await page.$('#intro-close')) await page.click('#intro-close');
    const towns = () => page.$$eval('select[id^="visitor-town-"]', (xs) => Object.fromEntries(xs.map((x) => [x.id.replace('visitor-town-', ''), x.value])));
    const seen = { start: await towns() };
    await page.click('#sat-plan-town-use');
    seen.town = { towns: await towns(), mine: (await page.textContent('#sat-plan-mine').catch(() => '')) ?? '', rec: (await page.textContent('#sat-plan-rec').catch(() => '')) ?? '' };
    await page.click('#sat-plan-star-use');
    seen.star = { towns: await towns(), lead: await page.evaluate(() => document.querySelector('#sat-recommend')?.innerText ?? ''), edited: !!(await page.$('#sat-plan-star-edited')) };
    const planned = seen.star.towns['26'];
    await page.selectOption('#visitor-town-26', planned === '0' ? '1' : '0');
    seen.edit = (await page.evaluate(() => document.querySelector('#sat-plan-star-edited')?.closest('.bid-plan')?.innerText ?? '')) ?? '';
    await page.selectOption('#visitor-town-26', planned);
    seen.back = !!(await page.$('#sat-plan-star-edited'));
    await playOfficeWeek(page);
    const s24 = await saved(page);
    seen.w23 = { mem: s24.satAdvice ?? null, pick: s24.log?.map((e) => e.pick?.plan ?? null) ?? [] };
    await page.click('#sat-plan-town-use');
    seen.pending = (await saved(page)).planPick ?? null;
    await page.evaluate(() => { const x = JSON.parse(localStorage.getItem('payoff-road-to-december')); x.engine = '0.16.0'; localStorage.setItem('payoff-road-to-december', JSON.stringify(x)); });
    await page.reload();
    await page.click('#load-game');
    await page.click('#load-auto');
    await page.waitForSelector('#confirm-owner', { timeout: 120000 });
    if (await page.$('#intro-close')) await page.click('#intro-close');
    const r = await saved(page);
    seen.rebuilt = { from: r.rebuilt?.from ?? null, week: r.world.week, mem: r.satAdvice ?? null, pick: r.planPick ?? null, log: r.log?.map((e) => e.pick?.plan ?? null) ?? [],
      chosen: await page.evaluate(() => [...document.querySelectorAll('#sat-plans .bid-plan')].filter((e) => [...e.querySelectorAll('.badge')].some((x) => x.textContent === 'Chosen')).map((e) => e.id)) };
    await ctx.close();
    check(seen.town.towns['26'] === '1' && seen.town.towns['28'] === '1' && seen.town.towns['27'] === seen.start['27'] && /^Your plan · Millbrook\./.test(seen.town.mine) && /^Office recommendation · A local star: /.test(seen.town.rec)
      && seen.star.towns['26'] === '1' && seen.star.towns['27'] === seen.start['27'] && seen.star.towns['28'] === seen.start['28'] && seen.star.towns['28'] !== '1' && /^Following the Office's plan: A local star\./.test(seen.star.lead) && !seen.star.edited
      && /Edited/.test(seen.edit) && /You changed .+'s town since the plan set it\./.test(seen.edit) && !seen.back
      && seen.w23.mem?.plan === 'star' && seen.w23.pick.includes('star') && seen.pending?.week === 24 && seen.pending?.plan === 'town'
      && seen.rebuilt.from === '0.16.0' && seen.rebuilt.week === 23 && seen.rebuilt.mem?.plan === 'star' && seen.rebuilt.log.includes('star')
      && seen.rebuilt.pick?.week === 24 && seen.rebuilt.pick?.plan === 'town' && seen.rebuilt.chosen.join() === 'sat-plan-town' && errors.length === 0,
      `Three Saturdays on Easy: switching from Millbrook's plan to A local star's withdraws Millbrook's moves and keeps its own, the owner's plan named apart from the recommendation, an edit marked and cleared, and the plan played and the one picked after it surviving a rebuild (${JSON.stringify({ seen, errors })})`);
  }

  // 147. The Office's Saturday price after a road edit (the 0.58.0 review): Television Bids on territory 21, Normal, the
  // network taken at the letters. With Saturday handed to the office and the road then raised, the new market's line
  // states the price the Saturday selector shows, the one the Office will submit, not the one it showed at the old road.
  {
    const { ctx, page, errors } = await fresh(browser);
    await page.click('#new-game');
    await page.click('#scenario-tv-bids');
    await page.click('label[for="difficulty-standard"]');
    await page.click('#customize summary');
    await page.fill('#seed', '21');
    await page.click('#start-scenario');
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    if (await page.$('#intro-close')) await page.click('#intro-close');
    await page.click('label[for="bids-network"]');
    await pickPrice(page, '#price', '150');
    await pickPrice(page, '#sat-price', 'office');
    const before = ((await page.textContent('#sat-by-office')) ?? '').match(/\$(\d\.\d\d)/)?.[1] ?? null;
    await pickPrice(page, '#price', '225');
    const wk = await page.$$eval('#bids-market option', (os) => os.map((o) => o.value).filter(Boolean)[0]);
    await page.selectOption('#bids-market', wk);
    const seen = await page.evaluate(() => ({ sel: document.querySelector('#sat-price').getAttribute('data-value'), opt: document.querySelector('#sat-by-office').textContent,
      floor: document.querySelector('#bids-market-floor')?.textContent ?? '' }));
    const office = seen.opt.match(/\$(\d\.\d\d)/)?.[1] ?? null, floor = seen.floor.match(/ at \$(\d\.\d\d)/)?.[1] ?? null;
    await ctx.close();
    // Before the fix the line kept the office's price as it stood when chosen, at the old road.
    check(seen.sel === 'office' && office !== null && floor === office && before !== null && office !== before && errors.length === 0,
      `the new market's line prices Saturday at the Office's price after the road is raised, as the selector shows, not the price chosen at the old road (${JSON.stringify({ seen, before, office, floor, errors })})`);
  }

  // 148. Controls (the text pilot, decision 9): on territory 16 on Easy, the Office of week 23 has no copper button
  // (Review cards commits nothing, the UI polish pass); the plans' buttons are raised secondaries; a field sits in; the keyboard's focus
  // ring is the accent, 2px, in both themes; the step strip's current step is a pill. With reduced motion a pressed
  // button doesn't move.
  {
    const { ctx, page, errors } = await fresh(browser);
    await page.click('#new-game');
    await page.click('#scenario-three-saturdays');
    await page.click('label[for="difficulty-easy"]');
    await page.click('#customize summary');
    await page.fill('#seed', '16');
    await page.click('#start-scenario');
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    if (await page.$('#intro-close')) await page.click('#intro-close');
    const look = () => page.evaluate(() => {
      const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && window.getComputedStyle(e).visibility !== 'hidden'; };
      const probe = document.createElement('span'); probe.style.color = 'var(--accent)'; document.body.append(probe);
      const accent = window.getComputedStyle(probe).color; probe.remove();
      const use = document.querySelector('#sat-plan-star-use');
      const cur = document.querySelector('.steps li.current span') ?? document.querySelector('.steps li.current');
      return {
        primaries: [...document.querySelectorAll('main button.primary, #action-bar button.primary')].filter(vis).map((b) => b.id),
        useClass: use?.className ?? null, useShadow: use ? window.getComputedStyle(use).boxShadow : null,
        stepBg: cur ? window.getComputedStyle(cur).backgroundColor : null,
        fieldShadow: window.getComputedStyle(document.querySelector('#bout-minutes, select, input[type="number"], input[type="search"]')).boxShadow, accent,
      };
    });
    const focusPrice = async () => {
      await page.evaluate(() => { document.activeElement?.blur?.(); window.scrollTo(0, 0); });
      for (let k = 0; k < 250 && !(await page.evaluate(() => document.activeElement?.id === 'price')); k++) await page.keyboard.press('Tab');
      return page.evaluate(() => { const e = document.activeElement; const s = window.getComputedStyle(e); return { id: e.id, width: s.outlineWidth, color: s.outlineColor, style: s.outlineStyle }; });
    };
    const seen = { light: await look() };
    seen.light.focus = await focusPrice();
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.waitForTimeout(400);
    seen.dark = await look();
    seen.dark.focus = await focusPrice();
    await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' });
    await page.locator('#sat-plan-star-use').scrollIntoViewIfNeeded();
    const box = await page.locator('#sat-plan-star-use').boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.waitForTimeout(300);
    seen.pressed = await page.$eval('#sat-plan-star-use', (e) => window.getComputedStyle(e).transform);
    await page.mouse.up();
    const ok = (t) => t.primaries.join() === '' && /\bsecondary\b/.test(t.useClass ?? '') && t.useShadow && t.useShadow !== 'none'
      && t.focus.id === 'price' && t.focus.width === '2px' && t.focus.style === 'solid' && t.focus.color === t.accent;
    check(ok(seen.light) && ok(seen.dark) && seen.light.stepBg && seen.light.stepBg !== 'rgba(0, 0, 0, 0)' && /inset/.test(seen.light.fieldShadow)
      && seen.pressed === 'none' && seen.dark.useShadow !== seen.light.useShadow && errors.length === 0,
      `controls: no copper button on the Office (Review cards commits nothing), raised plan buttons, inset fields, a 2px accent focus ring in both themes, a pill for the current step, its own edges in the dark, no movement under reduced motion (${JSON.stringify({ seen, errors })})`);
    await ctx.close();
  }

  // 149. The road price row at each level (the text pilot): a year from scratch on territory 3, week 2, at the lowest price the steps reach (the
  // break-even house grows as the price falls, and a new promotion's towns are thin). Easy names the paid crowd and the
  // shortfall; Normal says only that the town may not cover its rent; Hard says nothing of a forecast. The steps work
  // from the keyboard and stop at the floor (the road has no ceiling), and the towns add up to the loop's crowd.
  {
    const seen = {};
    for (const lvl of ['easy', 'standard', 'hard']) {
      const { ctx, page, errors } = await fresh(browser);
      await page.click('#new-game');
      await page.click('#scenario-sandbox-year');
      await page.click(`label[for="difficulty-${lvl}"]`);
      await page.click('#customize summary');
      await page.fill('#seed', '3');
      await page.click('#start-scenario');
      await page.waitForSelector('#draft-start', { timeout: 60000 });
      await page.click('#draft-start');
      await page.waitForSelector('#confirm-owner', { timeout: 60000 });
      if (await page.$('#intro-close')) await page.click('#intro-close');
      await playOfficeWeek(page);
      await page.waitForSelector('#price-row', { timeout: 60000 });
      // Down to the floor by the step button: the list is a window around the price, so its first option isn't the floor.
      for (let k = 0; k < 40 && !(await page.$eval('#price-down', (x) => x.disabled)); k++) await page.click('#price-down');
      const floor = await priceOf(page, '#price');
      const t = { floor, downDisabled: await page.$eval('#price-down', (x) => x.disabled), upDisabled: await page.$eval('#price-up', (x) => x.disabled), warns: await page.$$eval('.rent-warning', (xs) => xs.map((x) => x.textContent)), att: await page.textContent('#price-attendance'),
        mids: await page.$$eval('#price-halls tbody tr', (rs) => rs.map((r) => r.getAttribute('data-mid'))) };
      if (lvl === 'easy') {
        // From the keyboard: Tab onto the raise step, Enter moves the price one step; back onto the price (a spinbutton, the UI
        // polish pass), ArrowDown lowers it one step.
        await page.focus('#price');
        await page.keyboard.press('Tab');
        t.upFocused = await page.evaluate(() => document.activeElement?.id);
        await page.keyboard.press('Enter');
        t.afterUp = await priceOf(page, '#price');
        t.stillOnUp = await page.evaluate(() => document.activeElement?.id);
        await page.keyboard.press('Shift+Tab');
        await page.keyboard.press('ArrowDown');
        await page.waitForTimeout(200);
        t.afterDown = await priceOf(page, '#price');
      }
      t.errors = errors;
      seen[lvl] = t;
      await ctx.close();
    }
    const e = seen.easy, n = seen.standard, hd = seen.hard;
    const townsOf = (ws, re) => ws.map((w) => (w.match(re) ?? [])[1]).filter(Boolean);
    const easyTowns = townsOf(e.warns, /^([A-Z][\w ]+?): ~[\d,]+ paid(?:, [\d,]+ short of the rent|; a thin night falls short of the rent's [\d,]+)$/);
    const normalTowns = townsOf(n.warns, /^([A-Z][\w ]+) may not cover the rent$/);
    const mid = Number((e.att.match(/^~([\d,]+) paid/) ?? [])[1]?.replace(/,/g, ''));
    const sum = e.mids.reduce((a, x) => a + Number(x), 0);
    check(e.warns.length > 0 && easyTowns.length === e.warns.length && e.warns.some((w) => /short of the rent$/.test(w))
      && normalTowns.length === n.warns.length && normalTowns.join() === easyTowns.join()
      && hd.warns.length === 0 && hd.mids.every((x) => x === null) && /^last week [\d,]+ at \$\d\.\d\d$/.test(hd.att)
      && e.upFocused === 'price-up' && Number(e.afterUp) === Number(e.floor) + 25 && e.stillOnUp === 'price-up' && Number(e.afterDown) === Number(e.afterUp) - 25 && e.downDisabled && !e.upDisabled && e.floor === '50' && n.floor === '50' && hd.floor === '50'
      && Number.isFinite(mid) && e.mids.length > 0 && Math.abs(sum - mid) <= e.mids.length
      && e.errors.length === 0 && n.errors.length === 0 && hd.errors.length === 0,
      `the road price row: Easy names the thin towns' crowds, Normal the same towns' risk, Hard nothing; the steps work from the keyboard and stop at the floor; the towns add up (${JSON.stringify(seen)})`);
  }

  // 150. The pilot's screens answer their questions (the text pilot, TEXT-PLAN Goals), in one walk. Three Saturdays on
  // Normal: what he costs and until when, with his terms one click away in the same panel; three endings; the history
  // behind the crest, not on the opening; the Office's slip with the deadline; his card line with the champion's word.
  // The Bids on Easy (territory 21): the counter week's target, every choice against it. Road (territory 3): a week left
  // to the booker has no Your calls; a price the owner raised is one; the results' foot says how to read a night.
  {
    const sat = await fresh(browser);
    await sat.page.click('#new-game');
    await sat.page.click('#scenario-three-saturdays');
    await sat.page.click('#start-scenario');
    await sat.page.waitForSelector('#confirm-owner', { timeout: 60000 });
    const open = await sat.page.evaluate(() => { const t = document.querySelector('#intro-terms'), b = document.querySelector('#intro-see-terms');
      return { terms: t?.textContent ?? '', samePanel: !!t && !!b && !!t.closest('.panel') && t.closest('.panel') === b.closest('.panel'), endings: document.querySelectorAll('#intro-endings li').length, intro: document.querySelector('#intro')?.textContent ?? '' }; });
    await sat.page.click('#mast-crest');
    await sat.page.waitForSelector('#promo-history');
    const history = ((await sat.page.textContent('#promo-history .tf-blurb').catch(() => '')) ?? '').trim();
    await sat.page.keyboard.press('Escape');
    await sat.page.waitForSelector('#file-dialog', { state: 'hidden', timeout: 10000 }).catch(() => {});
    if (await sat.page.$('#intro-close')) await sat.page.click('#intro-close');
    const slip = (await sat.page.textContent('#sat-slip').catch(() => '')) ?? '';
    // Normal's Saturday estimate, and what it assumes in a detail a phone can open, not a tooltip (the final review).
    const satEst = await sat.page.evaluate(() => ({ expected: document.querySelector('#sat-expected')?.textContent ?? '', tip: document.querySelector('#sat-expected')?.getAttribute('title') ?? null,
      why: document.querySelector('#sat-why')?.textContent ?? '' }));
    const champ = await sat.page.evaluate(() => { const s = JSON.parse(localStorage.getItem('payoff-road-to-december')); return !!s.scenario.champion && s.world.promotion.roster.includes(s.scenario.champion); });
    let inPerson = '';
    for (let wk = 23; wk <= 28 && !inPerson; wk++) {
      await sat.page.waitForSelector('#confirm-owner, #end-goals', { timeout: 120000 });
      if (await sat.page.$('#end-goals')) break;
      await sat.page.click('#confirm-owner');
      await sat.page.waitForSelector('#run-booker, #approve-run', { timeout: 60000 });
      const line = (await sat.page.textContent('.attraction-line').catch(() => '')) ?? '';
      if (/^In person: /.test(line)) { inPerson = line; break; }
      await sat.page.click((await sat.page.isVisible('#approve-run')) ? '#approve-run' : '#run-booker');
      await sat.page.waitForSelector('#results-continue', { timeout: 120000 });
      await sat.page.click('#results-continue');
    }
    await sat.ctx.close();
    const bids = await fresh(browser);
    await bids.page.click('#new-game');
    await bids.page.click('#scenario-tv-bids');
    await bids.page.click('label[for="difficulty-easy"]');
    await bids.page.click('#customize summary');
    await bids.page.fill('#seed', '21');
    await bids.page.click('#start-scenario');
    await bids.page.waitForSelector('#confirm-owner', { timeout: 60000 });
    if (await bids.page.$('#intro-close')) await bids.page.click('#intro-close');
    const use = await bids.page.$('#bids-plans .bid-plan.suggested button[id$="-use"]');
    if (use) await use.click();
    await bids.page.click('#confirm-owner');
    let desk = null;
    for (let k = 0; k < 12 && !desk; k++) {
      await bids.page.waitForSelector('#refusal-card, #broadcast-air, #run-booker, #approve-run, #call-lock, #run-week, #results-continue', { timeout: 120000 });
      if (await bids.page.$('#broadcast-air')) { desk = await bids.page.evaluate(() => ({ target: document.querySelector('#broadcast-target')?.textContent ?? null, outs: [...document.querySelectorAll('.bc-option .bc-o-outlook')].map((e) => e.textContent) })); break; }
      if (await bids.page.$('#results-continue')) break;
      if (await bids.page.$('#refusal-card')) { await bids.page.click('button[id^="refusal-"].suggested'); continue; }
      if (await bids.page.$('#run-week')) { await bids.page.click('#run-week'); continue; }
      await runCards(bids.page);
    }
    await bids.ctx.close();
    const road = await fresh(browser);
    await newRun(road.page, 3);
    await road.page.waitForSelector('#confirm-owner', { timeout: 60000 });
    if (await road.page.$('#intro-close')) await road.page.click('#intro-close');
    await playOfficeWeek(road.page);
    // Week 2, left to the booker: the paper has no Your calls.
    const toPaper = async () => {
      for (let k = 0; k < 14; k++) {
        await road.page.waitForSelector('#refusal-card, #broadcast-air, #run-booker, #approve-run, #run-week, #front-page', { timeout: 120000 });
        if (await road.page.$('#front-page')) return;
        if (await road.page.$('#refusal-card')) { await road.page.click('button[id^="refusal-"].suggested'); continue; }
        if (await road.page.$('#broadcast-air')) { await road.page.click('#broadcast-air'); continue; }
        if (await road.page.$('#run-week')) { await road.page.click('#run-week'); continue; }
        await runCards(road.page);
      }
    };
    await road.page.click('#confirm-owner');
    await toPaper();
    const booker = { calls: !!(await road.page.$('#fp-calls')) };
    await road.page.evaluate(() => document.getElementById('sf-continue')?.click());
    await road.page.click('#results-continue');
    await road.page.waitForSelector('#confirm-owner', { timeout: 120000 });
    await takeRenewals(road.page);
    if (await road.page.$('#intro-close')) await road.page.click('#intro-close');
    await toWeek(road.page);
    // Week 3, the road price raised a step at the Office: Your calls names it, with what it drew, though the page was
    // reloaded between Review cards and the run (the final review: nothing the call needs lives outside the week's answers).
    await road.page.click('#price-up');
    await road.page.click('#confirm-owner');
    await road.page.waitForSelector('#run-booker, #approve-run, #refusal-card, #broadcast-air, #run-week', { timeout: 60000 });
    await road.page.reload();
    await continueRun(road.page);
    await toPaper();
    const raised = { calls: await road.page.$$eval('#fp-calls li', (ls) => ls.map((l) => l.textContent.trim())), foot: ((await road.page.textContent('#results-screen .ab-next').catch(() => '')) ?? '').trim() };
    await road.ctx.close();
    check(/open until Sat\. June 21/.test(open.terms) && open.samePanel && open.endings === 3 && history.length > 20 && !open.intro.includes(history.slice(0, 40))
      && /Counter closes Sat\. June 21/.test(slip) && champ
      && / paid/.test(satEst.expected) && satEst.tip === null && /^(Every Saturday there on record sold out\. )?If the card draws like its Saturday in week \d+\.$/.test(satEst.why) && inPerson.includes('“He can have the Saturdays. He doesn\'t get near the belt.”')
      && !!desk && desk.target === 'This week\'s audience answers your counter: 22.5 or better.' && desk.outs.length > 0 && desk.outs.every((o) => /, (short of|can reach|clears) 22\.5$/.test(o))
      && !booker.calls && raised.calls.length >= 1 && /^Road price \$\d\.\d\d → \$\d\.\d\d: [\d,]+ paid on the loop\.$/.test(raised.calls[0] ?? '') && raised.foot === 'Open a night for its card.'
      && sat.errors.length === 0 && bids.errors.length === 0 && road.errors.length === 0,
      `the pilot's screens answer their questions: his terms and deadline with the way to them, three endings, the history behind the crest, the slip, the champion's word; the counter week's target; Your calls only for the owner's price (${JSON.stringify({ satEst, open: { ...open, intro: open.intro.slice(0, 80) }, history: history.slice(0, 60), slip, champ, inPerson, desk, booker, raised, errors: [...sat.errors, ...bids.errors, ...road.errors] })})`);
  }

  // 151. The hiring allowance (Parking lot 70): a year from scratch on the booker's picks (they spend it all). Through week 8
  // the Free agents say what's left and when it closes, the rule for departures is shown, not hidden in a tooltip, and a
  // Sign the allowance can't cover says why beside it. A drafted man who retires in week 1 returns his charge: the week's
  // results and an office memo say so, and the Free agents show it. After week 8 they show the room to hire instead.
  {
    const { ctx, page, errors } = await fresh(browser);
    await page.click('#new-game');
    await page.click('#scenario-sandbox-year');
    await page.click('#start-scenario');
    await page.waitForSelector('#draft-start', { timeout: 60000 });
    const lead = (await page.textContent('#app')).replace(/\s+/g, ' ');
    await page.click('#draft-start');
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    await page.click('#intro-close');
    const freeText = async () => {
      await page.click('#tab-roster');
      if (await page.$('#talent-tab-free')) await page.click('#talent-tab-free');
      const t = (await page.textContent('#view-roster')).replace(/\s+/g, ' ');
      await toWeek(page);
      return t;
    };
    await page.click('#tab-roster');
    if (await page.$('#talent-tab-free')) await page.click('#talent-tab-free');
    const open = (await page.textContent('#view-roster')).replace(/\s+/g, ' ');
    // the rules are in the help card, apart from the game (D208): it opens, Escape closes it and only it
    await page.click('#talent-help-open');
    const help = await page.evaluate(() => {
      const c = document.getElementById('talent-help');
      return { open: c.matches(':popover-open'), text: c.textContent.replace(/\s+/g, ' '), kicker: c.querySelector('.help-kicker')?.textContent.replace(/^\?/, ''), border: window.getComputedStyle(c).borderTopColor, bad: document.querySelectorAll('#free-agents .bad').length,
        pinned: [...document.querySelectorAll('#free-agents-body .pin-act, #free-agents-body td:first-child')].every((e) => window.getComputedStyle(e).position === 'sticky') };
    });
    await page.keyboard.press('Escape');
    const helpAfter = await page.evaluate(() => ({ closed: !document.querySelector('#talent-help:popover-open'), stillHere: !!document.getElementById('free-agents') }));
    const why = await page.evaluate(() => {
      const b = document.querySelector('#free-agents button[id^="sign-"][disabled]');
      const n = b && document.getElementById(b.getAttribute('aria-describedby') ?? '');
      return n ? n.textContent : null;
    });
    await toWeek(page);
    // a drafted man retires at the top of week 1: mark him in the save, then reload
    const pick = await page.evaluate(() => {
      const s = JSON.parse(localStorage.getItem('payoff-road-to-december'));
      const id = s.world.promotion.roster[0];
      s.world.wrestlers[id].pendingRetirement = true;
      localStorage.setItem('payoff-road-to-december', JSON.stringify(s));
      return { id, charge: s.world.promotion.allowance.charged[id], left: s.world.promotion.allowance.left };
    });
    await page.reload();
    await continueRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    if (await page.$('#intro-close')) await page.click('#intro-close');
    await page.click('#confirm-owner');
    // past the Office step the tab still says what's left, not the room to hire (the branch review)
    await page.waitForSelector('#refusal-card, #broadcast-air, #run-booker, #approve-run, #call-lock, #run-week, #results-continue', { timeout: 120000 });
    const offStep = await freeText();
    for (let k = 0; k < 14; k++) {
      await page.waitForSelector('#refusal-card, #broadcast-air, #run-booker, #approve-run, #call-lock, #run-week, #results-continue', { timeout: 120000 });
      if (await page.$('#results-continue')) break;
      if (await page.$('#refusal-card')) { await page.click('button[id^="refusal-"].suggested'); continue; }
      if (await page.$('#broadcast-air')) { await page.click('#broadcast-air'); continue; }
      if (await page.$('#run-week')) { await page.click('#run-week'); continue; }
      await runCards(page);
    }
    const money = (c) => `$${Math.round(c / 100).toLocaleString('en-US')}`;
    const results = (await page.textContent('#app')).replace(/\s+/g, ' ');
    const line = (results.match(/[^.]*retired: the \$[\d,]+ charge is back in the hiring allowance, \$[\d,]+ left through week 8\./) ?? [''])[0].trim();
    await page.click('#results-continue');
    await page.waitForSelector('#confirm-owner', { timeout: 120000 });
    await takeRenewals(page);
    if (await page.$('#intro-close')) await page.click('#intro-close');
    await toWeek(page);
    const inbox = (await viewText(page, 'inbox')).replace(/\s+/g, ' ');
    await toWeek(page);
    const after = await freeText();
    // to week 10, after the allowance has closed (play on past the championship's pause)
    await playAheadTo(page, 'Week 10 ', '#recap');
    await toWeek(page);
    const at = (await saved(page)).world.week;
    await page.click('#tab-roster');
    if (await page.$('#talent-tab-free')) await page.click('#talent-tab-free');
    const closed = (await page.textContent('#view-roster')).replace(/\s+/g, ' ');
    const room = await page.$eval('#room-to-hire', (e) => e.textContent).catch(() => null);
    const rule = !!(await page.$('#allowance-left'));
    await toWeek(page);
    const memo = `has retired, so the \\${money(pick.charge)} we put against the signing money for [a-z]+ comes back to us`;
    check(/A release gives nothing back, but a wrestler who retires or leaves without your say in those weeks returns the charge\./.test(lead)
      && /Hiring allowance: \$0 left, for signings through week 8/.test(open)
      && help.open && help.kicker === 'Help' && help.border !== 'rgb(0, 0, 0)' && help.bad === 0 && help.pinned && helpAfter.closed && helpAfter.stillHere
      && /A release gives nothing back\. A retirement, or a wrestler leaving without your say, returns the charge while the allowance is open\./.test(help.text)
      && why === 'Hiring allowance: $0 left, for signings through week 8'
      && /Hiring allowance: \$0 left, for signings through week 8/.test(offStep) && /A release gives nothing back\./.test(offStep) && !/room to hire/.test(offStep)
      && pick.charge > 0 && line.includes(`the ${money(pick.charge)} charge is back in the hiring allowance, ${money(pick.left + pick.charge)} left through week 8.`)
      && new RegExp(memo).test(inbox)
      && after.includes(`Hiring allowance: ${money(pick.left + pick.charge)} left`)
      && !rule && /^Room to hire: (\$[\d,]+ a week|none, \$[\d,]+ a week short) · gate \$[\d,]+, payroll \$[\d,]+ \(the last 4 weeks\)$/.test(room ?? '')
      && !/Hiring allowance:/.test(closed) && at >= 9 && errors.length === 0,
      `the hiring allowance: said once above the table while open, its rule in the help card, a retirement's charge returned and said in the results and a memo, room to hire after week 8 (${JSON.stringify({ why, help: { ...help, text: help.text.slice(0, 60) }, helpAfter, off: offStep.match(/Hiring allowance: [^,]*left|Room to hire[^(]*/)?.[0], pick, line, after: after.match(/Hiring allowance: [^,]*left/)?.[0], room, at, errors })})`);
    await ctx.close();
  }

  // 152. The Inbox on 1952 paper (Parking lot 73): a sandbox run played to Channel 6's offer. The mail is a pile: one row
  // per piece, newest first by its date (no row dated after the one above it), and the open paper on the desk. Each paper is drawn as its kind with that kind's parts (the
  // station's letter on its letterhead, signed by hand; the booker's memo; a clipping, when one is in, dated; check 60 has
  // the crowning's clipping in every run); the rows
  // open their papers by click and by keyboard; no modern words; a phone's width holds the rows above the paper; in the
  // dark theme the paper stays light with dark ink.
  {
    const { ctx, page, errors } = await fresh(browser);
    await page.click('#new-game');
    await page.click('#scenario-sandbox-year');
    await page.click('#start-scenario');
    await page.waitForSelector('#draft-start', { timeout: 60000 });
    await page.click('#draft-start');
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    if (await page.$('#intro-close')) await page.click('#intro-close');
    const ahead = async () => {
      await page.click('#tab-home');
      await page.click('#play-ahead summary');
      await page.selectOption('#play-target', await page.$$eval('#play-target option', (os) => os.at(-1).value));
      await page.click('#play-go');
      await page.waitForSelector('#recap', { timeout: 240000 });
      return page.textContent('#recap');
    };
    let stop = '';
    for (let k = 0; k < 8 && !/offer|Stopped at/.test(stop); k++) stop = await ahead();
    await page.click('#tab-inbox');
    const read = () => page.evaluate(() => {
      const arts = [...document.querySelectorAll('#inbox-desk article.paper')];
      const rows = [...document.querySelectorAll('#inbox-rows li > button.mail-row')];
      const cs = (el) => (el ? window.getComputedStyle(el) : null);
      const one = (k) => arts.find((a) => a.classList.contains(`paper-${k}`));
      const letter = one('letter'), memo = one('memo'), clip = one('clipping');
      const sig = letter?.querySelector('.signature');
      return {
        rows: rows.length, arts: arts.length, dates: rows.map((r) => Date.parse(`${r.querySelector('.d')?.textContent ?? ''}, 1952`)), kinds: [...new Set(arts.map((a) => [...a.classList].find((c) => /^paper-/.test(c))))],
        current: rows.map((r) => r.getAttribute('aria-current')), open: arts.filter((a) => !a.hidden).map((a) => a.id),
        controls: rows.map((r) => r.getAttribute('aria-controls')), ids: arts.map((a) => a.id), labels: arts.map((a) => a.getAttribute('aria-label')),
        letter: letter ? { parts: ['.letterhead', '.inside', '.salutation', '.signature', '.initials'].filter((s) => !letter.querySelector(s)), font: cs(sig)?.fontFamily ?? '', size: parseFloat(cs(sig)?.fontSize ?? '0'), item: letter.classList.contains('item') } : null,
        memo: memo ? { dts: [...memo.querySelectorAll('dt')].map((d) => d.textContent.trim()) } : null,
        clip: clip ? { name: !!clip.querySelector('.paper-name'), head: clip.querySelector('.headline')?.textContent ?? '', text: clip.textContent } : null,
        text: document.querySelector('#view-inbox').textContent,
      };
    });
    const a = await read();
    // the keyboard: the first row, ArrowDown, Enter opens the second; a click opens the last
    await page.focus('#inbox-rows li:first-child > button');
    await page.keyboard.press('ArrowDown');
    const moved = await page.evaluate(() => document.activeElement?.id ?? '');
    await page.keyboard.press('Enter');
    const b = await read();
    await page.click('#inbox-rows li:last-child > button');
    const c = await read();
    // a phone's width: no sideways scroll, the rows above the paper
    await page.setViewportSize({ width: 390, height: 844 });
    const phone = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, rows: document.querySelector('#inbox-rows').getBoundingClientRect().bottom, desk: document.querySelector('#inbox-desk').getBoundingClientRect().top }));
    await page.setViewportSize({ width: 1100, height: 900 });
    await page.emulateMedia({ colorScheme: 'dark' });
    const dark = await page.evaluate(() => {
      const lum = (s) => { const [r, g, b] = s.match(/[\d.]+/g).slice(0, 3).map((v) => { const x = Number(v) / 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
      const p = document.querySelector('#inbox-desk article.paper:not([hidden])');
      const s = window.getComputedStyle(p);
      return { bg: lum(s.backgroundColor), ink: lum(s.color), raw: [s.backgroundColor, s.color] };
    });
    await page.emulateMedia({ colorScheme: 'light' });
    await ctx.close();
    const civil = /\b(January|February|March|April|May|June|July|August|September|October|November|December) \d{1,2}, 19\d\d\b/;
    check(/offer|Stopped at/.test(stop) && a.rows >= 3 && a.rows === a.arts && a.dates.every((d, k) => !Number.isNaN(d) && (k === 0 || d <= a.dates[k - 1])) && a.kinds.includes('paper-letter') && a.kinds.includes('paper-memo')
      && a.current[0] === 'true' && a.current.slice(1).every((x) => x !== 'true') && a.open.length === 1 && a.open[0] === a.ids[0] && a.controls.every((x, k) => x === a.ids[k])
      && a.labels.every((l) => /^(Letter|Memo|Phone message|Telegram|Clipping) from \S/.test(l ?? ''))
      && a.letter && a.letter.parts.length === 0 && /Mrs Saint Delafield/.test(a.letter.font) && a.letter.size >= 22 && a.letter.item
      && a.memo && ['TO:', 'FROM:', 'DATE:', 'RE:'].every((x) => a.memo.dts.includes(x))
      && (!a.clip || (a.clip.name && a.clip.head.length > 0 && civil.test(a.clip.text)))
      && !/year \d+, week \d+|\btape\b|pilot fee|audition|loop card/i.test(a.text)
      && moved === a.ids[1].replace(/^inbox-/, 'inbox-row-') && b.current[1] === 'true' && b.open.length === 1 && b.open[0] === a.ids[1]
      && c.current.at(-1) === 'true' && c.open.length === 1 && c.open[0] === a.ids.at(-1)
      && phone.sw <= 390 && phone.rows <= phone.desk && dark.bg > 0.7 && dark.ink < 0.2 && errors.length === 0,
      `the Inbox on 1952 paper: a pile of letters, memos and clippings, each drawn as its kind, opened by click and keyboard, with no modern words; at a phone's width and in the dark (${JSON.stringify({ stop: stop.slice(0, 80), a: { ...a, text: undefined }, moved, b: { current: b.current, open: b.open }, c: { current: c.current, open: c.open }, phone, dark, banned: a.text.match(/year \d+, week \d+|\btape\b|pilot fee|audition|loop card/i)?.[0], errors })})`);
  }
  // 153. The Inbox's edges (Parking lot 73): a new game's Inbox before any week has the empty note and no pile. A genuine
  // 0.61.0 save (packages/web/test/fixtures/inbox-0.61.0.json, a Road run's first two weeks recorded on the 0.61.0 page)
  // draws its old memo on the booker's memo paper with its old words. A phone message a report keeps is drawn as the
  // switchboard's slip: its four boxes and the girl's hand at 22px or more.
  {
    const { ctx, page, errors } = await fresh(browser);
    await newRun(page, 1);
    await page.waitForSelector('#desk-title', { timeout: 60000 });
    if (await page.$('#intro-close')) await page.$eval('#intro-close', (b) => b.click());
    await page.click('#tab-inbox');
    const empty = await page.evaluate(() => ({ pile: !!document.querySelector('#inbox-pile'), text: document.querySelector('#view-inbox').textContent }));
    await toWeek(page);
    const fixture = fs.readFileSync(path.join(__dirname, '..', 'test', 'fixtures', 'inbox-0.61.0.json'), 'utf8');
    await page.evaluate((t) => localStorage.setItem('payoff-road-to-december', t), fixture);
    await page.reload();
    await continueRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 120000 });
    if (await page.$('#intro-close')) await page.$eval('#intro-close', (b) => b.click());
    await page.click('#tab-inbox');
    const old = await page.evaluate(() => ({ rows: document.querySelectorAll('#inbox-rows button.mail-row').length, arts: [...document.querySelectorAll('#inbox-desk > *')].map((a) => `${a.tagName}.${[...a.classList].join('.')}`),
      memo: document.querySelector('#inbox-desk article.paper-memo')?.textContent ?? '' }));
    // a phone message on the last report, as a report on this version keeps it
    await page.evaluate(() => {
      const s = JSON.parse(localStorage.getItem('payoff-road-to-december'));
      const paper = { kind: 'slip', date: 'October 15, 1952', subject: 'Called about the Baron', from: 'Gene Vronsky, the High Desert office', for: 'The Boss', time: '2:15 P.M.', caller: 'Gene Vronsky', of: 'the High Desert office', phone: 'Garfield 3-1180', boxes: ['telephoned', 'please_call'], message: 'Heard about the trouble. Says the Baron is a reliable hand.', takenBy: 'Dot' };
      s.reports.at(-1).items.push({ id: 'slip-check', channel: 'phone_call', subjects: [], paper, masthead: 'While you were out · October 15, 1952', headline: 'Gene Vronsky, the High Desert office, called', body: paper.message });
      localStorage.setItem('payoff-road-to-december', JSON.stringify(s));
    });
    await page.reload();
    await continueRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 120000 });
    if (await page.$('#intro-close')) await page.$eval('#intro-close', (b) => b.click());
    await page.click('#tab-inbox');
    await page.click('#inbox-row-slip-check');
    const slip = await page.evaluate(() => {
      const p = document.querySelector('#inbox-slip-check');
      const hand = p?.querySelector('.slip-msg');
      return p ? { open: !p.hidden, kind: p.classList.contains('paper-slip') && p.classList.contains('phone_call'), boxes: [...p.querySelectorAll('.boxes > li')].map((b) => `${b.querySelector('.slip-box')?.textContent ?? ''}${b.classList.contains('x') ? '+' : ''}`),
        hand: hand?.textContent ?? '', size: parseFloat(hand ? window.getComputedStyle(hand).fontSize : '0'), font: hand ? window.getComputedStyle(hand).fontFamily : '', focused: document.activeElement?.id ?? '' } : null;
    });
    await ctx.close();
    check(!empty.pile && /Nothing on your desk yet/.test(empty.text)
      && old.rows === 1 && old.arts.length === 1 && /^ARTICLE\.paper\.paper-memo\.item\.office_memo$/.test(old.arts[0]) && /Baron Ernst von Kranzler's deal runs out in week 45/.test(old.memo) && /Tex Marsh/.test(old.memo)
      && slip && slip.open && slip.kind && slip.boxes.join() === 'Telephoned+,Please call+,Called to see you,Will call again' && /reliable hand/.test(slip.hand) && slip.size >= 22 && /Reenie Beanie/.test(slip.font)
      && errors.length === 0,
      `the Inbox's edges: empty before any week; a 0.61.0 save's memo on memo paper with its old words; a phone message on the switchboard's slip (${JSON.stringify({ empty: { ...empty, text: empty.text.slice(0, 120) }, old: { ...old, memo: old.memo.slice(0, 160) }, slip, errors })})`);
  }
  // 154. The wire (D205): a man who has decided to jump to a named office goes at the next week's start, and that
  // office's promoter wires the news: a telegram from him, in capitals with STOP, naming the man. The genuine 0.61.0
  // save of check 153 (a Road run's first two weeks) with one of its men set to leave for the first outside office, as
  // the engine sets him when he takes its money, played one week on this page; the save's old memo stays a memo.
  {
    const { ctx, page, errors } = await fresh(browser);
    await newRun(page, 1);
    await page.waitForSelector('#desk-title', { timeout: 60000 });
    const s = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'test', 'fixtures', 'inbox-0.61.0.json'), 'utf8'));
    const w = s.world, office = w.contacts[0];
    const man = w.promotion.roster.find((id) => w.promotion.title?.holder !== id && w.wrestlers[id].status === 'active');
    Object.assign(w.wrestlers[man], { pendingDeparture: true, leaving: 'jumped', jumpedTo: office.id });
    const billed = w.wrestlers[man].ringName ?? w.characters[man].name;
    await page.evaluate((t) => localStorage.setItem('payoff-road-to-december', t), JSON.stringify(s));
    await page.reload();
    await continueRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 120000 });
    if (await page.$('#intro-close')) await page.$eval('#intro-close', (b) => b.click());
    await toWeek(page);
    await playOfficeWeek(page);
    await page.click('#tab-inbox');
    const got = await page.evaluate(() => {
      const wire = document.querySelector('#inbox-desk article.paper-wire');
      return {
        wire: wire ? { label: wire.getAttribute('aria-label'), channel: wire.classList.contains('telegram'), strips: [...wire.querySelectorAll('.strip')].map((x) => x.textContent), meta: wire.querySelector('.wire-meta')?.textContent ?? '' } : null,
        memos: [...document.querySelectorAll('#inbox-desk article.paper-memo')].map((m) => m.textContent),
        jumpMemo: [...document.querySelectorAll('#inbox-desk article.paper-memo')].some((m) => /has gone to/.test(m.textContent)),
      };
    });
    await ctx.close();
    const strips = got.wire?.strips ?? [];
    check(got.wire && got.wire.label === `Telegram from ${office.name}` && got.wire.channel
      && strips.some((x) => x.includes(billed.toUpperCase())) && strips.filter((x) => / STOP$/.test(x)).length >= 2 && strips.every((x) => x === x.toUpperCase())
      && strips.includes(`=${`${office.name} ${office.office.replace(/^the /, '')}`.toUpperCase()}=`) && /1952/.test(got.wire.meta)
      && !got.jumpMemo && got.memos.some((m) => /Baron Ernst von Kranzler's deal runs out in week 45/.test(m)) && errors.length === 0,
      `the wire: a jump to a named office comes as that promoter's telegram, in capitals with STOP; the old save's memo stays a memo (${JSON.stringify({ man, billed, office, got: { ...got, memos: got.memos.map((m) => m.slice(0, 100)) }, errors })})`);
  }
  // 155. Stipulations and draws on a loop card (D207): a new game on Normal, the loop's main event. The Stipulation step
  // sits folded after the winner: none and two out of three falls open, the other three closed as big shows only. At a
  // phone's width it stays folded and nothing runs off the side. A time-limit draw offers only the loop's limits, 20 and
  // 30 minutes, and a 30-minute draw reads as one, with no winner, in the bout's line and on the card once locked.
  {
    const { ctx, page, errors } = await fresh(browser);
    await newRun(page, 1);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    if (await page.$('#intro-close')) await page.$eval('#intro-close', (b) => b.click());
    await page.click('#confirm-owner');
    await buildLoop(page);
    await page.click('#matchups tbody tr button[id^="match-"]');
    await page.click('#step-winner .step-opt');
    await callFeud(page);
    const stips = await page.$$eval('#step-stip .step-opt', (os) => os.map((o) => `${o.id}${o.disabled ? '-' : '+'}${/big shows only/.test(o.textContent) ? ' big shows only' : ''}`));
    const folded = await page.$eval('#step-stip', (d) => !d.open);
    await page.setViewportSize({ width: 390, height: 844 });
    const phone = await page.evaluate(() => ({ fits: document.documentElement.scrollWidth <= window.innerWidth, folded: !document.querySelector('#step-stip').open,
      summary: document.querySelector('#step-stip > summary')?.textContent ?? '', inside: document.querySelector('#step-stip').getBoundingClientRect().right <= window.innerWidth }));
    await page.setViewportSize({ width: 1100, height: 900 });
    if (await page.$('#change-finish')) await page.click('#change-finish');
    const drawRow = await page.textContent('#finish-draw');
    await page.click('#finish-draw');
    // A draw is worked at a paced match's stamina (D207): its time limits are not forecast as a tired single fall.
    const draw = await page.evaluate(() => ({ lengths: [...document.querySelectorAll('#step-minutes .step-opt')].map((o) => o.id).join(), tired: [...document.querySelectorAll('#step-minutes .step-opt')].some((o) => /tired/.test(o.textContent)) }));
    await page.click('#minutes-30');
    const summary = await page.textContent('#bout-summary').catch(() => '');
    await page.click('#lock-bout');
    const card = await page.evaluate(() => document.querySelector('#loop-card')?.textContent ?? '');
    await ctx.close();
    check(stips.join() === 'stip-none+,stip-falls+,stip-nodq- big shows only,stip-cage- big shows only,stip-llt- big shows only' && folded
      && phone.fits && phone.folded && phone.inside && /Stipulation/.test(phone.summary)
      && /Time-limit draw/.test(drawRow) && draw.lengths === 'minutes-20,minutes-30' && !draw.tired
      && /^a 30-minute draw · the feud continues/.test(summary.trim()) && !/wins/.test(summary) && /a 30-minute draw/.test(card) && errors.length === 0,
      `a loop card's Stipulation step: falls open, the rest big shows only; folded at a phone's width; a draw at the loop's limits, booked at 30 minutes (${JSON.stringify({ stips, folded, phone, drawRow: drawRow.replace(/\s+/g, ' ').slice(0, 80), draw, summary: summary.replace(/\s+/g, ' ').slice(0, 120), errors })})`);
  }
  // 156. Two out of three falls on a big show (D207): a new game's first Saturday, its main event a feud the owner ends.
  // All four stipulations are open on a blowoff; in the cage the DQ closes with its reason. Booked as falls, won clean
  // in straight falls, the night runs and the words follow it: the builder's line, the week's receipt, the results and
  // the Courier's clipping each say "straight falls".
  {
    const { ctx, page, errors } = await fresh(browser);
    await newRun(page, 1);
    await toFirstBig(page);
    const pair = await feudMain(page);
    await callFeud(page, true);
    if (!(await page.$('#step-stip[open]'))) await page.click('#step-stip > summary');
    const stips = await page.$$eval('#step-stip .step-opt', (os) => os.map((o) => `${o.id}${o.disabled ? '-' : '+'}`).join());
    await page.click('#stip-cage');
    if (await page.$('#change-finish')) await page.click('#change-finish');
    const cage = await page.$eval('#finish-dq', (b) => ({ off: b.disabled, why: b.querySelector('.ft-off')?.textContent ?? '' }));
    await page.click('#stip-falls');
    if (await page.$('#change-finish')) await page.click('#change-finish');
    await page.click('#finish-clean');
    await page.click('#falls-2-0');
    // Under falls no length under 20 is offered or called ideal (the 0.64.0 review).
    const lens = await page.$$eval('#step-minutes .step-opt', (os) => os.map((o) => [Number(o.id.replace('minutes-', '')), /ideal/.test(o.textContent)]));
    const minutes = await lengthAtLeast(page, 20);
    const summary = ((await page.textContent('#bout-summary').catch(() => '')) ?? '').replace(/\s+/g, ' ');
    await page.click('#lock-bout');
    await page.click('#complete-card');
    await page.waitForSelector('#big-card:not(.builder)', { timeout: 60000 });
    const booked = (await saved(page)).draft?.value?.big?.matches?.at(-1) ?? null;
    // Approve the cards (not Run week) so the week stops on its receipt.
    await page.click('#approve-cards');
    const receipt = await untilResults(page);
    const results = await page.evaluate(() => document.querySelector('#results-continue')?.closest('main, .stack, section')?.textContent?.replace(/\s+/g, ' ') ?? document.body.textContent.replace(/\s+/g, ' '));
    await page.click('#results-bill');
    await page.waitForSelector('#file-dialog.show-file[open]');
    const clip = await page.evaluate(() => document.querySelector('#sf-clip')?.textContent?.replace(/\s+/g, ' ') ?? '');
    await ctx.close();
    check(pair && stips === 'stip-none+,stip-falls+,stip-nodq+,stip-cage+,stip-llt+' && cage.off && /no disqualification in a cage/.test(cage.why) && minutes >= 20
      && lens.length > 0 && lens.every(([m]) => m >= 20) && lens.some(([m, i]) => i && m >= 20)
      && /straight falls/.test(summary) && /straight falls/.test(receipt) && /straight falls/.test(results) && /straight falls/.test(clip) && errors.length === 0,
      `a falls main event on a big show: four stipulations on a blowoff, the cage closes the DQ, lengths from 20 up, and a 2–0 reads "straight falls" from the builder to the receipt, the results and the Courier (${JSON.stringify({ pair, stips, cage, lens, minutes, summary: summary.slice(0, 120), booked: booked && { stip: booked.stip, falls: booked.falls, finish: booked.finish }, receipt: receipt.slice(0, 300), results: results.match(/.{0,80}falls.{0,40}/)?.[0] ?? results.slice(0, 160), clip: clip.slice(0, 200), errors })})`);
  }
  // 157. Loser leaves town (D207): a new game's first Saturday, its main event a feud the owner ends with the loser
  // leaving town. The results say he leaves and when he's back; the Roster shows him away until then. Set to come back
  // at the next week's start, one week on he is back in town.
  {
    const { ctx, page, errors } = await fresh(browser);
    await newRun(page, 1);
    await toFirstBig(page);
    const pair = await feudMain(page);
    await callFeud(page, true);
    if (!(await page.$('#step-stip[open]'))) await page.click('#step-stip > summary');
    await page.click('#stip-llt');
    if (await page.$('#change-finish')) await page.click('#change-finish');
    await page.click('#finish-clean');
    await lengthAtLeast(page, 1);
    await page.click('#lock-bout');
    await page.click('#complete-card');
    await page.waitForSelector('#big-card:not(.builder)', { timeout: 60000 });
    // The running order names the stipulation on its row (final review).
    const row = await page.$$eval('#big-card .stip-badge', (xs) => xs.map((x) => x.textContent.trim()));
    await untilResults(page);
    const town = await page.evaluate(() => document.querySelector('#town-lines')?.textContent?.replace(/\s+/g, ' ') ?? '');
    const s = await saved(page);
    const away = Object.entries(s.world.wrestlers).filter(([, x]) => x.status === 'away').map(([id]) => id);
    await page.click('#results-continue');
    await page.waitForSelector('#confirm-owner', { timeout: 120000 });
    const roster = await viewText(page, 'roster');
    await toWeek(page);
    const s2 = await saved(page);
    for (const id of away) s2.world.wrestlers[id].awayWeeksLeft = 0;
    await page.evaluate((t) => localStorage.setItem('payoff-road-to-december', t), JSON.stringify(s2));
    await page.reload();
    await continueRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 120000 });
    if (await page.$('#intro-close')) await page.$eval('#intro-close', (b) => b.click());
    await page.click('#confirm-owner');
    await untilResults(page);
    const back = await page.evaluate(() => document.querySelector('#town-lines')?.textContent?.replace(/\s+/g, ' ') ?? '');
    const s3 = await saved(page);
    await ctx.close();
    check(pair && row.filter((x) => /Loser leaves town/.test(x)).length === 1 && away.length === 1 && /leaves town after the loss to .+, back week \d+\./.test(town) && /away, back week \d+/.test(roster)
      && /is back in town\./.test(back) && s3.world.wrestlers[away[0]].status !== 'away' && errors.length === 0,
      `loser leaves town: the loser's away line and the Roster's "away, back week N", then back in town (${JSON.stringify({ pair, row, away, town: town.slice(0, 200), roster: roster.match(/away[^.·]{0,30}/)?.[0] ?? null, back: back.slice(0, 200), errors })})`);
  }
  // 158. A save from before the rules (D207): the genuine 0.61.0 save of check 153, a Road run without the finishes
  // rules. Its loop main event's builder has no Stipulation step and no draw among the finishes.
  {
    const { ctx, page, errors } = await fresh(browser);
    await newRun(page, 1);
    await page.waitForSelector('#desk-title', { timeout: 60000 });
    const fixture = fs.readFileSync(path.join(__dirname, '..', 'test', 'fixtures', 'inbox-0.61.0.json'), 'utf8');
    await page.evaluate((t) => localStorage.setItem('payoff-road-to-december', t), fixture);
    await page.reload();
    await continueRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 120000 });
    if (await page.$('#intro-close')) await page.$eval('#intro-close', (b) => b.click());
    await page.click('#confirm-owner');
    await page.waitForSelector('#card-tab-loop, #build-loop, #book-main', { timeout: 60000 });
    if (await page.$('#card-tab-loop')) await page.click('#card-tab-loop');
    await buildLoop(page);
    await page.click('#matchups tbody tr button[id^="match-"]');
    await page.click('#step-winner .step-opt');
    if (await page.$('#change-finish')) await page.click('#change-finish');
    const got = await page.evaluate(() => ({ stip: !!document.querySelector('#step-stip'), draw: !!document.querySelector('#finish-draw'), finishes: [...document.querySelectorAll('#step-finish .step-opt')].map((b) => b.id).join() }));
    await ctx.close();
    check(!got.stip && !got.draw && got.finishes === 'finish-clean,finish-dirty,finish-dq' && errors.length === 0,
      `a 0.61.0 save keeps the old builder: no Stipulation step, no draw (${JSON.stringify({ got, errors })})`);
  }
  // 159. Underpaid settles from the mark (2026-12-11): at the Office the Underpaid list names the stale star with a Raise;
  // raised there and undone from the mark's fold, all three controls agree and the bar has no raise; raised again from
  // the fold and the Office confirmed, a mark seen during the cards step offers no button: his says he's being raised,
  // any other says how it can be settled.
  {
    const { ctx, page, errors } = await fresh(browser);
    await page.goto(PAGE);
    await newRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    if (await page.$('#intro-close')) await page.click('#intro-close');
    const listed = await page.$$eval('#underpaid-list [id^="raise-office-"]', (bs) => bs.map((b) => b.id.replace(/^raise-office-/, '')));
    const who = listed[0];
    if (who) await page.click(`#raise-office-${who}`);
    await page.click('#tab-roster');
    await page.click('#talent-tab-roster');
    if (who && !(await page.$(`#short-${who}[open]`))) await page.click(`#short-${who} summary`);
    const raised = who ? await page.$eval(`#short-${who}`, (d) => d.textContent) : '';
    if (who) await page.click(`#raise-undo-${who}`);
    const states = who ? await page.$$eval(`#raise-${who}, #raise-fold-${who}`, (bs) => bs.map((b) => b.getAttribute('aria-pressed'))) : [];
    await toWeek(page);
    const officeState = who ? await page.getAttribute(`#raise-office-${who}`, 'aria-pressed') : null;
    const bar = await page.textContent('#owner-commit-line');
    await page.click('#tab-roster');
    await page.click('#talent-tab-roster');
    if (who && !(await page.$(`#short-${who}[open]`))) await page.click(`#short-${who} summary`);
    if (who) await page.click(`#raise-fold-${who}`);
    await toWeek(page);
    await page.click('#confirm-owner');
    await page.waitForSelector('#desk-title', { timeout: 60000 });
    await page.click('#tab-roster');
    await page.click('#talent-tab-roster');
    const marks = await page.$$eval('#view-roster details.short-mark', (ds) => ds.map((d) => { d.open = true; return { id: d.id.replace(/^short-/, ''), button: !!d.querySelector('[id^="raise-fold-"]'), text: d.textContent }; }));
    check(!!who && /Raising/.test(raised) && states.length === 2 && states.every((s) => s === 'false') && officeState === 'false' && !/raise/i.test(bar)
      && marks.every((m) => !m.button && (m.id === who ? /Raising him this week: the new deal starts when the week runs/ : /at the start of next week|settle it at the renewal/).test(m.text)),
      `Underpaid settles from the mark (listed ${JSON.stringify(listed)}; raised "${raised.slice(0, 80)}"; after undo ${JSON.stringify(states)} / office ${officeState}; bar "${bar}"; cards-step marks ${JSON.stringify(marks).slice(0, 300)})`);
    check(errors.length === 0, `no page errors (${errors.join(' | ')})`);
    await ctx.close();
  }
  // 160. Feuds: declared or grown, one table (D209). Territory 24 on a new game: the Feuds tab is the table, with Start a
  // feud above it and none of the old panels. A pair started from the table, with a storyline and an ending, is declared
  // this week; Book this feud puts it on the card with this week's winner and finish, locked; the week runs; its row
  // opens on the next weeks; Drop ends it when the next week runs, and it shows under Ended. A 0.63.0 save
  // (packages/web/test/fixtures/road-0.63.0.json, a Road run's first two weeks recorded on the 0.63.0 page) opens the
  // tab under the old rule with its rows. At a phone's width the tab doesn't scroll sideways.
  {
    const { ctx, page, errors } = await fresh(browser);
    const runTheWeek = async () => {
      for (let k = 0; k < 14; k++) {
        await page.waitForSelector('#refusal-card, #broadcast-air, #run-booker, #approve-run, #call-lock, #run-week, #results-continue, #plan-anyway', { timeout: 120000 });
        if (await page.$('#results-continue')) break;
        if (await page.$('#plan-anyway')) return 'plan check';
        if (await page.$('#refusal-card')) { await page.click('button[id^="refusal-"].suggested'); continue; }
        if (await page.$('#broadcast-air')) { await page.click('#broadcast-air'); continue; }
        if (await page.$('#run-week')) { await page.click('#run-week'); continue; }
        await runCards(page);
      }
      await page.click('#results-continue');
      await page.waitForSelector('#confirm-owner', { timeout: 120000 });
      await takeRenewals(page);
      if (await page.$('#intro-close')) await page.click('#intro-close');
      await toWeek(page);
      await page.waitForSelector('#confirm-owner', { timeout: 120000 });
      return 'ran';
    };
    await newRun(page, 24);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    if (await page.$('#intro-close')) await page.$eval('#intro-close', (b) => b.click());
    await page.click('#confirm-owner');
    await lineup(page);
    await page.waitForSelector('#approve-cards');
    await page.click('#tab-feuds');
    const tab = await page.evaluate(() => ({ old: ['#planner-quick', '#book-feud', '#plan-strip', '#running-feuds', '.heat-strip'].filter((s) => document.querySelector(s)), table: !!document.querySelector('#feuds-board-body'), start: !!document.querySelector('#feud-start') }));
    await page.click('#feud-start');
    await page.waitForSelector('#feud-start-table');
    const pick = await page.$eval('#feud-start-table button[id^="feud-start-pick-"]', (x) => x.id);
    const [a, b] = pick.replace('feud-start-pick-', '').split('-');
    await page.click('#' + pick);
    const form = await page.evaluate(() => ({ routes: document.querySelectorAll('#feud-start-form .route-buttons button').length, end: !!document.querySelector('#feud-start-form select[id^="feud-end-"]'), focus: document.activeElement?.id ?? '' }));
    await page.click('#feud-start-go');
    await page.waitForSelector(`#feud-toggle-${a}-${b}`);
    const declared = (await page.$eval(`#feud-toggle-${a}-${b}`, (t) => t.closest('tr').textContent)).replace(/\s+/g, ' ');
    const openedOnStart = !!(await page.$(`#feud-fold-${a}-${b}`));
    if (!openedOnStart) await page.click(`#feud-toggle-${a}-${b}`);
    const pendingFold = await page.textContent(`#feud-fold-${a}-${b}`);
    await page.click(`#feud-book-${a}-${b}`);
    if (await page.$('#feud-ask')) {
      const r = await page.$$eval('#feud-ask-list button[id^="feud-replace-"]', (bs) => bs.map((x) => x.id));
      await page.click('#' + r.at(-1));
      if (await page.$('#feud-replace-confirm')) await page.click('#feud-replace-confirm');
    }
    await page.waitForSelector('#bout-title');
    const booked = await page.evaluate(() => ({ focus: document.activeElement?.id ?? '', order: document.body.textContent.replace(/\s+/g, ' ').match(/\S+(?: \S+)? locked · \d+ of \d+/)?.[0] ?? '',
      winner: [...document.querySelectorAll('#step-winner [aria-pressed="true"]')].map((x) => x.id), flag: !!document.querySelector('#bout-off-script') }));
    await page.click('#complete-card');
    const week1 = await runTheWeek();
    await page.click('#confirm-owner');
    await lineup(page);
    await page.waitForSelector('#approve-cards');
    await page.click('#tab-feuds');
    if (!(await page.$(`#feud-fold-${a}-${b}`))) await page.click(`#feud-toggle-${a}-${b}`);
    const running = { row: (await page.$eval(`#feud-toggle-${a}-${b}`, (t) => t.closest('tr').textContent)).replace(/\s+/g, ' '), lines: await page.textContent(`#feud-lines-${a}-${b}`).catch(() => '') };
    await page.click(`#feud-drop-${a}-${b}`);
    const dropped = await page.textContent(`#feud-fold-${a}-${b}`);
    await toWeek(page);
    const week2 = await runTheWeek();
    await page.click('#tab-feuds');
    const runningAfter = !!(await page.$(`#feud-toggle-${a}-${b}`));
    await page.click('#feuds-board-chip-ended');
    const ended = await page.$eval('#feuds-board-body', (t) => t.textContent.replace(/\s+/g, ' '));
    // 390px: the tab fits
    await page.click('#feuds-board-chip-ended');
    await page.setViewportSize({ width: 390, height: 844 });
    const phone = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth }));
    await page.setViewportSize({ width: 1280, height: 900 });
    // the 0.63.0 save, under the old rule
    const fixture = fs.readFileSync(path.join(__dirname, '..', 'test', 'fixtures', 'road-0.63.0.json'), 'utf8');
    await page.evaluate((t) => localStorage.setItem('payoff-road-to-december', t), fixture);
    await page.reload();
    await continueRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 120000 });
    if (await page.$('#intro-close')) await page.$eval('#intro-close', (x) => x.click());
    await page.click('#tab-feuds');
    const old = await page.evaluate(() => ({ rows: document.querySelectorAll('#feuds-board-body tbody tr:not(.fold-row)').length, start: !!document.querySelector('#feud-start'), ended: !!document.querySelector('#feuds-board-chip-ended'), version: JSON.parse(localStorage.getItem('payoff-road-to-december')).engine }));
    await ctx.close();
    check(tab.table && tab.start && tab.old.length === 0 && form.routes === 3 && form.end
      && /Starts this week/.test(declared) && /Declared this week/.test(pendingFold)
      && booked.focus === 'bout-title' && /locked · 1 of \d/.test(booked.order) && booked.winner.length === 1 && !booked.flag
      && week1 === 'ran' && /Wk \d+/.test(running.lines) && /Dropped this week/.test(dropped)
      && week2 === 'ran' && !runningAfter && /Ended/.test(ended) && /dropped/.test(ended)
      && phone.sw <= 390 && old.rows > 0 && old.start && !old.ended && errors.length === 0,
      `Feuds, declared or grown: one table; a feud started from it is declared, booked locked from its row, run, opened on its next weeks, dropped and Ended; a 0.63.0 save opens it on the old rule; 390px fits (${JSON.stringify({ tab, form, declared: declared.slice(0, 120), openedOnStart, pendingFold: pendingFold.slice(0, 120), booked, week1, running: { row: running.row.slice(0, 160), lines: running.lines }, dropped: dropped.slice(0, 80), week2, runningAfter, ended: ended.slice(0, 200), phone, old, errors })})`);
  }
  // 161. A storyline that can't start (the 0.64.0 playtest): territory 2 opens with nearly everyone feuding. A headliner
  // storyline laid from next week for a man still in another feud stops Play ahead the week it comes due, says why on
  // the Feuds row and the headliner panel, and one click ends the other feud, so the storyline's declaration goes through.
  {
    const { ctx, page, errors } = await fresh(browser);
    await newRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    if (await page.$('#intro-close')) await page.click('#intro-close');
    await page.click('#play-ahead summary');
    const opts = await page.$$eval('#play-target option', (os) => os.map((o) => [Number(o.value), o.textContent]));
    const end = (opts.find(([, t]) => /Classic/.test(t)) ?? opts.filter(([, t]) => /big show/.test(t)).at(-1))[0];
    const laid = await page.evaluate((E) => {
      const s = JSON.parse(localStorage.getItem('payoff-road-to-december'));
      const roster = s.world.promotion.roster.filter((x) => s.world.wrestlers[x]?.status === 'active');
      const feudOf = (x) => s.world.relationships.find((r) => r.program && (r.a === x || r.b === x));
      const a = roster.find((x) => feudOf(x)), r = feudOf(a), other = r.a === a ? r.b : r.a;
      const b = roster.find((y) => y !== a && y !== other && !feudOf(y)) ?? roster.find((y) => y !== a && y !== other);
      const start = s.world.week + 2, id = `${a}-${b}-${E}`, beats = {};
      for (let wk = start; wk <= E; wk++) beats[wk] = wk === E ? { winner: b, finish: 'clean' } : { winner: a, finish: 'dirty' };
      s.scripts = [{ id, who: [a, b], start, end: E, beats, headliner: true }];
      s.plans = [{ id: `script-${id}`, kind: 'end', who: [a, b], until: E, made: s.world.week + 1, headliner: true }];
      localStorage.setItem('payoff-road-to-december', JSON.stringify(s));
      return { a, b, other, start, twoBlocked: !!feudOf(b) };
    }, end);
    await page.reload();
    await continueRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    await page.click('#play-ahead summary');
    await page.selectOption('#play-target', String(end));
    await page.click('#play-go');
    await page.waitForSelector('#recap', { timeout: 120000 });
    const stop = (await page.textContent('#recap')).replace(/\s+/g, ' ');
    const weekAt = (await saved(page)).world.week + 1;
    await page.click('#tab-feuds');
    const rowSel = `#feud-toggle-${laid.a}-${laid.b}, #feud-toggle-${laid.b}-${laid.a}`;
    const row = (await page.$eval(rowSel, (t) => t.closest('tr').textContent)).replace(/\s+/g, ' ');
    const rowBtn = !!(await page.$(`#feud-clear-row-${laid.a}-${laid.b}`));
    await toWeek(page);
    const panel = (await page.textContent('#headliner').catch(() => '')).replace(/\s+/g, ' ');
    await page.click(`#feud-clear-headliner-${laid.a}-${laid.b}`);
    await page.waitForFunction(() => document.activeElement?.id === 'headliner', null, { timeout: 5000 }).catch(() => {});
    const focus = await page.evaluate(() => document.activeElement?.id ?? '');
    const s1 = await saved(page);
    const dropped = (s1.feudDesk?.drop ?? []).some((x) => [x.a, x.b].sort().join() === [laid.a, laid.other].sort().join());
    const after = (await page.textContent('#headliner')).replace(/\s+/g, ' ');
    await page.click('#tab-feuds');
    const rowAfter = (await page.$eval(rowSel, (t) => t.closest('tr').textContent)).replace(/\s+/g, ' ');
    await toWeek(page);
    await takeRenewals(page);
    if (await page.$('#confirm-owner')) await page.click('#confirm-owner');
    await runCards(page); // the week opens on the call (BACKLOG 78): Stan's call, then his cards
    await page.waitForSelector('#week-headline, #plan-ask', { timeout: 60000 });
    if (await page.$('#plan-ask')) { await page.click('#plan-anyway'); await page.waitForSelector('#week-headline', { timeout: 60000 }); }
    const s2 = await saved(page);
    const rel = (x, y) => s2.world.relationships.find((r) => [r.a, r.b].sort().join() === [x, y].sort().join());
    const started = !!rel(laid.a, laid.b)?.program, otherOver = !rel(laid.a, laid.other)?.program;
    await ctx.close();
    check(weekAt === laid.start && /Paused before/.test(stop) && /can't start\. .+ is still feuding with /.test(stop)
      && /Can't start yet/.test(row) && /is still feuding with/.test(row) && rowBtn
      && /Can't start: .+ is still feuding with/.test(panel) && /End it, or choose another headliner/.test(panel)
      && focus === 'headliner' && dropped && !/Can't start/.test(after) && /Starts this week/.test(rowAfter)
      && started && otherOver && errors.length === 0,
      `a storyline that can't start stops Play ahead the week it's due, says why on its row and the headliner panel, and one click ends the other feud so it starts (${JSON.stringify({ laid, weekAt, stop: stop.slice(0, 160), row: row.slice(0, 160), rowBtn, panel: panel.slice(0, 240), focus, dropped, after: after.slice(0, 160), rowAfter: rowAfter.slice(0, 120), started, otherOver, errors })})`);
  }
  // 162. Stan says why he keeps his own call (the 0.64.0 playtest): on Easy the opening card's main event is a running
  // feud between two faces with a DQ in a town that won't stand for one. The same-side warning and his crowd note each
  // end with his reason, so the advice doesn't read as a contradiction.
  {
    const { ctx, page, errors } = await fresh(browser);
    await page.click('#new-game');
    await page.click('label[for="difficulty-easy"]');
    await page.click('#start-scenario');
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    if (await page.$('#intro-close')) await page.click('#intro-close');
    await page.click('#confirm-owner');
    await page.waitForSelector('#call-lock', { timeout: 60000 }); // the call carries his warning and note (BACKLOG 78)
    const got = await page.evaluate(() => ({
      warns: [...document.querySelectorAll('.booking-warn')].map((x) => x.textContent.trim()),
      say: document.querySelector('#booker-crowds')?.textContent ?? '',
    }));
    await ctx.close();
    const sameSide = got.warns.filter((w) => /^Two faces in the main event/.test(w));
    check(sameSide.length === 1 && / books it anyway: it's a running feud, and he keeps feuds on the card\.$/.test(sameSide[0])
      && /won't stand for a DQ\. I'm keeping it anyway: .+ wins, but not cleanly: .+"$/.test(got.say) && errors.length === 0,
      `Stan's warning and crowd note give his reason for keeping his own call (${JSON.stringify({ ...got, errors })})`);
  }
  // 163. Controls (the UI polish pass, spec §1): dragging across the running order selects no text; a button, a tab and
  // the price stepper can't be selected, a report paragraph can; the same 2px focus ring on a commit, a secondary, a
  // quiet button and a disclosure.
  {
    const { ctx, page, errors } = await fresh(browser);
    await page.click('#new-game');
    await page.click('#start-scenario');
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    if (await page.$('#intro-close')) await page.click('#intro-close');
    const sel = await page.evaluate(() => ({
      button: window.getComputedStyle(document.querySelector('#confirm-owner')).userSelect,
      tab: window.getComputedStyle(document.querySelector('#tab-books, button.tab')).userSelect,
      summary: window.getComputedStyle(document.querySelector('summary')).userSelect,
      note: window.getComputedStyle(document.querySelector('p.note')).userSelect,
    }));
    await page.click('#confirm-owner');
    await buildLoop(page);
    const a = await page.locator('#slot-0').boundingBox(), b = await page.locator('#slot-2').boundingBox();
    await page.mouse.move(a.x + 4, a.y + a.height / 2);
    await page.mouse.down();
    await page.mouse.move(b.x + b.width - 4, b.y + b.height / 2, { steps: 8 });
    await page.mouse.up();
    const dragged = await page.evaluate(() => window.getSelection().toString());
    // One ring on every kind: Tab through the builder and note the ring on the first of each. The frame's navy band (hub
    // T4) rings its own controls in gold for contrast, so the count is the page's.
    const rings = {};
    await page.evaluate(() => { document.activeElement?.blur?.(); window.scrollTo(0, 0); });
    for (let k = 0; k < 400 && Object.keys(rings).length < 4; k++) {
      await page.keyboard.press('Tab');
      const r = await page.evaluate(() => {
        const e = document.activeElement; if (!e || e.closest('header.topbar, .week-dock')) return null;
        const kind = e.tagName === 'SUMMARY' ? 'disclosure' : e.tagName !== 'BUTTON' ? null : e.classList.contains('primary') ? 'commit'
          : e.classList.contains('ghost') || e.classList.contains('tab') ? 'quiet' : !e.className || e.classList.contains('secondary') ? 'secondary' : null;
        const s = window.getComputedStyle(e);
        return kind ? { kind, ring: `${s.outlineStyle} ${s.outlineWidth} ${s.outlineColor}` } : null;
      });
      if (r && !rings[r.kind]) rings[r.kind] = r.ring;
    }
    // The bar's commit sits after the matchups table: reach it from the keyboard by focusing it after a Tab.
    if (!rings.commit && await page.$('#action-bar button.primary:not([hidden])')) {
      await page.focus('#action-bar button.primary:not([hidden])');
      rings.commit = await page.evaluate(() => { const s = window.getComputedStyle(document.activeElement); return `${s.outlineStyle} ${s.outlineWidth} ${s.outlineColor}`; });
    }
    await ctx.close();
    const ringSet = new Set(Object.values(rings));
    check(sel.button === 'none' && sel.tab === 'none' && sel.summary === 'none' && sel.note !== 'none' && dragged === ''
      && Object.keys(rings).length === 4 && ringSet.size === 1 && /^solid 2px /.test([...ringSet][0]) && errors.length === 0,
      `controls select no text and wear one focus ring (${JSON.stringify({ sel, dragged, rings, errors })})`);
  }
  // 164. The price stepper (the UI polish pass, spec §3): on Normal, a week in, the price is a spinbutton: ArrowUp steps to
  // the next price and the row compares it with the forecast at the price in force; at the floor ArrowDown and the minus
  // step stop. On a phone the steps are 44px and a tap moves the price. On Hard only the change shows.
  {
    const seen = {};
    for (const [lvl, touch] of [['standard', false], ['standard', true], ['hard', false]]) {
      const { ctx, page, errors } = await fresh(browser, undefined, { touch });
      await page.click('#new-game');
      await page.click(`label[for="difficulty-${lvl}"]`);
      await page.click('#start-scenario');
      await page.waitForSelector('#confirm-owner', { timeout: 60000 });
      if (await page.$('#intro-close')) await page.click('#intro-close');
      await playOfficeWeek(page);
      await page.waitForSelector('#price', { timeout: 60000 });
      const t = { start: await priceOf(page, '#price'), list: await priceListOf(page, '#price') };
      if (!touch) {
        await page.focus('#price');
        await page.keyboard.press('ArrowUp');
        t.up = await priceOf(page, '#price');
        t.focused = await page.evaluate(() => document.activeElement?.id);
        t.change = ((await page.textContent('#price-change').catch(() => '')) ?? '').trim();
        t.role = await page.$eval('#price', (e) => [e.getAttribute('role'), e.getAttribute('aria-valuetext')]);
        // Down to the floor by the arrow key: there the minus step disables and ArrowDown does nothing.
        for (let k = 0; k < 40 && !(await page.$eval('#price-down', (b) => b.disabled)); k++) await page.keyboard.press('ArrowDown');
        t.floor = await priceOf(page, '#price');
        await page.keyboard.press('ArrowDown');
        t.afterFloor = await priceOf(page, '#price');
        t.downDisabled = await page.$eval('#price-down', (b) => b.disabled);
      } else {
        t.boxes = await page.evaluate(() => ['#price-down', '#price-up'].map((s) => { const r = document.querySelector(s).getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; }));
        await page.tap('#price-down');
        t.tapped = await priceOf(page, '#price');
        t.width = await page.evaluate(() => document.documentElement.scrollWidth);
      }
      t.errors = errors;
      seen[`${lvl}${touch ? '-touch' : ''}`] = t;
      await ctx.close();
    }
    const n = seen.standard, ph = seen['standard-touch'], hd = seen.hard;
    const next = (t) => t.list[t.list.indexOf(t.start) + 1];
    check(n.up === next(n) && n.focused === 'price' && /^\$\d\.\d\d → \$\d\.\d\d · about ([\d,]+ (fewer|more) paid than|the same paid as) at \$\d\.\d\d$/.test(n.change)
      && n.role[0] === 'spinbutton' && /^\$\d\.\d\d$/.test(n.role[1]) && n.floor === n.afterFloor && n.downDisabled
      && ph.boxes.every(([w, hh]) => w >= 44 && hh >= 44) && Number(ph.tapped) < Number(ph.start) && ph.width <= 390
      && /^\$\d\.\d\d → \$\d\.\d\d$/.test(hd.change) && [n, ph, hd].every((t) => t.errors.length === 0),
      `the price stepper by keyboard and touch; Normal compares with the forecast at the price in force, Hard only the change (${JSON.stringify(seen)})`);
  }
  // 165. The house-fill strip (the UI polish pass, spec §4): on Normal, a week in, the Office's Forecast details carry a
  // strip per loop town with the forecast as a bracket and no fill; on Hard each town's last house as a fill and no
  // bracket. The Books' Circuit returns carry a strip per town with its figures beside it. Nothing scrolls sideways at 390px.
  {
    const seen = {};
    for (const lvl of ['standard', 'hard']) {
      const { ctx, page, errors } = await fresh(browser);
      await page.click('#new-game');
      await page.click(`label[for="difficulty-${lvl}"]`);
      await page.click('#start-scenario');
      await page.waitForSelector('#confirm-owner', { timeout: 60000 });
      if (await page.$('#intro-close')) await page.click('#intro-close');
      await playOfficeWeek(page);
      await page.waitForSelector('#price', { timeout: 60000 });
      await page.$eval('#price-assumptions', (d) => { d.open = true; });
      const t = { strips: await page.$$eval('#price-strips .strip-row', (rs) => rs.map((r) => { const s = r.querySelector('.fill-strip'); return { town: r.dataset.town, lo: s?.hasAttribute('data-lo') && s?.hasAttribute('data-hi'), fill: s?.hasAttribute('data-fill'), label: s?.querySelector('.fs-label')?.textContent ?? '' }; })) };
      t.head = ((await page.textContent('#price-strips .price-halls-head').catch(() => '')) ?? '').trim();
      await page.setViewportSize({ width: 390, height: 844 });
      t.width = [await page.evaluate(() => document.documentElement.scrollWidth)];
      if (lvl === 'standard') {
        await page.click('#tab-books');
        await page.waitForSelector('#books-visits', { timeout: 60000 });
        t.books = await page.$$eval('#books-visits tr.town-row', (rs) => rs.map((r) => r.querySelector('td.house .fill-strip .fs-label')?.textContent ?? ''));
        t.width.push(await page.evaluate(() => document.documentElement.scrollWidth));
      }
      t.errors = errors;
      seen[lvl] = t;
      await ctx.close();
    }
    const n = seen.standard, hd = seen.hard;
    check(n.strips.length >= 2 && n.strips.every((s) => s.lo && !s.fill && /^Forecast [\d,]+(–[\d,]+|\+)? of [\d,]+$/.test(s.label)) && /^Each town's house at \$\d\.\d\d$/.test(n.head)
      && hd.strips.length >= 2 && hd.strips.every((s) => s.fill && !s.lo && /^[\d,]+ of [\d,]+ · \d+% \(week \d+\)$/.test(s.label)) && hd.head === "Each town's last house"
      && n.books.length >= 2 && n.books.every((l) => /^[\d,]+ of [\d,]+ · \d+%/.test(l))
      && [n, hd].every((t) => t.width.every((w) => w <= 390) && t.errors.length === 0),
      `the house-fill strip by level: Normal a bracket per town, Hard the last house, the Books a strip per town (${JSON.stringify(seen)})`);
  }
  // 166. The minutes plot and the Star Power bar (the UI polish pass, spec §5): on Normal the builder's Time step has a
  // plot with a column per length and no centre dots, and clicking a column presses that length; Easy draws the centre
  // as a dot; Hard has neither picture. Before a winner the Clean finish's bar is the widest.
  {
    const seen = {};
    for (const lvl of ['standard', 'easy', 'hard']) {
      const { ctx, page, errors } = await fresh(browser);
      await page.click('#new-game');
      await page.click(`label[for="difficulty-${lvl}"]`);
      await page.click('#start-scenario');
      await page.waitForSelector('#confirm-owner', { timeout: 60000 });
      if (await page.$('#intro-close')) await page.click('#intro-close');
      await page.click('#confirm-owner');
      await buildLoop(page);
      await page.waitForSelector('#loop-card.builder #matchups', { timeout: 60000 });
      await page.click('#matchups tbody tr button[id^="match-"]');
      await page.waitForSelector('#step-minutes', { timeout: 60000 });
      const t = await page.evaluate(() => ({
        plot: !!document.querySelector('#step-minutes .min-plot'),
        cols: [...document.querySelectorAll('#step-minutes .min-plot g[data-min]')].map((g) => g.getAttribute('data-min')),
        buttons: [...document.querySelectorAll('#step-minutes .step-opt')].map((b) => b.id.replace('minutes-', '')),
        dots: document.querySelectorAll('#step-minutes .min-plot [data-dot]').length,
        bars: [...document.querySelectorAll('#step-finish .ft-row')].map((r) => [r.id.replace('finish-', ''), Number(r.querySelector('.sp-bar')?.getAttribute('data-w') ?? NaN)]),
        anyBar: document.querySelectorAll('.sp-bar').length,
        // A typed length stays typeable inside a no-select control row (the final review: iOS and user-select).
        typeIn: (() => { const i = document.querySelector('#step-minutes input'); return i ? window.getComputedStyle(i).userSelect : 'missing'; })(),
      }));
      if (t.cols.length) {
        const pick = t.cols[t.cols.length - 1];
        await page.click(`#step-minutes .min-plot g[data-min="${pick}"] .mp-hit`, { force: true });
        await page.waitForSelector(`#minutes-${pick}[aria-pressed="true"]`, { timeout: 10000 }).catch(() => {});
        t.pressed = await page.$eval(`#minutes-${pick}`, (b) => b.getAttribute('aria-pressed')).catch(() => null);
        t.picked = pick;
      }
      t.errors = errors;
      seen[lvl] = t;
      await ctx.close();
    }
    const n = seen.standard, e = seen.easy, hd = seen.hard;
    const clean = (t) => t.bars.find(([f]) => f === 'clean')?.[1];
    check(n.plot && n.cols.length > 0 && n.cols.join() === n.buttons.join() && n.dots === 0 && n.pressed === 'true'
      && e.plot && e.dots === e.cols.length && e.dots > 0 && e.pressed === 'true'
      && !hd.plot && hd.anyBar === 0
      && n.bars.length >= 3 && clean(n) === 1 && n.bars.every(([, w]) => w <= 1)
      && n.typeIn === 'text'
      && [n, e, hd].every((t) => t.errors.length === 0),
      `the minutes plot and the Star Power bar by level (${JSON.stringify(seen)})`);
  }
  // 167. Marks and Lock's focus (the UI polish pass, spec §7): locking a bout moves focus into the bout the builder opens
  // next, and the running order marks the locked row "Locked" (who wins is its detail). In week 42 the renewal due in week 45 (inside four weeks)
  // shows "W<n>" on the roster with its detail as the title, and an answer due (a renewal) puts a bell and a count on This week.
  {
    const { ctx, page, errors } = await fresh(browser);
    await page.click('#new-game');
    await page.click('#start-scenario');
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    if (await page.$('#intro-close')) await page.click('#intro-close');
    await page.click('#confirm-owner');
    await buildLoop(page);
    await page.waitForSelector('#loop-card.builder #matchups', { timeout: 60000 });
    await page.click('#matchups tbody tr button[id^="match-"]');
    await page.click('#suggest-bout');
    await callFeud(page);
    await page.click('#lock-bout');
    const t = await page.evaluate(() => ({
      focus: (() => { const a = document.activeElement; return !!a && a !== document.body && !!a.closest('#loop-card.builder') && !a.closest('.slot-row.locked'); })(),
      focusText: (document.activeElement?.textContent ?? '').trim().slice(0, 40),
      locked: [...document.querySelectorAll('.slot-row.locked .mark-locked')].map((m) => [m.querySelector('.mark-word')?.textContent ?? '', m.getAttribute('title') ?? '', m.getAttribute('tabindex')]),
    }));
    // Leave the rest of the card to the booker and finish the week.
    await page.click('#complete-card');
    await page.waitForSelector('#loop-card:not(.builder)', { timeout: 60000 });
    await finishWeek(page);
    // Week 42's Office: Road's authored renewal (week 45) is inside four weeks on the roster; in week 45 it asks first.
    await page.click('#tab-roster');
    await page.waitForSelector('#roster-board', { timeout: 60000 });
    t.contract = await page.$$eval('#roster-board .mark-contract', (ms) => (ms[0] ? [ms[0].querySelector('.mark-word')?.textContent ?? '', ms[0].getAttribute('title') ?? ''] : null));
    await page.click('#tab-home');
    await playTo(page, 45);
    await page.waitForSelector('#renewal', { timeout: 60000 });
    // Inside the tab button the mark is no Tab stop of its own: the button carries its detail (the final review).
    t.due = await page.$eval('#tab-home', (b) => { const m = b.querySelector('.mark-due'); const d = document.getElementById(b.getAttribute('aria-describedby') ?? ''); return m ? [m.querySelector('.mark-word')?.textContent ?? '', !!m.querySelector('svg'), m.getAttribute('title'), m.getAttribute('tabindex'), d?.textContent ?? null] : null; });
    t.errors = errors;
    check(t.focus && t.locked.length === 1 && t.locked[0][0] === 'Locked' && /^Locked in: .+ wins$/.test(t.locked[0][1]) && t.locked[0][2] === '0'
      && !!t.contract && /^W\d+$/.test(t.contract[0]) && t.contract[1] === `Deal runs out in week ${t.contract[0].slice(1)}`
      && !!t.due && /^\d+$/.test(t.due[0]) && t.due[1] && /to answer this week$/.test(t.due[2]) && t.due[3] === null && /to answer this week$/.test(t.due[4] ?? '') && errors.length === 0,
      `marks and Lock's focus: the locked row, a deal inside four weeks, an answer due on This week (${JSON.stringify(t)})`);
    await ctx.close();
  }
  // 168. An Easy Office on a phone (the UI polish pass's final review): the forecast's figures keep their labels but the
  // line wraps between them, so neither the opening week's sentence nor a week-in Easy forecast scrolls the page sideways.
  {
    const { ctx, page, errors } = await fresh(browser, undefined, { touch: true });
    await page.click('#new-game');
    await page.click('label[for="difficulty-easy"]');
    await page.click('#start-scenario');
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    if (await page.$('#intro-close')) await page.click('#intro-close');
    const wide = () => page.evaluate(() => ({ page: document.documentElement.scrollWidth, row: Math.round(document.querySelector('#price-row')?.getBoundingClientRect().right ?? 0), text: document.querySelector('#price-attendance')?.textContent ?? '', units: document.querySelectorAll('#price-attendance .unit').length }));
    const w0 = await wide();
    await playOfficeWeek(page);
    const w1 = await wide();
    check(w0.page <= 390 && w1.page <= 390 && w0.row <= 390 && w1.row <= 390 && / · /.test(w1.text) && w1.units >= 2 && errors.length === 0,
      `an Easy Office on a phone doesn't scroll sideways (${JSON.stringify({ w0, w1, errors })})`);
    await ctx.close();
  }
  // 169. Painted portraits (BACKLOG 76): a new Road to December game and the 0.63.0 save both show the painted faces.
  // Every roster face is painted while the page carries the pool; the Weasel's file shows his own portrait; Stan's
  // note opening Three Saturdays carries his face, beside the words; every image decodes; nothing scrolls sideways at 390 px.
  {
    const { ctx, page, errors } = await fresh(browser);
    const probe = async () => {
      await page.click('#tab-roster');
      const roster = await page.evaluate(() => {
        const svgs = [...document.querySelectorAll('#view-roster .pt svg')];
        const data = JSON.parse(document.querySelector('#portrait-data')?.textContent ?? '{}');
        return { faces: svgs.length, painted: svgs.filter((s) => s.hasAttribute('data-portrait')).length, pool: data.pool?.length ?? 0 };
      });
      await page.fill('#roster-board-search', '');
      await page.click('#roster-board button.name[data-wrestler="C0004"]');
      await page.waitForSelector('#file-dialog.talent-file[open]');
      const weasel = await page.$eval('#file-dialog .tf-photo svg', (s) => s.getAttribute('data-portrait')).catch(() => null);
      const decoded = await page.evaluate(async () => {
        const hrefs = [...new Set([...document.querySelectorAll('svg image')].map((i) => i.getAttribute('href')))];
        const ok = await Promise.all(hrefs.map((src) => { const im = new window.Image(); im.src = src; return im.decode().then(() => im.naturalWidth > 0, () => false); }));
        return { n: hrefs.length, bad: ok.filter((x) => !x).length };
      });
      await page.keyboard.press('Escape');
      await page.waitForFunction(() => !document.querySelector('#file-dialog[open]'));
      await page.setViewportSize({ width: 390, height: 844 });
      const sw = await page.evaluate(() => document.documentElement.scrollWidth);
      await page.setViewportSize({ width: 1100, height: 900 });
      await toWeek(page);
      return { roster, weasel, decoded, sw };
    };
    await newRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    if (await page.$('#intro-close')) await page.$eval('#intro-close', (x) => x.click());
    const fresh1 = await probe();
    const fixture = fs.readFileSync(path.join(__dirname, '..', 'test', 'fixtures', 'road-0.63.0.json'), 'utf8');
    await page.evaluate((t) => localStorage.setItem('payoff-road-to-december', t), fixture);
    await page.reload();
    await continueRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 120000 });
    if (await page.$('#intro-close')) await page.$eval('#intro-close', (x) => x.click());
    const old = await probe();
    await ctx.close();
    // Stan's own note opens Three Saturdays on the same territory (the Road's first week has none).
    const sat = await fresh(browser);
    await sat.page.click('#new-game');
    await sat.page.click('#scenario-three-saturdays');
    await sat.page.click('#start-scenario');
    await sat.page.waitForSelector('#confirm-owner', { timeout: 60000 });
    const stan = await sat.page.$eval('#intro-booker .advice-face svg', (x) => x.getAttribute('data-portrait')).catch(() => null);
    const stanBox = await sat.page.$eval('#intro-booker', (b) => { const f = b.querySelector('.advice-face').getBoundingClientRect(), q = b.querySelector('p').getBoundingClientRect(); return { faceW: Math.round(f.width), beside: q.left >= f.right }; }).catch(() => null);
    errors.push(...sat.errors);
    await sat.ctx.close();
    const good = (r) => r.roster.faces >= 10 && r.roster.pool > 0 && r.roster.painted === r.roster.faces && r.weasel === 'weasel' && r.decoded.n > 0 && r.decoded.bad === 0 && r.sw <= 390;
    check(stan === 'stan-colter' && stanBox?.faceW === 48 && stanBox.beside && good(fresh1) && good(old) && errors.length === 0,
      `painted portraits: Stan's note carries his face, every roster face is painted, the Weasel's file shows his own, every image decodes, 390 px fits, new game and 0.63.0 save alike (${JSON.stringify({ stan, stanBox, fresh1, old, errors })})`);
  }
  // 170. The promo editor (D211): a new game books promos as rows in the running order. On Normal and on Hard, on a
  // four-bout card, a promo-only speaker calls out a main-eventer before the main event, and a wrestler in the opener sells himself after
  // it. Its place flips to the bout above and back. Rebuilding the card without its bout leaves it "needs a place", with
  // Run held, until it's moved. The time bar says another promo costs a match. The week runs; both promos have result
  // lines, and the speaker's Talent file lists his promo. The card reads from the main event down (the night's end
  // first), so a promo before a bout sits below it and one after a bout above it. Hard shows no numbers in the promo
  // steps, only the booker's call and his reasons. A 0.63.0 save (the old rules) keeps "On the microphone" and no
  // "+ Promo here".
  {
    const run = async (level) => {
      const { ctx, page, errors } = await fresh(browser);
      await page.click('#new-game');
      await page.click(`label[for="difficulty-${level}"]`);
      await page.click('#start-scenario');
      await page.waitForSelector('#confirm-owner', { timeout: 60000 });
      if (await page.$('#intro-close')) await page.$eval('#intro-close', (x) => x.click());
      await page.click('#confirm-owner');
      await lineup(page);
      await page.waitForSelector('#loop-card .promo-add button');
      // A four-bout card leaves wrestlers free to speak without a bout.
      await buildLoop(page);
      await page.selectOption('#bout-count', '4');
      await page.click('#complete-card');
      await page.waitForSelector('#loop-card .promo-add button');
      const order = () => page.$$eval('#loop-card .lineup > .bout, #loop-card .lineup > .promo-row, #loop-card .lineup > .promo-add button', (els) => els.map((e) => (e.classList.contains('bout')
        ? { kind: 'bout', id: e.querySelector('select[id$="-winner"]').id.replace(/^loop-/, '').replace(/-winner$/, ''), main: e.classList.contains('main'), who: [...e.querySelectorAll('select[id$="-winner"] option')].map((o) => o.value) }
        : e.classList.contains('promo-row') ? { kind: 'promo', id: e.id.replace(/^loop-promo-/, ''), text: e.querySelector('.promo-words').textContent }
          : { kind: 'add', id: e.id })));
      const rowText = (id) => page.textContent(`#loop-promo-${id} .promo-words`);
      const openId = () => page.$eval('#loop-card .promo-row.open', (e) => e.id.replace(/^loop-promo-/, ''));
      const tone = async () => { const b = (await page.$('#promo-step-4 .step-opt:has(.booker-call)')) ?? (await page.$('#promo-tone-over')); await b.click(); };
      const out = { level };
      // 1. A promo-only speaker on a main-eventer, added just below the main event: before it.
      let o = await order();
      const mainAt = o.findIndex((x) => x.kind === 'bout' && x.main), main = o[mainAt];
      await page.click('#' + o.slice(mainAt + 1).find((x) => x.kind === 'add').id);
      await page.waitForSelector('#promo-editor');
      const onlies = await page.$$eval('#promo-step-1 .step-opt', (bs) => bs.filter((b) => /promo only/.test(b.querySelector('.so-detail').textContent)).map((b) => b.id));
      let p1speaker = null;
      for (const sp of onlies) {
        await page.click('#' + sp);
        const t = await page.$$eval('#promo-step-2 .step-opt', (bs, who) => bs.map((b) => b.id).find((id) => who.some((w) => id === `promo-target-${w}`)) ?? null, main.who);
        if (t) { await page.click('#' + t); p1speaker = sp.replace(/^promo-speaker-/, ''); break; }
      }
      await page.click('#promo-focus-match');
      await tone();
      out.steps = await page.evaluate(() => ({
        details: [...document.querySelectorAll('#promo-editor .so-detail')].map((e) => e.textContent).filter(Boolean),
        calls: document.querySelectorAll('#promo-editor .booker-call').length,
        why: document.getElementById('promo-why')?.textContent ?? null,
      }));
      const p1 = await openId();
      await page.click(`#loop-promo-${p1}-edit`);
      // 2. A wrestler in the opener sells himself, added just above the opener: after it.
      o = await order();
      const openerAt = o.map((x) => x.kind === 'bout').lastIndexOf(true), opener = o[openerAt];
      await page.click('#' + o.slice(0, openerAt).reverse().find((x) => x.kind === 'add').id);
      await page.waitForSelector('#promo-editor');
      const p2speaker = (await page.$$eval('#promo-step-1 .step-opt', (bs) => bs.find((b) => /in the opener/.test(b.querySelector('.so-detail').textContent))?.id)).replace(/^promo-speaker-/, '');
      await page.click(`#promo-speaker-${p2speaker}`);
      await page.click('#promo-target-none');
      await page.click('#promo-focus-self');
      await tone();
      const p2 = await openId();
      await page.click(`#loop-promo-${p2}-edit`);
      o = await order();
      const at = (id) => o.findIndex((x) => x.id === id);
      const rows = o.filter((x) => x.kind !== 'add');
      out.placed = { p1speaker, p2speaker, p1: await rowText(p1), p2: await rowText(p2),
        p1BelowMain: at(p1) > at(main.id) && rows[rows.findIndex((x) => x.id === main.id) + 1]?.id === p1,
        p2AboveOpener: at(p2) < at(opener.id) && rows[rows.findIndex((x) => x.id === opener.id) - 1]?.id === p2 };
      // 3. Flip p2's place to the bout above and back.
      await page.click(`#loop-promo-${p2}-flip`);
      const flipped = await rowText(p2);
      await page.click(`#loop-promo-${p2}-flip`);
      out.flip = { flipped, back: await rowText(p2) };
      // 4. The time bar: the main event's length set so another promo would go over.
      const [used, limit] = (await page.textContent('#loop-time')).match(/\d+/g).map(Number);
      const mm = `#loop-${main.id}-minutes`;
      await page.fill(mm, String(Number(await page.inputValue(mm)) + limit - used - 1));
      out.time = (await page.textContent('#loop-time')).trim();
      // 5. A new main event (p2's speaker against another) takes the opener's pairing off the card: p2 needs a place.
      await buildLoop(page);
      await page.click('#pick-wrestlers');
      await page.selectOption('#bout-a', p2speaker);
      const other = await page.$$eval('#bout-b option', (os, no) => os.find((x) => x.value && !x.disabled && !no.includes(x.value))?.value, opener.who);
      await page.selectOption('#bout-b', other);
      await page.click('#complete-card');
      await page.waitForSelector('#loop-card .bout');
      out.drop = { need: await page.textContent(`#loop-promo-${p2}-need`).catch(() => ''), status: await page.textContent('#card-status').catch(() => ''), held: await runHeld(page) };
      // Every promo that needs a place is moved down a row until it has one.
      for (let k = 0; k < 12; k++) {
        const need = await page.$('#loop-card .promo-row.unready');
        if (!need) break;
        const id = (await need.getAttribute('id')).replace(/^loop-promo-/, '');
        await page.click(`#loop-promo-${id}-down`);
      }
      out.replaced = { p2: await rowText(p2), held: await runHeld(page) };
      // 6. Run the week: both promos' lines in the results, and in the speaker's Talent file.
      await runCards(page);
      for (let k = 0; k < 10 && !(await page.$('#results-continue')); k++) {
        await page.waitForSelector('#refusal-card, #broadcast-air, #run-week, #results-continue', { timeout: 120000 });
        if (await page.$('#refusal-card')) { await page.click('button[id^="refusal-"].suggested'); continue; }
        if (await page.$('#broadcast-air')) { await page.click('#broadcast-air'); continue; }
        if (await page.$('#run-week')) await page.click('#run-week');
      }
      await page.waitForSelector('#results-continue', { timeout: 120000 });
      // The speakers by their ring names, as the promo rows name them.
      const names = [out.placed.p1, out.placed.p2].map((t) => /^Promo (.+?)(?: on .+?)? · /.exec(t)?.[1] ?? t);
      out.results = await page.evaluate(() => ({
        rows: [...document.querySelectorAll('tr.promo-result')].map((r) => r.textContent.replace(/\s+/g, ' ')),
        nights: [...document.querySelectorAll('#fp-nights li')].map((l) => l.textContent.replace(/\s+/g, ' ')).join(' | '),
      }));
      out.names = names;
      await page.click('#results-continue');
      await page.waitForSelector('#confirm-owner', { timeout: 120000 });
      if (await page.$('#intro-close')) await page.$eval('#intro-close', (x) => x.click());
      await page.click('#tab-roster');
      await page.fill('#roster-board-search', '');
      await page.click(`#roster-board button.name[data-wrestler="${p2speaker}"]`);
      await page.waitForSelector('#file-dialog.talent-file[open]');
      out.file = { list: await page.textContent('#card-promo-list').catch(() => ''), grades: await page.textContent('#card-promo-grades').catch(() => '') };
      await page.keyboard.press('Escape');
      out.errors = errors;
      await ctx.close();
      return out;
    };
    const ok = (r) => {
      const hard = r.level === 'hard';
      const lines = (name) => r.results.rows.filter((x) => x.includes(name)).length > 0 && r.results.nights.includes(name);
      return r.placed.p1speaker && /before the main event/.test(r.placed.p1) && / after /.test(` ${r.placed.p2}`) && r.placed.p1BelowMain && r.placed.p2AboveOpener
        && /before /.test(r.flip.flipped) && /after /.test(r.flip.back)
        && /another promo costs a match/.test(r.time)
        && /needs a place/.test(r.drop.need) && /needs a place/.test(r.drop.status) && r.drop.held
        && !/needs a place/.test(r.replaced.p2) && !r.replaced.held
        && lines(r.names[0]) && lines(r.names[1])
        && /Week \d+/.test(r.file.list) && /Face [A-F]/.test(r.file.grades)
        && (hard ? r.steps.calls >= 1 && !!r.steps.why && r.steps.details.every((x) => !/\d/.test(x)) && !/[+−-]\d/.test(r.file.grades) && r.results.rows.every((x) => !/Star Power [+−]\d/.test(x))
          : r.steps.details.some((x) => /Star Power [+−]\d/.test(x)) && r.steps.why === null)
        && r.errors.length === 0;
    };
    const normal = await run('standard');
    const hard = await run('hard');
    // The old rules: a 0.63.0 save keeps the booker's promos as a line, with no promo rows.
    const { ctx, page, errors } = await fresh(browser);
    const fixture = fs.readFileSync(path.join(__dirname, '..', 'test', 'fixtures', 'road-0.63.0.json'), 'utf8');
    await page.evaluate((t) => localStorage.setItem('payoff-road-to-december', t), fixture);
    await page.reload();
    await continueRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 120000 });
    if (await page.$('#intro-close')) await page.$eval('#intro-close', (x) => x.click());
    await page.click('#confirm-owner');
    await lineup(page);
    await page.waitForSelector('#loop-card .bout');
    const old = { line: await page.textContent('#loop-promos').catch(() => ''), adds: (await page.$$('[id*="-add-promo-"]')).length, rows: (await page.$$('.promo-row')).length, errors };
    await ctx.close();
    check(ok(normal) && ok(hard) && /^On the microphone: /.test(old.line) && old.adds === 0 && old.rows === 0 && old.errors.length === 0,
      `the promo editor on Normal and Hard: booked before the main event and after the opener, in reading order; flipped and back; needs a place when its bout leaves; costs a match; run, in the results and the Talent file; Hard without numbers; a 0.63.0 save keeps the old line (${JSON.stringify({ normal, hard, old })})`);
  }
  // 171. The painted scenes (BACKLOG 76): the title and the New Game's feature venue draw as the paintings (WebP images
  // packed in the page), with the scenario's words on the marquee as type; every painted image decodes; at a phone width the
  // words stay inside the frame; a new game's Fairview building on its world card is painted.
  {
    const { ctx, page, errors } = await fresh(browser);
    await page.setViewportSize({ width: 1280, height: 900 });
    const title = await page.evaluate(() => { const s = document.querySelector('.title-art-wrap svg'); return { painted: !!s?.classList.contains('painted'), webp: !!s?.querySelector('image[href^="data:image/webp"]') }; });
    await page.click('#new-game');
    const desk = await page.evaluate(() => { const s = document.querySelector('.detail .feature-art svg'); return { painted: s.classList.contains('painted'), webp: !!s.querySelector('image[href^="data:image/webp"]'), words: [...s.querySelectorAll('.scene-words')].map((t) => t.textContent).join(' ') }; });
    const decoded = await page.evaluate(async () => {
      const hrefs = [...new Set([...document.querySelectorAll('svg.painted image')].map((i) => i.getAttribute('href')))];
      const ok = await Promise.all(hrefs.map((src) => new Promise((done) => { const im = new window.Image(); im.onload = () => done(im.naturalWidth > 0); im.onerror = () => done(false); im.src = src; })));
      return { n: hrefs.length, bad: ok.filter((x) => !x).length };
    });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(100);
    const phone = await page.evaluate(() => {
      const frame = document.querySelector('.detail .feature-art'), s = frame.querySelector('svg');
      const clip = (a, b) => ({ left: Math.max(a.left, b.left), right: Math.min(a.right, b.right), top: Math.max(a.top, b.top), bottom: Math.min(a.bottom, b.bottom) });
      const box = clip(frame.getBoundingClientRect(), s.getBoundingClientRect());
      const ws = [...s.querySelectorAll('.scene-words')].map((t) => t.getBoundingClientRect());
      return { n: ws.length, inside: ws.every((r) => r.left >= box.left - 0.5 && r.right <= box.right + 0.5 && r.top >= box.top - 0.5 && r.bottom <= box.bottom + 0.5), width: document.documentElement.scrollWidth };
    });
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.click('#start-scenario');
    await page.waitForSelector('#mast-crest', { timeout: 60000 });
    if (await page.$('#intro-close')) await page.$eval('#intro-close', (x) => x.click());
    await page.click('#mast-crest');
    await page.waitForSelector('#promotion-card');
    await page.click('#promo-circuit');
    await page.waitForSelector('#circuit-card');
    await page.click('#circuit-T-C-venue');
    await page.waitForSelector('#venue-card');
    const fairview = await page.evaluate(() => { const s = document.querySelector('#venue-art svg'); return { painted: !!s?.classList.contains('painted'), webp: !!s?.querySelector('image[href^="data:image/webp"]'), words: [...(s?.querySelectorAll('.scene-words') ?? [])].map((t) => t.textContent).join(' ') }; });
    await ctx.close();
    check(title.painted && title.webp && desk.painted && desk.webp && /LAMPLIGHT/.test(desk.words) && /CLASSIC/.test(desk.words) && decoded.n >= 2 && decoded.bad === 0
      && phone.n >= 2 && phone.inside && phone.width <= 390 && fairview.painted && fairview.webp && /SPORTS ARENA/.test(fairview.words) && errors.length === 0,
      `painted scenes: the title and the feature venue are the paintings with the Classic on the marquee as type, every image decodes, the words stay in the frame at 390 px, Fairview's building is painted (${JSON.stringify({ title, desk, decoded, phone, fairview, errors })})`);
  }

  // 172. A second tap does not run the week (the mobile playtest, High 01): on a 390px phone, Review cards and the
  // cards' Run sat in the same place in the bar, so a quick second tap, or a mouse double-click, used to run the week.
  // Both now stay on the cards; a deliberate tap a moment later runs the week once. Since hub T4 the bar is an in-page
  // row and Run is the docked week button, whose label turns in place to On to next week: a quick second tap there
  // leaves the results showing.
  {
    const { ctx, page, errors } = await fresh(browser, null, { touch: true });
    await newRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    if (await page.$('#intro-close')) await page.$eval('#intro-close', (x) => x.click());
    const week = async () => (await saved(page))?.world?.week;
    const at = async (sel) => page.$eval(sel, (e) => { e.scrollIntoView({ block: 'center' }); const b = e.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; });
    const runSel = '#run-booker:not([hidden]), #approve-run:not([hidden])';
    // Review cards opens the call of the main event (BACKLOG 78), its Lock where Review cards was: still the cards.
    // Since hub T5 Confirm lands on Home and the call is the week button's panel: open it before looking.
    const onCards = async () => { await page.toStep('#call-lock'); return !!(await page.$(`${runSel}, #call-lock`)) && !(await page.$('#results-continue')); };
    const w0 = await week();
    // A quick second tap where Review cards was.
    const p = await at('#confirm-owner');
    await page.touchscreen.tap(p.x, p.y);
    await page.waitForTimeout(220);
    const under = await page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.closest('button')?.id ?? '', p);
    await page.touchscreen.tap(p.x, p.y);
    await page.waitForTimeout(1500);
    const tap = { under, cards: await onCards(), week: await week() };
    // A mouse double-click on Review cards, from the Office again.
    await page.click('#tab-home').catch(() => {});
    const back = await page.$('#change-office, #office-change');
    if (back) await back.click();
    // The Office's panel slides up again (hub T5): Review cards is where it stops, not where it starts.
    await page.waitForFunction(() => !document.querySelector('dialog.panel[open]')?.getAnimations().some((a) => a.playState === 'running'), null, { timeout: 2000 }).catch(() => {});
    let dbl = null;
    if (await page.$('#confirm-owner')) {
      const q = await at('#confirm-owner');
      await page.mouse.dblclick(q.x, q.y);
      await page.waitForTimeout(1500);
      dbl = { cards: await onCards(), week: await week() };
    }
    // A deliberate tap on Run, after a moment, runs the week once.
    await page.waitForTimeout(700);
    let ran = null;
    if (await onCards()) {
      // A deliberate tap on Lock takes the call; a moment later, one on Run.
      if (await page.$('#call-lock')) { for (const st of ['winner', 'finish']) if (!(await page.$(`#step-${st} .step-opt[aria-pressed="true"]`))) await page.click(`#step-${st} .step-opt:has(.booker-call)`); await page.tap('#call-lock'); await page.waitForSelector('#approve-run:not([hidden])'); await page.waitForTimeout(700); }
      const r = await at(runSel);
      await page.touchscreen.tap(r.x, r.y);
      await page.waitForTimeout(220);
      await page.touchscreen.tap(r.x, r.y);
      await page.waitForSelector('#results-continue, #refusal-card, #broadcast-air, #run-week', { timeout: 120000 });
      await page.waitForTimeout(400);
      ran = { results: !!(await page.$('#results-continue')), week: await week() };
    }
    await ctx.close();
    check(tap.cards && tap.week === w0 && (dbl === null || (dbl.cards && dbl.week === w0)) && ran?.results && ran.week === w0 + 1 && errors.length === 0,
      `a quick second tap or a double-click on Review cards stays on the cards; a deliberate Run, tapped twice, runs the week once and its results stay (${JSON.stringify({ w0, tap, dbl, ran, errors })})`);
  }
  // 173. The guided main event keeps the booker's format (the mobile playtest, High 02): his proposal is two out of three
  // falls, 20 minutes. The guide's call (BACKLOG 78) shows his stipulation and length as booked and marked his; taking
  // his winner by DQ and locking runs it as two out of three falls.
  {
    const { ctx, page, errors } = await fresh(browser, undefined, { newcomer: true });
    await newRun(page);
    await page.waitForSelector('#guide-coach', { timeout: 60000 });
    if (await page.$('#intro-close')) await page.click('#intro-close');
    await page.click('#confirm-owner');
    // The guided main event is the call (BACKLOG 78): the format line carries his stipulation and length, marked his.
    await page.waitForSelector('#call #step-winner');
    const format = ((await page.textContent('#call-format')) ?? '').replace(/\s+/g, ' ').trim();
    await page.click('#step-winner .step-opt:has(.booker-call)');
    await page.click('#finish-dq');
    await page.click('#call-lock');
    await page.waitForSelector('#approve-run:not([hidden])');
    const order = ((await page.textContent('#loop-card')) ?? '').replace(/\s+/g, ' ');
    const proposed = /Two out of three falls for the main event/.test(order);
    await runCards(page);
    // A newcomer's results carry the guide's last step (Got it) in place of Continue.
    for (let k = 0; k < 6 && !(await page.$('#results-continue, #guide-done')); k++) {
      await page.waitForSelector('#refusal-card, #broadcast-air, #run-week, #results-continue, #guide-done', { timeout: 120000 });
      if (await page.$('#refusal-card')) await page.click('button[id^="refusal-"].suggested');
      else if (await page.$('#broadcast-air')) await page.click('#broadcast-air');
      else if (await page.$('#run-week')) await page.click('#run-week');
    }
    const results = ((await page.textContent('#app')) ?? '').replace(/\s+/g, ' ');
    await ctx.close();
    const r = { proposed, format, order: order.slice(0, 300), ranFalls: /fall/i.test(results), errors };
    check(proposed && /^Two out of three falls · 20 min, Stan( Colter)?'s$/.test(format)
      && /falls/i.test(order) && r.ranFalls && errors.length === 0,
      `the guided main event keeps the booker's two out of three falls and his length, marked his, through Lock and the run (${JSON.stringify(r)})`);
  }
  // 174. Continue returns to the unfinished bout (the mobile playtest, Interruptions): on a 360px phone, a winner and
  // finish chosen in the guided main event, then a reload and Continue, open on that finish, in view between the top
  // and the bar, with the matchups folded away as they were.
  {
    const ctx = await browser.newContext({ viewport: { width: 360, height: 800 }, hasTouch: true });
    const page = shimResults(await ctx.newPage());
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.goto(PAGE);
    await newRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    if (await page.$('#intro-close')) await page.click('#intro-close');
    await page.click('#confirm-owner');
    await page.waitForSelector('#step-winner', { timeout: 60000 }); // the guide's step 2 is the call (BACKLOG 78)
    await page.click('#step-winner .step-opt:not(:has(.booker-call))');
    await page.click('#finish-clean');
    const where = () => page.evaluate(() => {
      const f = document.getElementById('finish-clean')?.getBoundingClientRect();
      const bar = document.getElementById('action-bar')?.getBoundingClientRect().top ?? window.innerHeight;
      return { focus: document.activeElement?.id ?? '', top: f ? Math.round(f.top) : null, inView: !!f && f.top >= 0 && f.bottom <= bar,
        list: !!document.querySelector('#matchups-body'), folded: !!document.getElementById('change-feud') || !!document.getElementById('call-change') }; // the call keeps its pairing behind Change (BACKLOG 78)
    });
    const before = await where();
    await page.reload();
    await continueRun(page);
    // Continue lands on Home (hub T6): its Continue goes back to the call, on the finish just chosen.
    await page.raw.waitForSelector('#home-continue', { timeout: 60000 });
    await page.raw.click('#home-continue');
    await page.waitForSelector('#finish-clean', { timeout: 60000 });
    await page.waitForTimeout(300);
    const after = await where();
    await ctx.close();
    check(before.inView && after.focus === 'finish-clean' && after.inView && !after.list && after.folded && errors.length === 0,
      `Continue opens on the finish just chosen, in view at 360px, with the matchups folded (${JSON.stringify({ before, after, errors })})`);
  }
  // 175. Wall and paper (BACKLOG 76, batch 4, I317): the First Champion's bare place is the painted wall on papered
  // wallpaper, the wall no wider than the picture at 390 px; a crowned champion's photograph hangs in the painted frame,
  // which still swings, with the name on its brass plate; picture card
  // fronts print on the card stock; every painted image on those screens decodes.
  {
    const decodeAll = (page) => page.evaluate(async () => {
      const papers = [...document.querySelectorAll('.tw-wall.papered')].map((w) => (window.getComputedStyle(w).backgroundImage.match(/url\("(.*)"\)/) ?? [])[1]);
      const hrefs = [...new Set([...document.querySelectorAll('svg image')].map((i) => i.getAttribute('href')).concat(papers).filter((h) => h?.startsWith('data:image/webp')))];
      const ok = await Promise.all(hrefs.map((src) => new Promise((done) => { const im = new window.Image(); im.onload = () => done(im.naturalWidth > 0); im.onerror = () => done(false); im.src = src; })));
      return { n: hrefs.length, bad: ok.filter((x) => !x).length };
    });
    const a = await fresh(browser);
    await a.page.click('#new-game');
    await a.page.click('#scenario-first-champion');
    await a.page.click('#start-scenario');
    await a.page.waitForSelector('#confirm-owner', { timeout: 60000 });
    if (await a.page.$('#intro-close')) await a.page.click('#intro-close');
    await toWeek(a.page);
    await a.page.toStep('#champion-wall');
    const bare = await a.page.evaluate(() => {
      const w = document.querySelector('#champion-wall .tw-wall'), s = document.querySelector('#champion-wall svg.wall-place');
      return { papered: !!w?.classList.contains('papered'), bg: /url\("data:image\/webp/.test(w?.getAttribute('style') ?? ''), painted: !!s?.classList.contains('painted'), webp: !!s?.querySelector('image[href^="data:image/webp"]') };
    });
    const bareDecode = await decodeAll(a.page);
    // at a phone width the papered wall stays the picture's width, so no tiled paper shows beside the painted place
    await a.page.setViewportSize({ width: 390, height: 844 });
    await a.page.waitForTimeout(100);
    const phone = await a.page.evaluate(() => {
      const w = document.querySelector('#champion-wall .tw-wall').getBoundingClientRect(), s = document.querySelector('#champion-wall svg.wall-place').getBoundingClientRect();
      return { wall: Math.round(w.width), pic: Math.round(s.width) };
    });
    await a.ctx.close();
    const { ctx, page, errors } = await fresh(browser);
    await page.click('#new-game');
    await page.click('#scenario-sandbox-year');
    await page.click('#start-scenario');
    await page.waitForSelector('#draft-start', { timeout: 60000 });
    await page.click('#draft-start');
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    await page.click('#intro-close');
    await page.click('#play-ahead summary');
    await page.click('#play-go');
    await page.waitForSelector('#recap');
    await page.click('#confirm-owner');
    await page.waitForSelector('#card-tab-big', { timeout: 60000 });
    await page.click('#card-tab-big');
    await page.waitForSelector('#big-card .bout.main');
    await page.selectOption('#big-card .bout.main select[id$="-finish"]', 'clean');
    await runCards(page);
    await page.waitForSelector('#title-wall', { timeout: 120000 });
    await page.keyboard.press('Escape');
    const photo = await page.evaluate(() => {
      const w = document.querySelector('#title-wall .tw-wall'), s = document.querySelector('#title-wall .tw-new svg.champion-photo');
      return { papered: !!w?.classList.contains('papered'), painted: !!s?.classList.contains('painted'), frame: !!s?.querySelector('image[href^="data:image/webp"]'),
        swing: !!s?.querySelector('.ch-frame'), plate: [...(s?.querySelectorAll('.scene-words') ?? [])].map((t) => t.textContent).join(' '), name: document.querySelector('#tw-name')?.textContent ?? '' };
    });
    const photoDecode = await decodeAll(page);
    if (await page.$('#file-dialog[open]')) await page.keyboard.press('Escape');
    await page.click('#tab-books');
    await page.waitForSelector('#rec-cards');
    await page.click('#rec-card-1-show');
    await page.waitForSelector('#file-dialog.show-file[open] #sf-cards');
    const card = await page.evaluate(() => {
      const s = document.querySelector('.pc-item svg.pc-front'), pat = s?.querySelector('pattern[id^="pcs"]');
      return { stock: !!pat?.querySelector('image[href^="data:image/webp"]'), filled: !!pat && !!s.querySelector(`rect[fill="url(#${pat.id})"]`) };
    });
    const cardDecode = await decodeAll(page);
    await ctx.close();
    const champ = photo.name.replace(/, champion$/, '');
    check(bare.papered && bare.bg && bare.painted && bare.webp && Math.abs(phone.wall - phone.pic) <= 1 && photo.papered && photo.painted && photo.frame && photo.swing && champ && photo.plate === champ.toUpperCase()
      && card.stock && card.filled && bareDecode.n >= 2 && bareDecode.bad === 0 && photoDecode.n >= 2 && photoDecode.bad === 0 && cardDecode.n >= 1 && cardDecode.bad === 0 && errors.length === 0,
      `wall and paper: the bare place is painted on papered wallpaper, the champion's painted frame swings on the papered wall with the name on the plate, the cards print on the stock, every image decodes (${JSON.stringify({ bare, bareDecode, phone, photo, photoDecode, card, cardDecode, errors })})`);
  }
  // 176. Call the main event (BACKLOG 78): an ordinary week opens past the Office, taken as it stands, with the Office's
  // one line and Change at the head of the Cards; the opening week, an Office reopened with Change (through a reload)
  // and December's budget week still stop at it.
  {
    const { ctx, page, errors } = await fresh(browser);
    const current = () => page.$eval('[aria-label="This week"] [aria-current="step"]', (e) => e.textContent).catch(() => '');
    await newRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    if (await page.$('#intro-close')) await page.click('#intro-close');
    const opening = !!(await page.$('#confirm-owner'));
    await page.click('#confirm-owner');
    for (let k = 0; k < 14; k++) {
      await page.waitForSelector('#refusal-card, #broadcast-air, #run-booker, #approve-run, #call-lock, #run-week, #results-continue', { timeout: 120000 });
      if (await page.$('#results-continue')) break;
      if (await page.$('#refusal-card')) { await page.click('button[id^="refusal-"].suggested'); continue; }
      if (await page.$('#broadcast-air')) { await page.click('#broadcast-air'); continue; }
      if (await page.$('#run-week')) { await page.click('#run-week'); continue; }
      await runCards(page);
    }
    await page.click('#results-continue');
    for (let k = 0; k < 8; k++) {
      await page.waitForSelector('#renewal-accept, #office-line, #confirm-owner', { timeout: 120000 });
      if (!(await page.$('#renewal-accept'))) break;
      await page.click('#renewal-accept');
    }
    if (await page.$('#intro-close')) await page.click('#intro-close');
    await toWeek(page);
    const wk2 = { office: !!(await page.$('#confirm-owner')), at: await current(), line: ((await page.textContent('#office-line').catch(() => '')) ?? '').trim() };
    // Change reopens the Office, and it stays open: no wait or reload takes it as it stands again.
    await page.click('#office-change');
    await page.waitForSelector('#confirm-owner');
    await page.waitForTimeout(500);
    const held = !!(await page.$('#confirm-owner'));
    await page.reload();
    await continueRun(page);
    await page.waitForSelector('#confirm-owner, #office-line', { timeout: 60000 });
    const heldReload = !!(await page.$('#confirm-owner'));
    // Answered by hand, the Cards come back with the Office's usual line, not the one it took as it stood.
    await page.click('#confirm-owner');
    await page.waitForSelector('#run-booker, #approve-run, #loop-card, #call', { timeout: 60000 });
    const back = await current(), ownLine = !(await page.$('#office-change'));
    await ctx.close();
    // The Road to December opens on its budget week; a sandbox year reaches one by playing ahead, and stops at the Office.
    const y = await fresh(browser);
    await y.page.click('#new-game');
    await y.page.click('#scenario-sandbox-year');
    await y.page.click('#start-scenario');
    await y.page.waitForSelector('#draft-start', { timeout: 60000 });
    await y.page.click('#draft-start');
    await y.page.waitForSelector('#confirm-owner', { timeout: 60000 });
    if (await y.page.$('#intro-close')) await y.page.click('#intro-close');
    let stop = '';
    for (let k = 0; k < 14; k++) {
      await toWeek(y.page);
      if (!(await y.page.$('#play-ahead[open]'))) await y.page.click('#play-ahead summary');
      await y.page.selectOption('#play-target', await y.page.$$eval('#play-target option', (os) => os.at(-1).value));
      await y.page.click((await y.page.$('#play-go')) ? '#play-go' : '#play-keep');
      await y.page.waitForSelector('#recap', { timeout: 120000 });
      stop = (await y.page.textContent('#recap')).replace(/\s+/g, ' ');
      if (/Channel 6's offer (is in the Inbox|needs your answer)/.test(stop)) { await toWeek(y.page); await y.page.click('#tv-decline'); await y.page.click('#confirm-owner'); continue; }
      if (/December's budget is committed/.test(stop)) break;
    }
    const budget = /December's budget is committed/.test(stop) && !!(await y.page.$('#confirm-owner'));
    errors.push(...y.errors);
    await y.ctx.close();
    check(opening && !wk2.office && /Cards/.test(wk2.at) && /^Ticket \$\d\.\d\d(, as last week| → \$\d\.\d\d, the office's suggestion)/.test(wk2.line) && held && heldReload
      && /Cards/.test(back) && ownLine && budget && errors.length === 0,
      `ordinary weeks open past the Office; owed weeks and Change stop at it (opening ${opening}, week 2 ${JSON.stringify(wk2)}, held ${held}/${heldReload}, back ${back}, own line ${ownLine}, budget ${budget}: ${stop.slice(0, 120)}; ${errors.join(' | ').slice(0, 200)})`);
  }
  // 177. Call the main event (BACKLOG 78): an ordinary week opens on the call of its main event, nothing ticked and Stan's
  // choices marked; a pick survives a reload and a trip to the Office; Lock writes it onto Stan's card and keeps his
  // other bouts; on a phone the call's controls are thumb-sized and fit the screen; the week button reaches Lock at 1280
  // and 360 px.
  {
    const toWeek2 = async (page) => {
      await newRun(page);
      await page.waitForSelector('#confirm-owner', { timeout: 60000 });
      if (await page.$('#intro-close')) await page.click('#intro-close');
      await page.click('#confirm-owner');
      for (let k = 0; k < 14; k++) {
        await page.waitForSelector('#refusal-card, #broadcast-air, #call-lock, #approve-run, #run-week, #results-continue', { timeout: 120000 });
        if (await page.$('#results-continue')) break;
        if (await page.$('#refusal-card')) { await page.click('button[id^="refusal-"].suggested'); continue; }
        if (await page.$('#broadcast-air')) { await page.click('#broadcast-air'); continue; }
        if (await page.$('#run-week')) { await page.click('#run-week'); continue; }
        await runCards(page);
      }
      await page.click('#results-continue');
      for (let k = 0; k < 8; k++) {
        await page.waitForSelector('#renewal-accept, #call, #confirm-owner', { timeout: 120000 });
        if (!(await page.$('#renewal-accept'))) break;
        await page.click('#renewal-accept');
      }
      if (await page.$('#intro-close')) await page.click('#intro-close');
      await toWeek(page);
      await page.waitForSelector('#call', { timeout: 60000 });
    };
    const marks = (page) => page.$$eval('#step-winner .step-opt, #step-finish .step-opt', (es) => es.filter((e) => e.querySelector('.booker-call')).map((e) => ({ id: e.id, text: e.querySelector('.booker-call').textContent.trim() })));
    const pressed = (page) => page.$$eval('#step-winner .step-opt[aria-pressed="true"], #step-finish .step-opt[aria-pressed="true"]', (es) => es.map((e) => e.id).sort().join(','));
    const a = await fresh(browser);
    await toWeek2(a.page);
    const opened = { call: await a.page.isVisible('#call'), pressed: await pressed(a.page) };
    const m = await marks(a.page);
    const stanW = m.filter((x) => x.id.startsWith('winner-')), stanF = m.filter((x) => x.id.startsWith('finish-'));
    const lock0 = await a.page.$eval('#call-lock', (e) => ({ disabled: e.disabled, text: e.textContent.trim() }));
    const noRun = !(await a.page.$('#run-booker'));
    const other = await a.page.$$eval('#step-winner .step-opt', (es, w) => es.map((e) => e.id).find((id) => id !== w), stanW[0]?.id);
    await a.page.click(`#${other}`);
    await a.page.click(`#${stanF[0].id}`);
    const want = [other, stanF[0].id].sort().join(',');
    await a.page.reload();
    await continueRun(a.page);
    await a.page.waitForSelector('#call', { timeout: 60000 });
    const afterReload = await pressed(a.page);
    await a.page.click('#office-change');
    await a.page.click('#confirm-owner');
    await a.page.waitForSelector('#call', { timeout: 60000 });
    const afterOffice = await pressed(a.page);
    // The week button reaches Lock (hub T4 fix round 1, spec §6): at 1280 × 800, from the top of the page, Lock comes into
    // view with the focus.
    await a.page.setViewportSize({ width: 1280, height: 800 });
    const reachA = await pressWeek(a.page);
    await a.page.click('#call-lock');
    await a.page.waitForSelector('#loop-card .bout.main', { timeout: 60000 });
    const primary = await a.page.$eval('#approve-run', (e) => e.classList.contains('primary') && !e.hidden);
    const yourCall = /your call/.test(await a.page.textContent('#loop-card .bout.main'));
    const cardA = (await saved(a.page)).draft?.value?.loop;
    const errors0 = a.errors;
    await a.ctx.close();
    // On a phone, a fresh week 2: the call's controls fit at 360 × 800, every option at least 44 px tall; Stan's picks
    // locked leave his main event as he booked it.
    const p = await fresh(browser, undefined, { touch: true });
    await p.page.setViewportSize({ width: 360, height: 800 });
    await toWeek2(p.page);
    // The masthead's height is the later fit release's (the spec, §2a): the call itself, from its title, fits above the
    // phone's dock, whose week button is the way on (hub T4: Lock is in the page's row, after the call).
    await p.page.evaluate(() => { document.getElementById('call-title')?.scrollIntoView({ block: 'start' }); });
    const fit = await p.page.evaluate(() => ['#step-winner', '#step-finish', '[data-week-button]'].map((s) => {
      // The call's panel is a sheet over the dock on a phone (hub T5): it fits on the screen above the sheet's own edge.
      const r = document.querySelector(s)?.getBoundingClientRect(), dock = document.querySelector('dialog.panel[open]') ? window.innerHeight : document.querySelector('.week-dock')?.getBoundingClientRect().top ?? window.innerHeight;
      return !!r && r.top >= 0 && r.bottom <= (s.startsWith('[') ? window.innerHeight : dock) && r.left >= 0 && r.right <= window.innerWidth;
    }));
    const small = await p.page.$$eval('#call .step-opt', (es) => es.filter((e) => e.getBoundingClientRect().height < 44).map((e) => e.id));
    const mp = await marks(p.page);
    for (const x of mp) await p.page.click(`#${x.id}`);
    const reachB = await pressWeek(p.page);
    await p.page.click('#call-lock');
    await p.page.waitForSelector('#loop-card .bout.main', { timeout: 60000 });
    const cardB = (await saved(p.page)).draft?.value?.loop;
    const errs = [...errors0, ...p.errors];
    await p.ctx.close();
    const mainA = cardA?.matches.at(-1), mainB = cardB?.matches.at(-1);
    const pairs = (c) => JSON.stringify(c?.matches.slice(0, -1).map((x) => x.wrestlers));
    check(opened.call && opened.pressed === '' && stanW.length === 1 && stanF.length === 1 && m.every((x) => /^Stan\b.*'s call$/.test(x.text)) && JSON.stringify(mp) === JSON.stringify(m)
      && lock0.disabled && /^Lock & fill \w+ bouts?$/.test(lock0.text) && noRun && afterReload === want && afterOffice === want
      && primary && yourCall && mainA && `winner-${mainA.plannedWinner}` === other && `finish-${mainA.finish}` === stanF[0].id
      && mainB && `winner-${mainB.plannedWinner}` === stanW[0].id && `finish-${mainB.finish}` === stanF[0].id && pairs(cardA) === pairs(cardB)
      && fit.every(Boolean) && small.length === 0 && [reachA, reachB].every((x) => x.id === 'call-lock' && x.onScreen) && errs.length === 0,
      `the week opens on the call (opened ${JSON.stringify(opened)}, marks ${JSON.stringify(m)}, lock ${JSON.stringify(lock0)}, no run ${noRun}, kept ${afterReload}/${afterOffice} vs ${want}, primary ${primary}, your call ${yourCall}, main ${mainA?.plannedWinner}/${mainA?.finish} and ${mainB?.plannedWinner}/${mainB?.finish}, undercard ${pairs(cardA) === pairs(cardB)}, fit ${fit}, small ${small}, week button to ${JSON.stringify([reachA, reachB])}; ${errs.join(' | ').slice(0, 200)})`);
  }
  // 178. Call the main event (BACKLOG 78): a big week calls Saturday's main event and Lock fills both cards, the loop as
  // Stan proposed it; Stan's blowoff shows on the call with Keep it going (a blowoff needs a winner, so the draw opens
  // only once it's kept going); a feud the player laid out opens ticked as their plan.
  {
    const { ctx, page, errors } = await fresh(browser);
    await newRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    if (await page.$('#intro-close')) await page.$eval('#intro-close', (b) => b.click());
    await page.click('#play-ahead summary');
    await page.click('#play-go');
    await page.waitForSelector('#recap', { timeout: 120000 });
    if (await page.$('#confirm-owner')) await page.click('#confirm-owner');
    await page.waitForSelector('#call', { timeout: 60000 });
    const head = (await page.textContent('#call header')).replace(/\s+/g, ' ');
    const lockText = (await page.textContent('#call-lock')).trim();
    await page.click('#step-winner .step-opt:has(.booker-call)');
    const before = (await saved(page)).draft.value;
    if (!(await page.$('#step-finish .step-opt[aria-pressed="true"]'))) await page.click('#step-finish .step-opt:has(.booker-call)');
    await page.click('#call-lock');
    await page.waitForSelector('#approve-run:not([hidden])');
    const after = (await saved(page)).draft.value;
    const bigMain = after.big.matches.at(-1), wasMain = before.big.matches.at(-1);
    const both = JSON.stringify(after.loop) === JSON.stringify(before.loop) && bigMain.plannedWinner === wasMain.plannedWinner && bigMain.finish === wasMain.finish
      && JSON.stringify(after.big.matches.slice(0, -1)) === JSON.stringify(before.big.matches.slice(0, -1));
    // On to a week where Stan's main event ends a feud: one week at a time, Stan's cards, until the call shows it.
    let blow = null;
    for (let k = 0; k < 12; k++) {
      await page.waitForSelector('#call, #confirm-owner, #approve-run:not([hidden]), .verdict', { timeout: 120000 });
      if (await page.$('.verdict')) break;
      if (await page.$('#call-blowoff')) {
        const line = (await page.textContent('#call-blowoff')).replace(/\s+/g, ' ');
        const drawShut = await page.$eval('#finish-draw', (b) => b.disabled).catch(() => null);
        await page.click('#call-keep');
        await page.waitForSelector('#call-end');
        const drawOpen = await page.$eval('#finish-draw', (b) => !b.disabled).catch(() => null);
        for (const st of ['winner', 'finish']) if (!(await page.$(`#step-${st} .step-opt[aria-pressed="true"]`))) await page.click(`#step-${st} .step-opt:has(.booker-call)`);
        await page.click('#call-lock');
        await page.waitForSelector('#approve-run:not([hidden])');
        const v = (await saved(page)).draft.value, card = v.big ?? v.loop;
        blow = { line, drawShut, drawOpen, ended: card.matches.at(-1).blowoff === true };
        break;
      }
      if ((await page.$('#confirm-owner')) && !(await page.$('#call'))) { await page.click('#confirm-owner'); continue; }
      if (await page.$('#delegate-menu:not([open])')) await page.click('#delegate-menu > summary');
      if (!(await page.$('#play-ahead[open]'))) await page.click('#play-ahead summary');
      await page.selectOption('#play-target', await page.$$eval('#play-target option', (os) => os[0].value));
      await page.click((await page.$('#play-go')) ? '#play-go' : '#play-keep');
      await page.waitForSelector('#recap', { timeout: 120000 });
    }
    await ctx.close();
    // A feud laid out by the player, booked in this week's main event: the call opens on their plan, ticked.
    const q = await fresh(browser);
    await newRun(q.page);
    await q.page.waitForSelector('#confirm-owner', { timeout: 60000 });
    await q.page.click('#confirm-owner');
    await q.page.waitForSelector('#call', { timeout: 60000 });
    const pair = await q.page.$$eval('#call header button.name', (bs) => bs.map((b) => b.dataset.wrestler));
    const stan = await q.page.$eval('#step-winner .step-opt:has(.booker-call)', (b) => b.id.replace(/^winner-/, ''));
    const mine = pair.find((x) => x !== stan);
    await q.page.evaluate(([who, winner]) => {
      const s = JSON.parse(localStorage.getItem('payoff-road-to-december')), wk = s.world.week + 1;
      s.scripts = [{ id: 'check-178', who, start: wk, end: wk + 4, beats: { [wk]: { winner, finish: 'dirty' } }, headliner: true }];
      delete s.build; s.draft = null;
      localStorage.setItem('payoff-road-to-december', JSON.stringify(s));
    }, [pair, mine]);
    await q.page.reload();
    await continueRun(q.page);
    await q.page.waitForSelector('#call', { timeout: 60000 });
    const plan = { winner: await q.page.$eval(`#winner-${mine}`, (b) => b.getAttribute('aria-pressed')).catch(() => null),
      finish: await q.page.$eval('#finish-dirty', (b) => b.getAttribute('aria-pressed')).catch(() => null),
      marks: await q.page.$$eval('#call .booker-call', (bs) => bs.map((b) => b.textContent.trim())),
      lock: await q.page.$eval('#call-lock', (b) => !b.disabled) };
    errors.push(...q.errors);
    await q.ctx.close();
    check(/Saturday, [A-Z]/.test(head) && lockText === 'Lock & fill both cards' && both
      && !!blow && /ends the feud tonight/.test(blow.line) && blow.drawShut === true && blow.drawOpen === true && blow.ended === false
      && plan.winner === 'true' && plan.finish === 'true' && plan.marks.length === 2 && plan.marks.every((m) => m === 'your plan') && plan.lock
      && errors.length === 0,
      `a big week calls Saturday's main event; Stan's blowoff can be kept going; a plan opens ticked (head ${head.slice(0, 80)}, lock ${lockText}, both ${both}, blowoff ${JSON.stringify(blow)}, plan ${JSON.stringify(plan)}; ${errors.join(' | ').slice(0, 200)})`);
  }
  // 179. Call the main event (BACKLOG 78): on a phone the week turn and last week's results fold to one line each above
  // the call, and a tap opens one in place; on a desk both show whole and no fold line does.
  {
    const { ctx, page, errors } = await fresh(browser, undefined, { touch: true });
    await page.setViewportSize({ width: 360, height: 800 });
    await newRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    if (await page.$('#intro-close')) await page.click('#intro-close');
    await page.click('#confirm-owner');
    for (let k = 0; k < 14; k++) {
      await page.waitForSelector('#refusal-card, #broadcast-air, #call-lock, #approve-run, #run-week, #results-continue', { timeout: 120000 });
      if (await page.$('#results-continue')) break;
      if (await page.$('#refusal-card')) { await page.click('button[id^="refusal-"].suggested'); continue; }
      if (await page.$('#broadcast-air')) { await page.click('#broadcast-air'); continue; }
      if (await page.$('#run-week')) { await page.click('#run-week'); continue; }
      await runCards(page);
    }
    await page.click('#results-continue');
    for (let k = 0; k < 8; k++) {
      await page.waitForSelector('#renewal-accept, #call, #confirm-owner', { timeout: 120000 });
      if (!(await page.$('#renewal-accept'))) break;
      await page.click('#renewal-accept');
    }
    if (await page.$('#intro-close')) await page.click('#intro-close');
    await toWeek(page);
    await page.waitForSelector('#call', { timeout: 60000 });
    const box = (sel) => page.$eval(sel, (e) => { const r = e.getBoundingClientRect(); return { h: Math.round(r.height), shown: !!e.offsetParent && r.height > 0, text: e.textContent.replace(/\s+/g, ' ').trim(), expanded: e.getAttribute('aria-expanded') }; }).catch(() => null);
    const phone = { turn: await box('#week-turn-fold'), last: await box('#last-week-line-fold'), turnFull: await box('#week-turn'), lastFull: await box('#last-week-line') };
    await page.click('#week-turn-fold');
    const opened = { fold: await box('#week-turn-fold'), full: await box('#week-turn') };
    await page.setViewportSize({ width: 1100, height: 900 });
    const desk = { turn: await box('#week-turn'), last: await box('#last-week-line'), folds: await page.$$eval('.fold-line', (es) => es.filter((e) => e.offsetParent && e.getBoundingClientRect().height > 0).length) };
    await ctx.close();
    const r = { phone, opened, desk, errors };
    check(phone.turn?.shown && phone.turn.h <= 48 && phone.last?.shown && phone.last.h <= 48 && phone.turn.expanded === 'false'
      && /^Week \d+: .+ · [+−]\$[\d,]+ · See the results$/.test(phone.last.text ?? '') && !phone.turnFull?.shown && !phone.lastFull?.shown
      && opened.fold?.expanded === 'true' && opened.full?.shown
      && desk.turn?.shown && desk.last?.shown && desk.folds === 0 && errors.length === 0,
      `on a phone the week turn and last week fold to one line each and open in place; on a desk both show whole (${JSON.stringify(r)})`);
  }
  // 180. Call the main event (BACKLOG 78): the Courier leads with the call: what was called, what happened, the house
  // and the heat; the week in review under it opens on next week's decision. A delegated week keeps today's paper.
  {
    const toResults = async (page) => {
      for (let k = 0; k < 14; k++) {
        await page.waitForSelector('#refusal-card, #broadcast-air, #call-lock, #approve-run, #run-week, #results-continue', { timeout: 120000 });
        if (await page.$('#results-continue')) return;
        if (await page.$('#refusal-card')) { await page.click('button[id^="refusal-"].suggested'); continue; }
        if (await page.$('#broadcast-air')) { await page.click('#broadcast-air'); continue; }
        if (await page.$('#run-week')) { await page.click('#run-week'); continue; }
        await runCards(page);
      }
    };
    const a = await fresh(browser);
    await newRun(a.page);
    await a.page.waitForSelector('#confirm-owner', { timeout: 60000 });
    if (await a.page.$('#intro-close')) await a.page.click('#intro-close');
    await a.page.click('#confirm-owner');
    await a.page.waitForSelector('#call', { timeout: 60000 });
    const pair = await a.page.$$eval('#call .fo-side', (es) => es.map((e) => e.innerText.replace(/\s+/g, ' ').trim()));
    await toResults(a.page);
    const courier = ((await a.page.textContent('#courier-call').catch(() => '')) ?? '').replace(/\s+/g, ' ').trim();
    const review = ((await a.page.textContent('#review-call').catch(() => '')) ?? '').replace(/\s+/g, ' ').trim();
    // Reloaded, the paper still leads with the call: the lead is kept with the week's report.
    await a.page.reload();
    await continueRun(a.page);
    await a.page.waitForSelector('#see-results, #results-continue', { timeout: 60000 });
    if (await a.page.$('#see-results')) await a.page.click('#see-results');
    const kept = await a.page.waitForSelector('#courier-call', { timeout: 30000 }).then(() => true, () => false);
    const errA = a.errors;
    await a.ctx.close();
    const b = await fresh(browser);
    await newRun(b.page);
    await b.page.waitForSelector('#confirm-owner', { timeout: 60000 });
    if (await b.page.$('#intro-close')) await b.page.click('#intro-close');
    await b.page.click('#confirm-owner');
    await b.page.waitForSelector('#call', { timeout: 60000 });
    await b.page.click('#delegate-run');
    await toResults(b.page);
    const delegated = !(await b.page.$('#courier-call')) && !(await b.page.$('#review-call'));
    const errs = [...errA, ...b.errors];
    await b.ctx.close();
    // The forecast is the card's crowd a night, the same unit as the house it's set against (not the week's total).
    const fc = /Forecast ([\d,]+)–([\d,]+) a night; they drew ([\d,]+)\./.exec(courier);
    const num = (x) => Number(x.replace(/,/g, ''));
    const sameUnit = !fc || (num(fc[1]) <= 2 * num(fc[3]) && num(fc[2]) >= num(fc[3]) / 2);
    check(/^You called /.test(courier) && pair.length === 2 && pair.every((n) => courier.includes(n)) && /^Next week: /.test(review) && kept && delegated && sameUnit && errs.length === 0,
      `the Courier leads with the call and the review with next week's decision; a delegated week doesn't (${JSON.stringify({ pair, courier, review, kept, delegated })}; ${errs.join(' | ').slice(0, 200)})`);
  }
  // 181. Call the main event, the final review (BACKLOG 78): on a big week the loop card's tab doesn't run the week past
  // Saturday's open call; the player's loop edits survive a change of the Office while the call is open; a call locked
  // and then undone by the Office (its wrestler released) isn't the player's call any more; the office's proposals in
  // place of a locked call don't credit the call; and a save whose edit is gone opens on the call again.
  {
    const { ctx, page, errors } = await fresh(browser);
    await newRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    if (await page.$('#intro-close')) await page.$eval('#intro-close', (b) => b.click());
    await page.click('#play-ahead summary');
    await page.click('#play-go');
    await page.waitForSelector('#recap', { timeout: 120000 });
    if (await page.$('#confirm-owner')) await page.click('#confirm-owner');
    await page.waitForSelector('#call', { timeout: 60000 });
    await page.click('#card-tab-loop');
    await page.waitForSelector('[id^="loop-"][id$="-minutes"]');
    const loopTab = await page.evaluate(() => { const b = document.querySelector('#approve-run'); return { run: b ? { disabled: b.disabled, hidden: b.hidden } : null, back: !!document.querySelector('#back-to-call') }; });
    // A loop bout's length edited while Saturday's call is open, then the Office changed.
    const edit = await page.evaluate(() => {
      const el = [...document.querySelectorAll('[id^="loop-"][id$="-minutes"]')].find((e) => document.getElementById(e.id.replace(/-minutes$/, '-finish'))?.value !== 'draw' && !/falls|cage|disqualification|leaves town/i.test(e.closest('li, tr, .bout')?.textContent ?? ''));
      return el ? { id: el.id, to: String(Math.max(5, Number(el.value) - 1)) } : null;
    });
    if (edit) await page.fill(`#${edit.id}`, edit.to);
    const boutId = edit?.id.replace(/^loop-/, '').replace(/-minutes$/, '');
    await page.click('#office-change, #change-office');
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    await page.click('#confirm-owner');
    await page.waitForSelector('#call', { timeout: 60000 });
    const loopKept = (await saved(page)).draft?.value?.loop?.matches.find((m) => m.id === boutId)?.minutes;
    // Saturday's call locked as Stan marked it, then one of its wrestlers released at the Office.
    if (await page.$('#card-tab-big')) await page.click('#card-tab-big');
    await page.waitForSelector('#call-lock');
    await takeCall(page);
    const locked = (await saved(page)).draft.value.big.matches.at(-1).wrestlers;
    await page.click('#office-change, #change-office');
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    await page.click('#open-talent');
    await page.click('#talent-tab-roster');
    let released = null;
    for (const id of locked) if (await page.$eval(`#release-${id}`, (b) => !b.disabled).catch(() => false)) { await page.click(`#release-${id}`); released = id; break; }
    await page.keyboard.press('Escape');
    await page.click('#confirm-owner');
    await page.waitForSelector('#call, #approve-run:not([hidden])', { timeout: 60000 });
    const after = await saved(page);
    const nowMain = after.draft?.value?.big?.matches.at(-1);
    const sameMain = !!nowMain && nowMain.wrestlers.every((x) => locked.includes(x));
    const callTruth = { called: !!after.called, sameMain, mark: await page.evaluate(() => !!document.querySelector('#call-mark')), call: await page.evaluate(() => !!document.querySelector('#call')) };
    await ctx.close();
    // A call different from Stan's, then "Use the office's proposals": the paper doesn't credit a call the cards don't carry.
    const q = await fresh(browser);
    await newRun(q.page);
    await q.page.waitForSelector('#confirm-owner', { timeout: 60000 });
    if (await q.page.$('#intro-close')) await q.page.click('#intro-close');
    await q.page.click('#confirm-owner');
    await q.page.waitForSelector('#call', { timeout: 60000 });
    await q.page.click('#step-winner .step-opt:not(:has(.booker-call))');
    if (!(await q.page.$('#step-finish .step-opt[aria-pressed="true"]'))) await q.page.click('#step-finish .step-opt:has(.booker-call)');
    await q.page.click('#call-lock');
    await q.page.waitForSelector('#approve-run:not([hidden])');
    if (await q.page.$('#delegate-menu:not([open])')) await q.page.click('#delegate-menu > summary');
    await q.page.click('#accept-rest');
    await q.page.waitForFunction(() => !document.querySelector('#accept-rest'));
    const officeRun = await saved(q.page);
    const credited = !!officeRun.mine?.call;
    // A save whose cards edit is gone, with the call still marked: Continue opens on the call.
    await q.ctx.close();
    const r = await fresh(browser);
    await newRun(r.page);
    await r.page.waitForSelector('#confirm-owner', { timeout: 60000 });
    if (await r.page.$('#intro-close')) await r.page.click('#intro-close');
    await r.page.click('#confirm-owner');
    await r.page.waitForSelector('#call', { timeout: 60000 });
    await takeCall(r.page);
    await r.page.evaluate(() => { const s = JSON.parse(localStorage.getItem('payoff-road-to-december')); s.draft = null; delete s.build; localStorage.setItem('payoff-road-to-december', JSON.stringify(s)); });
    await r.page.reload();
    await continueRun(r.page);
    const reopened = await r.page.waitForSelector('#call', { timeout: 30000 }).then(() => true, () => false);
    const resumed = await saved(r.page);
    const errs = [...errors, ...q.errors, ...r.errors];
    await r.ctx.close();
    check((!loopTab.run || loopTab.run.disabled || loopTab.run.hidden) && loopTab.back
      && !!edit && loopKept === Number(edit.to)
      && !!released && (!callTruth.called || callTruth.sameMain) && (callTruth.mark === callTruth.called)
      && !credited && reopened && !resumed.called && errs.length === 0,
      `the week waits for the call from the other tab; loop edits survive the Office; a call the Office undid isn't credited; the office's proposals don't credit a call; a lost edit reopens the call (${JSON.stringify({ loopTab, edit, loopKept, released, callTruth, credited, reopened, called: !!resumed.called })}; ${errs.join(' | ').slice(0, 200)})`);
  }
  // 182. The call's deferred minors (BACKLOG 79): on a big week, the Office's "Book Saturday's main event" from the loop
  // card's tab goes to Saturday's call; a save rebuilt on a newer version keeps a locked call, the Office taken as it
  // stood, and the Courier's lead.
  {
    const toResults = async (page) => {
      for (let k = 0; k < 14; k++) {
        await page.waitForSelector('#refusal-card, #broadcast-air, #call-lock, #approve-run, #run-week, #results-continue', { timeout: 120000 });
        if (await page.$('#results-continue')) return;
        if (await page.$('#refusal-card')) { await page.click('button[id^="refusal-"].suggested'); continue; }
        if (await page.$('#broadcast-air')) { await page.click('#broadcast-air'); continue; }
        if (await page.$('#run-week')) { await page.click('#run-week'); continue; }
        await runCards(page);
      }
    };
    const { ctx, page, errors } = await fresh(browser);
    await newRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    if (await page.$('#intro-close')) await page.$eval('#intro-close', (b) => b.click());
    await page.click('#play-ahead summary');
    await page.click('#play-go');
    await page.waitForSelector('#recap', { timeout: 120000 });
    if (await page.$('#confirm-owner')) await page.click('#confirm-owner');
    await page.waitForSelector('#call', { timeout: 60000 });
    await page.click('#card-tab-loop');
    await page.waitForSelector('[id^="loop-"][id$="-minutes"]');
    const go = await page.$('#priority-go');
    const goText = go ? (await go.textContent()) : '';
    if (go) await go.click();
    await page.waitForTimeout(300);
    const landed = await page.evaluate(() => ({ focus: document.activeElement?.id ?? '', big: document.querySelector('#card-tab-big')?.getAttribute('aria-pressed') === 'true', call: !!document.querySelector('#call-title') }));
    await ctx.close();
    // Week 2, opened on the call with the Office taken as it stood; the call locked; the save then rebuilt.
    const r = await fresh(browser);
    await newRun(r.page);
    await r.page.waitForSelector('#confirm-owner', { timeout: 60000 });
    if (await r.page.$('#intro-close')) await r.page.click('#intro-close');
    await r.page.click('#confirm-owner');
    await toResults(r.page);
    await r.page.click('#results-continue');
    await r.page.waitForSelector('#call, #confirm-owner', { timeout: 60000 });
    if (await r.page.$('#confirm-owner')) { await r.page.click('#confirm-owner'); await r.page.waitForSelector('#call', { timeout: 60000 }); }
    await takeCall(r.page);
    const before = await saved(r.page);
    await r.page.evaluate(() => { const s = JSON.parse(localStorage.getItem('payoff-road-to-december')); s.engine = '0.16.0'; s.world.identity.constantsHash = 'older'; localStorage.setItem('payoff-road-to-december', JSON.stringify(s)); });
    await r.page.reload();
    await continueRun(r.page);
    await r.page.waitForSelector('#approve-run:not([hidden]), #call-lock', { timeout: 60000 });
    const after = await saved(r.page);
    const rebuilt = { rebuilt: !!after.rebuilt, called: !!after.called && after.called.id === before.called?.id, auto: !before.officeAuto || after.officeAuto === before.officeAuto, autoLine: !before.officeAuto || !!(await r.page.$('#office-change')), locked: !(await r.page.$('#call-lock')) };
    await toResults(r.page);
    const lead = ((await r.page.textContent('#courier-call').catch(() => '')) ?? '').replace(/\s+/g, ' ').trim();
    const errs = [...errors, ...r.errors];
    await r.ctx.close();
    check(/Book Saturday/.test(goText) && landed.big && landed.call && landed.focus === 'call-title'
      && rebuilt.rebuilt && rebuilt.called && rebuilt.auto && rebuilt.autoLine && rebuilt.locked && /^You called /.test(lead) && errs.length === 0,
      `the Office's Book Saturday's main event goes to Saturday's call from the loop tab; a rebuilt save keeps the locked call, the Office taken as it stood and the Courier's lead (${JSON.stringify({ goText, landed, rebuilt, lead: lead.slice(0, 80) })}; ${errs.join(' | ').slice(0, 200)})`);
  }
  // 187. The running order's locked rows (the owner's screenshot, 2026-12-13): at a desktop width with the editor beside
  // it, a locked row's label reads "Locked" and stays clear of its Change button (the winner is on the line beneath it,
  // and in the mark's detail), however long the wrestlers' names; a draw names no winner.
  {
    const { ctx, page, errors } = await fresh(browser);
    await page.setViewportSize({ width: 1000, height: 800 });
    await page.click('#new-game');
    await page.click('#start-scenario');
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    if (await page.$('#intro-close')) await page.click('#intro-close');
    await page.click('#confirm-owner');
    await buildLoop(page);
    for (let i = 0; i < 4; i++) {
      if (await page.$('#book-next')) await page.click('#book-next');
      await openList(page);
      await page.waitForSelector('#loop-card.builder #matchups tbody tr button[id^="match-"]', { timeout: 60000 });
      await page.click('#matchups tbody tr button[id^="match-"]');
      await page.click('#suggest-bout');
      await callFeud(page);
      await page.click('#lock-bout');
    }
    const rows = await page.$$eval('.running-order .slot-row.locked', (rs) => rs.map((r) => {
      const n = r.querySelector('.slot-name'), b = r.querySelector('button[id$="-edit"]'), m = n.querySelector('.mark-locked');
      const nr = n.getBoundingClientRect(), br = b.getBoundingClientRect();
      // The label's painted right edge: its own box, or what spills past it.
      const right = Math.max(nr.right, ...[...n.querySelectorAll('*')].map((e) => e.getBoundingClientRect().right));
      return { word: m?.querySelector('.mark-word')?.textContent ?? '', title: m?.getAttribute('title') ?? '', clear: right <= br.left + 0.5, what: r.querySelector('.slot-what')?.textContent ?? '' };
    }));
    await ctx.close();
    check(rows.length === 4 && rows.every((r) => r.word === 'Locked' && r.clear && (/draw$/.test(r.what) ? r.title === 'Locked in' : /^Locked in: .+ wins$/.test(r.title) && / wins/.test(r.what))) && errors.length === 0,
      `the running order's locked rows read "Locked", clear of Change, the winner beneath (${JSON.stringify(rows)}; ${errors.join(' | ').slice(0, 200)})`);
  }
  // 189. The frame's Preact root carries today's screens (hub T1): `#app` holds one persistent `#frame-root` with the
  // Office inside it; a wrestler card, the Feedback form and the stale-tab screen come and go around it without leaving a
  // second or broken root, and a re-render keeps the focused stepper.
  {
    const { ctx, page, errors } = await fresh(browser);
    await newRun(page, 2);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    if (await page.$('#intro-close')) await page.click('#intro-close');
    const roots = () => page.$$eval('#app > #frame-root', (els) => els.length);
    const inRoot = await page.evaluate(() => !!document.querySelector('#app > #frame-root #confirm-owner'));
    const one = await roots();
    // A wrestler card, opened and closed: the root stays the only one and the dialog is gone.
    await page.click('#tab-roster');
    await page.click('#view-roster button.name');
    await page.waitForSelector('#file-dialog[open]');
    await page.click('#dialog-close');
    await page.waitForFunction(() => !document.querySelector('#file-dialog[open]'));
    const afterCard = { roots: await roots(), dialogs: await page.$$eval('dialog#file-dialog[open]', (d) => d.length) };
    await toWeek(page);
    // A price stepper pressed in the Office: render() rebuilds the hosted nodes and focus comes back to the stepper.
    let stepper = null;
    const sp = await page.$('#app [role="spinbutton"]');
    if (sp) {
      stepper = await sp.evaluate((e) => e.id);
      await sp.focus();
      await page.keyboard.press('ArrowUp');
    }
    const focusKept = stepper ? await page.evaluate(() => document.activeElement?.id) : null;
    // The Feedback form: opened and cancelled.
    await page.click('#feedback-open');
    await page.waitForSelector('#feedback-dialog[open]');
    const during = await roots();
    await page.click('#feedback-cancel');
    await page.waitForFunction(() => !document.querySelector('#feedback-dialog'));
    const afterFeedback = await roots();
    // The stale-tab screen: another tab saves a newer week.
    const other = shimResults(await ctx.newPage());
    await other.goto(PAGE);
    await continueRun(other);
    await other.waitForSelector('#confirm-owner', { timeout: 60000 });
    await other.click('#confirm-owner');
    await other.waitForSelector('#call-lock, #approve-run:not([hidden])', { timeout: 60000 });
    await page.waitForSelector('#stale-title', { timeout: 10000 });
    await other.close();
    await page.reload();
    await continueRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    const afterReload = await roots();
    const reloadIn = await page.evaluate(() => !!document.querySelector('#app > #frame-root #mast-crest'));
    check(inRoot && one === 1 && afterCard.roots === 1 && afterCard.dialogs === 0 && (stepper === null || focusKept === stepper) && during === 1 && afterFeedback === 1 && afterReload === 1 && reloadIn && errors.length === 0,
      `the frame's Preact root carries today's screens (root ${one}, after card ${afterCard.roots}/${afterCard.dialogs}, stepper ${stepper}→${focusKept}, feedback ${during}/${afterFeedback}, reload ${afterReload}; ${errors.join(' | ').slice(0, 200)})`);
    await ctx.close();
  }
  // 190. The frame on a desktop (hub T4, spec §1): at 1100 and 800 px a new game's top bar holds the crest, the dates, the
  // next show, cash, the promotion's Prestige as a number and the Classic's countdown, a menu holding Save as…, Feedback,
  // Main menu and the territory, and the week button as its one primary; nothing in it overflows, the tabs run Home to
  // Office below it, and no page's action bar sticks to the screen. At 700 px the frame is on its phone layout (the
  // 760 px rule, hub T4a): the bottom bar shows, no Circuit tab is out, and nothing scrolls sideways.
  {
    const { ctx, page, errors } = await fresh(browser);
    await newRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    if (await page.$('#intro-close')) await page.click('#intro-close');
    const prestige = (await saved(page)).world.promotion.prestige;
    const want = `Prestige ${Math.max(0, Math.round(prestige)).toLocaleString('en-US')}`;
    const read = () => page.evaluate(() => {
      const bar = document.querySelector('header.topbar');
      if (!bar) return null;
      const r = bar.getBoundingClientRect(), text = (e) => (e?.textContent ?? '').replace(/\s+/g, ' ').trim();
      const has = (sel) => !!bar.querySelector(sel);
      const sheet = document.querySelector('#menu-sheet');
      const tabs = [...document.querySelectorAll('nav.frame-tabs button.tab')];
      const out = [...bar.querySelectorAll('*')].filter((e) => e.checkVisibility()).map((e) => [e, e.getBoundingClientRect()]).filter(([, b]) => b.width > 0 && (b.left < r.left - 1 || b.right > r.right + 1)).map(([e]) => e.id || e.className);
      return {
        brand: ['#mast-crest', '#mast-dates', '#next-show', '[data-stat="cash"]', '#menu-open'].filter(has),
        prestige: text(bar.querySelector('[data-stat="prestige"]')), countdown: text(bar.querySelector('[data-stat="countdown"]')),
        menu: sheet && bar.contains(sheet) ? ['#save-as', '#feedback-open', '#to-menu', '#mast-level'].filter((s) => sheet.querySelector(s)) : [],
        tabs: tabs.map((t) => t.id), home: document.querySelector('#tab-home')?.getAttribute('aria-pressed'),
        primaries: [...bar.querySelectorAll('.primary')].map((b) => b.hasAttribute('data-week-button')),
        fits: bar.scrollWidth <= bar.clientWidth, out,
        below: tabs.length ? tabs[0].getBoundingClientRect().top >= r.bottom - 1 : false,
        bars: [...document.querySelectorAll('.action-bar')].map((e) => window.getComputedStyle(e).position),
      };
    });
    const wide = await read();
    await page.setViewportSize({ width: 800, height: 900 });
    await page.waitForTimeout(100);
    const narrow = await read();
    await page.setViewportSize({ width: 700, height: 900 });
    await page.waitForTimeout(100);
    const phone = await page.evaluate(() => ({
      bottombar: !!document.querySelector('nav.bottombar')?.checkVisibility(),
      circuit: [...document.querySelectorAll('#tab-circuit')].some((e) => e.checkVisibility()),
      page: document.documentElement.scrollWidth,
    }));
    const ok = (x) => !!x && x.brand.length === 5 && x.prestige === want && /^To the .*Classic \d+ wk$/.test(x.countdown) && x.menu.length === 4
      && x.tabs.join() === 'tab-home,tab-card,tab-roster,tab-feuds,tab-circuit,tab-books,tab-inbox,tab-office' && x.home === 'true'
      && x.primaries.length === 1 && x.primaries[0] && x.fits && x.out.length === 0 && x.bars.length > 0 && x.bars.every((p) => !/sticky|fixed/.test(p));
    const phoneOk = phone.bottombar && !phone.circuit && phone.page <= 700;
    check(ok(wide) && ok(narrow) && narrow.below && phoneOk && errors.length === 0,
      `the frame on a desktop: top bar, ${want}, the menu, the tabs and the week button at 1100 and 800 px; the phone layout at 700 (${JSON.stringify({ wide, narrow, phone, errors }).slice(0, 900)})`);
    await ctx.close();
  }
  // 191. The frame on a phone (hub T4, spec §1): at 390 px the top bar keeps the crest, the week, cash and Prestige; the
  // bottom bar holds Home, Card, Roster, Feuds and More, the week button full width just above it; More opens a sheet
  // with Circuit, Books, Inbox, Office and the menu's items; every bottom-bar target is a thumb's size; nothing scrolls
  // sideways.
  {
    const { ctx, page, errors } = await fresh(browser, undefined, { touch: true });
    await newRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    if (await page.$('#intro-close')) await page.click('#intro-close');
    const before = await page.evaluate(() => {
      const bar = document.querySelector('header.topbar'), nav = document.querySelector('nav.bottombar'), wb = document.querySelector('[data-week-button]');
      if (!bar || !nav || !wb) return null;
      const vis = (sel) => [...bar.querySelectorAll(sel)].some((e) => e.checkVisibility());
      const n = nav.getBoundingClientRect(), w = wb.getBoundingClientRect();
      return {
        shown: ['#mast-crest', '#mast-week', '[data-stat="cash"]', '[data-stat="prestige"]'].filter(vis),
        hidden: ['#next-show', '[data-stat="countdown"]', '#menu-open', '[data-week-button]'].filter((s) => !vis(s)),
        tabs: [...nav.querySelectorAll('button, summary')].filter((e) => e.checkVisibility()).map((e) => (e.querySelector('.tab-label') ?? e).textContent.trim()),
        above: w.bottom <= n.top + 1 && n.top - w.bottom <= 16, width: Math.round(w.width),
        small: [...nav.querySelectorAll('button, summary')].filter((e) => e.checkVisibility()).map((e) => e.getBoundingClientRect()).filter((b) => b.width < 44 || b.height < 44).length,
        page: document.documentElement.scrollWidth,
      };
    });
    await page.click('#more-open');
    await page.waitForTimeout(250);
    const more = await page.evaluate(() => ['#tab-circuit', '#tab-books', '#tab-inbox', '#tab-office', '#save-as', '#feedback-open', '#to-menu']
      .filter((s) => document.querySelector(`#more-sheet ${s}`)?.checkVisibility()));
    check(!!before && before.shown.length === 4 && before.hidden.length === 4 && before.tabs.join() === 'Home,Card,Roster,Feuds,More' && before.above && before.width >= 390 - 2 * 16 - 2
      && before.small === 0 && before.page <= 390 && more.length === 7 && errors.length === 0,
      `the frame on a phone: the top bar's four, the bottom bar and More, the week button above it (${JSON.stringify({ before, more, errors })})`);
    await ctx.close();
  }
  // 192. The week button walks a week (hub T4, spec §4): Answer or Call the main event, then Run the week once the call
  // is locked, then On to <next week> on the results, the week the results page names (hub T4a), then Home. A
  // double-click on Run the week runs the week once and leaves its results showing: the second click is the stray half
  // of the double press, not On to the next week. From the results' Books link, On to the next week still leads Home.
  {
    const { ctx, page, errors } = await fresh(browser);
    await newRun(page);
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    if (await page.$('#intro-close')) await page.click('#intro-close');
    const wb = () => weekButton(page);
    const labels = [await wb()];
    if (await page.$('#confirm-owner')) await page.click('#confirm-owner');
    await page.waitForSelector('#call-lock', { timeout: 60000 });
    labels.push(await wb());
    await takeCall(page);
    labels.push(await wb());
    await page.click('#approve-run');
    await page.waitForSelector('#results-continue', { timeout: 120000 });
    labels.push(await wb());
    // The results page's own line: "Next: Continue to <week>."
    const named = (await page.textContent('#results-next')).trim().replace(/^Next: Continue to /, '').replace(/\.$/, '');
    await page.click('#results-continue');
    await page.waitForSelector('#tab-home[aria-pressed="true"]', { timeout: 60000 });
    const home = !(await page.$('#results-continue'));
    const walked = /^(Answer: .+|Answer \d+ calls|Call the main event)$/.test(labels[0]?.label ?? '') && labels[1]?.label === 'Call the main event'
      && labels[2]?.label === 'Run the week ▶' && labels[2]?.id === 'approve-run' && labels[3]?.label === `On to ${named.split(' · ')[0]} ▶` && /^Week \d+ · \w+\.? \d+/.test(named) && labels[3]?.id === 'results-continue' && home;
    // The next week: the call locked, then a double-click on Run the week.
    await page.waitForSelector('#confirm-owner', { timeout: 60000 });
    if (await page.$('#confirm-owner')) await page.click('#confirm-owner');
    await page.waitForSelector('#call-lock', { timeout: 60000 });
    await takeCall(page);
    const ready = await wb();
    const s0 = await saved(page);
    const box = await (await page.$('[data-week-button]')).boundingBox();
    const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
    // A double-click is two presses: the first counted once, the second (120 ms on) counted twice by the browser.
    await page.mouse.click(x, y, { clickCount: 1 });
    await page.waitForTimeout(120);
    await page.mouse.down({ clickCount: 2 });
    await page.mouse.up({ clickCount: 2 });
    await page.waitForTimeout(400);
    const s1 = await saved(page);
    const after = { reports: s1.reports.length - s0.reports.length, week: s1.world.week - s0.world.week, results: await page.evaluate(() => !!document.querySelector('#results-continue')) };
    // From the results' own Books link, the week button still reads On to the next week, and it leads Home (spec §4, §5).
    await page.click('#results-books');
    await page.waitForSelector('#tab-books[aria-pressed="true"]');
    await page.waitForTimeout(600);
    const fromBooks = { wb: await wb() };
    await page.click('[data-week-button]');
    await page.waitForTimeout(400);
    fromBooks.home = !!(await page.$('#tab-home[aria-pressed="true"]')) && !(await page.$('#results-continue'));
    check(walked && ready?.id === 'approve-run' && after.reports === 1 && after.week === 1 && after.results && /^On to Week \d+ ▶$/.test(fromBooks.wb?.label ?? '') && fromBooks.home && errors.length === 0,
      `the week button walks a week, a double-click on Run the week runs it once, and On to the next week from the Books leads Home (${JSON.stringify({ labels, named, ready, after, fromBooks, errors })})`);
    await ctx.close();
  }
  // 203. The week button tells the truth at the week's edges (hub T4a, spec §4): on a broadcast week, with the call
  // locked, it reads Approve the card ▶ and says the broadcast pick follows, then Answer: The broadcast pick; a card that
  // breaks a pinned plan reads Answer: Your plans after Run, which lands on #plan-ask, and Run anyway there runs the week
  // once; a card over its time reads Fix the card with #card-status's words and goes to the Card tab at the running
  // time; Road's week 51 results read See the season's verdict ▶, and a fold's results See how it ended ▶ with the top
  // bar's Prestige a dash; a save whose cards the engine refuses reads Answer: That won't work, with the desk's own plain
  // words (its Change button), never the engine's ids.
  {
    const out = {}, errs = [];
    const part = async (name, fn) => {
      const { ctx, page, errors } = await fresh(browser);
      try { out[name] = await fn(page); } catch (e) { out[name] = { threw: String(e).slice(0, 200) }; }
      errs.push(...errors);
      await ctx.close();
    };
    // 1. A broadcast week (the Channel 6 scenario's first broadcast, as check 101 plays it).
    await part('broadcast', async (page) => {
      await page.goto(PAGE + '?legacy');
      await page.click('#new-game');
      await page.click('#scenario-channel-6');
      await page.click('#start-scenario');
      await page.waitForSelector('#confirm-owner', { timeout: 60000 });
      if (await page.$('#intro-close')) await page.click('#intro-close');
      const ahead = async () => {
        await page.click('#tab-home');
        await page.click('#play-ahead summary');
        await page.selectOption('#play-target', await page.$$eval('#play-target option', (os) => os.at(-1).value));
        await page.click('#play-go');
        await page.waitForSelector('#recap', { timeout: 180000 });
        return page.textContent('#recap');
      };
      await ahead();
      const stop = await ahead();
      await page.click('#confirm-owner');
      await page.waitForSelector('#call-lock', { timeout: 60000 });
      await takeCall(page);
      const before = await weekButton(page);
      await page.click('#approve-run');
      await page.waitForSelector('#broadcast', { timeout: 60000 });
      return { first: /first broadcast/.test(stop), before, after: await weekButton(page) };
    });
    // 2. Cards that break a pinned plan (the plan checks' protect pin on C0012, whom the booker's card has losing).
    await part('plan', async (page) => {
      await newRun(page);
      await page.waitForSelector('#confirm-owner', { timeout: 60000 });
      if (await page.$('#intro-close')) await page.click('#intro-close');
      await page.click('#confirm-owner');
      await page.waitForSelector('#call-lock', { timeout: 60000 });
      await takeCall(page);
      await page.click('#tab-roster');
      await page.click('#roster-board [data-wrestler="C0012"]');
      await page.click('#pin-C0012');
      await page.waitForSelector('#plan-kind-protect');
      await page.click('#plan-pin');
      await toWeek(page);
      const ready = await weekButton(page);
      const s0 = await saved(page);
      await page.click('#approve-run');
      await page.waitForSelector('#week-answer', { timeout: 60000 });
      const asked = await weekButton(page);
      await page.click('#week-answer');
      await page.waitForTimeout(200);
      const focus = await page.evaluate(() => document.activeElement?.id ?? null);
      await page.click('#plan-anyway');
      await page.waitForSelector('#results-next', { timeout: 120000 });
      const s1 = await saved(page);
      return { ready, asked, focus, reports: s1.reports.length - s0.reports.length };
    });
    // 3. A card over its time: the main event's length past what the loop card holds.
    await part('fix', async (page) => {
      await newRun(page);
      await page.waitForSelector('#confirm-owner', { timeout: 60000 });
      if (await page.$('#intro-close')) await page.click('#intro-close');
      await page.click('#confirm-owner');
      await page.waitForSelector('#call-lock', { timeout: 60000 });
      await takeCall(page);
      const mm = await page.$eval('[id^="loop-"][id$="-minutes"]', (e) => e.id);
      const [used, limit] = (await page.textContent('#loop-time')).match(/\d+/g).map(Number);
      await page.fill('#' + mm, String(Math.min(60, Number(await page.inputValue('#' + mm)) + limit - used + 3)));
      await page.waitForTimeout(100);
      const wb = await weekButton(page);
      const status = await page.evaluate(() => (document.querySelector('#card-status > span')?.textContent ?? '').trim());
      await page.click('#week-card');
      await page.waitForTimeout(200);
      const landed = await page.evaluate(() => ({ card: !!document.querySelector('#tab-card[aria-pressed="true"]'), focus: document.activeElement?.id ?? null }));
      return { wb, status, landed };
    });
    // 4. Road's week 51 results (check 59's path), then a fold's (check 48's: the cash taken away).
    await part('verdict', async (page) => {
      await newRun(page);
      await page.waitForSelector('#confirm-owner', { timeout: 60000 });
      await playAheadTo(page, 'Week 51', '#recap');
      await page.click('#delegate-run');
      await page.waitForSelector('#results-screen', { timeout: 120000 });
      return { wb: await weekButton(page) };
    });
    await part('fold', async (page) => {
      await newRun(page);
      await page.waitForSelector('#confirm-owner', { timeout: 60000 });
      await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('payoff-road-to-december')); s.world.promotion.cash = -50000000; localStorage.setItem('payoff-road-to-december', JSON.stringify(s)); });
      await page.reload();
      await continueRun(page);
      await page.waitForSelector('#confirm-owner', { timeout: 60000 });
      await page.click('#delegate-run');
      await page.waitForSelector('#results-next', { timeout: 120000 });
      const prestige = await page.evaluate(() => (document.querySelector('header.topbar [data-stat="prestige"]')?.textContent ?? '').replace(/\s+/g, ' ').trim());
      return { wb: await weekButton(page), prestige };
    });
    // 5. A save whose cards the engine refuses: a wrestler booked in two bouts.
    await part('fault', async (page) => {
      await newRun(page);
      await page.waitForSelector('#confirm-owner', { timeout: 60000 });
      if (await page.$('#intro-close')) await page.click('#intro-close');
      await page.click('#confirm-owner');
      await page.waitForSelector('#approve-cards');
      await more(page); await page.click('#approve-cards');
      await page.waitForSelector('#run-week');
      await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('payoff-road-to-december')); const m = s.answers.cards.loop.matches; m[0].wrestlers[0] = m[1].wrestlers[0]; localStorage.setItem('payoff-road-to-december', JSON.stringify(s)); });
      await page.reload();
      await continueRun(page);
      await page.waitForSelector('#change-decision', { timeout: 60000 });
      const change = (await page.textContent('#change-decision')).trim();
      return { wb: await weekButton(page), change };
    });
    const { broadcast: b, plan, fix, verdict, fold, fault } = out;
    const ok1 = !!b?.first && b.before?.label === 'Approve the card ▶' && b.before.sub === 'then the broadcast pick' && b.before.id === 'approve-run' && b.after?.label === 'Answer: The broadcast pick';
    const ok2 = plan?.ready?.label === 'Run the week ▶' && plan.asked?.label === 'Answer: Your plans' && plan.focus === 'plan-ask' && plan.reports === 1;
    const ok3 = fix?.wb?.label === 'Fix the card' && fix.wb.id === 'week-card' && !!fix.status && fix.wb.sub === fix.status && fix.landed?.card && fix.landed.focus === 'loop-time';
    const ok4 = verdict?.wb?.label === 'See the season\'s verdict ▶' && fold?.wb?.label === 'See how it ended ▶' && fold.prestige === 'Prestige —';
    const ok5 = fault?.wb?.label === 'Answer: That won\'t work' && fault.wb.id === 'week-answer' && !!fault.change && fault.wb.sub === fault.change && !/C\d{2,}|Illegal card/.test(fault.wb.sub);
    check(ok1 && ok2 && ok3 && ok4 && ok5 && errs.length === 0,
      `the week button tells the truth: broadcast ${ok1}, plans ${ok2}, fix ${ok3}, verdict and fold ${ok4}, refused ${ok5} (${JSON.stringify({ out, errs }).slice(0, 1600)})`);
  }
  // 193. An owed call in a panel (hub T5, spec §2, §3): a new game's week 1 lists the Office's Opening prices on Home,
  // stamped Needs an answer, and the Home tab's count is 1. The week button opens it in a panel over Home, the desk's
  // head and Confirm inside, the focus on the panel's title, no id on the page twice. Escape closes the panel onto its
  // call's Open; Confirm closes it Home, the commit line said, the week button on to the call. A wrestler's card opened
  // from a panel (the call's) stacks above it and closes back into it. On a phone, a double tap on the week button opens the panel
  // once: the second tap, 120 ms on, lands on nothing in it (the 600 ms guard, A3c), and the draft is untouched.
  {
    const { ctx, page, errors } = await fresh(browser);
    const R = page.raw;
    await newRun(page);
    await R.waitForSelector('.call-card[data-kind="office"]', { timeout: 60000 }).catch(() => {});
    if (await R.$('#intro-close')) await R.click('#intro-close');
    const cards = await callCards(page), badge = await homeBadge(page), wb0 = await weekButton(page);
    const office = cards.find((c) => c.kind === 'office');
    await R.click('[data-week-button]');
    await R.waitForSelector('dialog.panel[open]', { timeout: 10000 }).catch(() => {});
    await page.waitForTimeout(250);
    const opened = await page.evaluate(() => { const d = document.querySelector('dialog.panel[open]'); return { title: !!d?.querySelector('#desk-title'), confirm: !!d?.querySelector('#confirm-owner'), focus: document.activeElement?.id ?? null }; });
    opened.dup = await dupIds(page);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(250);
    const escaped = await page.evaluate(() => ({ panel: !!document.querySelector('dialog.panel[open]'), focus: document.activeElement?.id ?? null }));
    await R.click('#call-open-office').catch(() => {});
    await R.waitForSelector('dialog.panel[open] #confirm-owner', { timeout: 10000 }).catch(() => {});
    await R.click('dialog.panel[open] #confirm-owner').catch(() => {});
    await page.waitForTimeout(400);
    const answered = await page.evaluate(() => ({ panel: !!document.querySelector('dialog.panel[open]'), home: !!document.querySelector('#tab-home[aria-pressed="true"]'),
      said: document.getElementById('announcer')?.textContent ?? '', line: document.getElementById('home-commit')?.textContent ?? '', focus: document.activeElement?.id ?? null }));
    answered.wb = await weekButton(page);
    // A wrestler's card from inside a panel, and back: the call's, whose pair are named (the Office names nobody).
    await R.click('[data-week-button]');
    await R.waitForSelector('dialog.panel[open][data-kind="call"]', { timeout: 10000 }).catch(() => {});
    await page.waitForTimeout(250);
    const name = await R.$('dialog.panel[open] button.name[data-wrestler]');
    const file = { name: !!name };
    if (name) {
      await name.click();
      await R.waitForSelector('#file-dialog[open]', { timeout: 10000 }).catch(() => {});
      file.shown = !!(await R.$('#file-dialog[open]'));
      await page.keyboard.press('Escape');
      await R.waitForSelector('#file-dialog[open]', { state: 'detached', timeout: 10000 }).catch(() => {});
      await page.waitForTimeout(150);
      Object.assign(file, await page.evaluate(() => ({ panel: !!document.querySelector('dialog.panel[open]'), inside: !!document.activeElement?.closest('dialog.panel') })));
    }
    errors.push(...(await (async () => {
      // The phone's double tap.
      const t = await fresh(browser, null, { touch: true });
      const tp = t.page;
      await newRun(tp);
      await tp.raw.waitForSelector('.call-card[data-kind="office"]', { timeout: 60000 }).catch(() => {});
      if (await tp.raw.$('#intro-close')) await tp.raw.click('#intro-close');
      const d0 = JSON.stringify((await saved(tp)).draft ?? null);
      const box = await (await tp.raw.$('[data-week-button]')).boundingBox();
      const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
      await tp.touchscreen.tap(x, y);
      await tp.waitForTimeout(120);
      await tp.touchscreen.tap(x, y);
      await tp.waitForTimeout(500);
      file.tap = { panel: !!(await tp.raw.$('dialog.panel[open]')), same: JSON.stringify((await saved(tp)).draft ?? null) === d0, sheet: await tp.evaluate(() => { const d = document.querySelector('dialog.panel[open]'); if (!d) return null; const r = d.getBoundingClientRect(); return { bottom: Math.round(r.bottom), width: Math.round(r.width) }; }) };
      await t.ctx.close();
      return t.errors;
    })()));
    const ok1 = office?.stamp === 'owed' && office.title === 'Opening prices' && /Needs an answer/.test(office.says ?? '') && office.open === 'call-open-office' && badge === '1' && wb0?.label === 'Answer: Opening prices';
    const ok2 = opened.title && opened.confirm && opened.focus === 'panel-title' && opened.dup.length === 0;
    const ok3 = file.name && file.shown && file.panel && file.inside;
    const ok4 = !escaped.panel && escaped.focus === 'call-open-office';
    const ok5 = !answered.panel && answered.home && answered.said.length > 0 && answered.line.includes(answered.said.trim()) && answered.wb?.label === 'Call the main event' && answered.focus === 'home-title';
    const ok6 = file.tap?.panel && file.tap.same && file.tap.sheet?.width === 390 && file.tap.sheet.bottom === 844;
    check(ok1 && ok2 && ok3 && ok4 && ok5 && ok6 && errors.length === 0,
      `an owed call opens in a panel: listed ${ok1}, opened ${ok2}, a card from inside ${ok3}, Escape ${ok4}, answered ${ok5}, a phone's double tap ${ok6} (${JSON.stringify({ cards, badge, wb0, opened, file, escaped, answered, errors }).slice(0, 1600)})`);
    await ctx.close();
  }
  // 194. The kinds of call (hub T5, spec §2): a contract renewal is owed and its panel holds Accept; the sandbox
  // station's offer is the Office's owed call, Channel 6's offer; with a broadcast due, the cards step shows the
  // broadcast pick waiting After the card, greyed with no button; from week 40 on Road with no headliner plan, the
  // December headliner is an optional call, gone once its panel makes the plan. The Home tab counts the owed calls but
  // the main event's own (Your call, A4), and nothing optional or waiting.
  {
    const out = {}, errs = [];
    const counted = (cs) => { const n = cs.filter((c) => c.stamp === 'owed' && c.kind !== 'call').length; return n ? String(n) : null; };
    const part = async (name, fn) => {
      const { ctx, page, errors } = await fresh(browser);
      try { out[name] = await fn(page); } catch (e) { out[name] = { threw: String(e).slice(0, 200) }; }
      errs.push(...errors);
      await ctx.close();
    };
    await part('renewal', async (page) => {
      await newRun(page);
      await page.waitForSelector('#confirm-owner', { timeout: 60000 });
      await playAheadTo(page, 'Week 45', '#recap');
      await page.raw.waitForSelector('.call-card[data-kind="renewal"]', { timeout: 60000 });
      const cs = await callCards(page), badge = await homeBadge(page);
      await page.raw.click('#call-open-renewal');
      await page.raw.waitForSelector('dialog.panel[open]', { timeout: 10000 });
      return { card: cs.find((c) => c.kind === 'renewal'), counts: badge === counted(cs), accept: !!(await page.raw.$('dialog.panel[open] #renewal-accept')), dup: await dupIds(page) };
    });
    await part('station', async (page) => {
      await page.click('#new-game');
      await page.click('#scenario-sandbox-year');
      await page.click('#start-scenario');
      await page.waitForSelector('#draft-start', { timeout: 60000 });
      await page.click('#draft-start');
      await page.waitForSelector('#confirm-owner', { timeout: 60000 });
      if (await page.$('#intro-close')) await page.click('#intro-close');
      let cs = [];
      for (let k = 0; k < 10; k++) {
        await page.click('#tab-home');
        await page.click('#play-ahead summary');
        await page.selectOption('#play-target', await page.$$eval('#play-target option', (os) => os.at(-1).value));
        await page.click('#play-go');
        await page.waitForSelector('#recap', { timeout: 240000 });
        cs = await callCards(page);
        if (cs.some((c) => c.kind === 'office' && /Channel 6/.test(c.title ?? ''))) break;
      }
      return { card: cs.find((c) => c.kind === 'office'), counts: (await homeBadge(page)) === counted(cs) };
    });
    await part('broadcast', async (page) => {
      await page.goto(PAGE + '?legacy');
      await page.click('#new-game');
      await page.click('#scenario-channel-6');
      await page.click('#start-scenario');
      await page.waitForSelector('#confirm-owner', { timeout: 60000 });
      if (await page.$('#intro-close')) await page.click('#intro-close');
      const ahead = async () => {
        await page.click('#tab-home');
        await page.click('#play-ahead summary');
        await page.selectOption('#play-target', await page.$$eval('#play-target option', (os) => os.at(-1).value));
        await page.click('#play-go');
        await page.waitForSelector('#recap', { timeout: 180000 });
      };
      await ahead();
      await ahead();
      await page.click('#confirm-owner');
      await page.raw.waitForSelector('.call-card[data-kind="broadcast"]', { timeout: 60000 });
      const cs = await callCards(page);
      return { card: cs.find((c) => c.kind === 'broadcast'), call: cs.find((c) => c.kind === 'call'), counts: (await homeBadge(page)) === counted(cs) };
    });
    await part('headliner', async (page) => {
      await newRun(page);
      await page.raw.waitForSelector('.call-card[data-kind="headliner"]', { timeout: 60000 });
      if (await page.raw.$('#intro-close')) await page.raw.click('#intro-close');
      const before = await callCards(page);
      await page.raw.click('#call-open-headliner');
      await page.raw.waitForSelector('dialog.panel[open][data-kind="headliner"]', { timeout: 10000 });
      const dup = await dupIds(page);
      if (await page.raw.$('dialog.panel[open] #december-early')) await page.raw.click('dialog.panel[open] #december-early');
      await page.raw.waitForSelector('dialog.panel[open] #headliner-list button[id^="headline-"]', { timeout: 10000 });
      await page.raw.click('dialog.panel[open] #headliner-list button[id^="headline-"]');
      await page.waitForTimeout(400);
      const after = await callCards(page);
      return { card: before.find((c) => c.kind === 'headliner'), counts: (await homeBadge(page)) === counted(before), dup, closed: !(await page.raw.$('dialog.panel[open]')), gone: !after.some((c) => c.kind === 'headliner'), plan: ((await saved(page)).plans ?? []).length };
    });
    const { renewal: r, station: st, broadcast: b, headliner: hl } = out;
    const ok1 = r?.card?.stamp === 'owed' && /Needs an answer/.test(r.card.says ?? '') && r.accept && r.counts && r.dup?.length === 0;
    const ok2 = st?.card?.stamp === 'owed' && st.card.title === 'Channel 6\'s offer' && st.counts;
    const ok3 = b?.card?.stamp === 'waiting' && b.card.line === 'After the card' && b.card.disabled === 'true' && b.card.open === null && /Your call/.test(b.call?.says ?? '') && b.counts;
    const ok4 = hl?.card?.stamp === 'optional' && hl.card.open === 'call-open-headliner' && hl.counts && hl.dup?.length === 0 && hl.closed && hl.gone && hl.plan > 0;
    check(ok1 && ok2 && ok3 && ok4 && errs.length === 0,
      `the kinds of call: a renewal ${ok1}, the station's offer ${ok2}, the broadcast waiting ${ok3}, the December headliner ${ok4} (${JSON.stringify({ out, errs }).slice(0, 1600)})`);
  }
  // 195. Panels keep the work (hub T5, A2, A3): in the Office panel the road price's ArrowUp re-renders the page but the
  // panel stays open, unreplayed (its data-opened), at its scroll, the focus on the stepper. Closed with ✕ unconfirmed,
  // the Office's call reads not confirmed, and reopened it has the changed price. Past the Office, the Office tab is
  // read-only, its Change saying the week waits until you confirm, and Change reopens the Office as owed. At 1100 px no
  // panel the check opens overflows its body, and no id is on the page twice. A bout built to slot 3's finish step: the
  // week button, the call's Open and Home's Continue (hub T6) each land on the Card tab inside that step, the build unchanged.
  {
    const { ctx, page, errors } = await fresh(browser);
    const R = page.raw;
    await newRun(page);
    await R.waitForSelector('.call-card[data-kind="office"]', { timeout: 60000 }).catch(() => {});
    if (await R.$('#intro-close')) await R.click('#intro-close');
    const fits = [];
    await R.click('[data-week-button]');
    await R.waitForSelector('dialog.panel[open] #price', { timeout: 10000 }).catch(() => {});
    await page.waitForTimeout(250);
    fits.push({ ...(await panelFit(page)), dup: await dupIds(page) });
    const p0 = await page.evaluate(() => { const d = document.querySelector('dialog.panel[open]'), b = d?.querySelector('.panel-body'), p = document.getElementById('price');
      p?.scrollIntoView({ block: 'center' }); p?.focus(); return { opened: d?.dataset.opened ?? null, top: b?.scrollTop ?? null, value: p?.getAttribute('aria-valuenow') ?? null }; });
    p0.top = await page.evaluate(() => document.querySelector('dialog.panel[open] .panel-body')?.scrollTop ?? null);
    await page.keyboard.press('ArrowUp');
    await page.waitForTimeout(300);
    const p1 = await page.evaluate(() => { const d = document.querySelector('dialog.panel[open]'); return { open: !!d, opened: d?.dataset.opened ?? null, top: d?.querySelector('.panel-body')?.scrollTop ?? null,
      focus: document.activeElement?.id ?? null, value: document.getElementById('price')?.getAttribute('aria-valuenow') ?? null }; });
    await R.click('#panel-close').catch(() => {});
    await page.waitForTimeout(250);
    const closed = { open: !!(await R.$('dialog.panel[open]')), card: (await callCards(page)).find((c) => c.kind === 'office') };
    await R.click('#call-open-office').catch(() => {});
    await R.waitForSelector('dialog.panel[open] #price', { timeout: 10000 }).catch(() => {});
    closed.again = await page.evaluate(() => document.getElementById('price')?.getAttribute('aria-valuenow') ?? null);
    // Past the Office: the Office tab, read-only, and its Change.
    await R.click('dialog.panel[open] #confirm-owner').catch(() => {});
    await page.waitForTimeout(400);
    await R.click('[data-week-button]');
    await R.waitForSelector('dialog.panel[open][data-kind="call"]', { timeout: 10000 }).catch(() => {});
    await page.waitForTimeout(250);
    fits.push({ ...(await panelFit(page)), dup: await dupIds(page) });
    await R.click('#panel-close').catch(() => {});
    await R.click('#call-open-headliner').catch(() => {});
    await R.waitForSelector('dialog.panel[open][data-kind="headliner"]', { timeout: 10000 }).catch(() => {});
    await page.waitForTimeout(250);
    fits.push({ ...(await panelFit(page)), dup: await dupIds(page) });
    await R.click('#panel-close').catch(() => {});
    await R.click('#tab-office');
    await R.waitForSelector('#view-office', { timeout: 10000 }).catch(() => {});
    const tab = await page.evaluate(() => ({ steppers: [...document.querySelectorAll('#view-office [role="spinbutton"]')].filter((e) => e.getAttribute('aria-disabled') !== 'true').length,
      line: document.querySelector('#view-office [id^="office-change-line"]')?.textContent ?? '', change: document.querySelector('#view-office button[id^="office-change"]')?.id ?? null }));
    if (tab.change) await R.click('#' + tab.change);
    await page.waitForTimeout(400);
    tab.reopened = await page.evaluate(() => ({ confirm: !!document.querySelector('#confirm-owner'), price: !!document.querySelector('#price:not([aria-disabled="true"])') }));
    tab.wb = await weekButton(page);
    await R.click('#tab-home');
    tab.card = (await callCards(page)).find((c) => c.kind === 'office');
    // Slot 3's finish step on the Card tab.
    await R.click('#call-open-office').catch(() => {});
    await R.waitForSelector('dialog.panel[open] #confirm-owner', { timeout: 10000 }).catch(() => {});
    await R.click('dialog.panel[open] #confirm-owner').catch(() => {});
    await page.waitForTimeout(400);
    await R.click('[data-week-button]');
    await R.waitForSelector('dialog.panel[open] #call-book-all', { timeout: 10000 }).catch(() => {});
    await R.click('dialog.panel[open] #call-book-all').catch(() => {});
    await R.waitForSelector('#view-card #bout-title', { timeout: 10000 }).catch(() => {});
    for (let k = 0; k < 2; k++) { await R.click('#suggest-bout'); await callFeud(page); await R.click('#lock-bout'); await page.waitForTimeout(150); }
    if (await R.$('#book-next')) await R.click('#book-next');
    if (await R.$('#choose-another')) await R.click('#choose-another');
    const pair = await page.$eval('#view-card [id^="match-"]:not([disabled])', (b) => b.id).catch(() => null);
    if (pair) await R.click('#' + pair);
    await R.click('#step-winner .step-opt').catch(() => {});
    await page.waitForTimeout(200);
    const build0 = JSON.stringify((await saved(page)).build ?? null);
    const lands = [];
    for (const go of ['[data-week-button]', '.call-card[data-kind="call"] button', '#home-continue']) {
      await R.click('#tab-home');
      await page.waitForTimeout(150);
      const btn = await R.$(go);
      if (btn) await btn.click();
      await page.waitForTimeout(400);
      lands.push(await page.evaluate((g) => ({ go: g, card: !!document.querySelector('#view-card'), step: document.activeElement?.closest('fieldset.bout-step, details.bout-step')?.id ?? null,
        slot: document.querySelector('#view-card .slot-row[aria-current="step"]')?.id ?? null, focus: document.activeElement?.id ?? null }), go));
    }
    const build1 = JSON.stringify((await saved(page)).build ?? null);
    const ok1 = p0.opened && p1.open && p1.opened === p0.opened && p1.top === p0.top && p1.focus === 'price' && p1.value !== p0.value;
    const ok2 = !closed.open && /not confirmed/.test(closed.card?.title ?? '') && closed.again === p1.value;
    const ok3 = tab.steppers === 0 && /the week waits until you confirm/.test(tab.line) && tab.reopened.confirm && tab.reopened.price && /not confirmed/.test(tab.card?.title ?? '') && tab.card?.stamp === 'owed';
    const ok4 = fits.length === 3 && fits.every((f) => f.fits && f.dup.length === 0);
    const ok5 = lands.length === 3 && lands.every((l) => l.card && l.step === 'step-finish' && l.slot === 'slot-2') && build1 === build0 && build0 !== 'null' && (await dupIds(page)).length === 0;
    check(ok1 && ok2 && ok3 && ok4 && ok5 && errors.length === 0,
      `panels keep the work: a re-render ${ok1}, closed unconfirmed ${ok2}, the Office tab past its step ${ok3}, every panel fits with unique ids ${ok4}, slot 3's finish step ${ok5} (${JSON.stringify({ p0, p1, closed, tab, fits, lands, errors }).slice(0, 1800)})`);
    await ctx.close();
  }
  // 204. Changing the Office keeps the call and the card (hub T5, A1): the call locked with a dirty finish, the Office
  // changed from its door off its step (the Office tab's Change), the road price stepped and confirmed: the week button
  // reads Run the week ▶, the call stands, its finish unchanged. Every bout booked and slot 1 locked, the same change
  // brings the bouts back, and Home says so.
  {
    const out = {}, errs = [];
    const part = async (name, fn) => {
      const { ctx, page, errors } = await fresh(browser);
      try { out[name] = await fn(page); } catch (e) { out[name] = { threw: String(e).slice(0, 200) }; }
      errs.push(...errors);
      await ctx.close();
    };
    const R0 = async (page) => {
      await newRun(page);
      await page.raw.waitForSelector('.call-card[data-kind="office"]', { timeout: 60000 }).catch(() => {});
      if (await page.raw.$('#intro-close')) await page.raw.click('#intro-close');
      await page.raw.click('[data-week-button]');
      await page.raw.waitForSelector('dialog.panel[open] #confirm-owner', { timeout: 10000 });
      await page.raw.click('dialog.panel[open] #confirm-owner');
      await page.waitForTimeout(400);
      await page.raw.click('[data-week-button]');
      await page.raw.waitForSelector('dialog.panel[open] #call-lock', { timeout: 10000 });
    };
    // Through the Office tab's Change, a price stepped, confirmed.
    const change = async (page) => {
      await page.raw.click('#tab-office');
      await page.raw.waitForSelector('#office-change-tab', { timeout: 10000 });
      await page.raw.click('#office-change-tab');
      await page.raw.waitForSelector('#price', { timeout: 10000 });
      await page.focus('#price');
      await page.keyboard.press('ArrowUp');
      await page.waitForTimeout(200);
      await page.raw.click('#confirm-owner');
      await page.waitForTimeout(500);
    };
    const finishOf = (s) => { const c = s.called; const m = c ? s.draft?.value?.[c.which]?.matches?.find((x) => x.id === c.id) : null; return m ? { finish: m.finish ?? null, winner: m.plannedWinner ?? null } : null; };
    await part('call', async (page) => {
      await R0(page);
      await page.raw.click('dialog.panel[open] #step-winner .step-opt');
      await page.raw.click('dialog.panel[open] #finish-dirty');
      for (const st of ['stip', 'minutes']) if (await page.raw.$(`dialog.panel[open] #step-${st} .step-opt:has(.booker-call)`) && !(await page.raw.$(`dialog.panel[open] #step-${st} .step-opt[aria-pressed="true"]`))) await page.raw.click(`dialog.panel[open] #step-${st} .step-opt:has(.booker-call)`);
      await page.raw.click('dialog.panel[open] #call-lock');
      await page.waitForTimeout(400);
      const s0 = await saved(page), locked = { wb: await weekButton(page), panel: !!(await page.raw.$('dialog.panel[open]')), focus: await page.evaluate(() => document.activeElement?.id ?? null) };
      await change(page);
      const s1 = await saved(page);
      return { locked, before: finishOf(s0), after: finishOf(s1), called: !!s1.called, wb: await weekButton(page) };
    });
    await part('card', async (page) => {
      await R0(page);
      await page.raw.click('dialog.panel[open] #call-book-all');
      await page.raw.waitForSelector('#view-card #bout-title', { timeout: 10000 });
      await page.raw.click('#suggest-bout');
      await callFeud(page);
      await page.raw.click('#lock-bout');
      await page.waitForTimeout(200);
      const slots = (s) => (s.build?.loop?.slots ?? []).map((x) => (x ? `${x.wrestlers?.join('-')}:${x.locked ? 'locked' : 'draft'}` : null));
      const b0 = slots(await saved(page));
      await page.raw.click('#tab-home');
      await change(page);
      const said = await page.evaluate(() => ({ announcer: document.getElementById('announcer')?.textContent ?? '', home: document.getElementById('home-commit')?.textContent ?? '', tab: document.querySelector('#tab-home[aria-pressed="true"]') !== null }));
      return { b0, b1: slots(await saved(page)), said };
    });
    const { call: c, card: k } = out;
    const ok1 = c?.locked?.wb?.label === 'Run the week ▶' && !c.locked.panel && c.locked.focus === c.locked.wb.id && c.before?.finish === 'dirty' && c.called && JSON.stringify(c.after) === JSON.stringify(c.before) && c.wb?.label === 'Run the week ▶';
    const ok2 = !!k?.b0?.[0]?.endsWith(':locked') && k.b1?.[0] === k.b0[0] && /kept as you booked/.test(k.said?.announcer ?? '') && k.said.tab;
    check(ok1 && ok2 && errs.length === 0,
      `changing the Office keeps the call ${ok1} and the card ${ok2} (${JSON.stringify({ out, errs }).slice(0, 1600)})`);
  }
  // 196. The big panel's states (hub T6, spec §2, B4, B5): week 1 before the Office shows the night line, "First: Opening
  // prices", no face-off and no crowd chip, and one secondary button opening the Office's panel. After the Office: the
  // face-off (two busts, names, side and style, VS), the chips, Call the finish (the call's panel), Book every bout
  // myself (the Card tab, the builder open), Different pairing or format and Delegate…, with the week button the page's
  // one primary. Locked: "Your call: <winner> over <loser> <finish words>"; reviewed to Ready, the receipt, its Change
  // links and Start the week over on Home, and the week button runs the week from there. A drawn call reads "<a> and <b>
  // to a draw". Bouts of the player's own, reviewed: "Your card", the receipt's cards row yours. Delegate, then review:
  // "<booker>'s card", and the receipt's Change the cards takes it back. A build left for Home: "Card in progress" and
  // Continue back to its slot. On a phone the big panel drops Call the finish and folds the rest into Other ways.
  {
    const out = {}, errs = [];
    const part = async (name, fn) => {
      const { ctx, page, errors } = await fresh(browser);
      try { out[name] = await fn(page); } catch (e) { out[name] = { threw: String(e).slice(0, 300) }; }
      errs.push(...errors);
      await ctx.close();
    };
    const bigOf = (page) => page.evaluate(() => {
      const t = (e) => (e ? e.textContent.replace(/\s+/g, ' ').trim() : null);
      // A closed disclosure's contents keep their boxes (content-visibility): checkVisibility says what is seen.
      const vis = (e) => !!e && e.checkVisibility({ visibilityProperty: true, contentVisibilityAuto: true });
      const big = document.querySelector('#home .big-panel');
      return {
        night: t(big?.querySelector('.big-night')), line: t(big?.querySelector('.big-line')),
        sides: big ? [...big.querySelectorAll('.face-off .fo-side')].map((s) => ({ name: t(s.querySelector('.fo-name')), meta: t(s.querySelector('.fo-meta')), pic: !!s.querySelector('.fo-bust') })) : [],
        vs: t(big?.querySelector('.face-off .fo-vs')), faceOff: !!big?.querySelector('.face-off'),
        chips: big ? [...big.querySelectorAll('.big-chip')].map((c) => c.dataset.chip) : [],
        buttons: big ? [...big.querySelectorAll('button, summary')].filter(vis).map((b) => ({ id: b.id || null, text: t(b), primary: b.classList.contains('primary') })) : [],
        primaries: [...document.querySelectorAll('.primary')].filter(vis).map((b) => (b.matches('[data-week-button]') ? 'week' : b.id || b.className)),
        receipt: !!big?.querySelector('#receipt'), revise: big ? [...big.querySelectorAll('[id^="revise-"]')].map((b) => b.id) : [], restart: !!big?.querySelector('#restart-week'),
        rows: [...document.querySelectorAll('#receipt li')].map((li) => ({ what: t(li.querySelector('b')), whose: t(li.querySelector('.whose')) })),
        other: document.querySelector('#home-other') ? { tag: document.querySelector('#home-other').tagName, ids: [...document.querySelectorAll('#home-other [id]')].map((e) => e.id) } : null,
        dup: (() => { const ids = [...document.querySelectorAll('[id]')].map((e) => e.id); return [...new Set(ids.filter((x, i) => ids.indexOf(x) !== i))]; })(),
      };
    });
    const start = async (page) => {
      await newRun(page);
      await page.raw.waitForSelector('#home .big-panel', { timeout: 60000 });
      if (await page.raw.$('#intro-close')) await page.raw.click('#intro-close');
      await page.waitForTimeout(200);
    };
    const office = async (page) => {
      await page.raw.click('[data-week-button]');
      await page.raw.waitForSelector('dialog.panel[open] #confirm-owner', { timeout: 10000 });
      await page.raw.click('dialog.panel[open] #confirm-owner');
      await page.raw.waitForSelector('dialog.panel[open]', { state: 'detached', timeout: 10000 }).catch(() => {});
      await page.waitForTimeout(300);
    };
    // The call taken in its panel from the big panel's Call the finish: the booker's winner, then `finish`.
    const lock = async (page, finish) => {
      await page.raw.click('#home-call');
      await page.raw.waitForSelector('dialog.panel[open][data-kind="call"] #call-lock', { timeout: 10000 });
      await page.waitForTimeout(250);
      if (finish === 'draw' && (await page.raw.$('dialog.panel[open] #call-keep'))) await page.raw.click('dialog.panel[open] #call-keep');
      if (!(await page.raw.$('dialog.panel[open] #step-winner .step-opt[aria-pressed="true"]'))) await page.raw.click('dialog.panel[open] #step-winner .step-opt:has(.booker-call)');
      if (finish === 'draw') await page.raw.click('dialog.panel[open] #finish-draw');
      else if (!(await page.raw.$('dialog.panel[open] #step-finish .step-opt[aria-pressed="true"]'))) await page.raw.click('dialog.panel[open] #step-finish .step-opt:has(.booker-call)');
      const pair = await page.evaluate(() => [...document.querySelectorAll('dialog.panel[open] .face-off .fo-side .name')].map((b) => b.textContent.trim()));
      const winner = await page.evaluate(() => document.querySelector('dialog.panel[open] #step-winner .step-opt[aria-pressed="true"]')?.id.replace(/^winner-/, '') ?? null);
      await page.raw.click('dialog.panel[open] #call-lock');
      await page.waitForTimeout(400);
      return { pair, winner };
    };
    // Review the card to Ready without running it (More…'s Review changes on the Card tab), then Home.
    const review = async (page) => {
      if (!(await page.raw.$('#tab-card[aria-pressed="true"]'))) await page.raw.click('#tab-card');
      await page.raw.waitForSelector('#cards-more', { timeout: 10000 });
      if (await page.raw.$('#cards-more:not([open])')) await page.raw.click('#cards-more > summary');
      await page.raw.click('#approve-cards');
      await page.waitForTimeout(400);
      await page.raw.click('#tab-home');
      await page.raw.waitForSelector('#home .big-panel', { timeout: 10000 });
    };
    await part('opening', async (page) => {
      await start(page);
      const before = await bigOf(page);
      const only = before.buttons.length === 1 ? before.buttons[0] : null;
      if (only?.id) await page.raw.click('#' + only.id);
      await page.waitForTimeout(300);
      before.opens = await page.evaluate(() => !!document.querySelector('dialog.panel[open] #confirm-owner'));
      if (await page.raw.$('dialog.panel[open] #confirm-owner')) { await page.raw.click('dialog.panel[open] #confirm-owner'); await page.waitForTimeout(400); }
      const after = await bigOf(page);
      await page.raw.click('#home-call');
      await page.waitForTimeout(300);
      after.callPanel = await page.evaluate(() => !!document.querySelector('dialog.panel[open][data-kind="call"] #call-lock'));
      await page.raw.click('#panel-close');
      await page.waitForTimeout(200);
      await page.raw.click('#call-book-all-home');
      await page.waitForTimeout(400);
      after.bookAll = await page.evaluate(() => ({ tab: !!document.querySelector('#tab-card[aria-pressed="true"]'), builder: !!document.querySelector('#view-card #bout-title') }));
      return { before, after };
    });
    await part('locked', async (page) => {
      await start(page);
      await office(page);
      const call = await lock(page, 'clean');
      const locked = await bigOf(page);
      await review(page);
      const ready = await bigOf(page);
      ready.wb = await weekButton(page);
      await page.raw.click('[data-week-button]');
      await page.raw.waitForSelector('#results-continue, #sf-continue', { timeout: 60000 }).catch(() => {});
      ready.ran = !!(await page.raw.$('#results-continue, #sf-continue'));
      return { call, locked, ready };
    });
    await part('draw', async (page) => {
      await start(page);
      await office(page);
      await page.setViewportSize({ width: 390, height: 844 });
      await page.waitForTimeout(300);
      const phone = await bigOf(page);
      await page.setViewportSize({ width: 1100, height: 900 });
      await page.waitForTimeout(300);
      const call = await lock(page, 'draw');
      return { phone, call, big: await bigOf(page) };
    });
    await part('mine', async (page) => {
      await start(page);
      await office(page);
      await page.raw.click('#call-book-all-home');
      await page.raw.waitForSelector('#view-card #bout-title', { timeout: 10000 });
      for (let k = 0; k < 2; k++) { await page.raw.click('#suggest-bout'); await callFeud(page); await page.raw.click('#lock-bout'); await page.waitForTimeout(150); }
      if (await page.raw.$('#book-next')) await page.raw.click('#book-next');
      if (await page.raw.$('#choose-another')) await page.raw.click('#choose-another');
      const pairBtn = await page.$eval('#view-card [id^="match-"]:not([disabled])', (b) => b.id).catch(() => null);
      if (pairBtn) await page.raw.click('#' + pairBtn);
      await page.raw.click('#step-winner .step-opt').catch(() => {});
      await page.waitForTimeout(200);
      const left = await page.evaluate(() => ({ slot: document.querySelector('#view-card .slot-row[aria-current="step"]')?.id ?? null }));
      const build0 = JSON.stringify((await saved(page)).build ?? null);
      await page.raw.click('#tab-home');
      await page.waitForTimeout(300);
      const building = await bigOf(page);
      await page.raw.click('#home-continue');
      await page.waitForTimeout(400);
      const back = await page.evaluate(() => ({ tab: !!document.querySelector('#tab-card[aria-pressed="true"]'), slot: document.querySelector('#view-card .slot-row[aria-current="step"]')?.id ?? null,
        focus: document.activeElement?.id ?? null, inStep: !!document.activeElement?.closest('#view-card') }));
      back.same = JSON.stringify((await saved(page)).build ?? null) === build0;
      await page.raw.click('#complete-card');
      await page.waitForTimeout(400);
      await review(page);
      return { left, building, back, ready: await bigOf(page) };
    });
    await part('booker', async (page) => {
      await start(page);
      await office(page);
      await page.raw.click('#home .big-panel #delegate-menu > summary');
      await page.raw.click('#home .big-panel #accept-rest');
      await page.waitForTimeout(500);
      const ready = await bigOf(page);
      await page.raw.click('#revise-cards');
      await page.waitForTimeout(400);
      ready.back = { wb: await weekButton(page), cards: !!(await page.raw.$('#view-card, #call')) || (await weekButton(page))?.id !== 'run-week' };
      return ready;
    });
    const { opening: o, locked: l, draw: dr, mine: m, booker: bk } = out;
    const NIGHT = /^(Saturday night|.+) · .+ · .+/;
    const ok1 = NIGHT.test(o?.before?.night ?? '') && o.before.line === 'First: Opening prices' && !o.before.faceOff && !o.before.chips.includes('crowd')
      && o.before.buttons.length === 1 && !o.before.buttons[0].primary && o.before.opens;
    const a = o?.after;
    const ok2 = !!a && a.sides.length === 2 && a.sides.every((s) => s.name && /^(Face|Heel) · .+/.test(s.meta ?? '') && s.pic) && a.vs === 'VS'
      && ['price', 'crowd'].every((k) => a.chips.includes(k))
      && a.buttons.some((b) => b.id === 'home-call' && b.text === 'Call the finish') && a.buttons.some((b) => b.id === 'call-book-all-home' && b.text === 'Book every bout myself')
      && a.buttons.some((b) => b.text === 'Different pairing or format') && a.buttons.some((b) => b.text === 'Delegate…') && a.buttons.every((b) => !b.primary)
      && a.primaries.length === 1 && a.primaries[0] === 'week' && a.callPanel && a.bookAll.tab && a.bookAll.builder;
    const FIN = /^Your call: (.+) over (.+) (by pinfall|with a dirty finish|by DQ)$/;
    const ok3 = !!l?.locked && FIN.test(l.locked.line ?? '') && l.locked.sides.length === 2
      && l.ready.line === l.locked.line && l.ready.receipt && l.ready.revise.includes('revise-cards') && l.ready.revise.includes('revise-owner') && l.ready.restart
      && l.ready.wb?.id === 'run-week' && l.ready.ran && l.ready.dup.length === 0;
    const ok4 = !!dr?.big && /^Your call: .+ and .+ to a draw$/.test(dr.big.line ?? '') && dr.call.pair.every((n) => dr.big.line.includes(n))
      && !dr.phone.buttons.some((b) => b.id === 'home-call') && dr.phone.other?.tag === 'DETAILS' && ['call-book-all-home', 'call-change-home', 'delegate-menu'].every((x) => dr.phone.other.ids.includes(x));
    const ok5 = !!m?.building && m.building.line === 'Card in progress' && m.building.buttons.some((b) => b.id === 'home-continue') && m.back.tab && m.left.slot === 'slot-2' && m.back.slot === m.left.slot && m.back.inStep && m.back.same
      && m.ready.line === 'Your card' && m.ready.rows.some((r) => /card/i.test(r.what ?? '') && r.whose === 'yours');
    const ok6 = !!bk && /^.+'s card$/.test(bk.line ?? '') && bk.line !== 'Your card' && bk.receipt && bk.back?.cards;
    check(ok1 && ok2 && ok3 && ok4 && ok5 && ok6 && errs.length === 0,
      `the big panel's states: before the Office ${ok1}, the call ${ok2}, locked and ready ${ok3}, a draw and the phone ${ok4}, a build and your card ${ok5}, the booker's card ${ok6} (${JSON.stringify({ out: Object.fromEntries(Object.entries(out).map(([k, v]) => [k, JSON.stringify(v).slice(0, 900)])), errs })})`);
  }
  // 197. Tiles match their pages (hub T6, spec §2, B1–B3): the Top star tile's figure is the Roster's Star Power cell for
  // that wrestler; the Hottest feud tile's heat is the Feuds view's figure for the pair; the gate tile's figure is the
  // Office status line's "Lately about $… a week at the gate"; the big-date tile names the Classic and its weeks to go, the
  // top bar's countdown; the Courier tile shows last week's headline and opens last week's results. No tile shows a
  // change figure. On Hard no tile or chip text or aria-label carries a heat digit, the tile's grade is the Feuds
  // cell's, and the bar's width is a grade band's. Seed 2 at week 50 (Normal): the big-date tile doesn't count
  // Weasel–Calder, a feud the booker drops this week.
  {
    const out = {}, errs = [];
    const part = async (name, fn) => {
      const { ctx, page, errors } = await fresh(browser);
      try { out[name] = await fn(page); } catch (e) { out[name] = { threw: String(e).slice(0, 300) }; }
      errs.push(...errors);
      await ctx.close();
    };
    const tilesOf = (page) => page.evaluate(() => {
      const t = (e) => (e ? e.textContent.replace(/\s+/g, ' ').trim() : null);
      const tile = (k) => document.querySelector(`#home .tile[data-tile="${k}"]`);
      const feud = tile('feud'), big = document.querySelector('#home .big-panel');
      return {
        kinds: [...document.querySelectorAll('#home .tile')].map((x) => x.dataset.tile),
        star: tile('star') ? { name: t(tile('star').querySelector('.tile-name')), figure: t(tile('star').querySelector('.tile-figure')) } : null,
        feud: feud ? { a: feud.dataset.a, b: feud.dataset.b, heat: t(feud.querySelector('.tile-heat')), width: feud.querySelector('.tile-bar > span')?.style.width ?? null } : null,
        gate: tile('gate') ? t(tile('gate').querySelector('.tile-figure')) : null,
        date: tile('date') ? { label: t(tile('date').querySelector('.tile-name')), weeks: t(tile('date').querySelector('.tile-figure')), line: t(tile('date').querySelector('.tile-line')) } : null,
        courier: tile('courier') ? { head: t(tile('courier').querySelector('#lw-headline')), open: !!tile('courier').querySelector('#see-results') } : null,
        countdown: t(document.querySelector('#mast-classic b')),
        marks: [...document.querySelectorAll('#home .tile')].some((x) => /[▲▼]/.test(x.textContent)),
        // Every word and label on the tiles and the big panel's heat chip, for Hard's digit check.
        heatWords: [feud, big?.querySelector('[data-chip="heat"]')].filter(Boolean).flatMap((e) => [e.textContent, ...[...e.querySelectorAll('[aria-label]'), e].map((x) => x.getAttribute('aria-label') ?? '')]),
      };
    });
    // One week run as the office books it, so the gate, the Courier and last week's heat exist.
    const weekOn = async (page, hard) => {
      await page.click('#new-game');
      if (hard) await page.click('label[for="difficulty-hard"]');
      await page.click('#start-scenario');
      await page.raw.waitForSelector('[data-week-button]', { timeout: 60000 });
      if (await page.raw.$('#intro-close')) await page.raw.click('#intro-close');
      await page.click('#confirm-owner');
      await runCards(page);
      await page.click('#results-continue');
      await page.raw.waitForSelector('#home .big-panel', { timeout: 60000 });
      await toWeek(page);
      await page.waitForTimeout(200);
    };
    const pages = async (page, t) => {
      const res = {};
      if (t.star) {
        await page.raw.click('#tab-roster');
        await page.raw.waitForSelector('#roster-board', { timeout: 10000 });
        res.star = await page.evaluate((name) => {
          const tbl = document.getElementById('roster-board'), heads = [...tbl.querySelectorAll('thead th')].map((th) => th.textContent.trim());
          const col = heads.findIndex((x) => /Star Power/.test(x));
          const row = [...tbl.querySelectorAll('tbody tr')].find((tr) => tr.textContent.includes(name));
          return row ? row.children[col]?.textContent.trim() ?? null : null;
        }, t.star.name);
      }
      if (t.feud) {
        await page.raw.click('#tab-feuds');
        await page.raw.waitForSelector('#feuds-board', { timeout: 10000 });
        res.feud = await page.evaluate(({ a, b }) => {
          const row = document.getElementById(`feud-row-${a}-${b}`) ?? document.getElementById(`feud-row-${b}-${a}`);
          return row ? { text: row.querySelector('.bar-cell .num')?.textContent.trim() ?? null, width: row.querySelector('.bar.heat > span')?.style.width ?? null } : null;
        }, t.feud);
      }
      await page.raw.click('#tab-office');
      if (await page.raw.$('#office-change-tab')) await page.raw.click('#office-change-tab');
      await page.raw.waitForSelector('.office-status', { timeout: 10000 }).catch(() => {});
      res.gate = await page.evaluate(() => (document.querySelector('.office-status')?.textContent.match(/Lately about (\$[\d,]+) a week at the gate/) ?? [])[1] ?? null);
      return res;
    };
    await part('normal', async (page) => {
      await weekOn(page, false);
      const t = await tilesOf(page);
      const last = (await saved(page)).reports.at(-1)?.week ?? null;
      await page.raw.click('#see-results');
      await page.raw.waitForSelector('#results-screen', { timeout: 10000 }).catch(() => {});
      t.results = await page.evaluate(() => ({ shown: !!document.querySelector('#results-screen'), title: document.querySelector('#results-title')?.textContent.trim() ?? null }));
      t.last = last;
      await page.raw.click('[data-week-button]');
      await page.waitForTimeout(400);
      return { t, p: await pages(page, t) };
    });
    await part('hard', async (page) => {
      await weekOn(page, true);
      const t = await tilesOf(page);
      return { t, p: await pages(page, t) };
    });
    await part('drops', async (page) => {
      await newRun(page, 2);
      await page.raw.waitForSelector('#home .big-panel', { timeout: 60000 });
      if (await page.raw.$('#intro-close')) await page.raw.click('#intro-close');
      await playTo(page, 50);
      await toWeek(page);
      await page.waitForTimeout(300);
      const t = await tilesOf(page);
      // The shortlist behind the tile, and the booker's drops on this week's cards.
      const s = await saved(page);
      await page.raw.click('#tile-date');
      await page.raw.waitForSelector('dialog.panel[open] #headliner', { timeout: 10000 }).catch(() => {});
      const list = await page.evaluate(() => [...document.querySelectorAll('dialog.panel[open] [id^="cand-"]')].map((li) => li.id));
      // Weasel–Calder by id, and the shortlist's running feuds: the booker drops Weasel–Calder this week (past MAX_RUN).
      const byName = (re) => Object.entries(s.world.wrestlers).find(([, w]) => re.test(w.ringName ?? w.name))?.[0] ?? null;
      const wc = [byName(/Weasel/), byName(/Calder/)];
      const running = (id) => s.world.relationships.some((r) => r.program && id.includes(r.a) && id.includes(r.b));
      return { date: t.date, list, week: s.world.week + 1, wc, wcListed: list.some((id) => wc.every((x) => x && id.includes(x)) && running(id)),
        others: list.filter((id) => !wc.every((x) => x && id.includes(x)) && running(id)).length };
    });
    const { normal: n, hard: hd, drops: dp } = out;
    const HARD = Array.from({ length: 15 }, (_, k) => `${Math.round((100 * (k + 0.5)) / 15)}%`);
    const ok1 = !!n?.t && n.t.kinds.join() === 'star,feud,gate,date,courier' && n.t.star.figure === n.p.star && !!n.t.feud && n.t.feud.heat === n.p.feud?.text && n.t.feud.width === n.p.feud?.width
      && n.t.gate === n.p.gate && /Classic/.test(n.t.date?.label ?? '') && n.t.date.weeks === n.t.countdown?.replace(/ wk$/, '') && !n.t.marks
      && (n.t.courier?.head ?? '').length > 0 && n.t.courier.open && n.t.results.shown;
    const ok2 = !!hd?.t && !!hd.t.feud && hd.t.heatWords.every((w) => !/\d/.test(w)) && hd.t.feud.heat === hd.p.feud?.text && HARD.includes(hd.t.feud.width) && hd.p.feud?.width === hd.t.feud.width && !hd.t.marks;
    const COUNT = ['No', 'One', 'Two', 'Three'];
    const ok3 = !!dp?.date && dp.week === 50 && dp.wcListed && dp.others > 0 && dp.date.line === `No headliner yet. ${COUNT[dp.others]} feud${dp.others === 1 ? '' : 's'} could carry it.`;
    check(ok1 && ok2 && ok3 && errs.length === 0,
      `tiles match their pages: Normal ${ok1}, Hard ${ok2}, the booker's drops left out ${ok3} (${JSON.stringify({ out: Object.fromEntries(Object.entries(out).map(([k, v]) => [k, JSON.stringify(v).slice(0, 900)])), errs })})`);
  }
  await browser.close();
  server.close();
  if (failures.length) { console.error(`${failures.length} browser check(s) failed`); process.exit(1); }
  console.log('all browser checks passed');
})();

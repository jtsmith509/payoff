import { chromium, type Browser, type Page } from 'playwright';
import type { StepResult, WeekAnswers } from '@payoff/engine';
import { compilePage, compileNative } from './page';
import { C, check, equal, prepare } from './reference';
import {
  issue,
  bind,
  carry,
  grades,
  modes,
  makeCase,
  type Session,
  type Input,
  type Copy,
  type Ready,
} from './journal';
import { parity, type Comparison } from './compare';
import type { Push } from './archive';

// Fresh contexts and a synthetic origin. Only this local module is supplied.
async function open(browser: Browser, js: string, x: Session, answers: WeekAnswers, errors: string[]) {
  const page = await browser.newPage({
    viewport: { width: 1080, height: 940 },
    locale: 'en-US',
    timezoneId: 'UTC',
    serviceWorkers: 'block',
  });
  page.on('pageerror', (e) => errors.push(e.message));
  page.setDefaultTimeout(5000);
  await page.route('**/*', (r) =>
    r.request().url() === 'http://wh06.test/'
      ? r.fulfill({ contentType: 'text/html', body: '<main id="app"></main>' })
      : r.abort(),
  );
  await page.goto('http://wh06.test/');
  await page.evaluate('globalThis.wh06Constants=' + JSON.stringify(C));
  await page.addScriptTag({ content: js });
  const initial = await page.evaluate<StepResult>(
    'wh06Session.open(' + JSON.stringify({ world: x.opening.world, answers }) + ')',
  );
  return { page, initial };
}
const buildCopy = (p: Page, x: Session) => p.evaluate<Copy>('wh06Session.prepare(' + JSON.stringify(x.mode) + ')');
async function display(p: Page, x: Session) {
  const a = x.issues[0]!;
  const actual = await p.evaluate<Copy>('wh06Session.show(' + JSON.stringify(a.id) + ')');
  equal(actual, a.copy, 'copy changed at mount');
  const app = p.locator('#app');
  await app.waitFor({ state: 'visible' });
  const visible = await app.innerText();
  for (const b of actual.buttons) {
    const button = p.locator('#' + b.id);
    check(await button.isVisible(), 'not rendered ' + b.id);
    equal(await button.isEnabled(), b.enabled, 'enabled');
  }
  return { issue: a.id, recipient: 'Player', at: 3, version: x.offer.id, visible, buttons: actual.buttons };
}
async function ready(p: Page) {
  const first = await p.evaluate<Pick<Ready, 'html' | 'rows'>>('wh06Session.ready()');
  const row = p.locator('#receipt li').filter({ hasText: 'Refusal by The Sabre' });
  const tag = row.locator('.whose');
  await tag.waitFor({ state: 'visible' });
  const visible = await row.innerText(),
    label = await tag.innerText();
  const warm = await p.evaluate('wh06Session.ready()');
  equal(first, warm, 'warm receipt');
  equal(await row.innerText(), visible, 'warm text');
  return { ...first, visible, label };
}

async function play(browser: Browser, js: string, push?: Push) {
  let xs = modes.flatMap((m) => grades.map((g) => makeCase(m, g)));
  const pages = new Map<string, Page>(),
    out = new Map<string, Comparison>();
  const errors: string[] = [];
  async function checkpoint(n: number) {
    if (push) xs = await push(n, xs);
  }
  await checkpoint(1);
  for (const x of xs) {
    const { page, initial } = await open(browser, js, x, x.opening.answers, errors);
    check(initial.kind === 'decision', 'refusal screen');
    equal(initial.decision, x.opening.decision, 'offer parity ' + x.id);
    pages.set(x.id, page);
    x.issues.push(issue(x, await buildCopy(page, x), 2));
  }
  await checkpoint(2);
  for (const x of xs) x.confirm = await display(pages.get(x.id)!, x);
  await checkpoint(3);
  // Construct B in detached DOM, persist it and interrupt delivery. A stays
  // mounted. No confirmation or acknowledgment can be manufactured for B.
  for (const x of xs) if (x.mode === 'manual') x.issues.push(issue(x, await buildCopy(pages.get(x.id)!, x), 4));
  await checkpoint(4);
  for (const x of xs) {
    const p = pages.get(x.id)!;
    const button = x.mode === 'manual' ? 'refusal-threaten' : x.mode === 'delegate' ? 'accept-rest' : 'play-go';
    await p.locator('#' + button).click();
    check(!errors.length, 'page failure ' + errors.join(' '));
    const { result, trace, ...input } = await p.evaluate<Input & { result: Session['result'] }>('wh06Session.result()');
    x.input = { ...input, trace };
    if (push) x.binding = bind(x);
    else equal(trace, [], 'control probes');
    out.set(x.id, { ...input, result, issued: x.issues[0]!.copy.html, visible: x.confirm!.visible, ready: null });
    if (x.mode === 'manual') await p.close();
  }
  // The recorded path is replaced with the deserialized file contents here.
  // Its original mounted page is gone. No refusal is issued on the new page.
  await checkpoint(5);
  for (const x of xs) {
    const prior = out.get(x.id)!;
    if (x.mode === 'manual') {
      const { page, initial } = await open(browser, js, x, x.input!.answers, errors);
      check(initial.kind === 'done', 'restored draft');
      equal(initial.result, prior.result, 'reopened preview');
      if (push) x.carry = carry(x, prepare(x.grade));
      pages.set(x.id, page);
    }
    const page = pages.get(x.id)!;
    if (x.mode === 'manual' || x.mode === 'delegate') {
      x.ready = await ready(page);
      prior.ready = x.ready;
    }
    await page.close();
  }
  check(!errors.length, 'browser errors ' + errors.join(' '));
  await checkpoint(6);
  for (const x of xs) x.result = out.get(x.id)!.result;
  await checkpoint(7);
  return { out, xs };
}
export async function runBrowser(push: Push) {
  const browser = await chromium.launch({ headless: true });
  try {
    const control = await play(browser, await compilePage(false));
    const independent = new Map<string, Session['result']>();
    const raw = await browser.newPage();
    await raw.addScriptTag({ content: await compileNative() });
    for (const x of control.xs) {
      if (x.mode === 'pause') continue;
      const s = await raw.evaluate<StepResult>(
        'wh06Original.stepWeek(' + [x.opening.world, C, x.input!.answers].map((v) => JSON.stringify(v)).join(',') + ')',
      );
      check(s.kind === 'done', 'independent engine');
      independent.set(x.id, s.result);
    }
    await raw.close();
    // Validate all pairs before publishing the final settlement batch.
    const recorded = await play(browser, await compilePage(true), async (n, xs) => {
      if (n === 7)
        for (const x of xs) {
          const input = x.input!;
          parity(
            x,
            control.out.get(x.id)!,
            {
              answers: input.answers,
              stop: input.stop,
              click: input.click,
              result: x.result,
              issued: x.issues[0]!.copy.html,
              visible: x.confirm!.visible,
              ready: x.ready,
            },
            independent.get(x.id),
          );
        }
      return push(n, xs);
    });
    const runtimes = recorded.xs
      .filter((x) => x.mode !== 'pause')
      .map((x) => parity(x, control.out.get(x.id)!, recorded.out.get(x.id)!, independent.get(x.id))!);
    return { chromium: browser.version(), runtimes, baseline: Object.fromEntries(control.out) };
  } finally {
    await browser.close();
  }
}

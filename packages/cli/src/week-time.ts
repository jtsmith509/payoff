/** Q56. Run with tsx. See docs/WEEK-TIME-REPORT.md for the order of the trials. */
import { Session } from 'node:inspector/promises';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { cpus } from 'node:os';
import { setTimeout as pause } from 'node:timers/promises';
import { loadPinnedConstants } from '@payoff/constants';
import { DEFAULT_HOOKS, tick, withTastes, writeMarketSave } from '@payoff/engine';
import { opening } from './market-harness';

const c = loadPinnedConstants();
export const weekWorld = (seed: number) => withTastes(opening(seed, true, c));
export function bucket(w: number) {
  return windows.findIndex(([lo, hi]) => w >= lo && w <= hi);
}
export function range(times: number[]) {
  if (times.length < 5 || !times.every(Number.isFinite)) throw Error('need five readings');
  const sorted = [...times].sort((a, b) => a - b);
  return [(sorted[Math.floor((sorted.length - 1) / 2)]! + sorted[Math.floor(sorted.length / 2)]!) / 2, sorted[0]!, sorted.at(-1)!];
}

type Frame = { id: number; name: string; children?: number[] };
type Samples = Record<string, Record<string, number>>;
export function summarize(nodes: Frame[], samples: number[]) {
  const names = new Map(nodes.map(n => [n.id, n.name])), from = new Map<number, string>();
  for (const n of nodes) for (const child of n.children ?? []) from.set(child, n.name);
  const counts: Samples = Object.create(null);
  for (const id of samples) {
    const name = names.get(id)!, caller = from.get(id) ?? '(root)';
    const calls = counts[name] ??= Object.create(null);
    calls[caller] = (calls[caller] ?? 0) + 1;
  }
  return counts;
}
type Span = [number, number, 'engine' | 'save' | 'draw'];
export function breakdown(spans: Span[], total: number) {
  const times = { engine: 0, save: 0, draw: 0, rest: 0 };
  const bounds = [...new Set([0, total, ...spans.flatMap(([a, b]) => [a, b])])].sort((a, b) => a - b);
  const nested = [...spans].sort(([a, b], [x, y]) => b - a - (y - x));
  for (let i = 1; i < bounds.length; i++) {
    const start = bounds[i - 1]!, end = bounds[i]!;
    const inside = nested.find(([a, b]) => a <= start && b >= end);
    times[inside?.[2] ?? 'rest'] += end - start;
  }
  return times;
}

const seeds = [1, 2, 3, 4];
const windows = [[1, 12], [40, 52], [196, 208]] as const;
async function profile(seed: number) {
  const session = new Session();
  session.connect();
  const rows: Samples[] = [];
  let w = weekWorld(seed);
  try {
    await session.post('Profiler.enable');
    await session.post('Profiler.setSamplingInterval', { interval: 100 });
    for (const [lo, hi] of windows) {
      while (w.week < lo - 1) w = tick(w, { constants: c, hooks: DEFAULT_HOOKS }).world;
      await session.post('Profiler.start');
      while (w.week < hi) w = tick(w, { constants: c, hooks: DEFAULT_HOOKS }).world;
      const { profile: p } = await session.post('Profiler.stop');
      const frames = p.nodes.map(({ id, children, callFrame: f }) => {
        const path = f.url.split('/packages/').at(-1)!;
        const name = f.functionName || '(anonymous ' + f.lineNumber + ',' + f.columnNumber + ')';
        return { id, children, name: name + (path ? '@' + path : '') };
      });
      rows.push(summarize(frames, p.samples ?? []));
    }
  } finally { session.disconnect(); }
  return rows;
}

// Compare actual serialized bytes, retaining key order. Save work stays outside
// the speed test. A fold is a failure to collect 104 weeks, never a short pass.
function check(dir: string, record: boolean) {
  if (record) mkdirSync(dir, { recursive: false });
  let bytes = 0;
  for (let seed = 1; seed <= 10; seed++) {
    let w = weekWorld(seed);
    for (let j = 1; j <= 104; j++) {
      w = tick(w, { constants: c, hooks: DEFAULT_HOOKS }).world;
      const payload = Buffer.from(JSON.stringify(writeMarketSave(w, c)));
      const path = join(dir, seed + '-' + j + '.json');
      if (record) writeFileSync(path, payload, { flag: 'wx' });
      else if (!readFileSync(path).equals(payload)) throw Error('changed save ' + seed + '/' + j);
      bytes += payload.length;
    }
    console.error(seed, 'seeds checked');
  }
  console.log(JSON.stringify({ weeks: 1040, bytes }));
}
// The engine returns an immutable world. Start each repeat at the same
// three boundaries so the 170 intervening weeks cannot swamp a small change.
function prepare(seed: number) {
  let w = weekWorld(seed);
  return windows.map(([lo, hi]) => {
    while (w.week < lo - 1) w = tick(w, { constants: c, hooks: DEFAULT_HOOKS }).world;
    const start = w;
    while (w.week < hi) w = tick(w, { constants: c, hooks: DEFAULT_HOOKS }).world;
    return { start, hi };
  });
}
function time(starts: ReturnType<typeof prepare>, step = tick) {
  return starts.map(({ start, hi }) => {
    let w = start;
    const cpu = process.threadCpuUsage(), t = performance.now();
    while (w.week < hi) w = step(w, { constants: c, hooks: DEFAULT_HOOKS }).world;
    const elapsed = performance.now() - t, used = process.threadCpuUsage(cpu);
    return { elapsed, cpu: (used.user + used.system) / 1000 };
  });
}

export function roundOrder<T>(items: T[], round: number) {
  const i = round % items.length;
  return [...items.slice(i), ...items.slice(0, i)];
}
function meter() {
  const busy = cpus().map(({ times: t }) => t);
  const total = busy.reduce((n, t) => n + t.idle + t.user + t.nice + t.sys + t.irq, 0);
  return { total, idle: busy.reduce((n, t) => n + t.idle, 0) };
}
function idleSince(start: ReturnType<typeof meter>) {
  const now = meter();
  return (now.idle - start.idle) / (now.total - start.total);
}

// Load independent scratch sources. One engine at a time, identical starting
// worlds, each variant first and last twice per window. Discard a busy round as a unit.
async function compare(dir: string) {
  const starts = seeds.map(prepare);
  const variants = [];
  for (const id of ['base', '01', '02', '03', '04', '05', 'all']) {
    const path = pathToFileURL(join(dir, id, 'src/sim/tick.ts'));
    const { tick: step } = await import(path.href) as { tick: typeof tick };
    for (let i = 0; i < 2; i++) for (const s of starts) time(s, step);
    variants.push({ id, step });
  }
  const totals: Record<string, number[]> = {};
  const weeks = seeds.length * windows.reduce((n, [lo, hi]) => n + hi - lo + 1, 0);
  for (let repeat = 0; repeat < 2 * variants.length;) {
    const before = meter();
    await pause(1000);
    if (idleSince(before) < 0.55) continue;
    const start = meter();
    const rows = variants.map(v => ({ ...v, times: starts.map((): ReturnType<typeof time> => []) }));
    for (const [seed, states] of starts.entries()) {
      for (const [index, state] of states.entries()) {
        const first = repeat + seed * windows.length + index;
        for (const trial of roundOrder(rows, first)) {
          trial.times[seed]!.push(...time([state], trial.step));
        }
      }
    }
    const idle = idleSince(start);
    console.error({ repeat, idle });
    if (idle < 0.4) continue;
    for (const { id, times } of rows) {
      const ms = times.flat().reduce((n, t) => n + t.cpu, 0) / weeks;
      (totals[id] ??= []).push(ms);
      console.log(JSON.stringify({ repeat, id, ms, times }));
    }
    repeat++;
  }
  for (const [id, times] of Object.entries(totals)) {
    console.error(id, range(times), 'saved', range(times.map((ms, i) => totals.base![i]! - ms)));
  }
}

// Point this at a scratch web build with the three timers described in the report.
// All requests are fulfilled locally. Each measurement starts with empty storage.
async function browserTrial(dir: string, repeats: number) {
  const { chromium } = await import('playwright');
  const browser = await chromium.launch({ headless: true });
  const origin = 'http://127.0.0.1:8456';
  try {
    for (let repeat = 0; repeat < repeats; repeat++) for (const weeks of [1, 8]) {
      const page = await browser.newPage({ serviceWorkers: 'block', viewport: { width: 1280, height: 900 } });
      page.setDefaultTimeout(15000);
      await page.route('**/*', route => {
        const url = new URL(route.request().url());
        if (url.origin !== origin || !/^\/(payoff\.html|(?:portraits|scenes|flashes|sounds|finishes|intro)\/[\w./-]+)$/.test(url.pathname)) {
          return route.abort();
        }
        return route.fulfill({ path: join(dir, url.pathname) });
      });
      await page.addInitScript(`
        for (const key of ['guide-done', 'seen-blowoff', 'seen-range']) localStorage.setItem('payoff-' + key, '1');
        for (const key of ['intro', 'motion', 'match-show']) localStorage.setItem('payoff-' + key, 'off');
      `);
      await page.goto(origin + '/payoff.html');
      const click = (s: string) => page.locator(s).first().click();
      try {
        await click('#new-game');
        await click('#scenario-promotion-1952');
        await click('#advanced summary');
        await page.fill('#seed', '2');
        await click('#start-scenario, #start-promotion');
        await click('#draft-start');
        await page.waitForSelector('[data-week-button]', { state: 'attached' });
        if (await page.isVisible('#intro-close')) await click('#intro-close');
        if (!await page.locator('#delegate-run').count()) {
          await click('[data-week-button]');
        }
        if (await page.locator('#delegate-menu:not([open])').count()) await click('#delegate-menu > summary');
        if (weeks === 8) {
          await click('#play-ahead summary');
          await page.selectOption('#play-target', '9');
        }
        const cdp = await page.context().newCDPSession(page);
        await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
        const button = weeks === 1 ? '#delegate-run' : '#play-go';
        await page.evaluate(`document.querySelector('${button}').addEventListener('click', () => {
          window.qMarks = [];
          window.qStart = performance.now();
          const ready = () => {
            if (!document.querySelector('${weeks === 1 ? '#results-continue' : '#recap'}')) return requestAnimationFrame(ready);
            requestAnimationFrame(() => { window.qEnd = performance.now(); });
          };
          requestAnimationFrame(ready);
        }, { capture: true, once: true })`);
        await click(button);
        await page.waitForFunction('window.qEnd > window.qStart');
        const data = await page.evaluate<{ spans: Span[]; total: number }>(`({
          spans: window.qMarks.filter(([a,b]) => a >= qStart && b <= qEnd).map(([a,b,k]) => [a-qStart,b-qStart,k]),
          total: qEnd-qStart
        })`);
        if (weeks === 8 && !/Played 8 weeks/.test(await page.innerText('#recap'))) throw Error('stopped early');
        if (!['draw', 'engine', 'save'].every(k => data.spans.some(s => s[2] === k))) throw Error('missing marks');
        console.log(JSON.stringify({ repeat, weeks, version: browser.version(), total: data.total,
          calls: data.spans.filter(s => s[2] === 'engine').length, ...breakdown(data.spans, data.total) }));
      } catch (error) {
        console.error((await page.innerText('body')).slice(0, 650));
        throw error;
      } finally { await page.close(); }
    }
  } finally { await browser.close(); }
}

async function main(mode: string, arg?: string) {
  if (mode === 'compare') return compare(arg!);
  if (mode === 'browser') return browserTrial(arg!, Number(process.argv[4] ?? 5));
  if (mode === 'record' || mode === 'check') return check(arg!, mode === 'record');
  if (mode !== 'profile' && mode !== 'time') throw Error('choose profile, time, compare, browser, record or check');
  const n = Number(arg ?? 5);
  const starts = new Map(seeds.map(seed => [seed, prepare(seed)]));
  for (let repeat = 0; repeat < n; repeat++) {
    for (const seed of seeds) {
      const row = mode === 'profile' ? { seed, samples: await profile(seed) } : { seed, times: time(starts.get(seed)!) };
      console.log(JSON.stringify({ repeat, ...row }));
    }
  }
}
if (process.argv[1] === fileURLToPath(import.meta.url)) await main(process.argv[2]!, process.argv[3]);

/** Run from repository root. pnpm exec tsx packages/cli/src/same-everywhere-run.ts [--node] */
import { mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { runInNewContext, runInThisContext } from 'node:vm';
import { chromium, firefox, webkit, type BrowserType } from 'playwright';
import { compare, type Call, type Season } from './same-everywhere';

type Probe = typeof import('./same-everywhere');
const build = createRequire(import.meta.url)('../../web/node_modules/esbuild').buildSync;
const bundle = build({ entryPoints: ['packages/cli/src/same-everywhere.ts'], globalName: 'probe', bundle: true,
  platform: 'browser', target: 'es2022', supported: { 'exponent-operator': false }, write: false }).outputFiles[0].text;
// Capture even module-level constants and ** in the trial, and leave the host's Math alone.
const script = `(() => {
  function load(Math) { ${bundle}\nreturn probe; }
  const native = load(Object.create(globalThis.Math));
  const trial = load(Object.assign(Object.create(globalThis.Math), native.portable()));
  return { native, trial };
})()`;
type Pair = { native: Probe; trial: Probe };
function collect({ native, trial }: Pair) {
  const { hashes, first, calls } = native.trace();
  const cosine = Math.cos(5.254579052684661);
  const draft = native.fingerprint(2);
  const times: number[][] = [[], []];
  const seasons: Season[] = [], patched: Season[] = [];
  for (const p of [native, trial]) p.season(7);
  for (let seed = 1; seed <= 40; seed++) {
    for (const i of seed % 2 ? [0, 1] : [1, 0]) {
      const t = performance.now();
      const row = (i ? trial : native).season(seed);
      times[i]!.push(performance.now() - t);
      (i ? patched : seasons).push(row);
    }
  }
  return { hashes, first, calls, draft, cosine, seasons, patched, times };
}
async function browser(type: BrowserType) {
  const home = mkdtempSync(join(tmpdir(), 'q18-'));
  try {
    // Pre-create the standard folders. macOS can give them deletion protection on first use.
    for (const name of ['Downloads', 'Documents', 'Desktop', 'Pictures', 'Movies', 'Music', 'Public']) mkdirSync(join(home, name));
    for (const dir of ['Application Support', 'Caches']) mkdirSync(join(home, 'Library', dir, 'Firefox', 'Profiles'), { recursive: true });
    const b = await type.launch(type === firefox ? { env: { ...process.env, HOME: home, CFFIXED_USER_HOME: home } } : {});
    try {
      const page = await b.newPage();
      await page.addScriptTag({ content: `const pair = ${script};` });
      // Use the same collector as Node. No transpiler or platform code enters the simulation.
      const source = `(${collect.toString()})(pair)`;
      return { runtime: type.name() + ' ' + b.version(), ...await page.evaluate(source) as ReturnType<typeof collect> };
    } finally { await b.close(); }
  } finally { rmSync(home, { recursive: true, force: true }); }
}
const reference = JSON.parse(readFileSync('design/same-everywhere/linux.json', 'utf8')) as { trials: Season[]; hashes: string[]; calls: Call[]; first: unknown[] };
// Replace sort with stable insertion from the back and trap date and locale use in a separate realm.
const check = runInNewContext(`
  const { native } = ${script};
  const forbidden = () => { throw Error('host date or locale used'); };
  globalThis.Date = globalThis.Intl = String.prototype.localeCompare = forbidden;
  Array.prototype.sort = function(cmp = (a,b) => String(a) < String(b) ? -1 : String(a) > String(b) ? 1 : 0) {
    for (let i = this.length - 2; i >= 0; i--) {
      const x = this[i];
      let j = i;
      while (j+1 < this.length && cmp(this[j+1], x) < 0) { this[j] = this[j+1]; j++; }
      this[j] = x;
    }
    return this;
  };
  const hashes = native.promo().hashes;
  // Single-input intervention. Use the measured Firefox value on just this veteran draw.
  const cos = Math.cos;
  Math.cos = x => x === 5.254579052684661 ? 0.5160132011712495 : cos(x);
  const grade = native.promo().first[0].wrestlers.C0030.grades.physicality.value;
  ({ hashes, grade })
`, { TextEncoder, TextDecoder });
const node = { runtime: [process.platform, process.arch, process.version].join(' '), ...collect(runInThisContext(script) as Pair) };
function numericDifferences(a: unknown, b: unknown, path = '', out: unknown[] = []) {
  if (typeof a === 'number' && a !== b) out.push({ path, linux: a, local: b });
  if (a && typeof a === 'object') for (const [k, v] of Object.entries(a)) {
    numericDifferences(v, (b as Record<string, unknown>)[k], path + '.' + k, out);
  }
  return out;
}
function report(data: typeof node) {
  const i = data.calls.findIndex((call, i) => JSON.stringify(call) !== JSON.stringify(reference.calls[i]));
  const fields = reference.first.map((w, i) => numericDifferences(w, data.first[i]));
  const diff = data.seasons.map((s, i) => compare(reference.trials[i]!, s));
  const changed = (key: 'winner' | 'rating' | 'house' | 'bank') => diff.map(d => d[key]).filter(v => v !== null);
  const mean = (xs: number[]) => xs.reduce((a,b) => a + b, 0) / xs.length;
  console.log(JSON.stringify({
    runtime: data.runtime, draft: data.draft, cosine: data.cosine, hashes: data.hashes,
    firstMath: i < 0 ? null : { index: i, linux: reference.calls[i], local: data.calls[i] },
    firstFields: fields.map(ds => ({ count: ds.length, first: ds[0] })),
    exact: diff.filter(d => d.exact).length,
    promoMatches: data.hashes.map((h,i) => h === reference.hashes[i]),
    opening: data.seasons.filter((s,i) => s.opening === reference.trials[i]!.opening).length,
    weeks: data.seasons.reduce((n,s) => n + s.weeks.length, 0),
    winner: changed('winner'), rating: changed('rating'), house: changed('house'), bank: changed('bank'),
    visible: diff.filter(d => d.winner || d.house || d.bank || d.rating).length,
    trialExactVsLocalNode: data.patched.filter((s,i) => node.patched[i]!.end === s.end).length,
    trialVisibleVsNative: data.patched.filter((s,i) => {
      const d = compare(data.seasons[i]!, s);
      return d.winner || d.house || d.bank || d.rating;
    }).length,
    seasonMs: data.times.map(mean), closing: data.seasons.map(s => s.end), trial: data.patched.map(s => s.end),
  }));
}
console.log(JSON.stringify({ alternateSortNoDateOrLocale: JSON.stringify(check.hashes) === JSON.stringify(node.hashes),
  oneCosineGrade: check.grade, oneCosine: Math.cos(5.254579052684661) }));
report(node);
if (!process.argv.includes('--node')) for (const type of [chromium, webkit, firefox]) report(await browser(type));

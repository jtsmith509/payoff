/**
 * Run from the repository root. Everything written is under a new trial directory
 * or isolated browser profile. No production writer, origin or player file.
 */
import { referenceRevision, referenceVersion } from './baseline';
import { mkdtempSync, mkdirSync, writeFileSync, statSync, unlinkSync } from 'node:fs';
import { join } from 'node:path';
import { performance } from 'node:perf_hooks';
import { execFileSync } from 'node:child_process';
import { createProbe, type BrowserName } from './probe';
import { openNative } from './native';
import { variants, type Variant, type TrialStore } from './layouts';
import { publicPage, same, verifyBatch } from './oracle';
import { type TrialRequest } from './protocol';
import { referenceCase, settings } from './reference';
import { edited, scale, trialMatrix } from './workloads';
import { omitted, checkName, summarize, type TrialResult } from './report';
import { validate, catalog } from './source-map';

type Probe = Awaited<ReturnType<typeof createProbe>>;
const now = () => performance.now();
const directory = 'out/history-trial';
mkdirSync(directory, { recursive: true });
const root = mkdtempSync(join(directory, 'run-'));
const results: TrialResult[] = [];
const emit = (key: string, obj: unknown) => writeFileSync(join(root, key + '.json'), JSON.stringify(obj, null, 2));
const hosts = (process.env.TRIAL_HOSTS ?? 'native,chromium,firefox,webkit').split(',');
const selection = process.env.TRIAL_VARIANTS?.split(',');
const mode = process.env.TRIAL_MODE ?? 'reference';
const rows = catalog();
const info = {
  node: process.version,
  commit: execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(),
  base: referenceRevision,
  referenceVersion,
  settings,
  seed: 19688,
  mode,
  hosts,
  selection,
  coverage: validate(rows),
};
console.log(root);
emit('run', info);
emit('bindings', rows);
const reference = mode === 'scale' ? [] : referenceCase(19688, 416).workload.requests;
const variantsToRun = variants.filter((v) => !selection || selection.includes(v.layout + v.interval));
if (!variantsToRun.length) throw Error('no variants');
const hostData: Record<string, unknown> = {};
const outcome = (result: TrialResult) => {
  results.push(result);
  emit('results', summarize(results));
  console.log(
    result.host,
    result.layout,
    result.interval,
    result.workload,
    result.notes?.bytes,
    result.checked,
    result.errors,
  );
};
function check(ok: boolean, message: string) {
  if (!ok) throw Error(message);
}
async function measure(
  host: string,
  build: string,
  probe: Probe | undefined,
  v: Variant,
  heavy: boolean,
  limit: number,
  hosts: number,
) {
  const synthetic = mode === 'scale';
  const locator = 'case' + v.layout + v.interval + 'h' + Number(heavy) + 'n' + limit;
  const local = join(root, locator);
  const c = { ...v, locator: probe ? locator : local };
  const open = probe?.openBrowser ?? openNative;
  let db: TrialStore | undefined;
  let checked = 0,
    items = 0,
    wire = 0,
    peakRss = 0,
    maxPending = 0;
  const times = { resume: [] as number[], page: [] as number[], settle: [] as number[] };
  const name = (n: number) => (synthetic ? 'synthetic-' + n : (heavy ? 'edited-' : 'reference-') + n);
  const stream = () =>
    synthetic ? scale(limit, hosts) : reference.slice(0, limit).map((r) => (heavy ? edited(r) : r));
  const first = now();
  let claims: string[] = [];
  let group: TrialRequest[] = [];
  let last: TrialRequest | undefined;
  try {
    db = await open(c);
    const setup = now() - first;
    if (probe) await probe.call('lag');
    for (const r of stream()) {
      const n = r.generation;
      const timed = !synthetic && n > 386;
      if (timed) {
        await db.close();
        const cold = now();
        db = await open({ ...c, existing: true }); // connect() verifies the state hash and ordered tail before returning.
        times.resume.push(now() - cold);
        const query = now();
        const page = await db.page();
        times.page.push(now() - query);
        check(same(page, claims), 'page ' + n);
      }
      items += r.items.length;
      claims = [...publicPage(r.items), ...claims].slice(0, 25);
      group.push(r);
      if (!timed && n !== 52 && n !== 386 && n !== limit && group.length < (hosts > 1 ? 4 : 13)) continue;
      if (probe) {
        const payload = probe.stage(group);
        wire += payload;
        maxPending = Math.max(maxPending, payload);
        await probe.call('prepare');
      }
      const begin = now();
      if (probe) check((await probe.call<number>('settle')) === n, 'receipt');
      else
        for (const req of group) {
          const receipt = await db.commit(req);
          check(receipt.id === req.id && receipt.head === req.generation, 'receipt');
        }
      if (timed) times.settle.push(now() - begin);
      group = [];
      last = r;
      peakRss = Math.max(peakRss, process.memoryUsage().rss);
      if (n !== limit && (synthetic || n !== 52)) continue;
      const stats = await db.stats();
      check(same(await db.page(), claims), 'public page');
      const saved = now();
      const file = await db.exportSnapshot();
      const exportMs = now() - saved;
      check(file.byteLength === stats.bytes, 'partial file');
      const dest = checkName(host, local, n);
      const restored = now();
      writeFileSync(dest, file, { flag: 'wx' });
      const reader = await openNative({ locator: dest, ...v });
      const actual = await reader.resume();
      const restoreMs = now() - restored;
      check(same(actual.state, r.state) && same(actual.draft, r.draft) && actual.head === n, 'restore');
      check(same(await reader.page(), claims), 'restored public page');
      const verify = now();
      if (synthetic) {
        for (const req of scale(n, hosts)) {
          verifyBatch(req, await reader.read(req.generation));
          checked++;
        }
      } else {
        const expected = reference.slice(0, n).map((t) => (heavy ? edited(t) : t));
        const observed = await reader.inspect(n, expected);
        let offset = 0;
        for (const [j, req] of expected.entries()) {
          check(same(observed.receipts[j], { head: j + 1, id: req.id }), 'receipt ' + j);
          for (const original of req.items) check(same(original, observed.inventory[offset++]), 'item ' + original.key);
        }
        check(observed.inventory.length === items, 'item count');
        checked = n;
      }
      const nativeStats = await reader.stats();
      await reader.close();
      const verifyMs = now() - verify;
      const fileBytes = statSync(dest).size;
      unlinkSync(dest);
      const lag = probe ? await probe.call<number>('lag') : null;
      outcome({
        ...v,
        host,
        build,
        workload: name(n),
        checked,
        required: n,
        integrity: true,
        errors: [],
        metrics: structuredClone(times),
        notes: {
          ...stats,
          sizes: nativeStats.sizes,
          items,
          setup,
          wire,
          maxPending,
          peakRss,
          lag,
          exportMs,
          restoreMs,
          verifyMs,
          fileBytes,
          elapsed: now() - first,
        },
      });
    }
    check(last?.generation === limit, 'incomplete batch');
  } catch (error) {
    outcome({
      ...v,
      host,
      build,
      workload: name(limit),
      checked,
      required: limit,
      integrity: false,
      metrics: times,
      errors: [String(error).slice(0, 350)],
      notes: { items, peakRss, wire },
    });
    return false;
  } finally {
    await db?.close().catch(() => {});
  }
  // Both paths are freshly created test locators. Retain failing inputs for diagnosis.
  if (probe) await probe.erase(locator);
  else unlinkSync(local);
  return true;
}
for (const host of hosts) {
  let probe: Probe | undefined;
  try {
    let build = process.version;
    if (host !== 'native') {
      probe = await createProbe(host as BrowserName);
      const capabilities = await probe.probeHost();
      build = capabilities.version ?? 'unknown';
      hostData[host] = capabilities;
    } else hostData[host] = { version: build };
    emit('hosts', hostData);
    for (const v of variantsToRun) {
      if (mode === 'scale') {
        for (const spec of trialMatrix().filter(
          (x) =>
            x.name.startsWith('synthetic-') &&
            (!process.env.TRIAL_WEEKS || process.env.TRIAL_WEEKS.split(',').includes(String(x.weeks))),
        )) {
          if (!(await measure(host, build, probe, v, false, spec.weeks, spec.hosts))) break;
        }
      } else {
        const ok = await measure(host, build, probe, v, false, 416, 1);
        if (ok) await measure(host, build, probe, v, true, 416, 1);
      }
    }
  } catch (e) {
    hostData[host] = { error: String(e).slice(0, 350) };
    emit('hosts', hostData);
    process.exitCode = 1;
  } finally {
    await probe?.close();
  }
}
const planned = trialMatrix()
  .filter((spec) =>
    mode === 'scale'
      ? spec.name.startsWith('synthetic-') &&
        (!process.env.TRIAL_WEEKS || process.env.TRIAL_WEEKS.split(',').includes(String(spec.weeks)))
      : spec.real,
  )
  .map((x) => x.name);
const skipped = hosts.flatMap((host) =>
  variantsToRun.flatMap((v) => {
    const measured = results.filter((r) => r.host === host && r.layout === v.layout && r.interval === v.interval);
    return omitted(planned, measured).map((workload) => ({
      host,
      ...v,
      workload,
      reason: measured.some((r) => r.errors.length) ? 'previous failure' : 'host unavailable or interrupted',
    }));
  }),
);
emit('skipped', skipped);
if (!planned.length || skipped.length || results.some((r) => r.errors.length)) process.exitCode = 1;

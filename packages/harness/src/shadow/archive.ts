import { mkdtempSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { openNative } from '../history-trial/native';
import { item, request, type TrialRequest } from '../history-trial/protocol';
import { equal, requireEvidence as check, worldKey, type Action, type ShadowRun, type RecordedWeek } from './capture';
import { audit } from './evidence';

const storage = { layout: 'detail', interval: 13 } as const;
const codec = 'shadow-1';
// A booker view is not JSON. Preserve iteration order as well as every value.
function pack(a: Action) {
  const d = a.offer;
  if (d.kind !== 'cards') return a;
  check(d.view.pairs instanceof Map, 'booker pairs');
  return { ...a, offer: { ...d, view: { ...d.view, pairs: [...d.view.pairs] } } };
}
function unpack(value: unknown): Action {
  const a = value as Action;
  const d = a.offer;
  if (d.kind !== 'cards') return a;
  const entries = d.view.pairs;
  check(Array.isArray(entries), 'missing ordered pairs');
  const pairs = new Map(entries);
  equal(pairs.size, entries.length, 'duplicate booker pairs');
  return { ...a, offer: { ...d, view: { ...d.view, pairs } } } as Action;
}
function batches(run: ShadowRun) {
  audit(run);
  return run.weeks.map((w) => {
    const { world, events, facts, ledger, actions, routes, sources, answers, ...meta } = w;
    const n = w.week;
    const rows = [
      ...(n === 1 ? [item('opening', 'opening', { worldKey, codec, world: run.opening })] : []),
      item('w' + n, 'weekly', meta),
      ...actions.map((a) => item(a.id, 'action', pack(a), a.kind)),
      ...Object.entries(sources).map(([k, v]) => item('w' + n + '/source/' + k, 'source', v, k)),
      ...events.map((e) => item(e.id, 'event', e, e.type)),
      ...facts.map((f) => item(f.id, 'fact', f, f.claim)),
      ...routes.map((r) => item(r.id, 'delivery', r, r.channel)),
      ...ledger.map((l) => item('L' + l.seq, 'posting', l, l.account)),
    ];
    const batch = request(n, n, rows, { world });
    // Fail closed on a new, lossy value anywhere in the input or the state.
    batch.input = JSON.stringify(answers);
    equal(JSON.parse(batch.input), answers, 'submitted answers ' + n);
    equal(JSON.parse(JSON.stringify(batch)), batch, 'codec ' + n);
    return batch;
  });
}
function decode(r: TrialRequest): RecordedWeek {
  const values = (kind: string) => r.items.filter((i) => i.kind === kind).map((i) => i.value);
  const meta = values('weekly')[0] as RecordedWeek;
  return {
    ...meta,
    world: r.state.world,
    answers: JSON.parse(r.input),
    events: values('event'),
    facts: values('fact'),
    ledger: values('posting'),
    routes: values('delivery'),
    actions: values('action').map(unpack),
    sources: Object.fromEntries(r.items.filter((i) => i.kind === 'source').map((i) => [i.type, i.value])),
  } as RecordedWeek;
}
// Only used on disposable trial data. Reject an existing destination by
// creating a unique directory. No game profiles or save paths are accepted.
export async function saveTrial(parent: string, run: ShadowRun) {
  const requests = batches(run);
  const dir = mkdtempSync(join(parent, 'run-'));
  const live = join(dir, 'study.sqlite'),
    snapshot = join(dir, 'snapshot.sqlite');
  const db = await openNative({ ...storage, locator: live });
  try {
    for (const r of requests) equal(await db.commit(r), { id: r.id, head: r.generation }, 'receipt ' + r.week);
    writeFileSync(snapshot, await db.exportSnapshot(), { flag: 'wx', mode: 0o600 });
  } finally {
    await db.close();
  }
  return { live, snapshot, dir };
}
// The expected run is an external oracle. No fields are filled from it.
export async function readTrial(path: string, expected: ShadowRun): Promise<ShadowRun> {
  const requests = batches(expected);
  const raw = new DatabaseSync(path, { readOnly: true });
  try {
    equal(raw.prepare('PRAGMA integrity_check').get()?.integrity_check, 'ok', 'integrity');
    equal(raw.prepare('PRAGMA foreign_key_check').all(), [], 'foreign keys');
    equal(
      raw
        .prepare('SELECT n FROM points ORDER BY n')
        .all()
        .map((p) => p.n),
      [1, 13, 26],
      'checkpoints',
    );
    equal(
      raw.prepare('SELECT COUNT(*) AS total FROM evidence').get()?.total,
      requests.reduce((n, r) => n + r.items.length, 0),
      'evidence count',
    );
  } finally {
    raw.close();
  }
  const db = await openNative({ ...storage, locator: path, existing: true });
  try {
    const probe = await db.inspect(undefined, requests);
    equal(
      probe.receipts,
      requests.map((r) => ({ id: r.id, head: r.generation })),
      'receipts',
    );
    equal(await db.resume(), { head: 26, state: requests.at(-1)!.state, draft: null }, 'resume');
    const first = await db.read(1);
    const root = first.items[0]!.value as { codec: string; worldKey: string; world: ShadowRun['opening'] };
    equal([root.codec, root.worldKey], [codec, worldKey], 'opening header');
    const restored: ShadowRun = { opening: root.world, weeks: [] };
    for (const r of requests) {
      const row = r.week === 1 ? first : await db.read(r.week);
      equal(row, r, 'request ' + r.week);
      const w = decode(row);
      equal(
        w.actions.map(pack),
        row.items.filter((i) => i.kind === 'action').map((i) => i.value),
        'pair order ' + r.week,
      );
      restored.weeks.push(w);
    }
    equal(restored, expected, 'reconstructed game');
    audit(restored);
    return restored;
  } finally {
    await db.close();
  }
}

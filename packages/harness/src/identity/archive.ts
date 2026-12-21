import { mkdtempSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { openNative } from '../history-trial/native';
import { item, request, type Item, type TrialRequest } from '../history-trial/protocol';
import { type TrialStore } from '../history-trial/layouts';
import { audit, auditRun } from './audit';
import { capture, type Run, type Working } from './capture';
import { calendarTrial, cases, scope, Scheduler, check, equal, validateSchedule, type Assignment } from './schedule';

const storage = { layout: 'detail', interval: 13 } as const;
const head = 3 + cases.length * 2;
// The operation number is a recording sequence for this comparative file.
// Calendar-only requests have no played week. Each actual scope has its own
// opening, decision batch and independent settlement.
function batch(n: number, week: number, rows: Item[], schedule: Assignment[], active: string | null = null) {
  const latest = [...validateSchedule(schedule).values()].map((a) => a.id);
  const state = {
    codec: 'identity-1',
    latest,
    completed: cases.slice(0, Math.max(0, Math.floor((n - 3) / 2))).map(scope),
  };
  const r = request(n, week, rows, state, active ? { scope: active } : null);
  r.input = JSON.stringify({ n, active, operation: n < 4 ? 'calendar' : active ? 'working' : 'settled' });
  equal(r, JSON.parse(JSON.stringify(r)), 'lossless codec ' + n);
  return r;
}
function scheduleBatches() {
  const all = calendarTrial(),
    rows: Assignment[] = [];
  const batches: TrialRequest[] = [];
  for (const actions of [['schedule_assignment'], ['cancel'], ['reinstate', 'relocate']]) {
    const changes = all.filter((a) => actions.includes(a.action));
    rows.push(...changes);
    batches.push(
      batch(
        batches.length + 1,
        0,
        changes.map((a) => item(a.id, 'schedule', a, a.action)),
        rows,
      ),
    );
  }
  return batches;
}
function working(r: Working, rows: Assignment[], index: number) {
  const key = scope(r.plan);
  const cards = r.versions.filter((v) => v.stage !== 'locked');
  return batch(
    4 + index * 2,
    r.plan.week,
    [
      item(key + '/opening', 'opening', { plan: r.plan, opening: r.opening }),
      item(key + '/decisions', 'decisions', r.decisions),
      ...cards.map((v) => item(v.id, 'card', v, v.stage)),
    ],
    rows,
    key,
  );
}
function settlement(r: Run, rows: Assignment[], index: number) {
  const key = scope(r.plan);
  const { world, events, ledger, facts, summary } = r.settled;
  const { checks, shows, occurrences, draws, postings } = r.trace;
  return batch(
    5 + index * 2,
    r.plan.week,
    [
      ...r.versions.filter((v) => v.stage === 'locked').map((v) => item(v.id, 'card', v, v.stage)),
      ...checks.map((q) => item(key + '/check/' + q.event, 'check', q, q.alias)),
      ...shows.map((s) => item(s.id, 'show', s, s.day)),
      ...occurrences.map((o) => item(o.id, 'occurrence', o, o.kind)),
      ...draws.map((d) => item(key + '/move/' + d.input, 'draw', d)),
      ...events.map((e) => item(key + '/' + e.id, 'event', e, e.type)),
      ...facts.map((f) => item(key + '/' + f.id, 'fact', f, f.claim)),
      ...ledger.map((line, k) =>
        item(key + '/books/' + line.seq, 'posting', { line, origin: postings[k] }, line.account),
      ),
      item(key + '/settled', 'outcome', { world, summary }),
    ],
    rows,
  );
}
function values<T>(r: TrialRequest, kind: string) {
  return r.items.filter((i) => i.kind === kind).map((i) => i.value as T);
}
function one<T>(r: TrialRequest, kind: string): T {
  const set = values<T>(r, kind);
  check(set.length === 1, 'missing or extra ' + kind);
  return set[0]!;
}
function decode(w: TrialRequest, s: TrialRequest): Run {
  const opening = one<Pick<Working, 'plan' | 'opening'>>(w, 'opening');
  const result = one<Pick<Run['settled'], 'world' | 'summary'>>(s, 'outcome');
  const money = values<{ line: Run['settled']['ledger'][number]; origin: Run['trace']['postings'][number] }>(
    s,
    'posting',
  );
  return {
    ...opening,
    decisions: one(w, 'decisions'),
    versions: [...values<Run['versions'][number]>(w, 'card'), ...values<Run['versions'][number]>(s, 'card')],
    trace: {
      shows: values(s, 'show'),
      checks: values(s, 'check'),
      occurrences: values(s, 'occurrence'),
      draws: values(s, 'draw'),
      postings: money.map((p) => p.origin),
    },
    settled: { ...result, events: values(s, 'event'), facts: values(s, 'fact'), ledger: money.map((p) => p.line) },
  };
}
async function loadSchedule(db: TrialStore, count: number) {
  const records: Assignment[] = [];
  const expected = scheduleBatches();
  for (let n = 1; n <= count; n++) {
    const source = await db.read(n);
    equal(source, expected[n - 1], 'calendar operation ' + n);
    records.push(...values<Assignment>(source, 'schedule'));
  }
  return records;
}
export async function readTrial(path: string) {
  const raw = new DatabaseSync(path, { readOnly: true });
  try {
    equal(raw.prepare('PRAGMA integrity_check').get()?.integrity_check, 'ok', 'integrity');
    equal(raw.prepare('PRAGMA foreign_key_check').all(), [], 'foreign keys');
    equal(raw.prepare('PRAGMA journal_mode').get()?.journal_mode, 'delete', 'journal');
    equal(
      raw
        .prepare('SELECT n FROM points ORDER BY n')
        .all()
        .map((r) => r.n),
      [1, head],
      'checkpoints',
    );
    equal(
      raw
        .prepare('SELECT n FROM ops ORDER BY n')
        .all()
        .map((r) => r.n),
      Array.from({ length: head }, (_, i) => i + 1),
      'operation order',
    );
    equal(
      raw.prepare('SELECT count(*) AS n FROM evidence WHERE n IS NULL OR release IS NOT NULL').get()?.n,
      0,
      'private evidence',
    );
    equal(
      raw.prepare('SELECT n FROM evidence GROUP BY n HAVING min(pos)<>0 OR max(pos)<>count(*)-1').all(),
      [],
      'positions',
    );
  } finally {
    raw.close();
  }
  const db = await openNative({ ...storage, locator: path, existing: true });
  try {
    const inspection = await db.inspect();
    equal(
      inspection.receipts,
      Array.from({ length: head }, (_, i) => ({ head: i + 1, id: 'r' + (i + 1) })),
      'operation receipts',
    );
    equal(await db.resume(), { head, state: inspection.state, draft: null }, 'resume');
    const rows = await loadSchedule(db, 3);
    const runs: Run[] = [];
    for (let i = 0; i < cases.length; i++) {
      const w = await db.read(4 + 2 * i),
        s = await db.read(5 + 2 * i);
      const run = decode(w, s);
      equal(working(run, rows, i), w, 'draft source inventory');
      equal(settlement(run, rows, i), s, 'settled source inventory');
      runs.push(run);
    }
    const report = audit(rows, runs);
    return { rows, runs, report, items: inspection.inventory.length };
  } finally {
    await db.close();
  }
}
export async function writeTrial(parent: string) {
  const dir = mkdtempSync(join(parent, 'run-'));
  const live = join(dir, 'record.sqlite'),
    planned = join(dir, 'planned.sqlite'),
    snapshot = join(dir, 'snapshot.sqlite');
  const open = (existing: boolean) => openNative({ ...storage, locator: live, existing });
  let db = await open(false);
  const operations: TrialRequest[] = [];
  async function commit(r: TrialRequest) {
    equal(await db.commit(r), { id: r.id, head: r.generation }, 'receipt');
    operations.push(r);
  }
  async function reopen() {
    await db.close();
    db = await open(true);
  }
  let original: Run[];
  try {
    const schedule = scheduleBatches();
    await commit(schedule[0]!);
    writeFileSync(planned, await db.exportSnapshot(), { flag: 'wx', mode: 0o600 });
    await reopen();
    const first = await loadSchedule(db, 1);
    // Reopen an assignment without publishing a draft. A discarded candidate
    // cannot change the authority of the stored schedule.
    const scratch = new Scheduler(first);
    equal(
      scratch.issue('main', 'A', 4, 'big'),
      first.find((a) => a.branch === 'main' && a.host === 'A' && a.week === 4 && a.slot === 'big'),
      'reopen',
    );
    scratch.issue('calendar', 'B', 12, 'loop');
    equal(await db.commit(schedule[0]!), { id: 'r1', head: 1 }, 'same receipt on retry');
    equal(await loadSchedule(db, 1), first, 'abandoned attempt');
    for (const op of schedule.slice(1)) await commit(op);
    await reopen();
    const rows = await loadSchedule(db, 3);
    let index = 0;
    original = await capture(rows, {
      async approved(draft) {
        const r = working(draft, rows, index);
        await commit(r);
        await reopen();
        equal(await db.read(r.generation), r, 'durable working history');
        equal((await db.resume()).draft, r.draft, 'pending scope');
      },
      async settled(run) {
        auditRun(rows, run, index);
        await commit(settlement(run, rows, index++));
      },
    });
    audit(rows, original);
    await db.inspect(head, operations);
    writeFileSync(snapshot, await db.exportSnapshot(), { flag: 'wx', mode: 0o600 });
  } finally {
    await db.close();
  }
  const copy = await readTrial(snapshot);
  equal(copy.runs, original, 'standalone export');
  equal(await readTrial(live), copy, 'live reopen');
  return { dir, live, planned, snapshot, ...copy };
}

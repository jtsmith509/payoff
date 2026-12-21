import { mkdtempSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { openNative } from '../history-trial/native';
import { item, request, type TrialRequest } from '../history-trial/protocol';
import { project } from './audit';
import { equal, type Mode, type Trial } from './capture';
import { need } from './recorder';

// One isolated trial per file. The opening is a copy at the end of week 6.
// Only source rows enter the store. In particular no omission is an event.
const config = { layout: 'detail', interval: 13 } as const;
function encode(x: Trial) {
  const { mode, opening, scenario, calls, trace, settled } = x;
  const { events, facts, ledger, summary, world } = settled;
  const { dates, nights, lock, bill, host, resolutions } = trace;
  const { bookings, ...lockSource } = lock;
  const batch = request(
    1,
    7,
    [
      item('opening', 'opening', { version: 'tour-1', mode, scenario, opening }),
      item(bill, 'assignment', { bill, host }),
      ...dates.map((d) => item(d.id, 'engagement', d)),
      ...calls.map((c) => item(c.offer.key, 'decision', c, c.offer.kind)),
      item('lock', 'lock', lockSource),
      ...bookings.map((b) => item(b.id, 'booking', b)),
      ...nights.map((n) => item(n.date + '/held', 'night', n)),
      ...resolutions.map((r) => item(r.id, 'resolution', r, r.removal ? 'removed' : 'performed')),
      ...events.map((e) => item(e.id, 'event', e, e.type)),
      ...facts.map((f) => item(f.id, 'fact', f, f.claim)),
      ...ledger.map((l) => item('L' + l.seq, 'posting', l, l.account)),
      item('summary', 'summary', summary),
    ],
    { world },
  );
  batch.input = JSON.stringify(calls.map((c) => c.answers));
  equal(JSON.parse(JSON.stringify(batch)), batch, 'codec');
  return batch;
}
function decode(r: TrialRequest, mode: Mode): Trial {
  const values = (kind: string) => r.items.filter((i) => i.kind === kind).map((i) => i.value);
  function one<T>(kind: string): T {
    const entries = values(kind);
    need(entries.length === 1, 'missing or duplicated ' + kind);
    return entries[0] as T;
  }
  const header = one<Pick<Trial, 'mode' | 'scenario' | 'opening'> & { version: string }>('opening');
  equal([header.version, header.mode], ['tour-1', mode], 'branch');
  const { bill, host } = one<{ bill: string; host: string }>('assignment');
  const source = one<Omit<Trial['trace']['lock'], 'bookings'>>('lock');
  return {
    mode,
    opening: header.opening,
    scenario: header.scenario,
    calls: values('decision'),
    trace: {
      bill,
      host,
      dates: values('engagement'),
      nights: values('night'),
      lock: { ...source, bookings: values('booking') },
      resolutions: values('resolution'),
    },
    settled: {
      world: r.state.world,
      summary: one('summary'),
      events: values('event'),
      facts: values('fact'),
      ledger: values('posting'),
    },
  } as Trial;
}

export async function readTour(locator: string, mode: Mode) {
  const raw = new DatabaseSync(locator, { readOnly: true });
  try {
    equal(raw.prepare('PRAGMA integrity_check').get()?.integrity_check, 'ok', 'integrity');
    equal(raw.prepare('PRAGMA foreign_key_check').all(), [], 'foreign keys');
    equal(raw.prepare('PRAGMA journal_mode').get()?.journal_mode, 'delete', 'journal');
    for (const table of ['ops', 'points'])
      equal(
        raw
          .prepare('SELECT n FROM ' + table)
          .all()
          .map((row) => row.n),
        [1],
        table,
      );
    equal(
      raw
        .prepare('SELECT pos FROM evidence ORDER BY pos')
        .all()
        .every((p, i) => p.pos === i),
      true,
      'row positions',
    );
    equal(raw.prepare('SELECT count(*) AS n FROM evidence WHERE n IS NOT 1').get()?.n, 0, 'stray evidence');
  } finally {
    raw.close();
  }
  const db = await openNative({ ...config, locator, existing: true });
  try {
    const check = await db.inspect();
    equal(check.receipts, [{ head: 1, id: 'r1' }], 'receipt');
    const row = await db.read(1);
    const restored = decode(row, mode);
    equal(encode(restored), row, 'ordered source addresses');
    equal(await db.resume(), { head: 1, state: row.state, draft: null }, 'resume');
    project(restored);
    return restored;
  } finally {
    await db.close();
  }
}
export async function archive(parent: string, trial: Trial) {
  const view = project(trial);
  const batch = encode(trial);
  const dir = mkdtempSync(join(parent, trial.mode + '-'));
  const live = join(dir, 'trial.sqlite'),
    snapshot = join(dir, 'snapshot.sqlite');
  const db = await openNative({ ...config, locator: live });
  try {
    equal(await db.commit(batch), { head: 1, id: 'r1' }, 'commit');
    await db.inspect(1, [batch]);
    writeFileSync(snapshot, await db.exportSnapshot(), { flag: 'wx', mode: 0o600 });
  } finally {
    await db.close();
  }
  for (const path of [live, snapshot]) {
    const actual = await readTour(path, trial.mode);
    equal(actual, trial, 'full source reconstruction');
    equal(project(actual), view, 'reconstructed answers');
  }
  return { dir, live, snapshot, items: batch.items.length };
}

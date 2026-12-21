import { join } from 'node:path';
import { mkdtempSync, writeFileSync, readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { openNative } from '../history-trial/native';
import { item, request, type Item } from '../history-trial/protocol';
import { ends, lanes, check, pair, same, run, C } from './scenarios';
import { capture, tickPin, verifyFrame, type Recorded } from './observe';
import { people, sentiments, programs, championship } from './history';
import { availability, prove } from './availability';

const store = { layout: 'detail', interval: 1 } as const;
export const cuts = new Map([
  [27, 'pending'],
  [30, 'blocked'],
  [34, 'vacant'],
  [43, 'snapshot'],
]);
const start = 22;
function assemble(all: Recorded[], through: number) {
  const rows = Array.from({ length: through - start + 1 }, () => [] as Item[]);
  const league = all.filter((f) => f.lane === 'league');
  const stories = programs(league),
    belt = championship(league);
  const work = lanes.map((lane) => {
    const frames = all.filter((x) => x.lane === lane);
    const w = frames[0]!.before;
    const ids = people(w, lane);
    const remap = ids.toReversed().map((p, i) => ({ ...p, local: 501 + i }));
    const add = (week: number, id: string, kind: string, value: unknown) =>
      rows[week - start]!.push(item(id, kind, value, lane));
    add(w.week, lane + '/opening', 'opening', w);
    add(w.week, lane + '/registry', 'registry', ids);
    const weeks = [w, ...frames.map((x) => x.result.world)];
    for (const world of weeks) {
      const original = sentiments(world, ids);
      same(sentiments(world, remap), original, 'ID remapping');
      for (const p of original) {
        check(p.first === p.values[1]!.holder, 'order was not reversed');
        add(
          world.week,
          lane + '/pair/' + world.week + '/' + p.first.split('/').at(-1) + '-' + p.second.split('/').at(-1),
          'pair',
          p,
        );
      }
    }
    for (const f of frames) {
      const { week, trace, result } = f;
      add(week, lane + '/trace/' + week, 'trace', trace);
      for (const e of result.events) add(week, lane + '/' + e.id, 'event', e);
      add(week, lane + '/result/' + week, 'result', result);
    }
    const attendance = availability(frames);
    for (const c of attendance.cases) add(c.week, c.id, 'case', c);
    for (const r of attendance.restrictions) add(r.from, r.id, 'restriction', r);
    for (const c of attendance.checks) add(c.week, c.id, 'coverage', c);
    for (const c of attendance.clearances) add(c.week, c.restriction + '/end', 'clearance', c);
    for (const a of attendance.days) add(a.week, a.id, 'availability', a);
    if (lane === 'league') {
      for (const r of stories.runs) add(r.start, r.id, 'program', r);
      for (const b of stories.beats) add(b.week, b.id, 'beat', b);
      for (const end of stories.ends) add(end.week, end.run + '/end', 'program_end', end);
      for (const r of belt.reigns) add(r.week, r.id, 'reign', r);
      for (const t of belt.actions) add(t.week, t.id, 'title', t);
    }
    return { lane, ...attendance };
  });
  const imported = work.find((h) => h.lane === 'import')!;
  const term = imported.restrictions.find((r) => r.origin === 'imposed')!;
  // A missing-coverage experiment is a counterfactual read. Never mutate the archive.
  const missingOverride = prove(
    term,
    imported.checks.map((c) => (c.week === 27 ? { ...c, overrides: null } : c)),
  );
  same(missingOverride, null, 'unproved expiry');
  const batches = rows.map((items, i) =>
    request(i + 1, start + i, items, {
      format: 'wh14-1',
      tickPin,
      week: start + i,
      latest: lanes.map((lane) => [lane, Math.min(ends[lane], start + i)]),
    }),
  );
  const inventory = batches.flatMap((b) => b.items);
  const report = {
    through,
    weeks: all.length,
    items: inventory.length,
    relations: inventory.filter((x) => x.kind === 'pair').length,
    bouts: all.reduce((n, x) => n + x.trace.bouts.length, 0),
    ledger: all.reduce((n, x) => n + x.result.ledger.length, 0),
    events: inventory.filter((x) => x.kind === 'event').length,
    ...stories,
    ...belt,
    work,
    clearances: work.flatMap((x) => x.clearances),
    missingOverride,
    focus: inventory
      .filter((i) => i.kind === 'pair' && i.type === 'league' && (i.value as { engineKey: string }).engineKey === pair)
      .map((i) => i.value),
  };
  return { batches, report };
}
function decode(rows: Item[], through: number) {
  const index = new Map(rows.map((i) => [i.key, i.value]));
  const all: Recorded[] = [];
  for (const lane of lanes) {
    let before = index.get(lane + '/opening') as Recorded['before'];
    check(before?.week === (lane === 'import' ? 23 : 22), 'opening');
    for (let week = before.week + 1; week <= Math.min(ends[lane], through); week++) {
      const trace = index.get(lane + '/trace/' + week) as Recorded['trace'];
      const result = index.get(lane + '/result/' + week) as Recorded['result'];
      check(result?.world.week === week && trace, 'missing week');
      all.push({ lane, week, before, trace, result });
      before = result.world;
    }
  }
  return all;
}
// Rebuild historical reads from the file alone. A fresh control run is
// required separately for native qualification of this study.
export async function readTrial(path: string, through: number) {
  check(cuts.has(through), 'unknown cutoff');
  const n = through - start + 1;
  const sql = new DatabaseSync(path, { readOnly: true });
  try {
    same(sql.prepare('PRAGMA integrity_check').get()?.integrity_check, 'ok', 'integrity');
    same(sql.prepare('PRAGMA foreign_key_check').all(), [], 'foreign keys');
    for (const t of ['ops', 'points'])
      same(
        sql
          .prepare('SELECT n FROM ' + t + ' ORDER BY n')
          .all()
          .map((r) => r.n),
        Array.from({ length: n }, (_, i) => i + 1),
        'cutoff',
      );
    same(
      sql.prepare('SELECT count(*) AS c FROM evidence WHERE release IS NOT NULL OR n IS NULL').get()?.c,
      0,
      'privacy',
    );
    same(
      sql.prepare('SELECT n FROM evidence GROUP BY n HAVING min(pos)<>0 OR max(pos)<>count(*)-1').all(),
      [],
      'position',
    );
  } finally {
    sql.close();
  }
  const db = await openNative({ ...store, locator: path, existing: true });
  try {
    const x = await db.inspect();
    const frames = decode(x.inventory, through);
    const { batches, report } = assemble(frames, through);
    same(
      x.inventory,
      batches.flatMap((b) => b.items),
      'derived inventory',
    );
    same(await db.resume(), { head: n, state: batches.at(-1)!.state, draft: null }, 'resume');
    return { report, frames };
  } finally {
    await db.close();
  }
}

export async function record(root: string) {
  const frames = await capture();
  const { batches } = assemble(frames, 43);
  const dir = mkdtempSync(join(root, 'run-')),
    locator = join(dir, 'study.sqlite');
  const open = (existing: boolean) => openNative({ ...store, locator, existing });
  let db = await open(false);
  try {
    for (const r of batches) {
      same(r, JSON.parse(JSON.stringify(r)), 'lossy conversion');
      const receipt = { id: r.id, head: r.generation };
      same(await db.commit(r), receipt, 'commit');
      if (!cuts.has(r.week)) continue;
      const copy = join(dir, cuts.get(r.week) + '.sqlite');
      writeFileSync(copy, await db.exportSnapshot(), { flag: 'wx', mode: 0o600 });
      const bytes = readFileSync(copy);
      await db.close();
      db = await open(true);
      same(await db.commit(r), receipt, 'retry');
      await db.inspect(r.generation, batches);
      const read = await readTrial(copy, r.week);
      same(
        read.frames,
        frames.filter((x) => x.week <= r.week),
        'snapshot prefix',
      );
      same(readFileSync(copy), bytes, 'changed copy');
    }
  } finally {
    await db.close();
  }
  const { report, frames: final } = await readTrial(join(dir, 'snapshot.sqlite'), 43);
  const controls = lanes.map((lane) => {
    const base = run(lane);
    const saved = final.filter((f) => f.lane === lane);
    same(saved.length, base.length, 'control count');
    for (const [i, f] of base.entries()) verifyFrame(saved[i]!, f);
    return { lane, opening: base[0]!.before, results: base.map((f) => f.result) };
  });
  const runtime = { node: process.version, sqlite: process.versions.sqlite, tickPin, constants: C };
  for (const [name, value] of Object.entries({ summary: report, controls, runtime }))
    writeFileSync(join(dir, name + '.json'), JSON.stringify(value) + '\n', { flag: 'wx', mode: 0o600 });
  return { dir, report };
}

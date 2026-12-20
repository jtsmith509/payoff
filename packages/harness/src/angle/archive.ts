import { DatabaseSync } from 'node:sqlite';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { openNative } from '../history-trial/native';
import { item, request, type Item, type TrialRequest } from '../history-trial/protocol';
import { hash } from '../completeness/contract';
import { history } from './history';
import { pins, type Observed } from './observe';
import { qualify, source } from './proof';
import { check, same, play, plans, origin, type Path } from './scenarios';
const config = { layout: 'detail', interval: 1 } as const;
const families = [
  'opening',
  'origin',
  'choice',
  'review',
  'rejected',
  'preview',
  'session',
  'trace',
  'result',
  'focus',
  'ruling',
  'check',
  'work',
  'growth',
  'cross',
  'report',
];
function declare(key: string, items: Item[]) {
  const inventory = families.map((kind) => {
    const rows = items.filter((r) => r.kind === kind);
    return { kind, keys: rows.map((r) => r.key), digest: hash([key, kind, rows]) };
  });
  same(inventory.flatMap((i) => i.keys).length, items.length, 'unknown family');
  return { key, version: 'angle/1', pins, inventory };
}
function encode(groups: Observed[][]) {
  const packets: TrialRequest[] = [];
  for (const g of groups) {
    const projections = history(g);
    for (const [i, f] of g.entries()) {
      const r = projections[i]!,
        key = r.key,
        { week, path, answers } = f,
        items: Item[] = [];
      const add = (kind: string, v: unknown, id?: number | string, type = kind) =>
        items.push(item(key + '/' + kind + (id === undefined ? '' : '/' + id), kind, v, type));
      if (!i) items.push(item(path + '/opening', 'opening', f.before));

      if (!i && plans[path].parent !== 'shadowNow') items.push(item(path + '/origin', 'origin', origin(path).result));
      for (const d of f.choices) add('choice', d, d.call, d.kind);
      for (const q of f.reviews) add('review', q, q.call, q.incident.phase);
      for (const v of f.rejected) add('rejected', v, v.call);
      for (const v of f.previews) add('preview', v, v.call);
      add('session', { path, week, answers, calls: f.calls, authority: 'study script' });
      add('trace', f.trace);
      add('result', f.result);
      add('focus', r.focus);
      for (const v of r.rulings) add('ruling', v, v.incident, v.recovery ? 'settled' : 'deferred');
      for (const v of r.checks) add('check', v, v.event, v.refused ? 'yes' : 'no');
      for (const v of r.work) add('work', v, v.bout, v.enabled ? 'active' : 'ordinary');
      if (r.growth) add('growth', r.growth);
      for (const [i, v] of f.trace.crosses.entries()) add('cross', v, i);
      for (const [i, v] of f.trace.reports.entries()) add('report', v, i, v.type);
      packets.push(request(packets.length + 1, week, items, declare(key, items)));
    }
  }
  return packets;
}
function admit(ref: TrialRequest, r: TrialRequest) {
  same(r.items.length, ref.items.length, 'item count');
  for (const [i, v] of ref.items.entries()) same(r.items[i], v, 'evidence ' + v.key);
  same(r, ref, 'packet ' + ref.state.key);
}

// Each fault changes a record, then rebuilds its own declarations before attempting
// the real transaction. The ordinary source remains outside that trust boundary.

const faults = [
  ['story/21', 'cross', 'cross', 'u', null],
  ['story/21', 'report', 'contact_call', 'correct', null],
  ['story/22', 'ruling', 'settled', 'proposal', null],
  ['story/22', 'ruling', 'settled', 'reply', null],
  ['story/22', 'ruling', 'settled', 'deviation', 'story/E1291'],
  ['story/22', 'ruling', 'settled', 'release', 'published'],
  ['story/22', 'ruling', 'settled', 'bill', null],
  ['story/22', 'check', 'no', 'input', null],
  ['story/22', 'work', 'ordinary', 'enabled', true],
  ['story/23', 'work', 'active', 'plannedWinner', 'invalid'],
  ['story/23', 'work', 'active', 'drawHype', 1],
  ['story/23', 'work', 'active', 'matchHype', 1],
  ['story/23', 'focus', 'focus', 'offered', 'true'],
  ['story/23', 'growth', 'growth', 'storyAngle', false],
  ['story/25', 'growth', 'growth', 'reset', 0],
  ['story/27', 'focus', 'focus', 'closing', 5],
  ['story/30', 'focus', 'focus', 'transition', 'running'],
  ['story/31', 'work', 'ordinary', 'sources', ['story/E1310']],
  ['wait/22', 'ruling', 'deferred', 'recovery', 'wait/E1310'],
  ['wait/23', 'ruling', 'settled', 'prior', null],
  ['wait/23', 'report', 'booker_finding', 'u', null],
  ['wait/31', 'focus', 'focus', 'opening', 0],
  ['suspend/24', 'focus', 'focus', 'closing', 8],
  ['suspend/30', 'focus', 'focus', 'transition', 'expired'],
  ['fire/22', 'focus', 'focus', 'closing', 8],
  ['advice/22', 'ruling', 'settled', 'popularity', 5],
  ['edit/22', 'preview', 'preview', 'attempt', {}],
  ['edit/22', 'rejected', 'rejected', 'answer', null],
  ['double/24', 'trace', 'trace', 'charges', []],
  ['double/24', 'focus', 'focus', 'closing', 16],
  ['refresh/25', 'ruling', 'settled', 'assignment', null],
  ['showman/24', 'ruling', 'settled', 'method', 'advice'],
  ['mutual/24', 'ruling', 'settled', 'legal', null],
  ['gone/24', 'ruling', 'settled', 'imposed', {}],
  ['missing/24', 'rejected', 'rejected', 'attempt', {}],
  ['divided/24', 'review', 'first', 'incident', null],
] as const;
export const cases = faults.length;
function* challenges(r: TrialRequest) {
  for (const [key, kind, type, field, value] of faults) {
    if (r.state.key !== key) continue;
    const copy = structuredClone(r);
    const target = copy.items.find((v) => v.kind === kind && v.type === type)!;
    check(target, 'fault address ' + key);
    if (field === 'release') target.release = 'published';
    else {
      target.value = structuredClone(target.value);
      const obj = target.value as Record<string, unknown>;
      check(Object.hasOwn(obj, field), 'absent target ' + field);
      obj[field] = value;
    }
    copy.state = declare(key, copy.items);
    yield { copy, key, kind, field, address: target.key };
  }
}
function validate(file: string) {
  const db = new DatabaseSync(file, { readOnly: true });
  try {
    same(db.prepare('PRAGMA integrity_check').get()?.integrity_check, 'ok', 'integrity');
    same(db.prepare('PRAGMA foreign_key_check').all(), [], 'foreign keys');
    same(db.prepare('select count(*) n from evidence where release is not null').get()?.n, 0, 'private');
    same(db.prepare('select n from evidence group by n having min(pos)<>0 or max(pos)<>count(*)-1').all(), [], 'order');
    return ['ops', 'points', 'evidence'].map((t) => db.prepare('select count(*) n from ' + t).get()!.n);
  } finally {
    db.close();
  }
}
export async function read(file: string, paths: Path[]) {
  const bytes = readFileSync(file),
    expected = encode(paths.map(source));
  same(validate(file), [expected.length, expected.length, expected.flatMap((r) => r.items).length], 'row counts');
  const db = await openNative({ ...config, locator: file, existing: true });
  try {
    const raw = await db.inspect(expected.length, expected);
    same(await db.resume(), { head: expected.length, state: expected.at(-1)!.state, draft: null }, 'resume');
    same(await db.page(), [], 'publication');
    const index = new Map(raw.inventory.map((i) => [i.key, i.value]));
    same(index.size, raw.inventory.length, 'duplicate address');
    return paths.map((path) => {
      let before = index.get(path + '/opening') as Observed['before'];
      const group: Observed[] = [];
      for (const r of expected.filter((r) => String(r.state.key).startsWith(path + '/'))) {
        const key = String(r.state.key) + '/';
        const rows = raw.inventory.filter((i) => i.key.startsWith(key));
        const list = (kind: string) => rows.filter((i) => i.kind === kind).map((i) => i.value);
        const { answers, calls } = index.get(key + 'session') as Observed;
        const result = index.get(key + 'result') as Observed['result'];
        group.push({
          path,
          week: r.week,
          before,
          answers,
          calls,
          rejected: list('rejected') as Observed['rejected'],
          previews: list('preview') as Observed['previews'],
          reviews: list('review') as Observed['reviews'],
          result,
          trace: index.get(key + 'trace') as Observed['trace'],

          choices: list('choice') as Observed['choices'],
        });
        before = result.world;
      }
      return group;
    });
  } finally {
    await db.close();
    same(readFileSync(file), bytes, 'reader changed file');
  }
}
export async function archive(dir: string, groups: Observed[][]) {
  const paths = groups.map((g) => g[0]!.path);
  check(paths.length && new Set(paths).size === paths.length, 'duplicate path');
  const controls = groups.map(qualify),
    expected = encode(controls),
    requests = encode(groups);
  const failures: { key: string; kind: string; field: string; reason: string; head: number }[] = [];
  const locator = join(dir, 'study.sqlite');
  let gate = () => {};
  const open = (existing: boolean) =>
    openNative({
      ...config,
      locator,
      existing,
      cut: (stage) => {
        if (stage === 'precommit') gate();
      },
    });
  let db = await open(false),
    rows = 0;
  const reopen = async () => {
    await db.close();
    db = await open(true);
  };
  const save = async (name: string) =>
    writeFileSync(join(dir, name + '.sqlite'), await db.exportSnapshot(), { flag: 'wx', mode: 0o600 });
  async function checked(candidate: TrialRequest, ref: TrialRequest, interrupt = false) {
    gate = () => {
      admit(ref, candidate);
      if (interrupt) throw Error('interruption');
    };
    try {
      return await db.commit(candidate);
    } finally {
      gate = () => {};
    }
  }
  try {
    for (const r of requests) {
      const ref = expected[r.prior]!,
        key = String(ref.state.key);
      same(JSON.parse(JSON.stringify(r)), r, 'lossy JSON ' + key);
      const block = async (copy: TrialRequest, kind: string, field: string, reason: string) => {
        const before = await db.resume();
        try {
          await checked(copy, ref, kind === 'interruption');
          throw Error('accepted fault ' + key + ' ' + field);
        } catch (err) {
          if (!(err instanceof Error) || err.message !== reason) throw err;
        }
        await reopen();
        same(await db.resume(), before, 'moved head');
        same(validate(locator), [r.prior, r.prior, rows], 'residual rows');
        failures.push({ key, kind, field, reason, head: before.head });
      };
      for (const { copy, kind, field, address } of challenges(r))
        await block(copy, kind, field, 'Angle · evidence ' + address);
      const cut = cuts.find((c) => c.path + '/' + c.week === key);
      if (cut) {
        await block(r, 'interruption', 'precommit', 'interruption');
        await db.inspect(r.prior, expected);
        await save(cut.name);
      }
      const receipt = await checked(r, ref);
      same(receipt, { id: r.id, head: r.generation }, 'receipt');
      rows += r.items.length;
      if (cut || r === requests.at(-1)) {
        await reopen();
        same(await checked(r, ref), receipt, 'duplicate');
        try {
          await db.commit({ ...r, input: 'different' });
          throw Error('accepted conflicting retry');
        } catch (err) {
          if (!(err instanceof Error) || err.message !== 'request conflict') throw err;
        }
      }
    }
    await db.inspect(requests.length, expected);
    await save('snapshot');
  } finally {
    await db.close();
  }
  const restored = await read(join(dir, 'snapshot.sqlite'), paths);
  same(restored, controls, 'independent readback');
  return { controls, restored, rows, failures };
}

export const cuts = [
  { name: 'pending', path: 'story', week: 22 },
  { name: 'active', path: 'story', week: 23 },
  { name: 'inquiry', path: 'wait', week: 23 },
  { name: 'last', path: 'wait', week: 31 },
  { name: 'refresh', path: 'refresh', week: 25 },
] as const;
export function replay(file: string, name: (typeof cuts)[number]['name']) {
  const { path, week } = cuts.find((c) => c.name === name)!;
  validate(file);
  const db = new DatabaseSync(file, { readOnly: true });
  try {
    const row = db
      .prepare("select address,body from evidence where n=(select max(n) from ops) and kind='result'")
      .get();
    check(row && typeof row.body === 'string', 'missing boundary');
    const w = (JSON.parse(row.body) as Observed['result']).world;
    same([row.address, w.week], [path + '/' + (week - 1) + '/result', week - 1], 'boundary');
    const opening = source(path).find((f) => f.week === week)!.before;
    same(w, opening, 'boundary world');
    return play(path, undefined, w);
  } finally {
    db.close();
  }
}

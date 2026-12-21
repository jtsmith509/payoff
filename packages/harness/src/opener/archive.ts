import { DatabaseSync } from 'node:sqlite';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { openNative } from '../history-trial/native';
import { item, request, type Item, type TrialRequest } from '../history-trial/protocol';
import { hash } from '../completeness/contract';
import { history } from './history';
import { pins, type Observed } from './observe';
import { qualify, source } from './proof';
import { check, same, play, type Path } from './scenarios';
const config = { layout: 'detail', interval: 1 } as const;
const families = [
  'opening',
  'choice',
  'attempt',
  'session',
  'trace',
  'result',
  'worth',
  'slot',
  'show',
  'bout',
  'segment',
  'effect',
  'town',
];
function declare(key: string, items: Item[]) {
  const inventory = families.map((kind) => {
    const rows = items.filter((r) => r.kind === kind);
    return { kind, keys: rows.map((r) => r.key), digest: hash([key, kind, rows]) };
  });
  same(inventory.flatMap((i) => i.keys).length, items.length, 'unknown family');
  return { key, version: 'opener/1', pins, inventory };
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

      for (const d of f.choices) add('choice', d, d.call, d.kind);
      for (const v of f.attempts) add('attempt', v, v.call, v.answer.kind);
      add('session', { path, week, answers, calls: f.calls, authority: 'study script' });
      add('trace', f.trace);
      add('result', f.result);
      for (const v of f.trace.worth) add('worth', v, v.slot);
      for (const v of r.slots) items.push(item(v.slot, 'slot', v));
      for (const v of r.shows) add('show', v, v.show!);
      for (const v of r.bouts) add('bout', v, v.event, v.opener === null ? 'ordinary' : 'lifted');
      for (const v of r.occurrences)
        add(
          'segment',
          v,
          v.event,
          !v.ran ? 'absent' : v.opened ? 'opened' : v.closed ? 'closed' : v.placed ? 'placed' : 'unplaced',
        );
      for (const v of r.effects) {
        add('effect', v, v.event, v.count ? 'opened' : v.towns.length ? 'closed' : 'ordinary');
        for (const town of v.towns)
          add('town', { effect: v.event, town, lift: v.raw.closed!.lift }, v.event + '/' + town);
      }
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
  ['booker/11', 'worth', 'worth', 'opening', 0],
  ['booker/11', 'show', 'show', 'carriedFrom', null],
  ['booker/11', 'slot', 'slot', 'booking', null],
  ['booker/11', 'segment', 'opened', 'claim', null],
  ['booker/11', 'segment', 'opened', 'credit', null],
  ['booker/11', 'effect', 'opened', 'count', 25],
  ['booker/11', 'effect', 'opened', 'release', 'public'],
  ['booker/11', 'effect', 'closed', 'towns', []],
  ['booker/11', 'town', 'town', 'lift', 1.08],
  ['booker/12', 'show', 'show', 'crowd', null],
  ['single/11', 'bout', 'lifted', 'winner', 'invalid'],
  ['single/11', 'bout', 'lifted', 'opener', 1],
  ['single/11', 'bout', 'lifted', 'heat', 1],
  ['single/11', 'bout', 'lifted', 'z', null],
  ['single/11', 'bout', 'ordinary', 'opener', 1.08],
  ['plain/11', 'trace', 'trace', 'ratings', []],
  ['neutral/11', 'effect', 'opened', 'count', 0],
  ['legacy/11', 'effect', 'ordinary', 'count', 5],
  ['after/11', 'segment', 'placed', 'opened', true],
  ['second/11', 'segment', 'placed', 'first', 'C11-L-2'],
  ['loose/11', 'segment', 'unplaced', 'placed', true],
  ['duet/11', 'bout', 'lifted', 'opener', 1.1664],
  ['duet/11', 'bout', 'lifted', 'openedBy', []],
  ['self/11', 'segment', 'opened', 'exposure', null],
  ['edit/11', 'attempt', 'done', 'answer', {}],
  ['edit/11', 'attempt', 'invalid', 'answers', {}],
  ['absent/7', 'segment', 'absent', 'claim', {}],
  ['absent/7', 'segment', 'absent', 'changes', []],
  ['stays/7', 'trace', 'trace', 'shows', []],
  ['target/7', 'segment', 'unplaced', 'target', 'C0019'],
  ['drop/23', 'segment', 'unplaced', 'anchor', 'C23-L-1'],
  ['drop/23', 'effect', 'opened', 'count', 5],
  ['drop/23', 'effect', 'opened', 'contributions', []],
  ['short/25', 'effect', 'opened', 'count', 5],
  ['shadow/21', 'effect', 'opened', 'slot', 'shadow/21/slot/C21-B/promo'],
  ['cap/21', 'bout', 'lifted', 'capped', false],
  ['cap/21', 'effect', 'opened', 'raw', null],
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
          attempts: list('attempt') as Observed['attempts'],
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
        await block(copy, kind, field, 'Opener · evidence ' + address);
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
  { name: 'choice', path: 'booker', week: 11 },
  { name: 'return', path: 'booker', week: 12 },
  { name: 'injured', path: 'absent', week: 7 },
  { name: 'moved', path: 'drop', week: 23 },
  { name: 'repeat', path: 'shadow', week: 21 },
  { name: 'capped', path: 'cap', week: 21 },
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

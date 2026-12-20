import { DatabaseSync } from 'node:sqlite';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { openNative } from '../history-trial/native';
import { item, request, type Item, type TrialRequest } from '../history-trial/protocol';
import { hash } from '../completeness/contract';
import { history } from './history';
import { pins, type Observed } from './observe';
import { qualify, source } from './proof';
import { check, same, play, champ, type Path } from './scenarios';
const config = { layout: 'detail', interval: 1 } as const;
const families = [
  'opening',
  'choice',
  'rejection',
  'preview',
  'attempt',
  'session',
  'trace',
  'result',
  'action',
  'posting',
  'risk',
  'exit',
  'title',
  'claim',
  'belt',
];
function declare(key: string, items: Item[]) {
  const inventory = families.map((kind) => {
    const rows = items.filter((r) => r.kind === kind);
    return { kind, keys: rows.map((r) => r.key), digest: hash([key, kind, rows]) };
  });
  same(inventory.flatMap((i) => i.keys).length, items.length, 'unknown family');
  return { key, version: 'contracts/1', pins, inventory };
}
function encode(groups: Observed[][]) {
  const packets: TrialRequest[] = [];
  for (const g of groups) {
    const projections = history(g);
    for (const [i, f] of g.entries()) {
      const r = projections[i]!,
        key = r.key,
        { week, path, calls, answers } = f,
        items: Item[] = [];
      const add = (kind: string, v: unknown, id?: number | string, type = kind) =>
        items.push(item(key + '/' + kind + (id === undefined ? '' : '/' + id), kind, v, type));
      if (!i) items.push(item(path + '/opening', 'opening', f.before));
      for (const d of f.decisions) add('choice', d, d.call, d.kind);
      for (const d of f.rejected) add('rejection', d, d.call, d.answer.key);
      for (const d of f.previews) add('preview', d, d.call);
      for (const d of f.attempts) add('attempt', d, d.call, d.status);
      add('session', { path, week, calls, answers, authority: 'study script' });
      add('trace', f.trace);
      add('result', f.result);
      for (const v of r.actions) add('action', v, v.event.id, v.method);
      for (const v of r.postings) add('posting', v, v.seq, v.account);
      for (const v of r.risks) add('risk', v, v.worker, v.leaving ?? (v.trigger ? 'ordinary' : 'stayed'));
      for (const v of r.exits) add('exit', v, v.event.id, String(v.event.payload.reason ?? 'ordinary'));
      for (const v of r.titles) add('title', v, v.event.id, v.event.type);
      for (const v of r.claims) add('claim', v, v.id, v.claim);
      add('belt', r.belt);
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
  ['accept/32', 'action', 'ending', 'event', null],
  ['accept/36', 'action', 'accepted', 'notice', null],
  ['counter/36', 'posting', 'guarantee', 'authority', 'counter/C0023/1'],
  ['counter/36', 'choice', 'renewal', 'renewal', null],
  ['counter/36', 'trace', 'trace', 'rounds', []],
  ['refused/36', 'action', 'refused', 'heldAtOpen', false],
  ['let_go/36', 'posting', 'payoff', 'matches', []],
  ['let_go/37', 'exit', 'not_renewed', 'lastPay', []],
  ['let_go/37', 'title', 'title_vacated', 'trigger', null],
  ['let_go/38', 'title', 'title_change', 'prior', null],
  ['raise/31', 'action', 'raised', 'replacement', null],
  ['revise/36', 'rejection', '*', 'attempt', {}],
  ['revise/36', 'preview', 'preview', 'issue', null],
  ['together/36', 'trace', 'trace', 'rounds', []],
  ['late/36', 'risk', '*', 'pressure', null],
  ['wire/31', 'risk', 'jumped', 'without', null],
  ['wire/32', 'exit', 'jumped', 'office', null],
  ['wire/32', 'claim', 'jumped', 'sender', 'C0002'],
  ['memo/32', 'claim', 'jumped', 'channel', 'telegram'],
  ['plain/32', 'exit', 'ordinary', 'office', 'X1'],
  ['policy/36', 'trace', 'trace', 'release', 'published'],
] as const;
export const cases = faults.length;
function* challenges(r: TrialRequest) {
  for (const [key, kind, type, field, value] of faults) {
    if (r.state.key !== key) continue;
    const copy = structuredClone(r);
    const target = copy.items.find(
      (v) =>
        v.kind === kind &&
        (v.type === type || type === '*') &&
        (!['posting', 'risk'].includes(kind) ||
          (v.value as { worker: string }).worker === (key === 'wire/31' ? 'C0025' : champ)),
    )!;
    check(target, 'fault address ' + key);
    if (field === 'release') target.release = 'published';
    else {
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
        const { calls, answers } = index.get(key + 'session') as Observed;
        const result = index.get(key + 'result') as Observed['result'];
        group.push({
          path,
          week: r.week,
          before,
          calls,
          answers,
          result,
          trace: index.get(key + 'trace') as Observed['trace'],
          decisions: list('choice') as Observed['decisions'],
          rejected: list('rejection') as Observed['rejected'],
          previews: list('preview') as Observed['previews'],
          attempts: list('attempt') as Observed['attempts'],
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
        await block(copy, kind, field, 'Contracts · evidence ' + address);
      if (key === 'let_go/37' || key === 'accept/36') {
        await block(r, 'interruption', 'precommit', 'interruption');
        await db.inspect(r.prior, expected);
        await save(key === 'let_go/37' ? 'pending' : 'expiry');
      }
      const receipt = await checked(r, ref);
      same(receipt, { id: r.id, head: r.generation }, 'receipt');
      rows += r.items.length;
      if (key === 'let_go/37' || key === 'accept/36' || r === requests.at(-1)) {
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

export function replay(file: string, path: Path) {
  validate(file);
  const db = new DatabaseSync(file, { readOnly: true });
  try {
    const row = db
      .prepare("select address,body from evidence where n=(select max(n) from ops) and kind='result'")
      .get();
    check(row && typeof row.body === 'string', 'missing boundary');
    const w = (JSON.parse(row.body) as Observed['result']).world;
    const pending = row.address === 'let_go/36/result';
    same(
      [row.address, w.week, w.promotion!.title!.holder, !!w.wrestlers[champ]!.pendingDeparture],
      [pending ? 'let_go/36/result' : 'accept/35/result', pending ? 36 : 35, champ, pending],
      'resume point',
    );
    check(
      pending ? path === 'let_go' : ['accept', 'counter', 'refused', 'let_go', 'policy', 'revise'].includes(path),
      'unrelated path',
    );
    return play(path, undefined, w);
  } finally {
    db.close();
  }
}

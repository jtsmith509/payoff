import { DatabaseSync } from 'node:sqlite';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { World } from '@payoff/engine';
import { item, request, type Item, type TrialRequest } from '../history-trial/protocol';
import { openNative } from '../history-trial/native';
import { hash } from '../completeness/contract';
import { check, same, plans, play, type Lane } from './scenarios';
import { pins, type Observed } from './observe';
import { history } from './history';
import { challenges, plannedFault } from './challenges';
import { qualify, checkPacket, type SourceWeek } from './source';

const config = { layout: 'detail', interval: 1 } as const;

const families = [
  'opening',
  'decision',
  'rejection',
  'preview',
  'session',
  'trace',
  'attempt',
  'result',
  'action',
  'claim',
  'turn',
  'side',
  'pair',
  'bout',
  'seed',
  'switch',
  'call',
  'title',
  'belt',
];
function prepare(groups: Observed[][]) {
  const sources: SourceWeek[] = [];
  check(groups.length && new Set(groups.map((g) => g[0]?.lane)).size === groups.length, 'B01 scenario inventory');
  const out: TrialRequest[] = [];
  for (const frames of groups) {
    sources.push(...qualify(frames));
    const rows = history(frames);
    for (const [i, x] of frames.entries()) {
      const { lane, week, before, decisions, invalid, answers, trace, result } = x;
      const key = lane + '/' + week,
        items: Item[] = [];
      const add = (id: string, k: string, v: unknown, t = k) => items.push(item(id, k, v, t));
      const r = rows[i]!;
      if (!i) add(lane + '/opening', 'opening', before);
      for (const d of decisions) add(key + '/' + d.key, 'decision', d, d.kind);
      for (const [j, a] of invalid.entries()) add(key + '/invalid/' + j, 'rejection', a, a.result.key);
      add(key + '/session', 'session', { lane, week, answers, authority: 'study script', calls: x.calls });
      add(key + '/trace', 'trace', trace);
      add(key + '/result', 'result', result);

      function rowsOf(kind: string, list: readonly unknown[]) {
        list.forEach((v, i) => add(key + '/' + kind + '/' + i, kind, v));
      }
      rowsOf('attempt', x.attempts);
      rowsOf('preview', x.superseded);

      for (const [index, a] of r.actions.entries()) add(key + '/action/' + index, 'action', a, a.kind);
      for (const a of r.claims) add(key + '/claim/' + a.id, 'claim', a, a.claim);
      rowsOf('turn', r.turns);
      for (const a of r.sides) add(key + '/side/' + a.id, 'side', a, a.id);
      for (const a of r.pairs) add(key + '/pair/' + a.key, 'pair', a, a.key);
      for (const a of r.bouts) add(a.key, 'bout', a, a.match);
      rowsOf('seed', r.seeds);
      rowsOf('switch', r.switches);
      for (const a of r.calls) add(a.key + '/call/' + a.id, 'call', a, a.id);
      for (const a of r.titles) add(key + '/title/' + a.event, 'title', a, a.kind);
      add(key + '/belt', 'belt', r.title);
      const inventory = families.map((kind) => {
        const group = items.filter((v) => v.kind === kind);
        return { kind, keys: group.map((v) => v.key), digest: hash([key, kind, group]) };
      });
      same(inventory.flatMap((i) => i.keys).length, items.length, 'unmapped source');
      out.push(request(out.length + 1, week, items, { key, version: 'creative/1', pins, inventory }));
    }
  }
  return { requests: out, sources };
}
export function pack(groups: Observed[][]) {
  return prepare(groups).requests;
}
export function admit(expected: TrialRequest, actual: TrialRequest) {
  same(actual.items.length, expected.items.length, 'evidence size');
  for (const [i, row] of expected.items.entries()) same(actual.items[i], row, 'evidence ' + row.key);
  same(actual, expected, 'declaration');
}
function decode(rows: Item[], lanes: Lane[]) {
  const index = new Map(rows.map((i) => [i.key, i.value]));
  same(index.size, rows.length, 'address collision');
  return lanes.map((lane) => {
    let before = index.get(lane + '/opening') as World;
    check(before, 'opening');
    const frames: Observed[] = [];
    for (let week = before.week + 1; week <= plans[lane]; week++) {
      const key = lane + '/' + week + '/';
      const family = (kind: string) => rows.filter((v) => v.kind === kind && v.key.startsWith(key)).map((v) => v.value);
      const result = index.get(key + 'result') as Observed['result'];
      check(result && result.world.week === week, 'settlement');
      frames.push({
        lane,
        week,
        before,
        result,
        trace: index.get(key + 'trace') as Observed['trace'],
        answers: (index.get(key + 'session') as Observed).answers,
        decisions: family('decision') as Observed['decisions'],
        calls: (index.get(key + 'session') as Observed).calls,
        attempts: family('attempt') as Observed['attempts'],
        superseded: family('preview') as Observed['superseded'],
        invalid: family('rejection') as Observed['invalid'],
      });
      before = result.world;
    }
    return frames;
  });
}
export async function read(path: string, lanes: Lane[]) {
  const db = new DatabaseSync(path, { readOnly: true });
  try {
    same(db.prepare('PRAGMA integrity_check').get()?.integrity_check, 'ok', 'integrity');
    same(db.prepare('PRAGMA foreign_key_check').all(), [], 'foreign keys');
    same(db.prepare('select count(*) n from evidence where release is not null').get()?.n, 0, 'private');
    same(db.prepare('select n from evidence group by n having min(pos)<>0 or max(pos)<>count(*)-1').all(), [], 'order');
  } finally {
    db.close();
  }
  const file = readFileSync(path);
  const reader = await openNative({ ...config, locator: path, existing: true });
  try {
    const raw = await reader.inspect();
    const groups = decode(raw.inventory, lanes);
    const expected = pack(groups);
    same(raw.head, expected.length, 'operation count');
    await reader.inspect(raw.head, expected);
    same(await reader.resume(), { head: raw.head, state: expected.at(-1)!.state, draft: null }, 'head');
    same(await reader.page(), [], 'publication');
    return groups;
  } finally {
    await reader.close();
    same(readFileSync(path), file, 'read changed file');
  }
}
export async function archive(dir: string, groups: Observed[][]) {
  const { requests, sources } = prepare(groups);
  const failures: { address: string; path: string; title: string; reason: string }[] = [];
  const sourceFailures: { fault: string; reason: string; head: number; reopened: number; rows: number }[] = [];
  const locator = join(dir, 'study.sqlite');
  let inspect = () => {};
  const open = (existing: boolean) =>
    openNative({
      ...config,
      locator,
      existing,
      cut: (stage) => {
        if (stage === 'precommit') inspect();
      },
    });
  let db = await open(false);
  // The real write and the staged B01 probes use the same precommit gate.
  async function checkedCommit(candidate: TrialRequest, ref: SourceWeek) {
    inspect = () => checkPacket(ref, candidate);
    try {
      return await db.commit(candidate);
    } finally {
      inspect = () => {};
    }
  }
  const checkAfterFailure = async () => {
    const before = await db.resume();
    await db.close();
    db = await open(true);
    same(await db.resume(), before, 'rollback after reopen');
  };
  try {
    for (const r of requests) {
      same(JSON.parse(JSON.stringify(r)), r, 'lossy JSON ' + r.state.key);
      for (const { copy, title, address, path } of challenges(r)) {
        const before = await db.resume();
        inspect = () => admit(r, copy);
        try {
          await db.commit(copy);
          throw Error('escaped ' + title);
        } catch (e) {
          if (!(e instanceof Error) || e.message !== 'Creative · evidence ' + address) throw e;
          failures.push({ address, title, path, reason: e.message });
        } finally {
          inspect = () => {};
        }
        same(await db.resume(), before, 'partial advancement');
      }
      if (r.state.key === 'crown/21') {
        const before = await db.resume();
        inspect = () => {
          throw Error('injected after checkpoint');
        };
        try {
          await db.commit(r);
          throw Error('unexpected commit');
        } catch (e) {
          check(e instanceof Error && e.message === 'injected after checkpoint', 'interruption');
        } finally {
          inspect = () => {};
        }
        await checkAfterFailure();
        same(await db.resume(), before, 'pending rollback');
        await db.inspect(r.prior, requests);
        writeFileSync(join(dir, 'pending.sqlite'), await db.exportSnapshot(), { flag: 'wx', mode: 0o600 });
      }
      const ref = sources[r.prior]!;
      if (ref.key === 'feud/17') {
        const before = await db.resume();
        const rows = requests.slice(0, r.prior).reduce((n, v) => n + v.items.length, 0);
        for (const fault of ['trace', 'event', 'both'] as const) {
          const reason = 'Creative · B01 feud/17/E1129 ' + (fault === 'event' ? 'event.booked' : 'trace.plannedWinner');
          try {
            await checkedCommit(plannedFault(r, fault), ref);
            throw Error('B01 committed ' + fault);
          } catch (e) {
            if (!(e instanceof Error) || e.message !== reason) throw e;
          }
          await checkAfterFailure();
          same(await db.resume(), before, 'B01 changed head or draft');
          const prior = await db.inspect(r.prior, requests);
          same([prior.receipts.length, prior.inventory.length], [r.prior, rows], 'B01 partial write');
          const checkFile = new DatabaseSync(locator, { readOnly: true });
          try {
            const counts = ['ops', 'points', 'evidence'].map(
              (t) => checkFile.prepare('SELECT count(*) AS n FROM ' + t).get()!.n,
            );
            same(counts, [r.prior, r.prior, rows], 'B01 residual rows');
          } finally {
            checkFile.close();
          }
          sourceFailures.push({ fault, reason, head: before.head, reopened: prior.head, rows });
        }
      }
      const receipt = await checkedCommit(r, ref);
      same(receipt, { head: r.generation, id: r.id }, 'receipt');
      if (r.state.key === 'crown/21' || ref.key === 'feud/17' || r === requests.at(-1)) {
        await db.close();
        db = await open(true);
        same(await db.commit(r), receipt, 'duplicate retry');
        try {
          await db.commit({ ...r, input: 'changed' });
          throw Error('changed retry accepted');
        } catch (e) {
          check(e instanceof Error && e.message === 'request conflict', 'retry conflict');
        }
      }
    }
    await db.inspect(requests.length, requests);
    writeFileSync(join(dir, 'snapshot.sqlite'), await db.exportSnapshot(), { flag: 'wx', mode: 0o600 });
  } finally {
    await db.close();
  }
  const restored = await read(
    join(dir, 'snapshot.sqlite'),
    groups.map((g) => g[0]!.lane),
  );
  same(restored, groups, 'restored controls');
  return { failures, rows: requests.reduce((n, r) => n + r.items.length, 0), restored, sources, sourceFailures };
}

// Replay the scheduled contest and remaining weeks from the detached week 20 snapshot.
export function resumeCrown(path: string, lane: 'crown' | 'vacant' | 'skip' | 'release' | 'retain') {
  const db = new DatabaseSync(path, { readOnly: true });
  try {
    same(db.prepare('PRAGMA integrity_check').get()?.integrity_check, 'ok', 'prefix integrity');
    const row = db
      .prepare("select body from evidence where address='crown/20/result' and n=(select max(n) from ops)")
      .get();
    check(row && typeof row.body === 'string', 'prefix head');
    const w = (JSON.parse(row.body) as Observed['result']).world;
    const b = w.promotion!.title!;
    same([w.week, b.holder, b.lineage, b.crowning], [20, null, [], 21], 'uncrowned');
    return play(lane, undefined, w);
  } finally {
    db.close();
  }
}

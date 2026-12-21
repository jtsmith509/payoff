import { referenceVersion } from '../history-trial/baseline';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { World } from '@payoff/engine';
import { item, request, type Item, type TrialRequest } from '../history-trial/protocol';
import { openNative } from '../history-trial/native';
import { hash } from '../completeness/contract';
import { check, same, plans, type Lane } from './scenarios';
import { pins, type Observed } from './observe';
import { history } from './history';
import { challenges } from './challenges';

const config = { layout: 'detail', interval: 1 } as const;
const families = [
  'opening',
  'offer',
  'outlet',
  'footprint',
  'terms',
  'station',
  'action',
  'decision',
  'rejection',
  'session',
  'trace',
  'result',
  'broadcast',
  'charge',
  'review',
  'market',
];
export function pack(groups: Observed[][]) {
  const out: TrialRequest[] = [];
  for (const frames of groups) {
    const locations = new Map<string, string>();
    const rows = history(frames);
    for (const [i, x] of frames.entries()) {
      const { lane, week, before, decisions, invalid, answers, trace, result } = x;
      const key = lane + '/' + week,
        items: Item[] = [];
      const add = (id: string, k: string, v: unknown, t = k) => items.push(item(id, k, v, t));
      const r = rows[i]!;
      if (!i) add(lane + '/opening', 'opening', before);
      for (const offer of r.offers) {
        add(offer.id, 'offer', offer, offer.state);
        const stations = 'stations' in offer.terms ? offer.terms.stations : [offer.terms.station];
        for (const s of stations) {
          if (!locations.has(s.callSign)) {
            const outlet = lane + '/outlet/' + locations.size;
            add(outlet, 'outlet', { outlet, callSign: s.callSign, name: s.name });
            locations.set(s.callSign, outlet);
          }
          add(offer.id + '/' + s.callSign, 'footprint', {
            offer: offer.id,
            outlet: locations.get(s.callSign),
            reach: s.reach,
          });
        }
      }
      for (const t of [r.opening, r.terms]) if (t) add(t.id, 'terms', t);
      for (const a of r.actions) add(a.id + '/action', 'action', a, a.event);
      if (r.station) add(key + '/station', 'station', r.station);
      for (const d of decisions) add(key + '/' + d.key, 'decision', d, d.kind);
      for (const [j, a] of invalid.entries()) add(key + '/invalid/' + j, 'rejection', a, a.result.key);
      add(key + '/session', 'session', { lane, week, answers, authority: 'study script' });
      add(key + '/trace', 'trace', trace);
      add(key + '/result', 'result', result);
      if (r.broadcast) {
        add(r.broadcast.id + '/broadcast', 'broadcast', r.broadcast);
        for (const l of r.broadcast.charges) add(l.id, 'charge', l, l.line.account);
      }
      if (r.review) add(key + '/review', 'review', r.review);
      if (r.market) add(key + '/market', 'market', r.market);
      const inventory = families.map((kind) => {
        const group = items.filter((v) => v.kind === kind);
        return { kind, keys: group.map((v) => v.key), digest: hash([key, kind, group]) };
      });
      same(inventory.flatMap((i) => i.keys).length, items.length, 'unmapped source');
      out.push(request(out.length + 1, week, items, { key, version: `television/${referenceVersion}.1`, pins, inventory }));
    }
  }
  return out;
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
  const requests = pack(groups);
  const failures: { address: string; path: string; title: string; reason: string }[] = [];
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
          if (!(e instanceof Error) || e.message !== 'TV · evidence ' + address) throw e;
          failures.push({ address, title, path, reason: e.message });
        } finally {
          inspect = () => {};
        }
        same(await db.resume(), before, 'partial advancement');
      }
      if (r.state.key === 'earlier/42') {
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
        same(await db.resume(), before, 'handover rollback');
        await db.inspect(r.prior, requests);
        writeFileSync(join(dir, 'handover.sqlite'), await db.exportSnapshot(), { flag: 'wx', mode: 0o600 });
      }
      const receipt = await db.commit(r);
      same(receipt, { head: r.generation, id: r.id }, 'receipt');
      if (r.state.key === 'earlier/42' || r === requests.at(-1)) {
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
  return { failures, rows: requests.reduce((n, r) => n + r.items.length, 0), restored };
}

import { join } from 'node:path';
import { mkdirSync } from 'node:fs';
import type { SimEvent, LedgerEntry, TickResult } from '@payoff/engine';
import { catalog, validate } from '../history-trial/source-map';
import { runShadow } from '../shadow/capture';
import { saveTrial, readTrial as readShadow } from '../shadow/archive';
import { writeTrial as schedule } from '../identity/archive';
import { modes, runTours } from '../tour/capture';
import { archive, readTour } from '../tour/archive';
import { writeTrial as money } from '../cash/archive';
import { writeTrial as journal } from '../replies/archive';
import { runBrowser } from '../replies/browser';
import { record } from '../direction/archive';
import { type Pack, type Key, keys, read, packSet, check, same } from './contract';

type Paths = Partial<Record<Key, string>>;
export function readBack(paths: Paths) {
  same(Object.keys(paths).sort(), [...keys].sort(), 'incomplete study set');
  const all = keys.map((k) => read(k, paths[k]!));
  packSet(all);
  return all;
}
// All underlying experiments rerun their own controls before this gate.
// Never read player storage. Scratch exports are explicitly diagnostic.
export async function collect(root: string) {
  const parent = (key: string) => {
    const p = join(root, key);
    mkdirSync(p);
    return p;
  };
  const paths: Paths = {};
  paths.identity = (await schedule(parent('identity'))).snapshot;
  const shadow = await runShadow();
  paths.shadow = (await saveTrial(parent('shadow'), shadow)).snapshot;
  await readShadow(paths.shadow, shadow);
  const trials = await runTours(),
    tour = parent('tour');
  for (const mode of modes) {
    const x = await archive(tour, trials[mode]);
    await readTour(x.snapshot, mode);
    paths[('tour-' + mode) as Key] = x.snapshot;
  }
  paths.cash = (await money(parent('cash'))).snapshot;
  let chromium = '';
  paths.replies = (
    await journal(parent('replies'), async (push) => {
      chromium = (await runBrowser(push)).chromium;
    })
  ).snapshot;
  paths.direction = join((await record(parent('direction'))).dir, 'snapshot.sqlite');
  return { paths, chromium, packs: readBack(paths) };
}

type Counts = Record<string, number>;
type Observation = {
  id: string;
  key: Key;
  week: number;
  events: Counts;
  accounts: Counts;
  facts: number;
  cashDelta: number;
};
export function census(packs: Pack[]) {
  const out: Observation[] = [];
  for (const { key, rows, ops } of packs) {
    const add = (
      id: string,
      week: number,
      events: readonly SimEvent[],
      lines: readonly LedgerEntry[],
      facts: number,
    ) => {
      const kinds: Counts = {},
        accounts: Counts = {};
      const delta = lines.reduce((s, l, i) => {
        check(
          l.week === week && Number.isSafeInteger(l.amount) && (!i || lines[i - 1]!.seq + 1 === l.seq),
          'posting order ' + id,
        );
        accounts[l.account] = (accounts[l.account] ?? 0) + 1;
        return s + l.amount;
      }, 0);
      for (const e of events) {
        check(e.week === week, 'event week');
        kinds[e.type] = (kinds[e.type] ?? 0) + 1;
      }
      check(events.length && new Set(events.map((e) => e.id)).size === events.length, 'event keys ' + id);
      out.push({ id: key + '/' + id, key, week, events: kinds, accounts, facts, cashDelta: delta });
    };
    if (key === 'direction' || key === 'replies') {
      for (const x of rows.filter((r) => r.kind === (key === 'direction' ? 'result' : 'settlement'))) {
        const body = JSON.parse(x.body);
        const r: TickResult = key === 'direction' ? body : body.result;
        add(x.address, r.world.week, r.events, r.ledger, r.facts.length);
      }
    } else
      for (const o of ops) {
        const body = (k: string) => rows.filter((r) => r.n === o.n && r.kind === k).map((r) => JSON.parse(r.body));
        const events = body('event');
        if (events.length)
          add(
            o.id,
            JSON.parse(o.meta).week,
            events,
            body('posting').map((v) => v.line ?? v),
            body('fact').length,
          );
      }
  }
  same(out.length, 82, 'settled trial count');
  return out;
}
export function qualification(weeks: Observation[]) {
  const map = catalog();
  const counts = validate(map);
  const coverage = (role: 'event' | 'account', field: 'events' | 'accounts') => {
    const all = map.filter((r) => r.role === role);
    const names = new Set(all.map((r) => r.name));
    for (const w of weeks)
      for (const name of Object.keys(w[field])) check(names.has(name), 'unknown ' + role + ' ' + name);
    return all.map(({ name, producer, owner, gap }) => {
      const hits = weeks.reduce((n, w) => n + (w[field][name] ?? 0), 0);
      return { name, hits, producer, owner, gap, status: hits ? 'observed' : 'untested' };
    });
  };
  return {
    counts,
    events: coverage('event', 'events'),
    accounts: coverage('account', 'accounts'),
    official: false,
    blockers: [
      'Only pinned test inputs have complete comparison inventories.',
      'An observed kind does not prove every field variant or cause.',
      'Owner, cards, refusal and recovery do not cover every decision path.',
      'Profile, audience and cross-host guarantees remain unqualified.',
    ],
  };
}

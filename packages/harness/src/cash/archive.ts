import { join } from 'node:path';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { openNative } from '../history-trial/native';
import { request, item, type TrialRequest, type Item } from '../history-trial/protocol';
import { check, equal, type Trace } from './observe';
import { audit, verify } from './audit';
import { capture, type Trial, cases } from './capture';
import { histories, readAt, routes, type History, type Route } from './amend';

const store = { layout: 'detail', interval: 13 } as const;
type Books = Record<Route, History>;
const encode = (d: Trial['decisions']) =>
  JSON.parse(JSON.stringify(d, (_, v) => (v instanceof Map ? [...v.entries()] : v)));
function nativeBatch(t: Trial, n: number) {
  const { name, opening, answers, result, trace, decisions } = t;
  const { terms, report } = verify(t);
  const { world, summary, events, facts } = result;
  const { actions, admissions, discharges, movements, nights, payroll } = trace;
  return request(
    n,
    world.week,
    [
      item(name + '/opening', 'opening', { name, opening }),
      item(name + '/choices', 'choices', { decisions: encode(decisions), answers }),
      ...actions.map((a) =>
        item(a.use, 'use', {
          key: a.key,
          answer: a.answer,
          action: a.id,
          offer: decisions.findIndex((d) => d.offer.key === a.key),
          render: 'unobserved',
        }),
      ),
      ...actions.map((a) => item(a.id, 'action', a, a.outcome)),
      ...admissions.map((a) => item(a.id, 'charge', a, a.account)),
      ...discharges.map((d) => item(d.charge + '/receipt', 'discharge', d)),
      item(name + '/payroll', 'payroll', payroll),
      ...nights.map((r) => item(name + '/night/' + r.day, 'night', r)),
      ...terms.map((r) => item(r.id, 'terms', r, r.rule)),
      ...movements.map((m) => item(m.id, 'posting', m, m.line.account)),
      ...events.map((e) => item(name + '/' + e.id, 'event', e, e.type)),
      ...facts.map((f) => item(name + '/' + f.id, 'fact', f, f.claim)),
      item(name + '/outcome', 'outcome', { world, summary }),
    ],
    { format: 'cash-1', report },
  );
}
function controlBatch(t: Trial, h: Books, n: number) {
  const items: Item[] = [];
  for (const route of routes) {
    const { seal, steps } = h[route];
    if (n === 10) items.push(item(seal.key, 'control', seal, route));
    else for (const s of steps.filter((x) => x.n === n)) items.push(item(s.id, 'control_step', s, s.kind));
  }
  return request(n, 0, items, { format: 'controlled-1', views: routes.map((k) => readAt(t, h[k], n)) });
}
function many<T>(r: TrialRequest, k: string): T[] {
  return r.items.filter((i) => i.kind === k).map((i) => i.value as T);
}
function one<T>(r: TrialRequest, k: string): T {
  const rows = many<T>(r, k);
  check(rows.length === 1, 'required ' + k);
  return rows[0]!;
}
function decode(r: TrialRequest): Trial {
  const { answers, decisions } = one<Pick<Trial, 'answers' | 'decisions'>>(r, 'choices');
  const restored = JSON.parse(JSON.stringify(decisions), (k, v) =>
    k === 'pairs' && Array.isArray(v) ? new Map(v) : v,
  );
  const trace: Trace = {
    nights: many(r, 'night'),
    payroll: one(r, 'payroll'),
    actions: many(r, 'action'),
    admissions: many(r, 'charge'),
    discharges: many(r, 'discharge'),
    movements: many(r, 'posting'),
  };
  return {
    ...one<Pick<Trial, 'name' | 'opening'>>(r, 'opening'),
    answers,
    decisions: restored,
    trace,
    result: {
      ...one<Pick<Trial['result'], 'world' | 'summary'>>(r, 'outcome'),
      ledger: trace.movements.map((m) => m.line),
      events: many(r, 'event'),
      facts: many(r, 'fact'),
    },
  };
}
export async function readTrial(path: string, head: 10 | 13 = 13) {
  const raw = new DatabaseSync(path, { readOnly: true });
  try {
    equal(raw.prepare('PRAGMA integrity_check').get()?.integrity_check, 'ok', 'integrity');
    equal(raw.prepare('PRAGMA foreign_key_check').all(), [], 'FK');
    equal(
      raw
        .prepare('SELECT n FROM points ORDER BY n')
        .all()
        .map((x) => x.n),
      head === 10 ? [1] : [1, 13],
      'checkpoints',
    );
    equal(
      raw
        .prepare('SELECT n FROM ops ORDER BY n')
        .all()
        .map((x) => x.n),
      Array.from({ length: head }, (_, i) => i + 1),
      'commits',
    );
    equal(
      raw.prepare('SELECT count(*) AS c FROM evidence WHERE n IS NULL OR release IS NOT NULL').get()?.c,
      0,
      'private',
    );
    equal(
      raw.prepare('SELECT n FROM evidence GROUP BY n HAVING min(pos)<>0 OR max(pos)<>count(*)-1').all(),
      [],
      'order',
    );
  } finally {
    raw.close();
  }
  const db = await openNative({ ...store, locator: path, existing: true });
  try {
    const inspected = await db.inspect();
    equal(await db.resume(), { head, state: inspected.state, draft: null }, 'resume');
    const trials: Trial[] = [];
    for (let n = 1; n <= cases.length; n++) {
      const r = await db.read(n),
        t = decode(r);
      equal(nativeBatch(t, n), r, 'native inventory and terms');
      trials.push(t);
    }
    const report = audit(trials);
    const h = {} as Books,
      t = trials[6]!;
    const timeline: ReturnType<typeof readAt>[] = [];
    for (let n = 10; n <= head; n++) {
      const r = await db.read(n);
      for (const k of routes) {
        if (n === 10) {
          const seal = r.items.find((i) => i.type === k)?.value as History['seal'];
          check(seal, 'missing original');
          h[k] = { route: k, seal, steps: [] };
        } else {
          for (const row of r.items.filter((i) => i.key.startsWith(k + '/')))
            h[k].steps.push(row.value as History['steps'][number]);
        }
        timeline.push(readAt(t, h[k], n));
      }
      equal(controlBatch(t, h, n), r, 'correction and state inventory');
    }
    return { trials, report, timeline, histories: h, items: inspected.inventory.length };
  } finally {
    await db.close();
  }
}
export async function writeTrial(parent: string) {
  const dir = mkdtempSync(join(parent, 'run-')),
    live = join(dir, 'study.sqlite'),
    backup = join(dir, 'sealed.sqlite'),
    snapshot = join(dir, 'snapshot.sqlite');
  const trials = await capture();
  audit(trials);
  const source = trials[6]!,
    h = histories(source);
  const open = (existing: boolean) => openNative({ ...store, locator: live, existing });
  let db = await open(false);
  const originals: TrialRequest[] = [];
  async function commit(r: TrialRequest) {
    equal(r, JSON.parse(JSON.stringify(r)), 'lossless encoding');
    equal(await db.commit(r), { id: r.id, head: r.generation }, 'commit');
    originals.push(r);
  }
  try {
    for (const [i, t] of trials.entries()) await commit(nativeBatch(t, i + 1));
    await commit(controlBatch(source, h, 10));
    writeFileSync(backup, await db.exportSnapshot(), { flag: 'wx', mode: 0o600 });
    const prior = await readTrial(backup, 10);
    equal(prior.trials, trials, 'sealed backup');
    for (const n of [11, 12]) await commit(controlBatch(source, h, n));
    await db.close();
    db = await open(true);
    await db.inspect(12, originals);
    const last = controlBatch(source, h, 13);
    await commit(last);
    equal(await db.commit(last), { id: last.id, head: 13 }, 'receipt retry');
    await db.inspect(13, originals);
    writeFileSync(snapshot, await db.exportSnapshot(), { flag: 'wx', mode: 0o600 });
  } finally {
    await db.close();
  }
  const complete = await readTrial(snapshot);
  equal(complete.trials, trials, 'detached results');
  equal(complete.histories, h, 'detached controls');
  const saved = await readTrial(backup, 10);
  equal(saved.timeline, complete.timeline.slice(0, 4), 'unchanged original readings');
  equal(saved.trials, trials, 'unchanged native backup');
  return { dir, backup, snapshot, ...complete };
}

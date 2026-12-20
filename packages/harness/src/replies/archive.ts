import { join } from 'node:path';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { openNative } from '../history-trial/native';
import { item, request, type TrialRequest, type Item } from '../history-trial/protocol';
import { check, equal, shadowEdit, type Opening } from './reference';
import { audit } from './audit';
import { digest, project, type Session } from './journal';

const store = { layout: 'detail', interval: 1 } as const;
type Diagnostic = ReturnType<typeof shadowEdit>;
type Entry = Session['issues'][number];
function batch(n: number, xs: Session[], diagnostic: Diagnostic | null) {
  const rows: Item[] = [];
  for (const x of xs) {
    const { id, opening, offer, mode, confirm, input, binding, ready, carry, result } = x;
    function add(suffix: string, kind: string, value: unknown, type = mode as string) {
      rows.push(item(id + '/' + suffix, kind, value, type));
    }
    if (n === 1) {
      // Do not attribute a booker recommendation to an unshown automatic choice.
      const { advice, ...state } = opening;
      add('opening', 'opening', { id, mode, grade: x.grade, state });
      add('v1', 'offer', offer);
      if (mode === 'manual') add('advice', 'advice', advice);
    }
    if (n === 2) add('A', 'issue', x.issues[0]);
    if (n === 3) add('render', 'render', confirm);
    if (n === 4 && mode === 'manual') add('B', 'issue', x.issues[1]);
    if (n === 5) {
      add('input', 'input', input);
      if (binding?.handoff) add('handoff', 'handoff', binding.handoff);
      if (binding?.submission) add('reply', 'submission', binding.submission);
      if (input?.stop) add('pause', 'pause', input.stop);
    }
    if (n === 6) {
      if (carry) add('carry', 'carry', carry);
      if (ready) add('ready', 'ready', ready);
    }
    if (n === 7 && result) {
      const e = result.events.find((e) => e.type === 'refusal')!;
      const sub = binding!.submission!;
      const use = {
        id: id + '/use',
        version: offer.id,
        submission: sub.id,
        authority: sub.authority,
        controller: sub.controller,
        validated: offer.trusted,
        source: carry?.from ?? sub.id,
        event: id + '/' + e.id,
        order: 1,
      };
      add('use', 'use', use);
      add(e.id, 'action', e);
      add('settlement', 'settlement', { uses: [use.id], digest: digest([use]), result });
      add('summary', 'projection', project(x));
    }
  }
  if (n === 7) rows.push(item('diagnostic/changed-terms', 'diagnostic', diagnostic));
  const state = {
    format: 'wh06-1',
    stage: n,
    uses: rows.filter((i) => i.kind === 'use').map((i) => i.key),
    open: xs.filter((x) => n < 7 || x.mode === 'pause').map((x) => x.id),
  };
  const draft =
    n < 7
      ? { stage: n, replies: n >= 5 ? xs.flatMap((x) => (x.binding?.submission ? [x.binding.submission.id] : [])) : [] }
      : null;
  return request(n, 23, rows, state, draft);
}
function decode(rows: Item[], n: number): Session[] {
  return rows
    .filter((i) => i.kind === 'opening')
    .map((o) => {
      const { id, mode, grade, state } = o.value as Pick<Session, 'id' | 'mode' | 'grade'> & {
        state: Omit<Opening, 'advice'>;
      };
      const get = <T>(k: string) => (rows.find((i) => i.key === id + '/' + k)?.value ?? null) as T;
      const offer = get<Session['offer']>('v1');
      // The reference advice is only a comparison oracle. Automatic sessions
      // have no recommendation or refusal presentation in this recording.
      const advice = get<Opening['advice']>('advice');
      const opening = { ...state, advice };
      const issues = [get<Entry>('A'), get<Entry>('B')].filter(Boolean);
      const end = get<{ result: Session['result'] } | null>('settlement');
      return {
        id,
        mode,
        grade,
        opening,
        offer,
        issues,
        confirm: get('render'),
        input: get('input'),
        binding: n >= 5 ? { handoff: get('handoff'), submission: get('reply') } : null,
        ready: get('ready'),
        carry: get('carry'),
        result: end?.result ?? null,
      };
    });
}
export async function readTrial(path: string, n: 4 | 5 | 7 = 7) {
  const sql = new DatabaseSync(path, { readOnly: true });
  try {
    equal(sql.prepare('PRAGMA integrity_check').get()?.integrity_check, 'ok', 'integrity');
    equal(sql.prepare('PRAGMA foreign_key_check').all(), [], 'foreign keys');
    for (const name of ['points', 'ops'])
      equal(
        sql
          .prepare('SELECT n FROM ' + name + ' ORDER BY n')
          .all()
          .map((r) => r.n),
        Array.from({ length: n }, (_, i) => i + 1),
        'checkpoint order',
      );
    equal(
      sql.prepare('SELECT count(*) AS c FROM evidence WHERE release IS NOT NULL OR n IS NULL').get()?.c,
      0,
      'private evidence',
    );
    equal(
      sql.prepare('SELECT n FROM evidence GROUP BY n HAVING min(pos)<>0 OR max(pos)<>count(*)-1').all(),
      [],
      'ordinal',
    );
  } finally {
    sql.close();
  }
  const db = await openNative({ ...store, locator: path, existing: true });
  try {
    const v = await db.inspect();
    equal(await db.resume(), { head: n, state: v.state, draft: v.draft }, 'reopen');
    const sessions = decode(v.inventory, n);
    const report = audit(sessions, n);
    const diagnostic = (v.inventory.find((i) => i.kind === 'diagnostic')?.value ?? null) as Diagnostic | null;
    if (n === 7) {
      check(diagnostic && diagnostic.before.key === diagnostic.after.key, 'stale-key control');
      equal(
        [
          diagnostic.before.situation.opponentId,
          diagnostic.after.situation.opponentId,
          diagnostic.debit.amount,
          diagnostic.disposition,
        ],
        ['C0015', 'C0031', -55775, 'requires-new-reply'],
        'changed terms',
      );
    }
    for (let i = 1; i <= n; i++) equal(await db.read(i), batch(i, sessions, diagnostic), 'archived evidence ' + i);
    return { sessions, report, diagnostic, items: v.inventory.length };
  } finally {
    await db.close();
  }
}

export type Push = (stage: number, xs: Session[]) => Promise<Session[]>;
export async function writeTrial(parent: string, execute: (push: Push) => Promise<void>) {
  const dir = mkdtempSync(join(parent, 'run-')),
    live = join(dir, 'study.sqlite'),
    snapshot = join(dir, 'snapshot.sqlite'),
    draft = join(dir, 'draft.sqlite'),
    interrupted = join(dir, 'interrupted.sqlite');
  const open = (existing: boolean) => openNative({ ...store, locator: live, existing });
  let db = await open(false);
  const original: TrialRequest[] = [];
  const diagnostic = shadowEdit();
  try {
    await execute(async (n, xs) => {
      equal(n, original.length + 1, 'stage');
      audit(xs, n);
      const r = batch(n, xs, diagnostic);
      equal(r, JSON.parse(JSON.stringify(r)), 'lossless payload ' + n);
      equal(await db.commit(r), { head: n, id: r.id }, 'receipt');
      original.push(structuredClone(r));
      if (n === 4 || n === 5 || n === 7) {
        const file = n === 4 ? interrupted : n === 5 ? draft : snapshot;
        writeFileSync(file, await db.exportSnapshot(), { flag: 'wx', mode: 0o600 });
        await db.close();
        const copy = await readTrial(file, n);
        db = await open(true);
        equal(await db.commit(r), { head: n, id: r.id }, 'retry');
        await db.inspect(n, original);
        return copy.sessions;
      }
      return xs;
    });
    equal(original.length, 7, 'unfinished recording');
  } finally {
    await db.close();
  }
  const copy = await readTrial(snapshot);
  for (const [head, path] of [
    [4, interrupted],
    [5, draft],
  ] as const) {
    const early = await readTrial(path, head);
    for (let i = 1; i <= head; i++)
      equal(batch(i, early.sessions, null), batch(i, copy.sessions, null), 'changed prefix');
  }
  return { dir, interrupted, draft, snapshot, ...copy };
}

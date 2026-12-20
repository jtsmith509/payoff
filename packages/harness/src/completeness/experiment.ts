import { DatabaseSync } from 'node:sqlite';
import { copyFileSync, writeFileSync, constants } from 'node:fs';
import { join } from 'node:path';
import { ENGINE_VERSION, RULESET_VERSION } from '@payoff/engine';
import { admit, check, contract, hash, manifest, packSet, same, sweep, validatePolicy, type Pack } from './contract';
import { attempt, head, policy } from './gate';
import { corrupt, examples } from './faults';
import { install, writePack, verifyCopy, blocked, restore } from './archive';
import { census, qualification } from './sources';
import { inputs, reconcile, probe, type Probe } from './witness';

function field(p: Pack, address: string) {
  const row = p.rows.find((r) => r.address === address);
  check(row, 'absent ' + address);
  return JSON.parse(row.body);
}
export function crossCheck(cash: Pack, name: string, source: Probe) {
  for (const { origin, amount, seq } of source.payments) {
    const payment = field(cash, name + '/books/' + seq);
    same(
      [payment.charge, payment.line.seq, payment.line.amount],
      [name + '/charge/' + origin, seq, amount],
      'independent queue origin ' + name + '/' + seq,
    );
    const receipt = field(cash, payment.charge + '/receipt');
    same([receipt.posting, receipt.seq], [payment.id, seq], 'charge receipt');
  }
}
function shadowCheck(shadow: Pack, source: Probe) {
  const caller = field(shadow, 'w21/source/call');
  const event = field(shadow, caller.event);
  same(
    [caller.contact, caller.stake, event.payload.stake],
    [source.calls[0]!.contact, source.calls[0]!.stake, source.calls[0]!.stake],
    'independent caller stake',
  );
}
type Challenge = {
  key: string;
  title: string;
  stage: string;
  reason: string;
  address: string;
  path: string;
  mode: string;
};
export async function experiment(dir: string, packs: Pack[], chromium: string) {
  const roots = packSet(packs);
  const weeks = census(packs),
    coverage = qualification(weeks);
  const scope = packs.map((p) => {
    const groups = manifest(p);
    return { ...sweep(p), batches: p.ops.length, groups: groups.length, empty: groups.filter((g) => !g.count).length };
  });
  const cash = packs.find((p) => p.key === 'cash')!;
  const shadow = packs.find((p) => p.key === 'shadow')!;
  const execute = await probe(),
    trials = inputs(cash);
  const witnesses: Record<string, Probe> = {};
  for (const t of trials) {
    const native = execute(t);
    reconcile(t, native);
    crossCheck(cash, t.name, native);
    witnesses[t.name] = native;
  }
  shadowCheck(shadow, witnesses.shadow!);
  const live = join(dir, 'study.sqlite'),
    prior = join(dir, 'prior.sqlite'),
    snapshot = join(dir, 'snapshot.sqlite');
  let db = new DatabaseSync(live);
  const failures: Challenge[] = [];
  const notice = { path: 'diagnostic.elapsedMs', reason: 'unavailable' };
  const versions = {
    contract,
    engine: ENGINE_VERSION,
    rules: RULESET_VERSION,
    node: process.version,
    sqlite: process.versions.sqlite,
    chromium,
  };
  const report = { versions, roots, scope, coverage, weeks, witnesses, failures, notice };
  let digest: string;
  try {
    install(db);
    const original = head(db);
    db.close();
    copyFileSync(live, prior, constants.COPYFILE_EXCL);
    db = new DatabaseSync(live);
    function reject(f: Omit<Challenge, 'reason'>, fingerprint: string, verify: () => void, official = false) {
      const reason = blocked(db, 'fault-' + (failures.length + 1), fingerprint, verify, official);
      failures.push({ ...f, reason });
    }
    for (const [mode, name, title] of [
      ['motive', 'shadow', 'Drop a caller motive at the live source'],
      ['silent', 'shadow', 'Suppress injury checks that found no injury'],
      ['cause', 'both', 'Drop the payment origin at discharge'],
    ] as const) {
      const t = trials.find((v) => v.name === name)!;
      // Each deliberate live failure must still produce the unmodified result.
      const damaged = execute(t, mode);
      reject({ key: 'cash', title, stage: 'producer', mode, address: name, path: mode }, hash(damaged), () =>
        reconcile(t, damaged),
      );
    }
    for (const t of examples) {
      const baseline = packs.find((p) => p.key === t.key)!;
      const { p, index } = corrupt(baseline, t);
      reject({ ...t, stage: 'admission' }, hash(index), () => {
        if (t.mode === 'cross') crossCheck(p, 'both', witnesses.both!);
        if (p.key === 'shadow' && t.path.endsWith('stake')) shadowCheck(p, witnesses.shadow!);
        admit(baseline, p, index);
      });
    }
    function control(mode: string, title: string, verify: () => void, official = false) {
      const f = { key: 'gate', stage: 'control', mode, title, address: '', path: '' };
      reject(f, hash(f), verify, official);
    }
    control('optional', 'Reclassify a private motive as optional', () =>
      validatePolicy('optional', 'source.call.stake'),
    );
    control('legacy', 'Relabel a new omission as a legacy gap', () => validatePolicy('legacy', 'posting.charge'));
    control('notice', 'Lose an optional diagnostic without its notice', () => policy('optional', null));
    control('study', 'Omit a whole tour from the comparison', () =>
      packSet(packs.filter((p) => p.key !== 'tour-stop')),
    );
    control('staged', 'Interrupt a write after staging a complete export', () => {
      writePack(db, packs[0]!);
      throw Error('WH01 · injected interruption before commit');
    });
    control('official', 'Request official advancement with incomplete qualification', () => {}, true);
    db.close();
    db = new DatabaseSync(live);
    same(head(db), original, 'previous seal and draft after reopen');
    for (const table of ['receipts', 'operations', 'evidence', 'inventories', 'reports', 'staged'])
      same(db.prepare('SELECT count(*) AS n FROM ' + table).get()?.n, 0, 'residual data');
    digest = hash(report);
    attempt(db, 'trial', digest, () => {
      policy('optional', notice);
      for (const source of packs) {
        writePack(db, source);
        // Inspect the actual staged values, independent of the storage writer.
        const candidate = restore(db, source.key);
        admit(source, candidate, manifest(candidate));
      }
      const write = db.prepare('INSERT INTO reports VALUES (?,?)');
      for (const [name, body] of Object.entries(report)) write.run(name, JSON.stringify(body));
    });
    same(
      attempt(db, 'trial', digest, () => {
        throw Error('duplicated trial');
      }),
      1,
      'receipt retry',
    );
    same(
      blocked(db, 'trial', 'conflict', () => {}),
      'retry conflict',
      'retry identity',
    );
  } finally {
    db.close();
  }
  copyFileSync(live, snapshot, constants.COPYFILE_EXCL);
  verifyCopy(snapshot, digest, report);
  writeFileSync(join(dir, 'summary.json'), JSON.stringify(report, null, 2) + '\n', { mode: 0o600, flag: 'wx' });
  return report;
}

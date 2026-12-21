import { referenceVersion } from '../history-trial/baseline';
import { createHash } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { isDeepStrictEqual } from 'node:util';
import pins from './pins.json' with { type: 'json' };
export type Key = keyof typeof pins;
export const keys = Object.keys(pins) as Key[];
export const contract = `wh01/${referenceVersion}.1`;
export type Row = {
  n: number;
  pos: number;
  address: string;
  kind: string;
  type: string;
  body: string;
  release: string | null;
};
type Op = { n: number; id: string; meta: string; patch: string; point: string | null };
export type Pack = { key: Key; ops: Op[]; rows: Row[] };
export type Index = { n: number; family: string; count: number; keys: string[]; digest: string };
export function check(ok: unknown, reason: string): asserts ok {
  if (!ok) throw new Error('WH01 · ' + reason);
}
export function same(a: unknown, b: unknown, msg: string) {
  check(isDeepStrictEqual(a, b), msg);
}
export const hash = (v: unknown) => createHash('sha256').update(JSON.stringify(v)).digest('hex');
export const root = (p: Pack) => hash([p.key, p.ops, p.rows]);
export const families = (k: Key) => [...pins[k].families];
export function read(key: Key, path: string): Pack {
  const db = new DatabaseSync(path, { readOnly: true });
  try {
    same(db.prepare('pragma integrity_check').get()?.integrity_check, 'ok', 'database');
    same(db.prepare('pragma foreign_key_check').all(), [], 'references');
    const ops = db
      .prepare('select o.n,o.id,o.meta,o.patch,p.body as point from ops o left join points p on p.n=o.n order by o.n')
      .all() as Op[];
    const rows = db.prepare('select n,pos,address,kind,type,body,release from evidence order by n,pos').all() as Row[];
    return { key, ops: ops.map((x) => ({ ...x })), rows: rows.map((x) => ({ ...x })) };
  } finally {
    db.close();
  }
}
// Reference roots were frozen from the ten earlier reviewed exports, not
// minted from a candidate. Hash ordered raw bodies including explicit nulls.
export function seal(p: Pack) {
  const pin = pins[p.key];
  check(
    pin && pin.rows === p.rows.length && pin.batches === p.ops.length && root(p) === pin.root,
    'unrecognized reference ' + p.key,
  );
  return pin.root;
}
export function validatePolicy(value: string, path: string) {
  check(value === (path === 'diagnostic.elapsedMs' ? 'optional' : 'essential'), 'policy ' + path);
}
export function manifest(p: Pack, scope = families(p.key)): Index[] {
  const groups = new Map<string, Row[]>();
  for (const r of p.rows) {
    const key = r.n + '/' + r.kind;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(r);
  }
  return p.ops.flatMap((o) =>
    scope.map((family) => {
      const rows = groups.get(o.n + '/' + family) ?? [];
      return {
        n: o.n,
        family,
        count: rows.length,
        keys: rows.map((r) => r.address),
        digest: hash([contract, p.key, o.n, family, rows]),
      };
    }),
  );
}
function difference(a: unknown, b: unknown, path: string): string {
  if (a === b) return path;
  if (a && b && typeof a === 'object' && typeof b === 'object') {
    for (const k of Object.keys(a)) {
      if (!Object.hasOwn(b, k)) return path + '.' + k + ' absent';
      if (!isDeepStrictEqual(Reflect.get(a, k), Reflect.get(b, k)))
        return difference(Reflect.get(a, k), Reflect.get(b, k), path + '.' + k);
    }
    for (const k of Object.keys(b)) if (!Object.hasOwn(a, k)) return path + '.' + k + ' unexpected';
  }
  return path + ' changed';
}
// The caller keeps the verified source inventory outside the candidate.
// A producer cannot authorize its own omission by recounting surviving rows.
export function admit(expected: Pack, p: Pack, declared: Index[], scope = families(expected.key)) {
  same(p.key, expected.key, 'scope mismatch');
  same(p.ops, expected.ops, 'operation or checkpoint changed');
  const found = new Set<string>();
  for (const [i, a] of expected.rows.entries()) {
    const b = p.rows[i];
    compareRow(a, b, scope);
    check(!found.has(b!.address), 'duplicate ' + a.address);
    found.add(a.address);
  }
  same(p.rows.length, expected.rows.length, 'unexpected evidence');
  same(declared, manifest(expected, scope), 'producer inventory');
}
export function packSet(list: Pack[]) {
  same(
    list.map((p) => p.key),
    keys,
    'incomplete study set',
  );
  return list.map((p) => seal(p));
}

function compareRow(a: Row, b: Row | undefined, scope: string[]) {
  check(b, 'missing ' + a.address);
  check(b.release === null, 'private release ' + b.address);
  check(b.n === a.n && b.pos === a.pos && b.address === a.address, 'order or missing ' + a.address);
  check(b.kind === a.kind && b.type === a.type && scope.includes(b.kind), 'source type ' + a.address);
  if (a.body !== b.body) throw Error('WH01 · ' + difference(JSON.parse(a.body), JSON.parse(b.body), a.address));
}
// A fast, isolated test of the same comparison used at admission. Remove a
// record, or a single immediate property, while leaving every other slot intact.
export function sweep(p: Pack) {
  let omitted = 0,
    fields = 0,
    skipped = 0;
  const scope = families(p.key);
  for (const row of p.rows) {
    const remove = (b: Row | undefined, suffix: string) => {
      try {
        compareRow(row, b, scope);
      } catch (e) {
        check(
          e instanceof Error && e.message.includes(row.address + suffix),
          'wrong omission diagnosis ' + row.address + suffix,
        );
        return;
      }
      throw Error('escaped omission ' + row.address + suffix);
    };
    remove(undefined, '');
    omitted++;
    const value = JSON.parse(row.body);
    if (!value || typeof value !== 'object' || Array.isArray(value) || Buffer.byteLength(row.body) > 16384) {
      skipped++;
      continue;
    }
    for (const k of Object.keys(value)) {
      const smaller = { ...value };
      delete smaller[k];
      remove({ ...row, body: JSON.stringify(smaller) }, '.' + k + ' absent');
      fields++;
    }
  }
  return { key: p.key, omitted, fields, skipped };
}

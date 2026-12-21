import { DatabaseSync } from 'node:sqlite';
import { initialize, head, attempt } from './gate';
import { check, same, manifest, keys, packSet, type Key, type Pack } from './contract';

// Private evidence container for this comparison only. Keep source addresses
// and original JSON strings untouched, namespaced by the independent export.
export function install(db: DatabaseSync) {
  initialize(db);
  db.exec(`
 CREATE TABLE operations(study TEXT, n INTEGER, id TEXT, meta TEXT NOT NULL, patch TEXT NOT NULL, point TEXT, PRIMARY KEY(study,n)) STRICT;
 CREATE TABLE evidence(study TEXT, n INTEGER, pos INTEGER, address TEXT, kind TEXT, type TEXT, body TEXT NOT NULL, release TEXT CHECK(release IS NULL), PRIMARY KEY(study,n,pos), UNIQUE(study,address), FOREIGN KEY(study,n) REFERENCES operations(study,n)) STRICT;
 CREATE TABLE inventories(study TEXT, n INTEGER, family TEXT, size INTEGER, addresses TEXT, digest TEXT, PRIMARY KEY(study,n,family), FOREIGN KEY(study,n) REFERENCES operations(study,n)) STRICT;
 CREATE TABLE reports(name TEXT PRIMARY KEY,body TEXT NOT NULL) STRICT;
 CREATE TABLE staged(test TEXT PRIMARY KEY,body TEXT NOT NULL) STRICT;
 `);
}
export function writePack(db: DatabaseSync, p: Pack) {
  const op = db.prepare('INSERT INTO operations VALUES(?,?,?,?,?,?)');
  const fact = db.prepare('INSERT INTO evidence VALUES(?,?,?,?,?,?,?,?)');
  const group = db.prepare('INSERT INTO inventories VALUES(?,?,?,?,?,?)');
  for (const o of p.ops) op.run(p.key, o.n, o.id, o.meta, o.patch, o.point);
  for (const r of p.rows) fact.run(p.key, r.n, r.pos, r.address, r.kind, r.type, r.body, r.release);
  for (const i of manifest(p)) group.run(p.key, i.n, i.family, i.count, JSON.stringify(i.keys), i.digest);
}
export function restore(db: DatabaseSync, key: Key): Pack {
  const ops = db
    .prepare('SELECT n,id,meta,patch,point FROM operations WHERE study=? ORDER BY n')
    .all(key) as Pack['ops'];
  const rows = db
    .prepare('SELECT n,pos,address,kind,type,body,release FROM evidence WHERE study=? ORDER BY n,pos')
    .all(key) as Pack['rows'];
  const p = { key, ops: ops.map((o) => ({ ...o })), rows: rows.map((r) => ({ ...r })) };
  const groups = db
    .prepare('SELECT n,family,size,addresses,digest FROM inventories WHERE study=? ORDER BY n,family')
    .all(key);
  same(
    groups.map((g) => [g.n, g.family, g.size, g.addresses, g.digest]),
    manifest(p).map((g) => [g.n, g.family, g.count, JSON.stringify(g.keys), g.digest]),
    'stored inventories',
  );
  return p;
}
export function blocked(db: DatabaseSync, id: string, digest: string, verify: () => void, official = false) {
  const base = head(db);
  const counts = () =>
    ['receipts', 'operations', 'evidence', 'inventories', 'reports', 'staged'].map(
      (t) => db.prepare('SELECT count(*) AS n FROM ' + t).get()?.n,
    );
  const before = counts();
  try {
    attempt(
      db,
      id,
      digest,
      () => {
        db.prepare('INSERT INTO staged VALUES(?,?)').run(id, digest);
        verify();
      },
      official ? 'official' : 'trial',
    );
  } catch (e) {
    if (!(e instanceof Error) || !e.message.startsWith('WH01 · ')) throw e;
    same(head(db), base, 'lost draft or head');
    same(counts(), before, 'partial rows after failure');
    return e.message.slice('WH01 · '.length);
  }
  throw Error('unexpected admission ' + id);
}
export function verifyCopy(file: string, digest: string, expected: Record<string, unknown>) {
  const db = new DatabaseSync(file, { readOnly: true });
  try {
    same(db.prepare('PRAGMA integrity_check').get()?.integrity_check, 'ok', 'integrity');
    same(db.prepare('PRAGMA foreign_key_check').all(), [], 'foreign links');
    same(db.prepare('SELECT count(*) AS n FROM staged').get()?.n, 0, 'staged attempts');
    check(head(db).generation === 1 && head(db).draft === null, 'completion');
    const receipt = db.prepare('select * from receipts').all();
    same(
      receipt.map((x) => [x.request, x.digest, x.generation]),
      [['trial', digest, 1]],
      'receipt',
    );
    const studies = db
      .prepare('select distinct study from operations order by study')
      .all()
      .map((x) => x.study);
    same(studies, [...keys].sort(), 'scope');
    packSet(keys.map((k) => restore(db, k)));
    const reports = Object.fromEntries(
      db
        .prepare('select name,body from reports')
        .all()
        .map((x) => [String(x.name), JSON.parse(String(x.body))]),
    );
    same(reports, expected, 'report after reopen');
  } finally {
    db.close();
  }
}

import type { DatabaseSync } from 'node:sqlite';
import { check, hash, same, validatePolicy } from './contract';
export function initialize(db: DatabaseSync) {
  db.exec(`
 PRAGMA foreign_keys=ON;
 PRAGMA journal_mode=DELETE;
 PRAGMA synchronous=FULL;
 CREATE TABLE progress(singleton INTEGER PRIMARY KEY CHECK(singleton=1),generation INTEGER NOT NULL,seal TEXT NOT NULL,draft TEXT) STRICT;
 CREATE TABLE receipts(request TEXT PRIMARY KEY,digest TEXT NOT NULL,generation INTEGER UNIQUE NOT NULL) STRICT;
 INSERT INTO progress VALUES(1,0,'prior-study-seal','acknowledged study draft');
 `);
}
export function head(db: DatabaseSync) {
  return db.prepare('SELECT generation,seal,draft FROM progress WHERE singleton=1').get() as {
    generation: number;
    seal: string;
    draft: string | null;
  };
}
export function policy(kind: string, notice: { path: string; reason: string } | null) {
  validatePolicy(kind, 'diagnostic.elapsedMs');
  same(notice, { path: 'diagnostic.elapsedMs', reason: 'unavailable' }, 'gap notice');
}
// An admission exercise for disposable captures. Never authorize a live write.
// Stage a receipt and head first to make a rejection exercise real rollback.
export function attempt(
  db: DatabaseSync,
  request: string,
  digest: string,
  admission: () => void,
  mode: 'trial' | 'official' = 'trial',
) {
  db.exec('BEGIN IMMEDIATE');
  try {
    check(mode === 'trial', 'unqualified official write');
    const prior = db.prepare('SELECT digest,generation FROM receipts WHERE request=?').get(request);
    if (prior) {
      check(prior.digest === digest, 'retry conflict');
      db.exec('ROLLBACK');
      return Number(prior.generation);
    }
    const prev = head(db);
    const n = prev.generation + 1;
    db.prepare('INSERT INTO receipts VALUES (?,?,?)').run(request, digest, n);
    db.prepare('UPDATE progress SET generation=?,seal=?,draft=NULL WHERE singleton=1').run(
      n,
      hash([prev.seal, request, digest]),
    );
    admission();
    db.exec('COMMIT');
    return n;
  } catch (e) {
    db.exec('ROLLBACK');
    throw e;
  }
}

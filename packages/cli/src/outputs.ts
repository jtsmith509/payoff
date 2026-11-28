/**
 * Output writers for `sim run` (brief §7). Every file records the run identity:
 * CSVs start with a `#` comment line (pandas: `read_csv(..., comment='#')`),
 * JSONL with a `run_identity` record, JSON with an `identity` field. Outputs
 * are byte-identical for the same run identity: no timestamps or timings
 * (those go to `benchmark.json`, which is not part of the deterministic set).
 */
import { createHash } from 'node:crypto';
import { closeSync, mkdirSync, openSync, writeSync } from 'node:fs';
import { join } from 'node:path';
import type { RunIdentity, World } from '@payoff/engine';

/** The world fingerprint (the engine's `worldHash`: SHA-256 of the world's JSON), computed with Node's native SHA-256 for speed. */
export function fingerprint(w: World): string {
  return createHash('sha256').update(JSON.stringify(w), 'utf8').digest('hex');
}

/**
 * A lightweight digest of the world's live state at the close of a week, for `sim replay`'s per-week check
 * (Codex review #6). Hashing the whole world every week would triple a run's time (most of it is the
 * append-only archive); this covers everything the next week reads: calendar, RNG streams, sequence
 * counters, towns, promotion, the roster's and pool's wrestler records, estimates, relationships, the
 * year in progress and the books, outside contacts, the owner's inbox and open incidents, plus the archives' lengths. Year-end fingerprints still cover the
 * archives in full. 16 hex characters (64 bits) of SHA-256.
 */
export function closingDigest(w: World): string {
  const live = [...new Set([...(w.promotion?.roster ?? []), ...w.talentPool.map((e) => e.id)])].sort();
  const state = {
    week: w.week, status: w.status, rng: w.rng, seqs: [w.nextEventSeq, w.nextLedgerSeq, w.nextCharacterSeq],
    towns: w.towns, promotion: w.promotion, talentPool: w.talentPool, wrestlers: live.map((id) => w.wrestlers[id] ?? null),
    estimates: w.estimates, relationships: w.relationships, yearToDate: w.yearToDate, history: w.history,
    contacts: w.contacts, inbox: w.inbox, pendingRecoveries: w.pendingRecoveries,
    archive: [Object.keys(w.characters).length, Object.keys(w.wrestlers).length, w.pastProspects.length, w.pastRelationships.length, w.years.length],
  };
  return createHash('sha256').update(JSON.stringify(state), 'utf8').digest('hex').slice(0, 16);
}

/** The JavaScript runtime a run was made on. Float results can differ between runtimes, so replay reports a mismatch. */
export interface Runtime { readonly node: string; readonly v8: string; readonly platform: string; readonly arch: string }
export function currentRuntime(): Runtime {
  return { node: process.version, v8: process.versions.v8, platform: process.platform, arch: process.arch };
}

export function identityLine(id: RunIdentity): string {
  return `seed=${id.seed} scenario=${id.scenarioId} engine=${id.engineVersion} ruleset=${id.rulesetVersion} constants=${id.constantsHash}`;
}

/** Buffered append-only writer. */
export class FileWriter {
  private readonly fd: number;
  private buf: string[] = [];
  private size = 0;
  constructor(path: string) { this.fd = openSync(path, 'w'); }
  write(s: string): void {
    this.buf.push(s);
    this.size += s.length;
    if (this.size > 1 << 20) this.flush();
  }
  flush(): void {
    if (this.buf.length) writeSync(this.fd, this.buf.join(''));
    this.buf = [];
    this.size = 0;
  }
  close(): void { this.flush(); closeSync(this.fd); }
}

const csvCell = (v: unknown): string => {
  if (v === null || v === undefined) return '';
  const s = typeof v === 'string' ? v : typeof v === 'number' || typeof v === 'boolean' ? String(v) : JSON.stringify(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export class CsvWriter {
  private readonly w: FileWriter;
  /** `id`: the run identity, or a header text for multi-run files (whose rows carry the identity columns). */
  constructor(dir: string, name: string, readonly columns: readonly string[], id: RunIdentity | string) {
    this.w = new FileWriter(join(dir, name));
    this.w.write(`# payoff ${typeof id === 'string' ? id : `run ${identityLine(id)}`}\n${columns.join(',')}\n`);
  }
  row(values: Record<string, unknown>): void {
    this.w.write(this.columns.map((c) => csvCell(values[c])).join(',') + '\n');
  }
  close(): void { this.w.close(); }
}

export class JsonlWriter {
  private readonly w: FileWriter;
  constructor(dir: string, name: string, id: RunIdentity) {
    this.w = new FileWriter(join(dir, name));
    this.w.write(JSON.stringify({ type: 'run_identity', ...id }) + '\n');
  }
  line(o: unknown): void { this.w.write(JSON.stringify(o) + '\n'); }
  close(): void { this.w.close(); }
}

export function ensureDir(dir: string): string {
  mkdirSync(dir, { recursive: true });
  return dir;
}

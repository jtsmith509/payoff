import { verifyBatch } from './oracle';
export type Variant = { layout: 'detail' | 'group'; interval: 1 | 13 | 52 };
export const variants: Variant[] = (['detail', 'group'] as const).flatMap((layout) =>
  ([1, 13, 52] as const).map((interval) => ({ layout, interval })),
);
import type { Observation, TrialRequest, Item, Receipt } from './protocol';
export type Cut = 'before' | 'evidence' | 'checkpoint' | 'precommit' | 'committed' | 'ack' | 'export';
export type TrialConfig = Variant & {
  locator: string;
  existing?: boolean;
  snapshot?: Uint8Array;
  cut?: (cut: Cut) => void;
};
type Param = string | number;
export interface Driver {
  run: (sql: string, ...args: (Param | null)[]) => void;
  rows: (sql: string, ...args: Param[]) => Record<string, Param>[];
  snapshot: () => Uint8Array;
  close: () => void;
}
export type TrialStore = {
  commit: (request: TrialRequest) => Promise<Receipt>;
  inspect: (head?: number, originals?: TrialRequest[]) => Promise<Observation>;
  page: () => Promise<string[]>;
  resume: () => Promise<Pick<Observation, 'head' | 'state' | 'draft'>>;
  read: (n: number) => Promise<TrialRequest>;
  exportSnapshot: () => Promise<Uint8Array>;
  limit: () => Promise<void>;
  stats: () => Promise<Record<string, unknown>>;
  close: () => Promise<void>;
};
export type Opener = (config: TrialConfig) => Promise<TrialStore>;

const json = JSON.stringify;
const parse = (v: Param) => JSON.parse(String(v));
const encoder = new TextEncoder();
async function digest(value: unknown) {
  const bytes = await crypto.subtle.digest('SHA-256', encoder.encode(json(value)));
  return Array.from(new Uint8Array(bytes), (v) => v.toString(16).padStart(2, '0')).join('');
}
type State = TrialRequest['state'];
type Patch = [string[], unknown][];
// Preserve array and key order. Replace an entire subtree when its shape changes.
function delta(a: unknown, b: unknown, path: string[], out: Patch) {
  if (Object.is(a, b)) return;
  if (a && b && typeof a === 'object' && typeof b === 'object' && Array.isArray(a) === Array.isArray(b)) {
    const keys = Object.keys(b),
      prior = Object.keys(a);
    if (keys.length === prior.length && keys.every((k, i) => k === prior[i])) {
      for (const key of keys) delta(Reflect.get(a, key), Reflect.get(b, key), [...path, key], out);
      return;
    }
  }
  out.push([path, b]);
}
function apply(state: State, patch: Patch) {
  for (const [path, value] of patch) {
    if (!path.length) {
      state = value as State;
      continue;
    }
    let at = state;
    for (const k of path.slice(0, -1)) {
      if (!Object.hasOwn(at, k)) throw Error('unknown patch path');
      at = at[k] as State;
    }
    const last = path.at(-1)!;
    if (!Object.hasOwn(at, last)) throw Error('unknown member');
    at[last] = value;
  }
  return state;
}

function timeline(items: Item[], head: number) {
  const row = (key: string) => items.find((x) => x.key === key);
  const fields = (key: string) => row(key)?.value as Record<string, unknown> | undefined;
  const cuts = [2, 3, 6].filter((n) => n <= head);
  const authorized = fields('result')?.result === row('result')?.release;
  const sanction = fields('term');
  return {
    public: cuts.map(() => (authorized ? (row('result')?.release ?? '') : '')),
    owner: cuts.map((n) => {
      if (n >= 6 && fields('clear')?.term === 'term') return row('clear')!.kind;
      if (n >= 3 && sanction?.cause === 'result' && Number.isInteger(sanction.weeks))
        return String(sanction.weeks) + ' weeks';
      return fields('replyB')?.status === 'accepted' && fields('result')?.decision === 'replyB' ? 'refusal' : '';
    }),
    booker: cuts.map(() =>
      fields('plan')?.bill === 'bill' && fields('plan')?.loser && fields('plan')?.winner ? 'plan' : '',
    ),
  };
}
const version = 1;
export async function connect(c: TrialConfig, driver: Driver): Promise<TrialStore> {
  const { run, rows } = driver;
  const scalar = (s: string, ...args: Param[]) => Object.values(rows(s, ...args)[0] ?? {})[0];
  const detail = c.layout === 'detail';
  const format = json([version, c.layout, c.interval]);
  if (scalar('PRAGMA journal_mode=DELETE') !== 'delete') throw Error('rollback journal unavailable');
  run('PRAGMA synchronous=FULL');
  run('PRAGMA foreign_keys=ON');
  if (scalar('PRAGMA synchronous') !== 2) throw Error('unsafe sync');
  if (!scalar("SELECT count(*) FROM sqlite_master WHERE type='table'")) {
    if (c.snapshot || c.existing) throw Error('empty or missing career');
    run('BEGIN IMMEDIATE');
    run('CREATE TABLE format(tag TEXT PRIMARY KEY) STRICT');
    run('INSERT INTO format VALUES(?)', format);
    run(
      'CREATE TABLE ops(n INTEGER PRIMARY KEY, id TEXT UNIQUE, meta TEXT, patch TEXT, manifest TEXT, stateHash TEXT, count INTEGER) STRICT',
    );
    run('CREATE TABLE points(n INTEGER PRIMARY KEY REFERENCES ops, body TEXT) STRICT');
    if (detail) {
      run(
        'CREATE TABLE evidence(n INTEGER REFERENCES ops, pos INTEGER, address TEXT UNIQUE, kind TEXT, type TEXT, body TEXT, release TEXT, PRIMARY KEY(n,pos)) STRICT',
      );
      run('CREATE INDEX claims ON evidence(n,pos) WHERE release IS NOT NULL');
    } else {
      run('CREATE TABLE bundles(n INTEGER PRIMARY KEY REFERENCES ops, members TEXT) STRICT');
      run(
        'CREATE TABLE citations(n INTEGER REFERENCES ops, pos INTEGER, address TEXT UNIQUE, PRIMARY KEY(n,pos)) STRICT',
      );
    }
    run('COMMIT');
  }
  if (scalar('SELECT tag FROM format') !== format) throw Error('incompatible file');
  const head = () => Number(scalar('SELECT coalesce(max(n),0) FROM ops'));
  const recover = (n: number) => {
    if (n === 0) return {};
    const point = rows('SELECT n,body FROM points WHERE n<=? ORDER BY n DESC LIMIT 1', n)[0];
    if (!point) throw Error('missing checkpoint');
    let state = parse(point.body!) as State;
    const tail = rows('SELECT n,patch FROM ops WHERE n>? AND n<=? ORDER BY n', point.n!, n);
    if (tail.length !== n - Number(point.n)) throw Error('broken chain');
    for (const row of tail) state = apply(state, parse(row.patch!));
    return state;
  };
  const members = (n: number): Item[] => {
    if (!detail) {
      const bundle = parse(scalar('SELECT members FROM bundles WHERE n=?', n)!);
      if (bundle.v !== 1) throw Error('group version');
      return bundle.items;
    }
    return rows('SELECT * FROM evidence WHERE n=? ORDER BY pos', n).map((r) => ({
      key: String(r.address),
      kind: String(r.kind),
      type: String(r.type),
      value: parse(r.body!),
      ...(r.release == null ? {} : { release: String(r.release) }),
    }));
  };
  async function decoded(n: number, state: State): Promise<TrialRequest> {
    const row = rows('SELECT * FROM ops WHERE n=?', n)[0]!;
    const items = members(n);
    const meta = parse(row.meta!);
    const req = { ...meta, items, state };
    if (
      row.id !== req.id ||
      n !== req.generation ||
      req.prior !== n - 1 ||
      items.length !== row.count ||
      (await digest([meta, items, state])) !== row.manifest
    )
      throw Error('invalid manifest ' + n);
    return req;
  }
  async function inspect(n = head(), originals?: TrialRequest[]): Promise<Observation> {
    const inventory: Item[] = [],
      receipts: Receipt[] = [];
    let state: State = {},
      draft: unknown = null;
    if (n > head() || n < 0) throw Error('missing boundary');
    for (let j = 1; j <= n; j++) {
      state = apply(state, parse(scalar('SELECT patch FROM ops WHERE n=?', j)!));
      const r = await decoded(j, state);
      if (originals) verifyBatch(originals[j - 1]!, r);
      const cp = scalar('SELECT body FROM points WHERE n=?', j);
      if ((j === 1 || j % c.interval === 0 || r.boundary) && cp !== json(state)) throw Error('checkpoint mismatch');
      inventory.push(...r.items);
      receipts.push({ id: r.id, head: j });
      draft = r.draft;
    }
    return { inventory, receipts, head: n, state, draft, version, pages: timeline(inventory, n) };
  }
  async function resume() {
    const n = head();
    const state = recover(n);
    if (!n) return { head: n, state, draft: null };
    const row = rows('SELECT meta,stateHash FROM ops WHERE n=?', n)[0]!;
    const meta = parse(row.meta!);
    if ((await digest([meta, state])) !== row.stateHash) throw Error('invalid resume');
    return { head: n, state, draft: meta.draft };
  }
  if (c.snapshot) {
    if (scalar('PRAGMA integrity_check') !== 'ok' || rows('PRAGMA foreign_key_check').length)
      throw Error('corrupt file');
    await inspect();
  }
  let cached = await resume();
  const store: TrialStore = {
    inspect,
    resume,
    read: (n) => decoded(n, recover(n)),
    async commit(r) {
      const { items, state, ...meta } = r;
      const n = r.generation;
      const manifest = await digest([meta, items, state]);
      const stateHash = await digest([meta, state]);
      c.cut?.('before');
      run('BEGIN IMMEDIATE');
      try {
        const prev = rows('SELECT n,manifest FROM ops WHERE id=?', r.id)[0];
        if (prev) {
          if (prev.manifest !== manifest) throw Error('request conflict');
          run('ROLLBACK');
          return { id: r.id, head: Number(prev.n) };
        }
        if (
          r.world !== 'study' ||
          r.branch !== 'local' ||
          r.prior !== head() ||
          n !== r.prior + 1 ||
          cached.head !== r.prior ||
          !r.id ||
          new Set(items.map((i) => i.key)).size !== items.length
        )
          throw Error('stale or invalid');
        if (n > 1 && parse(scalar('SELECT meta FROM ops WHERE n=?', n - 1)!).boundary === 'terminal')
          throw Error('terminal');
        const changes: Patch = [];
        delta(cached.state, state, [], changes);
        run(
          'INSERT INTO ops VALUES(?,?,?,?,?,?,?)',
          n,
          r.id,
          json(meta),
          json(changes),
          manifest,
          stateHash,
          items.length,
        );
        if (!detail) run('INSERT INTO bundles VALUES(?,?)', n, json({ v: 1, items }));
        c.cut?.('evidence');
        for (const [pos, i] of items.entries()) {
          if (detail)
            run(
              'INSERT INTO evidence VALUES(?,?,?,?,?,?,?)',
              n,
              pos,
              i.key,
              i.kind,
              i.type,
              json(i.value),
              i.release ?? null,
            );
          else if (i.release !== undefined) run('INSERT INTO citations VALUES(?,?,?)', n, pos, i.key);
        }
        if (n === 1 || n % c.interval === 0 || r.boundary) {
          run('INSERT INTO points VALUES(?,?)', n, json(state));
          c.cut?.('checkpoint');
        }
        c.cut?.('precommit');
        run('COMMIT');
      } catch (err) {
        try {
          run('ROLLBACK');
        } catch {
          /* SQLITE_FULL may already have rolled back. */
        }
        throw err;
      }
      cached = { head: n, state, draft: r.draft };
      c.cut?.('committed');
      return { id: r.id, head: n };
    },
    async page() {
      if (detail)
        return rows('SELECT release FROM evidence WHERE release IS NOT NULL ORDER BY n DESC,pos DESC LIMIT 25').map(
          (r) => String(r.release),
        );
      const out: string[] = [];
      let group: Item[] = [],
        last = -1;
      for (const r of rows('SELECT n,pos,address FROM citations ORDER BY n DESC,pos DESC LIMIT 25')) {
        if (last !== r.n) {
          last = Number(r.n);
          group = members(last);
        }
        const i = group[Number(r.pos)]!;
        if (i.key !== r.address || !i.release) throw Error('bad citation');
        out.push(i.release);
      }
      return out;
    },
    async limit() {
      rows('PRAGMA max_page_count=' + Number(scalar('PRAGMA page_count')));
    },
    async exportSnapshot() {
      run('BEGIN IMMEDIATE');
      try {
        const bytes = driver.snapshot();
        c.cut?.('export');
        return bytes;
      } finally {
        run('ROLLBACK');
      }
    },
    async stats() {
      let sizes: unknown = null;
      try {
        sizes = rows('SELECT name,sum(pgsize) AS bytes FROM dbstat GROUP BY name');
      } catch {
        /* optional SQLite module */
      }
      return {
        version: scalar('SELECT sqlite_version()'),
        journal: scalar('PRAGMA journal_mode'),
        sync: scalar('PRAGMA synchronous'),
        bytes: Number(scalar('PRAGMA page_count')) * Number(scalar('PRAGMA page_size')),
        sizes,
        flags: rows('PRAGMA compile_options').map((row) => row.compile_options),
      };
    },
    async close() {
      driver.close();
    },
  };
  return store;
}

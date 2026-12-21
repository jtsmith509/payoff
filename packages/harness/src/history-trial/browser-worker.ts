import init from '@sqlite.org/sqlite-wasm';
import { connect, type Cut, type TrialStore, type TrialConfig } from './layouts';
import type { TrialRequest } from './protocol';

const worker = globalThis as unknown as {
  onmessage: (e: { data: { op: string; arg: unknown } }) => void;
  postMessage: (v: unknown) => void;
};
let store: TrialStore;
let prepared: TrialRequest[] = [];
let cut: Cut | undefined;
function interrupt(name: Cut) {
  if (cut !== name) return;
  worker.postMessage({ cut: name });
  // Hold the exact failure boundary until the parent terminates this worker.
  const deadline = performance.now() + 8000;
  while (performance.now() < deadline) {
    /* Kill while JS is running, outside a blocking native wait. */
  }
  throw Error('parent failed to interrupt');
}
async function open(c: TrialConfig & { transfer?: boolean }) {
  if (!/^[a-zA-Z0-9-]+$/.test(c.locator)) throw Error('invalid trial directory');
  const sqlite = await init();
  const pool = await sqlite.installOpfsSAHPoolVfs({ initialCapacity: 4, directory: 'trial-' + c.locator });
  const file = '/study.db';
  if (c.transfer) {
    if (pool.getFileNames().includes(file)) throw Error('destination occupied');
    const bytes = new Uint8Array(await (await fetch('/bytes')).arrayBuffer());
    await pool.importDb(file, bytes);
    c.snapshot = bytes;
  }
  const db = new pool.OpfsSAHPoolDb(file);
  const stmts = new Map<string, ReturnType<typeof db.prepare>>();
  try {
    store = await connect(
      { ...c, cut: interrupt },
      {
        run(sql, ...args) {
          if (!stmts.has(sql)) stmts.set(sql, db.prepare(sql));
          const stmt = stmts.get(sql)!;
          try {
            if (args.length) stmt.bind(args);
            stmt.step();
          } finally {
            stmt.reset(true);
          }
        },
        rows: (sql, ...args) =>
          db.selectObjects(sql, args.length ? args : undefined) as Record<string, string | number>[],
        snapshot: () => pool.exportFile(file),
        close() {
          for (const stmt of stmts.values()) stmt.finalize();
          db.close();
          pool.pauseVfs();
        },
      },
    );
    return { vfs: pool.vfsName, sqlite: sqlite.version.libVersion };
  } catch (e) {
    db.close();
    throw e;
  }
}
async function dispatch(op: string, arg: unknown) {
  switch (op) {
    case 'open':
      return open(arg as TrialConfig);
    case 'arm':
      cut = arg as Cut;
      return;
    case 'prepare':
      prepared = (await (await fetch('/records')).json()) as TrialRequest[];
      return;
    case 'settle': {
      let head = 0;
      for (const r of prepared) {
        const receipt = await store.commit(r);
        if (receipt.head !== r.generation || receipt.id !== r.id) throw Error('receipt mismatch');
        head = receipt.head;
      }
      prepared = [];
      return head;
    }
    case 'commit':
      return store.commit(arg as TrialRequest);
    case 'inspect':
      return store.inspect(arg == null ? undefined : Number(arg));
    case 'read':
      return store.read(Number(arg));
    case 'resume':
      return store.resume();
    case 'limit':
      return store.limit();
    case 'stats':
      return store.stats();
    case 'page':
      return store.page();
    case 'export': {
      const body = await store.exportSnapshot();
      // Playwright observes network bodies. Keep every message below its pipe limits.
      const part = 4 * 1024 ** 2;
      for (let start = 0; start < body.length; start += part) {
        const response = await fetch('/bytes', {
          method: 'POST',
          body: body.slice(start, start + part),
          headers: { 'X-Start': String(start), 'X-Length': String(body.length) },
        });
        if (!response.ok) throw Error('snapshot channel');
      }
      return body.length;
    }
    case 'close':
      return store.close();
    default:
      throw Error('unknown operation');
  }
}
worker.onmessage = async ({ data }) => {
  try {
    worker.postMessage({ value: await dispatch(data.op, data.arg) });
  } catch (error) {
    worker.postMessage({ error: String(error) });
  }
};

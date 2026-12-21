import { DatabaseSync } from 'node:sqlite';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { connect, type TrialConfig, type TrialStore } from './layouts';

export async function openNative(config: TrialConfig): Promise<TrialStore> {
  if (config.snapshot) writeFileSync(config.locator, config.snapshot, { flag: 'wx' });
  const existing = existsSync(config.locator);
  if (config.existing && !existing) throw Error('missing career');
  const db = new DatabaseSync(config.locator);
  db.exec('PRAGMA busy_timeout=3000');
  const cache = new Map<string, ReturnType<typeof db.prepare>>();
  const stmt = (s: string) => {
    if (!cache.has(s)) cache.set(s, db.prepare(s));
    return cache.get(s)!;
  };
  try {
    return await connect(
      { ...config, existing },
      {
        run: (s, ...args) => {
          stmt(s).run(...args);
        },
        rows: (s, ...args) => stmt(s).all(...args) as Record<string, string | number>[],
        snapshot: () => readFileSync(config.locator),
        close: () => db.close(),
      },
    );
  } catch (e) {
    db.close();
    throw e;
  }
}

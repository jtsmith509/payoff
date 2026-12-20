import { mkdirSync, mkdtempSync } from 'node:fs';
import { join } from 'node:path';
import { collect } from './sources';
import { experiment } from './experiment';
const parent = 'out/completeness-study';
mkdirSync(parent, { recursive: true });
const dir = mkdtempSync(join(parent, 'run-'));
const { packs, chromium } = await collect(dir);
const r = await experiment(dir, packs, chromium);
console.log('WH01 verified', dir, {
  weeks: r.weeks.length,
  blocked: r.failures.length,
  rows: r.scope.reduce((s, x) => s + x.omitted, 0),
  properties: r.scope.reduce((s, x) => s + x.fields, 0),
  official: r.coverage.official,
});

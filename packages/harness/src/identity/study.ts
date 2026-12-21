// Execute from the worktree root. All files here contain private study data.
import { mkdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { writeTrial } from './archive';

const parent = 'out/identity-study';
mkdirSync(parent, { recursive: true });
const trial = await writeTrial(parent);
const report = {
  node: process.version,
  sqlite: process.versions.sqlite,
  bytes: statSync(trial.snapshot).size,
  items: trial.items,
  ...trial.report,
};
for (const [name, value] of Object.entries({
  summary: report,
  calendar: trial.rows,
  history: trial.runs.map(({ plan, versions, trace }) => ({ plan, versions, trace })),
})) {
  writeFileSync(join(trial.dir, name + '.json'), JSON.stringify(value, null, 2) + '\n', { flag: 'wx', mode: 0o600 });
}
console.log('WH02 verified', trial.dir, report.items, 'records', report.bytes, 'bytes');

// Run only as an offline study. This exports protected developer records.
import { mkdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { writeTrial } from './archive';
const parent = 'out/cash-study';
mkdirSync(parent, { recursive: true });
const x = await writeTrial(parent);
const summary = {
  node: process.version,
  sqlite: process.versions.sqlite,
  bytes: statSync(x.snapshot).size,
  items: x.items,
  ...x.report,
};
for (const [key, body] of Object.entries({
  summary,
  timeline: x.timeline,
  controls: x.histories,
  observations: x.trials.map(({ name, trace }) => ({ name, ...trace })),
})) {
  writeFileSync(join(x.dir, key + '.json'), JSON.stringify(body, null, 2) + '\n', { flag: 'wx', mode: 0o600 });
}
console.log('WH05 verified', x.dir, x.items, 'evidence rows', summary.bytes, 'bytes');

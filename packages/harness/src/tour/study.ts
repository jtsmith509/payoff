import { mkdirSync, mkdtempSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { modes, runTours, equal } from './capture';
import { archive, readTour } from './archive';
import { report } from './report';

const runs = await runTours();
const root = 'out/tour-study';
mkdirSync(root, { recursive: true });
const dir = mkdtempSync(join(root, 'run-'));
function save(path: string, content: unknown) {
  writeFileSync(path, JSON.stringify(content, null, 2) + '\n', { flag: 'wx', mode: 0o600 });
}
const entries = [];
for (const mode of modes) {
  const files = await archive(dir, runs[mode]);
  const copy = await readTour(files.snapshot, mode);
  const review = report(copy);
  equal(review, report(runs[mode]), mode + ' review');
  const { publicFacts, rows, ...summary } = review;
  save(join(files.dir, 'public-claims.json'), publicFacts);
  save(join(files.dir, 'coverage.json'), rows);
  save(join(files.dir, 'private-source.json'), copy.trace);
  entries.push({
    ...summary,
    folder: files.dir.slice(dir.length + 1),
    bytes: statSync(files.snapshot).size,
    items: files.items,
  });
}
save(join(dir, 'summary.json'), { node: process.version, sqlite: process.versions.sqlite, entries });
console.log('Verified five independent SQLite snapshots in ' + dir);

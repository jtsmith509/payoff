import { mkdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { equal, runShadow } from './capture';
import { readTrial, saveTrial } from './archive';
import { summarize } from './report';

const path = 'out/shadow-study';
mkdirSync(path, { recursive: true });
const run = await runShadow();
const { dir, live, snapshot } = await saveTrial(path, run);
const expected = summarize(run);
equal(summarize(await readTrial(live, run)), expected, 'working copy');
const archive = summarize(await readTrial(snapshot, run));
equal(archive, expected, 'exported copy');

const { summary, internal, views, weeks } = archive;
const raw = new DatabaseSync(snapshot, { readOnly: true });
const inventory = raw.prepare('SELECT kind, count(*) AS rows FROM evidence GROUP BY kind ORDER BY kind').all();
const sqlite = raw.prepare('SELECT sqlite_version() AS version').get()!.version;
raw.close();

function save(name: string, value: unknown) {
  writeFileSync(join(dir, name + '.json'), JSON.stringify(value, null, 2) + '\n', { flag: 'wx', mode: 0o600 });
}
mkdirSync(join(dir, 'views'));
for (const result of views) save(join('views', result.role), result);
save('private-incident', internal);
save('weeks', weeks);
save('summary', {
  ...summary,
  storage: {
    node: process.version,
    sqlite,
    layout: 'detail',
    checkpoints: [1, 13, 26],
    bytes: statSync(snapshot).size,
    inventory,
  },
  checks: {
    control: 'passed',
    workingCopy: 'passed',
    export: 'passed',
    audienceComparisons: views.length * views[0]!.frames.length,
  },
});
console.log('Verified private research files in ' + dir);

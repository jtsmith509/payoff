import { mkdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { runBrowser } from './browser';
import { writeTrial } from './archive';
const parent = 'out/replies-study';
mkdirSync(parent, { recursive: true });
let comparison: Awaited<ReturnType<typeof runBrowser>> | undefined;
const x = await writeTrial(parent, async (push) => {
  comparison = await runBrowser(push);
});
const summary = {
  node: process.version,
  sqlite: process.versions.sqlite,
  bytes: statSync(x.snapshot).size,
  items: x.items,
  results: x.report,
};
for (const [key, body] of Object.entries({ summary, comparison, diagnostic: x.diagnostic })) {
  writeFileSync(join(x.dir, key + '.json'), JSON.stringify(body, null, 2) + '\n', { flag: 'wx', mode: 0o600 });
}
console.log('WH06 verified', x.dir, x.items, 'items', summary.bytes, 'bytes');

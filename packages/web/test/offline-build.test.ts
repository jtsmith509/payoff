import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { beforeAll, expect, it } from 'vitest';

const root = join(__dirname, '../../..');
const site = join(__dirname, '../dist/site');
const read = (name: string) => readFileSync(join(site, name), 'utf8');

beforeAll(() => {
  execFileSync(process.execPath, ['--import', 'tsx', 'packages/web/build.ts'], { cwd: root });
}, 60_000);

it('ships a worker for this page and exactly the files beside it, including the optional poses', () => {
  const worker = read('sw.js');
  const build = /name="payoff-build" content="([^"]+)"/.exec(read('index.html'))![1]!;
  expect(worker).toContain('payoff-page-' + build);
  const data = /"([A-Za-z0-9+/=]{1000,})"/.exec(worker)![1]!;
  const actual = gunzipSync(Buffer.from(data, 'base64')).toString().split('\n');
  const files = ['portraits', 'scenes', 'streets', 'finishes', 'flashes', 'sounds', 'intro', 'halls', 'desk']
    .flatMap(dir => readdirSync(join(site, dir)).map(file => '/' + dir + '/' + file));
  expect(actual.sort()).toEqual(files.sort());
});

it('permits only same-origin workers and connections and revalidates the worker on every update', () => {
  const headers = read('_headers');
  expect(headers).toContain("worker-src 'self'");
  expect(headers).toContain("connect-src 'self'");
  expect(headers).toMatch(/^\/sw\.js\n {2}Cache-Control: no-cache$/m);
  expect(read('../payoff.html')).not.toContain('/sw.js');
});

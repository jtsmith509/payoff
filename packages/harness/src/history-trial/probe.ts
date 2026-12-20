import { build } from 'esbuild';
import { createServer } from 'node:https';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { chromium, firefox, webkit } from 'playwright';
import type { Cut, TrialConfig, TrialStore } from './layouts';

export type BrowserName = 'chromium' | 'firefox' | 'webkit';
const here = fileURLToPath(new URL('.', import.meta.url));
const wasm = createRequire(import.meta.url).resolve('@sqlite.org/sqlite-wasm/sqlite3.wasm');
export async function createProbe(name: BrowserName, privateContext = false) {
  const dir = mkdtempSync(join(tmpdir(), 'payoff-probe-'));
  const dist = await build({
    entryPoints: [join(here, 'browser-worker.ts')],
    bundle: true,
    external: ['@sqlite.org/sqlite-wasm'],
    format: 'esm',
    write: false,
    platform: 'browser',
  });
  const worker = dist.outputFiles[0]!.text.replace('@sqlite.org/sqlite-wasm', '/index.mjs');
  const files = new Map<string, [string, string | Buffer]>([
    ['/', ['text/html', readFileSync(join(here, '../../history-trial/probe.html'))]],
    ['/index.mjs', ['text/javascript', readFileSync(join(wasm, '../index.mjs'))]],
    ['/worker.js', ['text/javascript', worker]],
    ['/sqlite3.wasm', ['application/wasm', readFileSync(wasm)]],
    ['/sqlite3-opfs-async-proxy.js', ['text/javascript', readFileSync(join(wasm, '../sqlite3-opfs-async-proxy.js'))]],
  ]);
  execFileSync(
    'openssl',
    [
      'req',
      '-x509',
      '-newkey',
      'rsa:2048',
      '-nodes',
      '-subj',
      '/CN=localhost',
      '-days',
      '1',
      '-keyout',
      'key.pem',
      '-out',
      'cert.pem',
    ],
    { cwd: dir, stdio: 'ignore' },
  );
  let bytes: Uint8Array = new Uint8Array();
  let records = '',
    received = 0,
    largest = 0;
  const server = createServer(
    { key: readFileSync(join(dir, 'key.pem')), cert: readFileSync(join(dir, 'cert.pem')) },
    async (req, res) => {
      res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
      res.setHeader('Cross-Origin-Embedder-Policy', 'require-corp');
      const path = req.url!;
      if (path === '/records') {
        res.setHeader('Cache-Control', 'no-store');
        res.end(records);
        return;
      }
      if (path === '/bytes') {
        res.setHeader('Cache-Control', 'no-store');
        if (req.method === 'POST') {
          const start = Number(req.headers['x-start']),
            size = Number(req.headers['x-length']);
          const length = Number(req.headers['content-length']);
          if (
            !Number.isSafeInteger(size) ||
            size <= 0 ||
            size > 2 ** 30 ||
            !Number.isSafeInteger(length) ||
            length > 4 * 1024 ** 2 ||
            start !== received ||
            start + length > size ||
            (!start && bytes.length)
          ) {
            res.writeHead(400);
            res.end();
            return;
          }
          if (!start) bytes = new Uint8Array(size);
          largest = Math.max(largest, length);
          for await (const chunk of req) {
            bytes.set(chunk, received);
            received += chunk.length;
          }
          res.end();
        } else res.end(bytes);
        return;
      }
      const asset = files.get(path);
      if (!asset) {
        res.writeHead(404);
        res.end();
        return;
      }
      res.writeHead(200, { 'Content-Type': asset[0] });
      res.end(asset[1]);
    },
  );
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  if (!address || typeof address === 'string') throw Error('no origin');
  const origin = 'https://127.0.0.1:' + address.port;
  const browser = { chromium, firefox, webkit }[name];
  const options = {
    ignoreHTTPSErrors: true,
    ...(name === 'webkit' ? { executablePath: webkit.executablePath() } : {}),
  };
  const session = privateContext
    ? await browser.launch(name === 'webkit' ? { executablePath: webkit.executablePath() } : {})
    : undefined;
  const context = await (
    session ? session.newContext(options) : browser.launchPersistentContext(join(dir, 'profile'), options)
  ).catch((e) => {
    server.close();
    throw e;
  });
  let page = await context.newPage();
  await page.goto(origin);
  const call = <T>(op: string, arg?: unknown) =>
    page.evaluate<T>('(async()=>window.call(' + JSON.stringify([op, arg]) + '))()');
  const permission = await call<Record<string, unknown>>('permission');
  const seen = new Set<string>();
  const openBrowser = async (c: TrialConfig): Promise<TrialStore> => {
    if (c.snapshot) bytes = c.snapshot;
    try {
      await call('open', {
        locator: c.locator,
        layout: c.layout,
        interval: c.interval,
        existing: c.existing || seen.has(c.locator),
        transfer: !!c.snapshot,
      });
      seen.add(c.locator);
    } finally {
      bytes = new Uint8Array();
      received = 0;
    }
    return {
      commit: (r) => call('commit', r),
      page: () => call('page'),
      inspect: async (n, originals) => {
        if (originals) throw Error('audit the independent native snapshot');
        return call('inspect', n ?? undefined);
      },
      resume: () => call('resume'),
      read: (n) => call('read', n),
      limit: () => call('limit'),
      stats: () => call('stats'),
      exportSnapshot: async () => {
        const n = await call<number>('export');
        if (bytes.length !== n || received !== n) throw Error('short export');
        const out = bytes;
        bytes = new Uint8Array();
        received = 0;
        return out;
      },
      close: () => call('close'),
    };
  };
  return {
    largestPart: () => largest,
    openBrowser,
    origin,
    permission,
    call,
    async probeHost() {
      const db = await call<{ vfs: string; sqlite: string }>('open', {
        locator: 'probe',
        layout: 'detail',
        interval: 1,
      });
      await call('close');
      return { ...db, ...permission, name, version: context.browser()?.version(), privateContext };
    },
    stage(data: unknown) {
      records = JSON.stringify(data);
      return Buffer.byteLength(records);
    },
    async restrictOrigin() {
      if (name !== 'chromium') throw Error('Chromium quota control required');
      const session = await context.newCDPSession(page);
      const { usage } = await session.send('Storage.getUsageAndQuota', { origin });
      await session.send('Storage.overrideQuotaForOrigin', { origin, quotaSize: usage + 262144 });
      return async () => {
        await session.send('Storage.overrideQuotaForOrigin', { origin });
        await session.detach();
      };
    },
    async replaceTab() {
      await page.close();
      page = await context.newPage();
      await page.goto(origin);
    },
    arm: (point: Cut) => call('arm', point),
    erase: (locator: string) => call('erase', locator),
    async close() {
      await context.close();
      await session?.close();
      server.close();
    },
  };
}

/// <reference lib="webworker" />
import { cacheable, route } from './offline';

declare const self: ServiceWorkerGlobalScope;
declare const __PAGE_CACHE__: string;
declare const __ART_LIST__: string;

const page = __PAGE_CACHE__;
const art = 'payoff-art';
const origin = self.location.origin;

// The exact deployed paths take about 25 KB as plain text. Unpack the list once per worker lifetime.
async function manifest(): Promise<Set<string>> {
  const bytes = Uint8Array.from(atob(__ART_LIST__), c => c.charCodeAt(0));
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Set((await new Response(stream).text()).split('\n'));
}
const files = manifest();

async function read(store: string, key: string) {
  try { return await caches.match(key, { cacheName: store }); } catch { return undefined; }
}

async function keep(store: string, key: string, response: Response) {
  try { await (await caches.open(store)).put(key, response.clone()); } catch { /* Storage full or disabled. */ }
}

async function navigate(request: Request) {
  let response;
  try {
    // Navigations use manual redirects. Return even an opaque redirect to the browser for Access sign-in.
    response = await fetch(request);
  } catch {
    return await read(page, '/') ?? Response.error();
  }
  if (cacheable('page', response, origin)) await keep(page, '/', response);
  return response;
}

async function loadArt(request: Request, kind: 'image' | 'sound') {
  const key = new URL(request.url).pathname;
  // A tab running an older build can still ask the server for its old files.
  if (!(await files).has(key)) return fetch(request);
  const hit = await read(art, key);
  if (hit) return hit;
  const response = await fetch(request);
  if (cacheable(kind, response, origin)) await keep(art, key, response);
  return response;
}

self.addEventListener('fetch', event => {
  const kind = route(event.request, origin);
  if (kind) event.respondWith(kind === 'page' ? navigate(event.request) : loadArt(event.request, kind));
});

async function activate() {
  const current = await files;
  try {
    for (const name of await caches.keys()) {
      if (name.startsWith('payoff-page-') && name !== page) await caches.delete(name);
    }
    const store = await caches.open(art);
    for (const request of await store.keys()) {
      if (!current.has(new URL(request.url).pathname)) await store.delete(request);
    }
  } catch { /* Storage may be unavailable. Online play still works. */ }
  // The navigation that installed this worker happened before it had control.
  await navigate(new Request('/', { redirect: 'manual', cache: 'reload' }));
  await self.clients.claim();
}

self.addEventListener('install', event => event.waitUntil(self.skipWaiting()));
self.addEventListener('activate', event => event.waitUntil(activate()));

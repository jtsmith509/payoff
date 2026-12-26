/// <reference lib="dom" />
/** Only navigations to the game and its own art belong in the offline store. */
type Kind = 'page' | 'image' | 'sound';

const mainPage = (path: string) => path === '/' || path === '/index.html';

export function registerHere(loc: { pathname: string; protocol: string }, secure: boolean): boolean {
  return secure && (loc.protocol === 'https:' || loc.protocol === 'http:') && mainPage(loc.pathname);
}

export function route(request: { method: string; url: string; mode: string }, origin: string): Kind | null {
  if (request.method !== 'GET') return null;
  const url = new URL(request.url);
  if (url.origin !== origin) return null;
  const path = url.pathname;
  if (request.mode === 'navigate' && mainPage(path)) return 'page';
  if (path.startsWith('/sounds/')) return 'sound';
  return /^\/(portraits|scenes|streets|finishes|flashes|intro|halls|desk)\//.test(path) ? 'image' : null;
}

const types = { page: 'text/html', image: 'image/webp', sound: 'audio/mpeg' };

/** Access redirects and the host's HTML answer for a missing painting must never replace a good copy. */
export function cacheable(kind: Kind, response: Pick<Response, 'status' | 'url' | 'type' | 'redirected' | 'headers'>, origin: string): boolean {
  return response.status === 200 && !response.redirected && response.type !== 'opaque' && response.type !== 'opaqueredirect'
    && !!response.url && new URL(response.url).origin === origin
    && response.headers.get('content-type')?.split(';')[0]?.trim().toLowerCase() === types[kind];
}

import { describe, expect, it } from 'vitest';
import { cacheable, registerHere, route } from '../src/offline';

const origin = 'https://beta.payoffwrestling.com';
const strategy = (url: string, mode = 'navigate', method = 'GET') =>
  route({ url: new URL(url, origin).href, mode, method }, origin);

it('registers only at the root and index over secure HTTP, including local development', () => {
  const allowed = (protocol: string, pathname = '/', secure = true) => registerHere({ protocol, pathname }, secure);
  expect(allowed('https:')).toBe(true);
  expect(allowed('http:', '/index.html')).toBe(true);
  expect(allowed('http:', '/', false)).toBe(false);
  expect(allowed('file:')).toBe(false);
  expect(allowed('https:', '/b/1234567/')).toBe(false);
  expect(allowed('https:', '/payoff.html')).toBe(false);
});

describe('offline requests', () => {
  it.each(['/', '/index.html', '/?from=link'])('tries the network before the stored page for %s', path => {
    expect(strategy(path)).toBe('page');
    expect(strategy(path, 'cors')).toBeNull();
  });

  it.each(['scenes', 'streets', 'portraits', 'finishes', 'flashes', 'intro', 'sounds', 'halls', 'desk'])('looks up %s in the store first', dir => {
    expect(strategy('/' + dir + '/asset?x=1', 'no-cors')).toBe(dir === 'sounds' ? 'sound' : 'image');
  });

  it.each(['/api/me', '/api/admin/reports/1/save', '/b/1234567/', '/b/1234567/scenes/art.webp', '/sw.js',
    '/og.png', '/other', '/scenes-extra/a.webp', 'https://example.org/', 'https://example.org/intro/a.webp'])(
    'leaves %s alone', path => expect(strategy(path)).toBeNull(),
  );

  it.each(['POST', 'HEAD', 'PUT', 'DELETE'])('never handles %s', method => {
    for (const path of ['/', '/api/feedback', '/portraits/example.webp']) expect(strategy(path, 'navigate', method)).toBeNull();
  });
});

const response = (type: string, changes: Partial<Response> = {}) => ({
  status: 200, url: origin + '/', type: 'basic' as const, redirected: false, headers: new Headers({ 'Content-Type': type }), ...changes,
});

describe('offline responses', () => {
  it('only stores same-site pages, WebPs and MP3s of the expected type', () => {
    expect(cacheable('page', response('Text/HTML; charset=utf-8'), origin)).toBe(true);
    expect(cacheable('image', response('image/webp'), origin)).toBe(true);
    expect(cacheable('sound', response('audio/mpeg'), origin)).toBe(true);
    expect(cacheable('page', response('application/json'), origin)).toBe(false);
    expect(cacheable('image', response('text/html'), origin)).toBe(false);
    expect(cacheable('image', response('audio/mpeg'), origin)).toBe(false);
    expect(cacheable('sound', response('text/html'), origin)).toBe(false);
    expect(cacheable('sound', response('image/webp'), origin)).toBe(false);
  });

  it.each([
    { status: 302 }, { status: 404 }, { status: 500 }, { status: 206 }, { redirected: true },
    { url: 'https://login.cloudflareaccess.com/' }, { type: 'opaque' as const }, { type: 'opaqueredirect' as const },
  ])('never keeps an Access sign-in, redirect, error or partial body %o', change => {
    expect(cacheable('page', response('text/html', change), origin)).toBe(false);
    expect(cacheable('image', response('image/webp', change), origin)).toBe(false);
  });
});

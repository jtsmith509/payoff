/**
 * The beta's Worker (D176): Access tokens checked properly, reports filed with their context, the owner's routes closed
 * to everyone else, and replies reaching the tester. The database is D1 in production; here, the same SQL on Node's
 * built-in SQLite behind D1's interface.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DatabaseSync } from 'node:sqlite';
import worker, { api, verifyAccess, MAX_TEXT, type D1, type D1Statement, type Deps, type Env, type Identity } from '../worker/index';

function memoryD1(): D1 {
  const db = new DatabaseSync(':memory:');
  const statement = (sql: string, params: unknown[] = []): D1Statement => ({
    bind: (...values: unknown[]) => statement(sql, values),
    first: async <T>() => (db.prepare(sql).get(...(params as never[])) as T | undefined) ?? null,
    all: async <T>() => ({ results: db.prepare(sql).all(...(params as never[])) as T[] }),
    run: async () => db.prepare(sql).run(...(params as never[])),
  });
  return { prepare: (sql) => statement(sql), batch: async (ss) => Promise.all(ss.map((s) => s.run())) };
}

const SITE = 'https://payoff.example.workers.dev';
const OWNER: Identity = { sub: 'owner-sub', email: 'owner@example.com' };
const ANA: Identity = { sub: 'ana-sub', email: 'ana@example.com' };
const BEN: Identity = { sub: 'ben-sub', email: 'ben@example.com' };

function setup() {
  let clock = 1_000;
  const env: Env = { ASSETS: { fetch: async () => new Response('page') }, DB: memoryD1(), ACCESS_TEAM: 'team.example.com', ACCESS_AUD: 'aud', OWNER_EMAIL: ' Owner@Example.com ' };
  const call = async (who: Identity | null, method: string, path: string, b?: unknown, headers: Record<string, string> = {}) => {
    const deps: Deps = { identify: async () => who, now: () => ++clock };
    const res = await api(new Request(SITE + path, { method, headers: { ...(b !== undefined ? { 'content-type': 'application/json' } : {}), ...headers }, ...(b !== undefined ? { body: JSON.stringify(b) } : {}) }), env, deps);
    const text = await res.text();
    let parsed: unknown = text;
    try { parsed = JSON.parse(text); } catch { /* a save file */ }
    return { status: res.status, body: parsed as Record<string, unknown> & { error?: string } };
  };
  return { env, call };
}

describe('the beta API', () => {
  it('stays off until the site has its database and Access settings, and asks for a signed-in tester', async () => {
    const { env, call } = setup();
    expect((await call(null, 'GET', '/api/me')).status).toBe(401);
    delete env.ACCESS_AUD;
    expect((await call(ANA, 'GET', '/api/me')).status).toBe(503);
  });

  it('files a report with its context and an attached save, and gives the tester the owner\'s reply', async () => {
    const { call } = setup();
    const save = JSON.stringify({ v: 2, week: 26 });
    const sent = await call(ANA, 'POST', '/api/feedback', { text: '  I thought I needed 20.50 tonight.  ', build: '0.32.0 · abc1234', scenario: 'channel-6', difficulty: 'standard', seed: 2, week: 26, screen: 'broadcast', assignment: 'c6-w26', save });
    expect(sent.status).toBe(200);
    const id = sent.body.id as number;
    expect(id).toBeGreaterThan(0);
    // The owner sees it, with who sent it and what they were looking at, but not the save in the list.
    const list = await call(OWNER, 'GET', '/api/admin/reports');
    const r = (list.body.reports as Array<Record<string, unknown>>)[0]!;
    expect(r).toMatchObject({ id, text: 'I thought I needed 20.50 tonight.', build: '0.32.0 · abc1234', scenario: 'channel-6', seed: 2, week: 26, screen: 'broadcast', assignment: 'c6-w26', email: 'ana@example.com', has_save: 1 });
    expect(r.save).toBeUndefined();
    expect((await call(OWNER, 'GET', `/api/admin/reports/${id}/save`)).body).toEqual(JSON.parse(save));
    // Until answered, the tester has no replies; then the reply arrives, unread until they say they've seen it.
    expect((await call(ANA, 'GET', '/api/me')).body).toMatchObject({ sent: 1, replies: [], progress: [{ assignment: 'c6-w26', finished: expect.any(Number) }] });
    expect((await call(OWNER, 'POST', '/api/admin/reply', { id, reply: 'It needed 16.87: the average of six.' })).status).toBe(200);
    const me = await call(ANA, 'GET', '/api/me');
    expect(me.body.replies).toMatchObject([{ id, reply: 'It needed 16.87: the average of six.', reply_seen: null }]);
    await call(ANA, 'POST', '/api/seen', {});
    expect(((await call(ANA, 'GET', '/api/me')).body.replies as Array<{ reply_seen: number | null }>)[0]!.reply_seen).not.toBeNull();
    // Another tester sees none of it.
    expect((await call(BEN, 'GET', '/api/me')).body).toMatchObject({ sent: 0, replies: [] });
  });

  it('keeps the owner\'s routes to the owner', async () => {
    const { call } = setup();
    await call(ANA, 'POST', '/api/feedback', { text: 'hello' });
    for (const [m, p, b] of [['GET', '/api/admin/reports'], ['GET', '/api/admin/testers'], ['GET', '/api/admin/reports/1/save'], ['POST', '/api/admin/reply', { id: 1, reply: 'x' }], ['POST', '/api/admin/tester', { id: ANA.sub, cohort: 'A', name: null }]] as const) {
      expect((await call(ANA, m, p, b)).status).toBe(403);
    }
    expect((await call(OWNER, 'GET', '/api/me')).body).toMatchObject({ tester: { owner: true } });
    expect((await call(ANA, 'GET', '/api/me')).body).toMatchObject({ tester: { owner: false } });
  });

  it('sets cohorts and names, and records each tester\'s progress on an assignment once', async () => {
    const { call } = setup();
    await call(ANA, 'GET', '/api/me');
    expect((await call(OWNER, 'POST', '/api/admin/tester', { id: ANA.sub, cohort: 'b', name: 'Ana' })).status).toBe(400);
    expect((await call(OWNER, 'POST', '/api/admin/tester', { id: ANA.sub, cohort: 'B', name: ' Ana ' })).status).toBe(200);
    await call(ANA, 'POST', '/api/progress', { assignment: 'c6-w26', state: 'started' });
    await call(ANA, 'POST', '/api/progress', { assignment: 'c6-w26', state: 'finished' });
    const first = ((await call(ANA, 'GET', '/api/me')).body.progress as Array<{ started: number; finished: number }>)[0]!;
    await call(ANA, 'POST', '/api/progress', { assignment: 'c6-w26', state: 'started' });
    await call(ANA, 'POST', '/api/progress', { assignment: 'c6-w26', state: 'finished' });
    expect((await call(ANA, 'GET', '/api/me')).body).toMatchObject({ tester: { name: 'Ana', cohort: 'B' }, progress: [first] });
    const testers = (await call(OWNER, 'GET', '/api/admin/testers')).body.testers as Array<Record<string, unknown>>;
    expect(testers.find((t) => t.id === ANA.sub)).toMatchObject({ cohort: 'B', name: 'Ana', progress: [{ assignment: 'c6-w26' }] });
  });

  it('gives each tester the open assignments for their cohort, and the owner every one', async () => {
    const { call } = setup();
    const ids = async (who: Identity) => ((await call(who, 'GET', '/api/me')).body.assignments as Array<{ id: string }>).map((x) => x.id);
    const everyone = await ids(ANA);
    expect(everyone).toContain('c6-w14');
    expect(everyone).not.toContain('road-easy-1');
    await call(OWNER, 'POST', '/api/admin/tester', { id: ANA.sub, cohort: 'A', name: null });
    expect(await ids(ANA)).toContain('road-easy-1');
    expect((await ids(OWNER)).length).toBeGreaterThanOrEqual((await ids(ANA)).length);
  });

  it('turns away empty, oversized and cross-site reports', async () => {
    const { call } = setup();
    expect((await call(ANA, 'POST', '/api/feedback', { text: '   ' })).status).toBe(400);
    expect((await call(ANA, 'POST', '/api/feedback', { text: 'x'.repeat(MAX_TEXT + 1) })).status).toBe(400);
    expect((await call(ANA, 'POST', '/api/feedback', { text: 'ok', save: 'x'.repeat(2_000_000) })).status).toBe(413);
    expect((await call(ANA, 'POST', '/api/feedback', { text: 'ok' }, { origin: 'https://evil.example' })).status).toBe(403);
    expect((await call(ANA, 'POST', '/api/feedback', { text: 'ok' }, { origin: SITE })).status).toBe(200);
  });

  it('serves the site for everything outside /api', async () => {
    const { env } = setup();
    expect(await (await worker.fetch(new Request(`${SITE}/`), env)).text()).toBe('page');
    expect((await worker.fetch(new Request(`${SITE}/api/me`), env)).status).toBe(401);
  });
});

describe('Access tokens', () => {
  afterEach(() => { vi.unstubAllGlobals(); });
  const enc = (o: unknown) => Buffer.from(JSON.stringify(o)).toString('base64url');
  async function signer(kid: string) {
    const pair = await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']);
    const jwk = await crypto.subtle.exportKey('jwk', pair.publicKey);
    const sign = async (claims: Record<string, unknown>, k = kid) => {
      const input = `${enc({ alg: 'RS256', kid: k })}.${enc(claims)}`;
      const sig = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', pair.privateKey, new TextEncoder().encode(input));
      return `${input}.${Buffer.from(sig).toString('base64url')}`;
    };
    return { jwk: { kid, kty: 'RSA', n: jwk.n!, e: jwk.e! }, sign };
  }
  it('accepts a token Access signed for this application, and nothing else', async () => {
    const team = 'team.example.com', now = 1_800_000_000_000, t = now / 1000;
    const a = await signer('k1'), other = await signer('k2');
    vi.stubGlobal('fetch', vi.fn(async (url: string) => { expect(url).toBe(`https://${team}/cdn-cgi/access/certs`); return new Response(JSON.stringify({ keys: [a.jwk] })); }));
    const good = { aud: ['aud'], iss: `https://${team}`, exp: t + 600, nbf: t - 10, sub: 'ana-sub', email: 'Ana@Example.com' };
    expect(await verifyAccess(await a.sign(good), team, 'aud', now)).toEqual({ sub: 'ana-sub', email: 'ana@example.com' });
    expect(await verifyAccess(await a.sign({ ...good, aud: ['another-app'] }), team, 'aud', now)).toBeNull();
    expect(await verifyAccess(await a.sign({ ...good, iss: 'https://evil.example.com' }), team, 'aud', now)).toBeNull();
    expect(await verifyAccess(await a.sign({ ...good, exp: t - 1 }), team, 'aud', now)).toBeNull();
    expect(await verifyAccess(await a.sign({ ...good, email: undefined }), team, 'aud', now)).toBeNull();
    // Signed by a key the team doesn't publish, or tampered with after signing.
    expect(await verifyAccess(await other.sign(good, 'k1'), team, 'aud', now)).toBeNull();
    const tok = (await a.sign(good)).split('.');
    expect(await verifyAccess(`${tok[0]}.${enc({ ...good, sub: 'owner-sub' })}.${tok[2]}`, team, 'aud', now)).toBeNull();
    expect(await verifyAccess('not.a.token', team, 'aud', now)).toBeNull();
  });
});

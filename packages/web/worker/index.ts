/**
 * The beta's Worker (D176, BETA-PLAN pieces 4 and 7): the built site as static files, and a small API under `/api` for
 * invited testers. Cloudflare Access sits in front of the whole Worker; each API request carries Access's signed token,
 * checked here (signature, audience, issuer, expiry), and everything is keyed to the token's stable user ID. The
 * database is D1, its tables made on first use.
 *
 *   GET  /api/me                         who's signed in, their cohort, their assignments, replies to their reports, their progress
 *   POST /api/feedback                   a report: text, context, optionally a copy of the save
 *   POST /api/progress                   an assignment started or finished
 *   POST /api/seen                       the tester has read their replies
 *   GET  /api/admin/reports              (owner) every report, newest first, without saves
 *   GET  /api/admin/reports/<id>/save    (owner) a report's attached save
 *   POST /api/admin/reply                (owner) answer a report
 *   POST /api/admin/tester               (owner) set a tester's cohort and display name
 *   GET  /api/admin/testers              (owner) every tester, with their progress
 */

import file from '../../../beta/assignments.json';
import { openTo, parseAssignments } from '../src/assignments';

/** The playtest assignments, from the repository's file: a change to a test is a commit. */
const ASSIGNMENTS = parseAssignments(file);

// ---- the few Cloudflare types this uses (kept here so the page's build needs no Workers types) -------------------------

export interface D1Result<T> { results: T[] }
export interface D1Statement {
  bind(...values: unknown[]): D1Statement;
  first<T = Record<string, unknown>>(): Promise<T | null>;
  all<T = Record<string, unknown>>(): Promise<D1Result<T>>;
  run(): Promise<unknown>;
}
export interface D1 { prepare(sql: string): D1Statement; batch(statements: D1Statement[]): Promise<unknown[]> }
export interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> };
  DB?: D1;
  /** The Access team's domain, e.g. `billowing-lab-410d.cloudflareaccess.com`. */
  ACCESS_TEAM?: string;
  /** The Access application's audience tag for this Worker. Without it the API stays off. */
  ACCESS_AUD?: string;
  /** The owner's Access email (a Worker secret): the only account the admin routes answer. */
  OWNER_EMAIL?: string;
}

/** Who a request comes from, as Access vouches for it. */
export interface Identity { sub: string; email: string }

// ---- limits ---------------------------------------------------------------------------------------------------------

export const MAX_TEXT = 4000;
/** A save is ~150–300 KB; D1 holds values up to 2 MB. */
export const MAX_SAVE = 1_900_000;
const MAX_FIELD = 120;

// ---- the schema ------------------------------------------------------------------------------------------------------

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS testers (id TEXT PRIMARY KEY, email TEXT NOT NULL, name TEXT, cohort TEXT, first_seen INTEGER NOT NULL, last_seen INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS reports (id INTEGER PRIMARY KEY AUTOINCREMENT, tester TEXT NOT NULL, created INTEGER NOT NULL, build TEXT, scenario TEXT, difficulty TEXT, seed INTEGER, week INTEGER, screen TEXT, assignment TEXT, text TEXT NOT NULL, save TEXT, reply TEXT, replied INTEGER, reply_seen INTEGER)`,
  `CREATE INDEX IF NOT EXISTS reports_tester ON reports (tester, created)`,
  `CREATE TABLE IF NOT EXISTS progress (tester TEXT NOT NULL, assignment TEXT NOT NULL, started INTEGER NOT NULL, finished INTEGER, PRIMARY KEY (tester, assignment))`,
];
const ready = new WeakSet<D1>();
async function schema(db: D1): Promise<void> {
  if (ready.has(db)) return;
  await db.batch(SCHEMA.map((s) => db.prepare(s)));
  ready.add(db);
}

// ---- Access tokens ---------------------------------------------------------------------------------------------------

interface Jwk { kid: string; kty: string; n: string; e: string; alg?: string }
let certs: { team: string; at: number; keys: Jwk[] } | null = null;
const b64url = (s: string): Uint8Array<ArrayBuffer> => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(s.length / 4) * 4, '=')), (c) => c.charCodeAt(0));
const utf8 = (b: Uint8Array): string => new TextDecoder().decode(b);

async function keysFor(team: string, now: number, kid: string): Promise<Jwk | undefined> {
  // The team's signing keys rotate; a token signed with one not yet seen fetches them again.
  if (!certs || certs.team !== team || now - certs.at > 3_600_000 || !certs.keys.some((k) => k.kid === kid)) {
    const r = await fetch(`https://${team}/cdn-cgi/access/certs`);
    if (!r.ok) return undefined;
    certs = { team, at: now, keys: ((await r.json()) as { keys: Jwk[] }).keys };
  }
  return certs.keys.find((k) => k.kid === kid);
}

/** The identity in an Access token, if its signature, audience, issuer and times all check out. */
export async function verifyAccess(token: string, team: string, aud: string, now = Date.now()): Promise<Identity | null> {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  try {
    const head = JSON.parse(utf8(b64url(parts[0]!))) as { alg?: string; kid?: string };
    if (head.alg !== 'RS256' || !head.kid) return null;
    const jwk = await keysFor(team, now, head.kid);
    if (!jwk) return null;
    const key = await crypto.subtle.importKey('jwk', { kty: jwk.kty, n: jwk.n, e: jwk.e, alg: 'RS256', ext: true }, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
    const ok = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, b64url(parts[2]!), new TextEncoder().encode(`${parts[0]}.${parts[1]}`));
    if (!ok) return null;
    const c = JSON.parse(utf8(b64url(parts[1]!))) as { aud?: string | string[]; iss?: string; exp?: number; nbf?: number; sub?: string; email?: string };
    const auds = Array.isArray(c.aud) ? c.aud : [c.aud];
    const t = Math.floor(now / 1000);
    if (!auds.includes(aud) || c.iss !== `https://${team}` || typeof c.exp !== 'number' || c.exp < t || (typeof c.nbf === 'number' && c.nbf > t + 60)) return null;
    if (typeof c.sub !== 'string' || !c.sub || typeof c.email !== 'string' || !c.email) return null;
    return { sub: c.sub, email: c.email.toLowerCase() };
  } catch { return null; }
}

// ---- the API ---------------------------------------------------------------------------------------------------------

const json = (body: unknown, status = 200): Response => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
const fail = (status: number, error: string): Response => json({ error }, status);
const str = (v: unknown, max = MAX_FIELD): string | null => (typeof v === 'string' && v.length <= max ? v : null);
const int = (v: unknown): number | null => (typeof v === 'number' && Number.isInteger(v) && Math.abs(v) < 1e9 ? v : null);
const COHORT = /^[A-Z]$/;

export interface Deps {
  /** Who sent the request, or null: Access's token checked by default, a stand-in in tests. */
  identify(request: Request, env: Env): Promise<Identity | null>;
  now(): number;
}
export const accessDeps: Deps = {
  async identify(request, env) {
    const token = request.headers.get('cf-access-jwt-assertion');
    if (!token || !env.ACCESS_TEAM || !env.ACCESS_AUD) return null;
    return verifyAccess(token, env.ACCESS_TEAM, env.ACCESS_AUD);
  },
  now: () => Date.now(),
};

async function body(request: Request): Promise<Record<string, unknown> | null> {
  try { const b = await request.json(); return b && typeof b === 'object' && !Array.isArray(b) ? b as Record<string, unknown> : null; } catch { return null; }
}

export async function api(request: Request, env: Env, deps: Deps): Promise<Response> {
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/+$/, '');
  if (!env.DB || !env.ACCESS_AUD || !env.ACCESS_TEAM) return fail(503, 'The beta service isn\'t set up on this site.');
  const who = await deps.identify(request, env);
  if (!who) return fail(401, 'Sign in through the beta\'s address to use this.');
  // A write from another site never counts: the page posts only to its own origin.
  if (request.method === 'POST') {
    const origin = request.headers.get('origin');
    if (origin && origin !== url.origin) return fail(403, 'Wrong origin.');
    if (!(request.headers.get('content-type') ?? '').startsWith('application/json')) return fail(415, 'Send JSON.');
  }
  const db = env.DB;
  await schema(db);
  const now = deps.now();
  await db.prepare('INSERT INTO testers (id, email, first_seen, last_seen) VALUES (?1, ?2, ?3, ?3) ON CONFLICT (id) DO UPDATE SET email = ?2, last_seen = ?3').bind(who.sub, who.email, now).run();
  const owner = !!env.OWNER_EMAIL && env.OWNER_EMAIL.trim().toLowerCase() === who.email;

  if (path === '/api/me' && request.method === 'GET') {
    const t = await db.prepare('SELECT name, cohort FROM testers WHERE id = ?1').bind(who.sub).first<{ name: string | null; cohort: string | null }>();
    const replies = await db.prepare('SELECT id, created, assignment, week, text, reply, replied, reply_seen FROM reports WHERE tester = ?1 AND reply IS NOT NULL ORDER BY replied DESC LIMIT 20').bind(who.sub).all<Record<string, unknown>>();
    const sent = await db.prepare('SELECT COUNT(*) AS n FROM reports WHERE tester = ?1').bind(who.sub).first<{ n: number }>();
    const progress = await db.prepare('SELECT assignment, started, finished FROM progress WHERE tester = ?1').bind(who.sub).all<Record<string, unknown>>();
    return json({ tester: { name: t?.name ?? null, cohort: t?.cohort ?? null, owner }, sent: sent?.n ?? 0, assignments: openTo(ASSIGNMENTS, t?.cohort ?? null, owner), replies: replies.results, progress: progress.results });
  }
  if (path === '/api/feedback' && request.method === 'POST') {
    const b = await body(request);
    const text = b ? str(b.text, MAX_TEXT) : null;
    if (!b || !text || !text.trim()) return fail(400, `Write something (up to ${MAX_TEXT} characters).`);
    const save = b.save === undefined || b.save === null ? null : str(b.save, MAX_SAVE);
    if (b.save !== undefined && b.save !== null && save === null) return fail(413, 'That save is too large to attach.');
    const r = await db.prepare('INSERT INTO reports (tester, created, build, scenario, difficulty, seed, week, screen, assignment, text, save) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11) RETURNING id')
      .bind(who.sub, now, str(b.build), str(b.scenario), str(b.difficulty), int(b.seed), int(b.week), str(b.screen), str(b.assignment), text.trim(), save).first<{ id: number }>();
    // An answer sent from a playtest finishes it.
    const assignment = str(b.assignment);
    if (assignment) {
      await db.prepare('INSERT INTO progress (tester, assignment, started) VALUES (?1, ?2, ?3) ON CONFLICT (tester, assignment) DO NOTHING').bind(who.sub, assignment, now).run();
      await db.prepare('UPDATE progress SET finished = ?3 WHERE tester = ?1 AND assignment = ?2 AND finished IS NULL').bind(who.sub, assignment, now).run();
    }
    return json({ id: r?.id ?? null });
  }
  if (path === '/api/progress' && request.method === 'POST') {
    const b = await body(request);
    const assignment = b ? str(b.assignment) : null;
    if (!b || !assignment || (b.state !== 'started' && b.state !== 'finished')) return fail(400, 'Name the assignment and whether it was started or finished.');
    await db.prepare('INSERT INTO progress (tester, assignment, started) VALUES (?1, ?2, ?3) ON CONFLICT (tester, assignment) DO NOTHING').bind(who.sub, assignment, now).run();
    if (b.state === 'finished') await db.prepare('UPDATE progress SET finished = ?3 WHERE tester = ?1 AND assignment = ?2 AND finished IS NULL').bind(who.sub, assignment, now).run();
    return json({ ok: true });
  }
  if (path === '/api/seen' && request.method === 'POST') {
    await db.prepare('UPDATE reports SET reply_seen = ?2 WHERE tester = ?1 AND reply IS NOT NULL AND reply_seen IS NULL').bind(who.sub, now).run();
    return json({ ok: true });
  }

  if (path.startsWith('/api/admin/')) {
    if (!owner) return fail(403, 'Only the owner can see this.');
    if (path === '/api/admin/reports' && request.method === 'GET') {
      const rows = await db.prepare(`SELECT r.id, r.created, r.build, r.scenario, r.difficulty, r.seed, r.week, r.screen, r.assignment, r.text, r.reply, r.replied, r.reply_seen,
        (r.save IS NOT NULL) AS has_save, t.id AS tester, t.name, t.email, t.cohort FROM reports r JOIN testers t ON t.id = r.tester ORDER BY r.created DESC LIMIT 500`).all<Record<string, unknown>>();
      return json({ reports: rows.results });
    }
    const saveOf = /^\/api\/admin\/reports\/(\d+)\/save$/.exec(path);
    if (saveOf && request.method === 'GET') {
      const r = await db.prepare('SELECT save FROM reports WHERE id = ?1').bind(Number(saveOf[1])).first<{ save: string | null }>();
      if (!r?.save) return fail(404, 'No save attached.');
      return new Response(r.save, { headers: { 'content-type': 'application/json; charset=utf-8', 'content-disposition': `attachment; filename="payoff-report-${saveOf[1]}.json"`, 'cache-control': 'no-store' } });
    }
    if (path === '/api/admin/reply' && request.method === 'POST') {
      const b = await body(request);
      const id = b ? int(b.id) : null, reply = b ? str(b.reply, MAX_TEXT) : null;
      if (id === null || !reply || !reply.trim()) return fail(400, 'Name the report and write a reply.');
      await db.prepare('UPDATE reports SET reply = ?2, replied = ?3, reply_seen = NULL WHERE id = ?1').bind(id, reply.trim(), now).run();
      return json({ ok: true });
    }
    if (path === '/api/admin/tester' && request.method === 'POST') {
      const b = await body(request);
      const id = b ? str(b.id, 200) : null;
      const cohort = b?.cohort === null ? null : b ? str(b.cohort, 1) : null;
      const name = b?.name === null ? null : b ? str(b.name, 60) : null;
      if (!id || (b!.cohort !== null && (cohort === null || !COHORT.test(cohort))) || (b!.name !== null && name === null)) return fail(400, 'A tester, a cohort letter A–Z (or null) and a name (or null).');
      await db.prepare('UPDATE testers SET cohort = ?2, name = ?3 WHERE id = ?1').bind(id, cohort, name?.trim() || null).run();
      return json({ ok: true });
    }
    if (path === '/api/admin/testers' && request.method === 'GET') {
      const rows = await db.prepare(`SELECT t.id, t.email, t.name, t.cohort, t.first_seen, t.last_seen, (SELECT COUNT(*) FROM reports r WHERE r.tester = t.id) AS reports,
        (SELECT json_group_array(json_object('assignment', p.assignment, 'started', p.started, 'finished', p.finished)) FROM progress p WHERE p.tester = t.id) AS progress FROM testers t ORDER BY t.last_seen DESC`).all<Record<string, unknown>>();
      return json({ testers: rows.results.map((r) => ({ ...r, progress: JSON.parse(String(r.progress ?? '[]')) })) });
    }
  }
  return fail(404, 'No such request.');
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const { pathname } = new URL(request.url);
    if (pathname === '/api' || pathname.startsWith('/api/')) return api(request, env, accessDeps);
    return env.ASSETS.fetch(request);
  },
};

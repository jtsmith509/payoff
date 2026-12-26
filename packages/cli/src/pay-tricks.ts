/**
 * Q120. pnpm sim paytricks [--seeds 1-40] [--workers 4] [--out out/paytricks]
 * Replay the same Promotion Mode draft for each policy. Only submit player decisions.
 * Money stays in cents, points in percent and weeks in absolute career turns.
 */
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { loadPinnedConstants } from '@payoff/constants';
import {
  DEFAULT_HOOKS as ai, WEEKS_PER_YEAR, cents, committedPoints, earliestCrowning, loopGatePerShow, marketOf,
  RAISE_CLEAR_WEEKS, TALKS, offerablePoints, payrollOf, quietOver, raiseTalk, safeOpening, raisePolicy, renewalPolicy, renewalRoom, sumPoints, tick, tieOf, worthOf,
  type Card, type DealTerms, type OwnerRosterEntry, type OwnerView, type RenewalAnswer, type RenewalSituation,
  type RaiseAnswer, type SimHooks, type World,
} from '@payoff/engine';
import { NEW_GAME, PROMOTION } from '../../web/src/scenarios';
import { ensureDir } from './outputs';
import { percentile } from './opening-pay-harness';

const c = loadPinnedConstants();
const weeks = 4 * WEEKS_PER_YEAR;
const older = ['ask', 'office', 'dollar', 'both1', 'both5', 'both10', 'both15', 'both20', 'both30',
  'points19', 'cash19', 'bury', 'noRaise', 'risePaid', 'rise', 'return', 'reload', 'reloadPoints'] as const;
// Written against the last price (D253): always open at the lowest offer nobody walks out over, do it only to the men
// who like it here, and give up points for dollars (or the other way) until he says yes.
// And against the raise letter (D257): turn down every raise, or beat every raise down to the last price.
const newer = [...older, 'line', 'loyal', 'trade', 'sayNo', 'raiseLow'] as const;
type Policy = typeof newer[number];
/** Salary talks (D253) unless PAYTRICKS_BEFORE is set: then the rule before them, one counter and one draw. */
const talking = !process.env.PAYTRICKS_BEFORE;
// Every policy is compared with paying the ask, so that one always runs.
const chosen = process.env.PAYTRICKS_ONLY?.split(',');
const policies: readonly Policy[] = (talking ? newer : older).filter(p => !chosen || p === 'ask' || chosen.includes(p));

function opening(seed: number) {
  return PROMOTION.start(seed, c, undefined, {
    ...NEW_GAME, economy: { version: 2, ...(talking ? { talks: 1 as const } : {}) }, career: ['championships', 'succession', 'rights'], tvOffers: true,
    style: { featureStyle: 'balanced', rosterStyle: 'mixed' }, premises: 2, presence: true,
    townMemory: true, styleFit: true, settledMemory: true, moves: false,
  }).world;
}

const sum = (xs: number[]) => xs.reduce((n, x) => n + x, 0);
const byPower = (a: OwnerRosterEntry, b: OwnerRosterEntry) => b.starPower - a.starPower || (a.id < b.id ? -1 : 1);
const active = (v: OwnerView) => v.roster.filter(r => r.status === 'active' && !r.leaving).sort(byPower);
const rank = (v: OwnerView, id: string) => active(v).findIndex(r => r.id === id) + 1;
const year = (week: number) => Math.floor((week - 1) / WEEKS_PER_YEAR);
const reloading = (p: Policy) => p === 'reload' || p === 'reloadPoints';

// One 19% cut has exactly the same gap as two 10% cuts before rounding (0.81 = 0.9²).
function offer(p: Policy, s: RenewalSituation, room: number, attempt: number): RenewalAnswer {
  const a = s.ask;
  if (room <= 0) return { kind: 'let_go' };
  // Every bargainer pays the last price he's told: a man is worth more than the difference.
  if (s.last) return { kind: 'accept' };
  const low = Math.floor(100 * safeOpening(TALKS[1]));
  const both = p.startsWith('both') ? Number(p.slice(4)) : p === 'line' || (p === 'loyal' && s.mood === 'content') ? low : 0;
  const step = reloading(p) ? Math.max(0, 40 - 5 * attempt) : 0;
  const g = both || (p === 'cash19' ? 19 : p === 'reload' ? step : 0);
  const pts = both || (p === 'points19' ? 19 : step);
  const guarantee = cents(100 * Math.max(1, Math.round(a.guarantee / 100 * (1 - g / 100)) - Number(p === 'dollar')));
  // A smaller check and a bigger share: he's owed the same by his own lights, less what he'll give.
  if (p === 'trade') return { kind: 'counter', guarantee: cents(100 * Math.max(1, Math.round(a.guarantee / 200))),
    points: Math.min(room, offerablePoints(a.points * Math.exp((s.talk!.sure * Math.LN2 - 0.1) / (1 - s.talk!.sure)))) };
  const points = Math.min(room, offerablePoints(a.points * (1 - pts / 100)));
  if (guarantee === a.guarantee && points === a.points) return { kind: 'accept' };
  return { kind: 'counter', guarantee, points };
}

interface Talk { s: RenewalSituation; answer: RenewalAnswer; view: OwnerView; tries: RenewalAnswer[]; last?: NonNullable<RenewalSituation['last']> & { paid: boolean } }
interface Return { week: number; id: string; ask: DealTerms; listed?: number; hired?: number; newDeal?: DealTerms }
interface Trail { week: number; power: number; ask: number; points: number; market: number; loop: number | null;
  prestige: number; won: number; lost: number; main: number; nights: number; paid: number; short: number }
interface Hire { week: number; id: string; name: string; pay: number; points: number; cash: number; net: number;
  outflow: number; headcount: number; available: number; used: number; nights: number; end?: number; early: boolean; power: number; after13?: number }
const books = (v: OwnerView) => {
  const recent = v.history.slice(-4);
  return {
    cash: v.cash, headcount: active(v).length,
    net: sum(recent.map(h => h.net + (h.oneTime ?? 0) - (h.oneTimeIn ?? 0))) / 4,
    outflow: sum(recent.map(h => h.outflow - (h.oneTime ?? 0))) / 4,
  };
};

// A visible scouting rule, never a look ahead at the next year's ratings.
function prospect(v: OwnerView, room: number) {
  const talent = (r: OwnerRosterEntry) => r.est.physicality + r.est.persona + r.est.storytelling;
  return v.pool.filter(r => r.ask && r.ask.points <= room && (r.age ?? Infinity) <= 27)
    .sort((a, b) => talent(b) - talent(a) || byPower(a, b))[0];
}

function moves(v: OwnerView, policy: Policy, w: World, returns: Return[], lastEarly: number) {
  const base = ai.ownerDecisions({ constants: c, view: v });
  const week = v.calendar.week;
  const room = sumPoints([v.pointLimit!, -committedPoints(v.roster.filter(r => r.id !== base.release))]);
  const available = returns.filter(x => !x.hired && v.pool.some(r => r.id === x.id));
  const back = available.find(x => v.pool.find(r => r.id === x.id)!.ask!.points <= room);
  const early = (policy === 'rise' || policy === 'risePaid') && year(week) > lastEarly && !base.release
    ? prospect(v, room) : undefined;
  const hire = back?.id ?? early?.id ?? base.hire;
  const raises = policy === 'noRaise' || policy === 'rise' || policy === 'sayNo' ? [] :
    hire === base.hire ? base.raises : raisePolicy(v, payrollOf(w.economy!, c), base.release, hire);
  const lower = (id: string): RaiseAnswer => {
    const { ask, now } = raiseTalk(w, c, id)!, k = 1 - safeOpening(TALKS[1]);
    return { id, say: 'offer', guarantee: cents(Math.max(now.guarantee + 100, 100 * Math.round(ask.guarantee * k / 100))), points: offerablePoints(ask.points * k), last: 'pay' };
  };
  const raiseTalks: RaiseAnswer[] = policy === 'raiseLow' ? (raises ?? []).map(lower) : policy !== 'sayNo' ? [] :
    v.roster.filter(r => r.status === 'active' && r.deal && !r.leaving && r.deal.weeksShort > 0 && r.id !== base.release && r.deal.endsWeek > week + RAISE_CLEAR_WEEKS
      && w.wrestlers[r.id]?.weeksShort && quietOver(w.wrestlers[r.id]!.saidNo, week, TALKS[1]) && raiseTalk(w, c, r.id)).map(r => ({ id: r.id, say: 'no' }));
  return {
    available, back, early,
    decisions: { ...base, hire, raises: policy === 'raiseLow' ? [] : raises, ...(raiseTalks.length ? { raiseTalks } : {}),
      ...(week === 1 ? { commission: { name: 'Territory Championship', crowning: earliestCrowning(week) } } : {}),
      ...(w.tv?.status === 'offered' ? { television: 'accept' as const } : {}),
    },
  };
}

// Keep each booked pairing. Target the nearer expiry, including on the road, and count actual results separately.
function targets(w: World, week: number) {
  return w.promotion!.roster.filter(id => {
    const due = w.wrestlers[id]!.deal?.endsWeek ?? 0;
    return due > week && due <= week + 4;
  }).sort((a, b) => w.wrestlers[a]!.deal!.endsWeek - w.wrestlers[b]!.deal!.endsWeek || (a < b ? -1 : 1));
}

function beat(card: Card, due: string[]): Card {
  return { ...card, matches: card.matches.map(m => {
    const loser = due.find(id => m.wrestlers.includes(id));
    if (!loser || m.stip) return m;
    return { ...m, plannedWinner: m.wrestlers.find(id => id !== loser)!, finish: 'clean' as const };
  }) };
}

// A reload is a real tick of the same immutable week. Keep earlier decisions fixed, improve the first
// refused counter, then ask again. No access to loyalty, acceptance odds or the private draw.
function playWeek(w: World, policy: Policy, returns: Return[], lastEarly: number, lastRelease: number) {
  const week = w.week + 1;
  const due = policy === 'bury' ? targets(w, week) : [];
  const attempts = new Map<string, RenewalAnswer[]>();
  let repeat = reloading(policy);
  for (;;) {
    let owner!: OwnerView;
    let plan!: ReturnType<typeof moves>;
    const talks: Talk[] = [];
    const hooks: SimHooks = {
      ...ai,
      renewalDecision({ view, situation: s }) {
        const room = renewalRoom(view, s.wrestlerId);
        const tries = attempts.get(s.deal.key) ?? [];
        const release = policy === 'return' && week - lastRelease >= 26 && active(view).length > 10 && !s.holdsTitle
          && !talks.some(t => t.answer.kind === 'let_go');
        const answer = policy === 'office' ? renewalPolicy(view, s, c, payrollOf(w.economy!, c))
          : release ? { kind: 'let_go' as const } : offer(policy, s, room, tries.length);
        // His last price is answered on the letter it belongs to.
        if (s.last) talks.at(-1)!.last = { ...s.last, paid: answer.kind === 'accept' };
        else talks.push({ s, answer, view, tries });
        return answer;
      },
      ownerDecisions({ view }) {
        owner = view;
        plan = moves(view, policy, w, returns, lastEarly);
        return plan.decisions;
      },
      bookCards(input) {
        const cards = ai.bookCards(input);
        if (!due.length) return cards;
        return { ...cards, loop: beat(cards.loop, due), ...(cards.big ? { big: beat(cards.big, due) } : {}) };
      },
    };
    const result = tick(w, { constants: c, hooks });
    const failed = result.events.find(e => e.type === 'deal' && e.payload.how === 'refused');
    const retry = reloading(policy) && talks.find(t => t.s.deal.key === failed?.payload.key);
    if (retry && retry.tries.length < 8 && retry.s.ask.points <= renewalRoom(retry.view, retry.s.wrestlerId)) {
      if (repeat) {
        const again = tick(w, { constants: c, hooks: { ...hooks, renewalDecision: ({ situation }) =>
          situation.last ? { kind: 'accept' as const } : talks.find(t => t.s.deal.key === situation.deal.key)!.answer } });
        assert.deepEqual(again.events.filter(e => e.type === 'deal'), result.events.filter(e => e.type === 'deal'));
        repeat = false;
      }
      attempts.set(retry.s.deal.key, [...retry.tries, retry.answer]);
      continue;
    }
    return { result, talks, owner, plan, due };
  }
}

// Charge the new guarantee and scale recent appearance money at the proposed points.
// This is a screen for mistakes, not an alternate rule for the simulated owner.
function budget(v: OwnerView, r: OwnerRosterEntry, terms: DealTerms, committed = 0) {
  const b = books(v);
  const recent = v.history.slice(-4);
  const d = r.deal!;
  const checks = sum(recent.map(h => h.pay[r.id] ?? 0)) / 4;
  const change = committed + terms.guarantee - d.guarantee +
    Math.max(0, checks - d.guarantee) * (terms.points / d.points - 1);
  return { ...b, change, safe: recent.length === 4 && b.net >= Math.max(0, change) &&
    b.cash >= 8 * (b.outflow + Math.max(0, change)) && terms.points <= renewalRoom(v, r.id) };
}

function describe(t: Talk, w: World, history: Trail[], how: string) {
  const { s, view: v, tries, answer } = t;
  const week = w.week + 1;
  const id = s.wrestlerId;
  const r = v.roster.find(x => x.id === id)!;
  const tie = tieOf(w.contacts, id);
  const peer = v.roster.filter(x => x.id !== id && x.deal && !x.leaving &&
    Math.abs(x.starPower - r.starPower) <= 0.1 * r.starPower)
    .sort((a, b) => b.deal!.guarantee - a.deal!.guarantee)[0];
  const recent = history.slice(-4);
  const old = history.at(-13);
  const prior = history.at(-WEEKS_PER_YEAR);
  const payroll = payrollOf(w.economy!, c);
  const market = marketOf(w, payroll);
  // Reconstruct both parts from the stripped inputs, without title, position, coworkers or outside office.
  const stripped = worthOf(w.identity.seed, { id, starPower: r.starPower }, w.characters[id]!, market, payroll);
  if (!s.talk) assert.deepEqual(s.ask, stripped);
  return {
    week, id, name: r.name, key: s.deal.key, old: s.deal.guarantee, oldPoints: s.deal.points,
    ask: s.ask.guarantee, points: s.ask.points, room: renewalRoom(v, id), answer, how, tries,
    ...(s.talk ? { worth: stripped.guarantee, reasons: s.talk.reasons.map(x => x.kind), short: s.talk.short } : {}), ...(t.last ? { last: t.last } : {}),
    power: r.starPower, market, loop: loopGatePerShow(w.history), prestige: w.promotion!.prestige,
    age: r.age, rank: rank(v, id), title: s.holdsTitle, tenure: history.length, mood: s.mood,
    mains: sum(recent.map(x => x.main)), nights: sum(recent.map(x => x.nights)),
    friend: tie?.stake === 'friend' ? tie.contact.office : undefined,
    peer: peer ? { id: peer.id, name: peer.name, power: peer.starPower, guarantee: peer.deal!.guarantee } : undefined,
    before13: old?.power, prior, recent, ...budget(v, r, s.ask, s.committed),
    departure: 0, relisted: 0, rehired: 0,
  };
}

function play(start: World, policy: Policy) {
  let w = start;
  const seed = w.identity.seed;
  const row = {
    seed, policy, owner: w.promotion!.staff.owner.archetype, weeks: 0, folded: false,
    gate: 0, payroll: 0, guarantee: 0, share: 0, profit: 0, cash: Number(w.promotion!.cash), lost: 0, people: 0,
    strength: 0, classic: 0, stars: 0, renewals: 0, refused: 0, countered: 0, raised: 0, saidNo: 0, released: 0, cut: 0,
    early: 0, jumped: 0, sore: 0, losses: 0, wins: 0, retries: 0, forced: 0, retired: 0,
    talks: [] as ReturnType<typeof describe>[], returns: [] as Return[], hires: [] as Hire[],
    cuts: [] as { week: number; id: string; rank: number; safe: boolean; cash: number; net: number; pay: number }[],
  };
  const trails = new Map<string, Trail[]>();
  const people = new Set<string>();
  const employed = new Map<string, Hire>();
  const pending = new Map<string, ReturnType<typeof describe>>();
  let lastEarly = -1, lastRelease = -26;
  const payroll = payrollOf(w.economy!, c);
  while (w.week < weeks && w.status === 'running') {
    const { result, talks, owner, plan, due } = playWeek(w, policy, row.returns, lastEarly, lastRelease);
    const { summary, events, world: next, ledger } = result;
    const week = next.week;
    assert.equal(week, w.week + 1);
    const market = marketOf(w, payroll);
    const loop = loopGatePerShow(w.history);
    const nights = summary.nights.length;
    for (const t of talks) {
      const e = events.find(x => x.type === 'deal' && x.payload.key === t.s.deal.key && x.payload.how);
      assert(e);
      const id = t.s.wrestlerId;
      const info = describe(t, w, trails.get(id) ?? [], String(e.payload.how));
      row.talks.push(info);
      row.renewals++;
      row.retries += t.tries.length;
      if (info.points > info.room) row.forced++;
      if (info.how === 'countered') row.countered++;
      if (info.how === 'refused') { row.refused++; pending.set(id, info); }
      if (info.how === 'let_go') {
        row.released++;
        lastRelease = week;
        if (policy === 'return') row.returns.push({ week, id, ask: t.s.ask });
      }
    }
    for (const x of plan.available) x.listed ??= week;
    if (plan.back) {
      plan.back.hired = week;
      plan.back.newDeal = owner.pool.find(r => r.id === plan.back!.id)!.ask;
    }
    for (const r of owner.pool) {
      const p = pending.get(r.id);
      if (p?.departure && !p.relisted) p.relisted = week;
    }

    const matches = events.filter(e => e.type === 'match_result');
    for (const e of events) {
      if (e.type === 'deal' && e.payload.how === 'raised') row.raised++;
      if (e.type === 'deal' && e.payload.kind === 'no_raise') row.saidNo++;
      if (e.type === 'hire') {
        const id = String(e.payload.wrestlerId);
        const r = owner.pool.find(x => x.id === id)!;
        const early = plan.early?.id === id;
        if (early) { row.early++; lastEarly = year(week); }
        const h = { week, id, name: r.name!, pay: r.ask!.guarantee, points: r.ask!.points, ...books(owner),
          available: 0, used: 0, nights: 0, early, power: r.starPower };
        row.hires.push(h);
        employed.set(id, h);
        const p = pending.get(id);
        if (p) { p.rehired = week; pending.delete(id); }
      }
      if (e.type === 'retirement' || e.type === 'release' || e.type === 'departure') {
        const id = e.type === 'release' ? String(e.payload.wrestlerId) : e.participants[0]!;
        if (e.type === 'retirement') row.retired++;
        if (e.type === 'release') {
          row.cut++;
          const r = owner.roster.find(x => x.id === id);
          if (r?.deal) row.cuts.push({ week, id, rank: rank(owner, id), pay: r.deal.guarantee, ...budget(owner, r, r.deal) });
        }
        if (e.payload.reason === 'jumped') row.jumped++;
        const p = pending.get(id);
        if (p && !p.departure && e.type === 'departure' && e.payload.reason === 'not_renewed') p.departure = week;
        const h = employed.get(id);
        if (h) { h.end = week; employed.delete(id); }
        trails.delete(id);
        people.add(id);
        row.lost++;
      }
    }

    for (const h of employed.values()) {
      if (week === h.week + 13) h.after13 = owner.roster.find(r => r.id === h.id)?.starPower;
      if (week >= h.week + 4) continue;
      const r = owner.roster.find(x => x.id === h.id);
      if (week === h.week || r?.status === 'active') h.available++;
      h.nights += nights;
      h.used += summary.appearances[h.id] ?? 0;
    }
    // Hires join after ownerView. Include the signing week in tenure and the annual comparison.
    const signing = owner.pool.find(r => r.id === plan.decisions.hire);
    for (const r of signing ? [...owner.roster, signing] : owner.roster) {
      const id = r.id;
      if (!next.promotion?.roster.includes(id)) continue;
      const xs = trails.get(id) ?? [];
      const bouts = matches.filter(e => e.participants.includes(id));
      const won = bouts.filter(e => e.payload.winnerId === id).length;
      const lost = bouts.filter(e => e.payload.winnerId && e.payload.winnerId !== id).length;
      if (due.includes(id)) { row.losses += lost; row.wins += won; }
      const short = next.wrestlers[id]!.weeksShort ?? 0;
      if (short > payroll.UNDERPAY_GRACE) row.sore++;
      xs.push({ week, power: r.starPower, ask: r.deal?.worth ?? r.ask!.guarantee, points: r.raisePoints ?? r.ask!.points, market, loop,
        prestige: w.promotion!.prestige, won, lost, main: bouts.filter(e => e.payload.position === 'main').length,
        nights, paid: next.history.at(-1)!.pay[id] ?? 0, short });
      trails.set(id, xs);
    }
    for (const e of ledger) {
      if (e.account === 'gate') row.gate += e.amount;
      if (e.account === 'guarantee') row.guarantee -= e.amount;
      if (e.account === 'guarantee' || e.account === 'payoff') row.payroll -= e.amount;
      row.profit += e.amount;
    }
    row.cash = summary.closingCash;
    if (summary.calendar.isTentpole) {
      row.classic = Math.max(row.classic, summary.nights.find(n => n.day === 'Sat')?.gate ?? 0);
      for (const e of matches) if (e.payload.cardKind === 'tentpole' && e.payload.position === 'main')
        row.stars = Math.max(row.stars, Number(e.payload.starsRaw));
    }
    w = next;
  }
  row.folded = w.status === 'folded';
  row.weeks = w.week;
  row.people = people.size;
  row.share = 100 * row.payroll / row.gate;
  row.strength = sum((w.promotion?.roster ?? []).map(id => w.wrestlers[id]!.starPower).sort((a, b) => b - a).slice(0, 6));
  assert.equal(row.cash - start.promotion!.cash, row.profit);
  assert(row.weeks === weeks || row.folded);
  return row;
}

function sample(seeds: number[]) {
  return seeds.flatMap(seed => {
    const start = opening(seed);
    return policies.map(p => {
      try { return play(start, p); }
      catch (err) { throw new Error('Seed ' + seed + ', ' + p, { cause: err }); }
    });
  });
}

type Run = ReturnType<typeof play>;
const metrics = ['share', 'payroll', 'gate', 'profit', 'cash', 'lost', 'people', 'strength', 'classic', 'stars',
  'refused', 'countered', 'retries', 'sore', 'jumped', 'raised', 'losses', 'early'] as const;
const spread = (xs: number[]) => [0.1, 0.5, 0.9].map(q => percentile(xs, q));

function summarize(runs: Run[]) {
  const baseline = new Map(runs.filter(x => x.policy === 'ask').map(x => [x.seed, x]));
  return policies.map(policy => {
    const rows = runs.filter(r => r.policy === policy);
    return { policy, folds: rows.filter(r => r.folded).length,
      profitWins: rows.filter(r => r.profit > baseline.get(r.seed)!.profit).length,
      levels: Object.fromEntries(metrics.map(k => [k, spread(rows.map(r => r[k]))])),
      paired: Object.fromEntries(metrics.map(k => [k, spread(rows.map(r => r[k] - baseline.get(r.seed)![k]))])),
    };
  });
}

// Every screen has its own opportunity count. One deal can trip several screens.
// Keep a replay key even for a zero (first observation tested, marked as a control).
function audit(runs: Run[]) {
  const group = (p: Policy) => runs.filter(r => r.policy === p);
  const talks = (p: Policy) => group(p).flatMap(r => r.talks.map(t => ({ seed: r.seed, endWeek: r.weeks, ...t })));
  const asks = talks('ask'), office = talks('office');
  const dollar = talks('dollar').filter(t => t.points <= t.room);
  const refused = dollar.filter(t => t.how === 'refused');
  const hires = group('office').flatMap(r => r.hires.map(h => ({ seed: r.seed, ...h })));
  const cuts = group('office').flatMap(r => r.cuts.map(x => ({ seed: r.seed, ...x })));
  const years = asks.filter(t => t.prior && t.week - t.prior.week === WEEKS_PER_YEAR);
  const large = (a: number, b: number) => Math.abs(a - b) > 0.5 * b;
  const jumps = years.filter(t => large(t.ask, t.prior!.ask) || large(t.points, t.prior!.points));
  const quiet = (a: number, b: number) => Math.abs(a - b) < 0.25 * b;
  const stars = office.filter(t => t.rank >= 1 && t.rank <= 3 && t.safe);
  const older = office.filter(t => t.age! >= 37 && t.before13 && t.power <= 0.9 * t.before13);
  const covered = hires.filter(h => h.available === 4);
  const bury = talks('bury').filter(t => t.recent.length === 4 && t.recent.every(x => x.lost && !x.won));
  const back = group('return').flatMap(r => r.returns.map(x => ({ seed: r.seed, ...x })));
  const again = back.filter(x => x.hired);
  function count<T extends { seed: number; week: number; id: string }>(sample: T[], test: (t: T) => boolean) {
    const hits = sample.filter(test);
    const example = hits[0] ?? sample[0];
    return { hits: hits.length, of: sample.length,
      ...(!example ? {} : { [hits.length ? 'example' : 'control']: [example.seed, example.week, example.id] }) };
  }
  return {
    dollar: {
      rejected: count(dollar, t => t.how === 'refused'),
      leftNextWeek: count(refused.filter(t => t.week < t.endWeek), t => t.departure === t.week + 1),
      listedAgain: count(refused, t => t.relisted > 0), hiredAgain: count(refused, t => t.rehired > 0),
      absentForYear: count(refused.filter(t => t.departure > 0 && t.departure + 52 <= t.endWeek),
        t => !t.rehired || t.rehired > t.departure + 52),
    },
    context: {
      headliner: count(asks, t => t.nights > 0 && t.mains * 2 >= t.nights), champion: count(asks, t => t.title),
      friendlyOffice: count(asks, t => !!t.friend), twoYears: count(asks, t => t.tenure >= 104),
      dearerPeer: count(asks, t => !!t.peer && t.peer.guarantee >= 1.25 * t.ask),
    },
    office: {
      strainedHire: count(hires, h => h.net < h.pay && h.cash < 8 * (h.outflow + h.pay)),
      idle: count(covered, h => h.used === 0), seldom: count(covered, h => h.used <= h.nights / 4),
      starWalk: count(stars, t => t.how === 'refused' || t.how === 'let_go'),
      starCut: count(cuts, x => x.rank > 0 && x.rank <= 3 && x.safe),
      fullYear: count(older, t => t.how === 'accepted'),
      fullAndNoCut: count(older, t => t.how === 'accepted' && t.ask >= t.old),
    },
    annual: {
      up: count(years, t => t.ask > 1.5 * t.prior!.ask), down: count(years, t => t.ask < 0.5 * t.prior!.ask),
      points: count(years, t => large(t.points, t.prior!.points)),
      quiet: count(jumps, t => quiet(t.power, t.prior!.power) && quiet(t.loop!, t.prior!.loop!) &&
        Math.abs(t.prestige - t.prior!.prestige) < 800),
    },
    risers: count(group('rise').flatMap(r => r.hires.filter(h => h.early && h.after13 !== undefined)
      .map(h => ({ seed: r.seed, ...h }))), h => h.after13! > h.power),
    beatenFourWeeks: count(bury, t => t.ask < t.recent[0]!.ask),
    rehire: { listed: count(back, x => !!x.listed), rehired: count(back, x => !!x.hired),
      cheaper: count(again, x => x.newDeal!.guarantee < x.ask.guarantee),
      bothCheaper: count(again, x => x.newDeal!.guarantee < x.ask.guarantee && x.newDeal!.points < x.ask.points) },
  };
}

// Workers receive disjoint contiguous seed blocks. The parent joins in input order, never completion order.
if (process.argv[2] === '--paytricks-worker') {
  process.stdout.write(JSON.stringify(sample(process.argv[3]!.split(',').map(Number))));
}

export async function runPayTricks(seeds: number[], out: string, workers: number) {
  if (!seeds.length || !Number.isSafeInteger(workers) || workers < 1) throw new Error('Need seeds and a positive worker count');
  const size = Math.ceil(seeds.length / workers);
  const blocks: number[][] = [];
  for (let i = 0; i < seeds.length; i += size) blocks.push(seeds.slice(i, i + size));
  const runs = blocks.length === 1 ? sample(seeds) : (await Promise.all(blocks.map(async block => {
    const { stdout } = await promisify(execFile)(process.execPath,
      ['--import', 'tsx', fileURLToPath(import.meta.url), '--paytricks-worker', block.join(',')],
      { maxBuffer: 256 * 1024 * 1024 });
    return JSON.parse(stdout) as Run[];
  }))).flat();
  const file = join(ensureDir(out), 'paytricks.json');
  const identity = opening(seeds[0]!).identity;
  writeFileSync(file, JSON.stringify({ identity, seeds, weeks, quantiles: [10, 50, 90], summary: summarize(runs), runs }) + '\n');
  writeFileSync(join(out, 'counts.json'), JSON.stringify({ identity, seeds, counts: audit(runs) }, null, 2) + '\n');
  return runs.length + ' careers written to ' + file;
}

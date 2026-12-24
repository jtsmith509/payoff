/**
 * The page's week report and ringside critic (D113, D114): estimates per show night, names from the world after the
 * week, cancellations, and unrated matches.
 */
import { describe, expect, it } from 'vitest';
import { constantsHash, loadPinnedConstants } from '@payoff/constants';
import { DEFAULT_HOOKS, ENGINE_VERSION, HARBOR_STYLE, RULESET_VERSION, STANDARD_SCENARIO, startChannelSix, startRoadToDecember, stepWeek, takeProposal, withStyle, type InboxItem, type SimEvent, type SimHooks, type TickResult, type WeekAnswers, type World, bookingReasons, greedyBooker, openStreams, syntheticBookerView, tick, generateWorld, pairKey, withSettledMemory } from '@payoff/engine';
import { packRating, readRating, UPSET_SHARE, buzzLine, criticStars, mailPaper, newestFirst, matchLine, nameIn, ownsMail, recoverTv, tvOf, weekReport, type MatchLine, type NightLine, type WeekReport } from '../src/report';
import { boutGroups, loopLead, majorNews } from '../src/courier';
import { proposalLines } from '../src/booker-main';
import type { LetterPaper } from '@payoff/media';
import { dateFull, dateShort, nightDate } from '../src/civil';
import { compactReports, packReports, tvOk, unpackReports } from '../src/year';
import { checkSave, saveText, type Save } from '../src/save';
import { CHANNEL_SIX } from '@payoff/engine';

const C = loadPinnedConstants();
const { world: start } = startRoadToDecember({ seed: 2, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(C) }, C);

function play(world: World, base: SimHooks = DEFAULT_HOOKS, owner?: (p: import('@payoff/engine').OwnerDecisions) => import('@payoff/engine').OwnerDecisions): TickResult {
  let a: WeekAnswers = {};
  for (let guard = 0; guard < 30; guard++) {
    const s = stepWeek(world, C, a, base);
    if (s.kind === 'done') return s.result;
    if (s.kind !== 'decision') throw new Error(s.message);
    const d = s.decision;
    a = d.kind === 'owner' ? { ...a, owner: owner ? owner(d.proposal) : d.proposal } : takeProposal(a, d);
  }
  throw new Error('too many decisions');
}

describe('one cause at a time (I481)', () => {
  it('keeps each recorded rating with its bout and public power changes with their wrestler', () => {
    const r = play(start), paper = weekReport(start, r);
    const causes = paper.forecast!.causes!;
    expect(causes.nights.map(([house, ...rows]) => ({ house, ratings: rows.map(readRating) }))).toEqual(r.causes.map(({ house, ratings }) => ({ house, ratings })));
    // Which matches were behind a hall's reasons goes in beside them (I491).
    expect(causes.by).toEqual(r.causes.map((n) => n.by ?? {}));
    expect(causes.by!.some((n) => Object.keys(n).length)).toBe(true);
    expect(causes.nights.map(row => row.length - 1)).toEqual(paper.nights.map(n => n.matches.length));
    expect(causes.power).toEqual(Object.fromEntries(Object.entries(start.wrestlers).flatMap(([id, w]) => {
      const a = Math.round(w.starPower), b = Math.round(r.world.wrestlers[id]!.starPower);
      return a === b ? [] : [[id, [a, b]]];
    })));
    const row = { heat: 25, time: -25, cut: 500, partner: -500, sides: 37, luck: -86, pace: 137, repeat: -42 };
    expect(readRating(packRating(row))).toEqual(row);
    for (const invalid of [[0], [1010], [25, -25], [-7501], [8000], [30.2]]) expect(readRating(invalid)).toBeNull();
  });

  it('compares the same town at its previous price and keeps both gate and paid', () => {
    const first = play(start, DEFAULT_HOOKS, p => ({ ...p, ticketPrice: 225 as typeof p.ticketPrice }));
    const next = play(first.world, DEFAULT_HOOKS, p => ({ ...p, ticketPrice: 125 as typeof p.ticketPrice }));
    const priced = next.causes.filter(n => n.house.price !== undefined);
    expect(priced.length).toBeGreaterThan(0);
    next.causes.forEach(({ house }, i) => {
      if (house.price === undefined) return;
      const n = next.summary.nights[i]!;
      const prior = first.summary.nights.findLast(x => x.townId === n.townId)!;
      expect(house.price * 20).toBeGreaterThanOrEqual(n.attendance);
      expect(house.gate).toBe(n.gate - (n.attendance - house.price) * prior.price);
    });
  });
});

describe('the ringside critic', () => {
  it('is deterministic, on quarter stars within 0–5, and judges each night of a loop match on its own', () => {
    expect(criticStars(2, '40/Mon/M1', 3.1)).toBe(criticStars(2, '40/Mon/M1', 3.1));
    const nights = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].map((d) => criticStars(2, `40/${d}/C40-L-6`, 3.1));
    expect(new Set(nights).size).toBeGreaterThan(1);
    for (const x of [...nights, criticStars(1, 'x', 0), criticStars(1, 'y', 5)]) { expect(x * 4).toBe(Math.round(x * 4)); expect(x).toBeGreaterThanOrEqual(0); expect(x).toBeLessThanOrEqual(5); }
  });

  it('leaves an unrated match unrated', () => {
    const e = { id: 'E1', week: 40, day: 'Mon', townId: 'T', showId: 'S', phase: 'night', type: 'match_result', participants: ['A', 'B'], payload: { matchId: 'M', position: 'main', winnerId: null, finish: 'no_contest', minutes: 10, starsRaw: null, starsDisplay: null, offenders: ['A'], booked: { blowoff: false } } } as unknown as SimEvent;
    const m = matchLine(start, e, 2);
    expect(m.critic).toBeNull();
    expect(m.official).toBeNull();
    expect(m.broken).toBe(true);
    // the wrestlers' IDs ride along for their portraits (D152)
    expect(m.ids).toEqual(['A', 'B']);
    expect(m.winnerId).toBeUndefined();
  });

  it('keeps the winner\'s ID as the result recorded it (the 0.57.0 review)', () => {
    const e = { id: 'E2', week: 40, day: 'Mon', townId: 'T', showId: 'S', phase: 'night', type: 'match_result', participants: ['A', 'B'], payload: { matchId: 'M', position: 'main', winnerId: 'B', finish: 'clean', minutes: 10, starsRaw: 2, starsDisplay: 2, offenders: [], booked: { blowoff: false } } } as unknown as SimEvent;
    expect(matchLine(start, e, 2).winnerId).toBe('B');
  });

  it('marks a bout the repeat cost applied to, not a fresh one (I410)', () => {
    const e = (repeat?: { streak: number; mult: number }) => ({ id: 'E3', week: 40, day: 'Mon', townId: 'T', showId: 'S', phase: 'night', type: 'match_result', participants: ['A', 'B'], payload: { matchId: 'M', position: 'main', winnerId: 'B', finish: 'clean', minutes: 10, starsRaw: 2, starsDisplay: 2, offenders: [], ...(repeat ? { repeat } : {}) } }) as unknown as SimEvent;
    expect(matchLine(start, e({ streak: 2, mult: 0.9 }), 2).repeat).toBe(true);
    expect(matchLine(start, e({ streak: 0, mult: 1.1 }), 2)).not.toHaveProperty('repeat');
    expect(matchLine(start, e(), 2)).not.toHaveProperty('repeat');
  });

  describe('a night under the rules (I411)', () => {
    const [x, y] = Object.keys(start.wrestlers) as [string, string];
    const stamina = 10 + (25 * ((start.wrestlers[x]!.grades.physicality.value + start.wrestlers[y]!.grades.physicality.value) / 2)) / 100;
    const e = (minutes: number, booked?: number, night?: unknown, extra: Record<string, unknown> = {}) => ({ id: 'E5', week: 40, day: 'Mon', townId: 'T', showId: 'S', phase: 'night', type: 'match_result', participants: [x, y],
      payload: { matchId: 'M', position: 'main', winnerId: x, finish: 'clean', minutes, starsRaw: 3, starsDisplay: 3, offenders: [], booked: { winner: x, finish: 'clean', minutes: booked ?? minutes, blowoff: false }, ...(night ? { night } : {}), ...extra } }) as unknown as SimEvent;

    it('keeps what was booked, the turn and its cause, and never the size', () => {
      const m = matchLine(start, e(24, 18, { stars: 0.83, turn: 1, cause: 'full' }), 2);
      expect([m.minutes, m.booked, m.night]).toEqual([24, 18, { turn: 1, cause: 'full' }]);
      expect(JSON.stringify(m)).not.toContain('0.83');
    });

    it('adds nothing to an ordinary night or an older result', () => {
      expect(matchLine(start, e(18, 18, { stars: 0.1, turn: 0 }), 2)).not.toHaveProperty('night');
      expect(matchLine(start, e(18), 2)).not.toHaveProperty('booked');
      const { booked: _b, ...payload } = (e(18) as unknown as { payload: Record<string, unknown> }).payload; void _b;
      const old = matchLine(start, { ...e(18), payload } as unknown as SimEvent, 2);
      expect(old).not.toHaveProperty('booked');
      expect(old).not.toHaveProperty('night');
    });

    it('calls a pair tired by what was booked, not by how the night ran', () => {
      const long = Math.ceil(stamina) + 4, short = Math.floor(stamina) - 4;
      expect(matchLine(start, e(short, long), 2).tiredAfter).toBeDefined();
      expect(matchLine(start, e(long, short), 2).tiredAfter).toBeUndefined();
    });

    it('does not call a cut main event tired when the rating judged a length inside its stamina', () => {
      const long = Math.ceil(stamina) + 4, left = Math.floor(stamina) - 4;
      expect(matchLine(start, e(left, long, { stars: -0.4, turn: 0, cause: 'cut' }, { judged: left }), 2).tiredAfter).toBeUndefined();
      expect(matchLine(start, e(long - 1, long, undefined, { judged: long - 1 }), 2).tiredAfter).toBeDefined();
    });

    it('leaves the Courier’s words alone', () => {
      const m = { ...matchLine(start, e(24, 18, { stars: 0.83, turn: 1, cause: 'full' }), 2), critic: 3 as const }, { booked: _b, night: _n, ...bare } = m; void _b; void _n;
      const nights = (line: MatchLine): NightLine[] => ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].map((day, i) => ({ day, town: `T${i}`, kind: 'loop', attendance: 900 - i, capacity: 1000, gate: 1, matches: [line] }));
      expect(loopLead(nights(m), 12)).toEqual(loopLead(nights(bare), 12));
      const said = (line: MatchLine) => boutGroups(nights(line)).map(({ decision, critic }) => ({ decision, critic }));
      expect(said(m)).toEqual(said(bare));
    });
  });

  it('names a paced bout as running long only past its paced stamina (final review, D207)', () => {
    const [x, y] = Object.keys(start.wrestlers) as [string, string];
    const phys = (start.wrestlers[x]!.grades.physicality.value + start.wrestlers[y]!.grades.physicality.value) / 2;
    const minutes = Math.ceil(10 + (25 * phys) / 100) + 4; // past one fall's stamina, inside a paced match's (×2)
    const ruled = { ...start, finishes: { version: 1 as const } };
    const e = (extra: Record<string, unknown>) => ({ id: 'E4', week: 40, day: 'Sat', townId: 'T', showId: 'S', phase: 'night', type: 'match_result', participants: [x, y], payload: { matchId: 'M', position: 'main', minutes, starsRaw: 3, starsDisplay: 3, offenders: [], winnerId: x, ...extra } }) as never;
    expect(matchLine(ruled, e({ finish: 'clean' }), 2).tiredAfter).toBeDefined();
    expect(matchLine(ruled, e({ finish: 'clean', stip: 'falls', falls: '2-1' }), 2).tiredAfter).toBeUndefined();
    expect(matchLine(ruled, e({ finish: 'draw', winnerId: null }), 2).tiredAfter).toBeUndefined();
    // Without the rules nothing is paced.
    expect(matchLine(start, e({ finish: 'draw', winnerId: null }), 2).tiredAfter).toBeDefined();
  });

  it('keeps a falls match\'s stipulation, score and first fall, and words it (D207)', () => {
    const [x, y] = Object.keys(start.wrestlers) as [string, string];
    const e = (payload: Record<string, unknown>) => ({ id: 'E3', week: 40, day: 'Sat', townId: 'T', showId: 'S', phase: 'night', type: 'match_result', participants: [x, y], payload: { matchId: 'M', position: 'main', minutes: 31, starsRaw: 3, starsDisplay: 3, offenders: [], ...payload } } as unknown as SimEvent);
    const m = matchLine(start, e({ winnerId: x, finish: 'clean', stip: 'falls', falls: '2-1', booked: { winner: x, finish: 'clean', blowoff: true, stip: 'falls', falls: '2-1' } }), 2);
    expect(m.stip).toBe('falls');
    expect(m.falls).toBe('2-1');
    expect([nameIn(start, x), nameIn(start, y)]).toContain(m.firstFall);
    const sweep = matchLine(start, e({ winnerId: x, finish: 'clean', stip: 'falls', falls: '2-0', booked: { winner: x, finish: 'clean', blowoff: true, stip: 'falls', falls: '2-0' } }), 2);
    expect(sweep.firstFall).toBe(nameIn(start, x));
    // A plain bout carries none of it.
    const plain = matchLine(start, e({ winnerId: x, finish: 'clean', booked: { winner: x, finish: 'clean', blowoff: false } }), 2);
    expect([plain.stip, plain.falls, plain.firstFall]).toEqual([undefined, undefined, undefined]);
  });

  it('marks an upset when the smaller name wins, by Drawing Power before the week (D182)', () => {
    const ids = Object.values(start.wrestlers).filter((x) => x.starPower > 0).sort((x, y) => x.starPower - y.starPower);
    const small = ids[0]!, big = ids.at(-1)!;
    expect(small.starPower).toBeLessThanOrEqual(UPSET_SHARE * big.starPower);
    const bout = (winnerId: string) => ({ id: 'E2', week: 40, day: 'Sat', townId: 'T', showId: 'S', phase: 'night', type: 'match_result', participants: [small.id, big.id], payload: { matchId: 'M', position: 'main', winnerId, finish: 'clean', minutes: 15, starsRaw: 3, starsDisplay: 3, booked: { blowoff: false } } } as unknown as SimEvent);
    expect(matchLine(start, bout(small.id), 2, start).upset).toBe(true);
    expect(matchLine(start, bout(big.id), 2, start).upset).toBeUndefined();
    expect(matchLine(start, bout(small.id), 2).upset).toBeUndefined();
  });

  it('keeps the move that took the deciding fall, and only that one (D196)', () => {
    const bout = (moves: unknown) => ({ id: 'E3', week: 40, day: 'Sat', townId: 'T', showId: 'S', phase: 'night', type: 'match_result', participants: ['A', 'B'], payload: { matchId: 'M', position: 'main', winnerId: 'A', finish: 'clean', minutes: 14, starsRaw: 3, starsDisplay: 3, booked: { blowoff: true }, ...(moves ? { moves } : {}) } } as unknown as SimEvent);
    expect(matchLine(start, bout([{ id: 'B', move: 'sleeper', hit: true, deciding: false }, { id: 'A', move: 'airplane_spin', hit: true, deciding: true }]), 2).fall).toBe('airplane_spin');
    expect(matchLine(start, bout([{ id: 'A', move: 'airplane_spin', hit: false, deciding: false }]), 2).fall).toBeUndefined();
    expect(matchLine(start, bout(null), 2).fall).toBeUndefined();
  });
});

describe('the week\'s report', () => {
  it('names a wrestler signed this week from the world after it', () => {
    const s = stepWeek(start, C, {});
    if (s.kind !== 'decision' || s.decision.kind !== 'owner' || !s.decision.view.pool.length) throw new Error('expected a prospect pool');
    const id = s.decision.view.pool[0]!.id;
    const r = play(start, DEFAULT_HOOKS, (p) => ({ ...p, hire: id, release: null }));
    expect(nameIn(r.world, id)).not.toBe(id);
    expect(weekReport(start, r).nights.length).toBeGreaterThan(0);
  });

  it('owns the mail of its week: during it, the next morning, and what it dated to its own start (Codex R13, R14)', () => {
    const at = (id: string, deliveredWeek: number, deliveredPhase: InboxItem['deliveredPhase'], occurredWeek = deliveredPhase === 'start_of_week' && id === 'sat' ? deliveredWeek - 1 : deliveredWeek) =>
      ({ id, deliveredWeek, deliveredPhase, occurredWeek, deliveredDay: deliveredPhase === 'night' ? 'Tue' : null }) as unknown as InboxItem;
    const had = new Set(['old-morning']);
    // a Tuesday clipping, and a Saturday's on the next morning's desk
    expect(ownsMail(at('tue', 8, 'night'), 8, had)).toBe(true);
    expect(ownsMail(at('sat', 9, 'start_of_week'), 8, had)).toBe(true);
    // on the desk before the week ran: the week before's
    expect(ownsMail(at('old-morning', 8, 'start_of_week'), 8, had)).toBe(false);
    // a booker's finding the week itself dated to its start: this week's
    expect(ownsMail(at('finding', 8, 'start_of_week'), 8, had)).toBe(true);
    // without the before-set (an older report), when it happened decides (Codex R15): the week's own memo is its own,
    // a Saturday's paper on the next morning's desk is the week before's
    expect(ownsMail(at('finding', 8, 'start_of_week'), 8)).toBe(true);
    expect(ownsMail(at('finding', 8, 'start_of_week'), 7)).toBe(false);
    expect(ownsMail(at('sat', 9, 'start_of_week'), 8)).toBe(true);
    expect(ownsMail(at('sat', 9, 'start_of_week'), 9)).toBe(false);
    expect(ownsMail(at('tue', 8, 'night'), 8)).toBe(true);
    expect(ownsMail(at('tue', 8, 'night'), 7)).toBe(false);
    // an item saved without when it happened keeps the older rule
    const bare = { ...at('finding', 8, 'start_of_week'), occurredWeek: undefined } as unknown as InboxItem;
    expect(ownsMail(bare, 8)).toBe(false);
    expect(ownsMail(bare, 7)).toBe(true);
    expect(ownsMail(at('later', 9, 'night'), 8, had)).toBe(false);
  });

  it('keeps each night as the books settled it: its rent and its profit or loss (the 0.53.0 review)', () => {
    const r = play(start), rep = weekReport(start, r);
    const settled = r.events.filter((e) => e.type === 'night_settled');
    expect(rep.nights.length).toBe(settled.length);
    for (const n of rep.nights) {
      const e = settled.find((x) => x.day === n.day)!, m = n.money!;
      expect(m.net).toBe(e.payload.net);
      expect(m.rent).toBe(e.payload.rent);
      expect(n.gate + m.concessions - m.payoffs - m.rent - m.travel - m.production - m.fee).toBe(m.net);
      expect(m.fee).toBe(Number(e.payload.attractionFee ?? 0));
      expect(r.world.history.at(-1)!.shows.find((s) => s.townId === n.townId)!.rent).toBe(m.rent);
    }
  });

  it('lists shows cancelled for want of wrestlers', () => {
    const everyoneHurt: SimHooks = { ...DEFAULT_HOOKS, rollInjuries: (ctx) => (ctx.night.day === 'Mon' ? ctx.match.wrestlers.map((wrestlerId) => ({ wrestlerId, drop: 16 })) : []), chooseSubstitute: () => null };
    const rep = weekReport(start, play(start, everyoneHurt));
    expect(rep.cancelled.length).toBeGreaterThan(0);
  });
});

describe('what a town thought of its night (I418)', () => {
  const played = play(start);
  const said = (townId: string, love: number, hate: number) => ({ show: 'loop' as const, score: { style: 0, side: 0, names: 0, story: 0, talk: 0 }, love, hate, points: 0, townId });
  const tastes: Record<string, ReturnType<typeof said>> = { 'T-A': said('T-A', 0.7499, 0.7), 'T-B': said('T-B', 0.876, 0.1), 'T-C': said('T-C', 0.2, 1) };
  const r: TickResult = { ...played, summary: { ...played.summary, towns: played.summary.towns.map((t) => ({ ...t, ...(tastes[t.townId] ? { taste: tastes[t.townId] } : {}) })) } };
  const night = (rep: ReturnType<typeof weekReport>, id: string) => rep.nights.find((n) => n.townId === id)!;

  it('keeps it only for a night with something to say, on a rebuilt week too', () => {
    for (const mode of ['live', 'rebuild'] as const) {
      const rep = weekReport(start, r, mode);
      expect([night(rep, 'T-A').taste, night(rep, 'T-B').taste, night(rep, 'T-C').taste]).toEqual([undefined, { love: 0.87, hate: 0.1 }, { love: 0.2, hate: 1 }]);
    }
    expect(weekReport(start, played).nights.some((n) => 'taste' in n)).toBe(false);
  });

  it('puts a town\'s turn on its night', () => {
    const rep = weekReport(start, r, 'live', undefined, { 'T-B': 'hot', 'T-Z': 'cold' });
    expect(rep.nights.flatMap((n) => (n.turn ? [[n.townId, n.turn]] : []))).toEqual([['T-B', 'hot']]);
  });
});

describe('the town after the show (Ringside B08)', () => {
  const played = play(start);
  const easy = { difficulty: 'easy' as const, priorNights: () => 0, constants: C };
  // The same bill in two towns. Only Tuesday's actual decisions cost buzz.
  const loop: TickResult = {
    ...played,
    summary: { ...played.summary, towns: [...played.summary.towns].reverse().map(t => ({
      ...t, buzzBefore: 0.2, buzzAfter: t.townId === 'T-B' ? 0.21 : 0.19,
    })) },
    events: played.events.map(e => e.type !== 'match_result' ? e : { ...e, payload: {
      ...e.payload, finish: e.day === 'Tue' ? 'dq' : 'clean', booked: { finish: e.day === 'Tue' ? 'clean' : 'dq' },
    } }),
  };
  const paper = (r: TickResult) => weekReport(start, r, 'live', easy);
  const millbrook = (r: TickResult) => paper(r).nights.find(n => n.townId === 'T-B')!;

  it('separates the cost of the decisions from the whole week, by town even on a shared loop', () => {
    const [mon, tue] = paper(loop).nights;
    expect(mon).toMatchObject({ town: 'Port Quinlan', buzz: { trend: 'down', finishes: false } });
    expect(tue).toMatchObject({ town: 'Millbrook', buzz: { trend: 'up', finishes: true } });
    expect(weekReport(start, loop, 'rebuild', easy).nights.every(n => !n.buzz)).toBe(true);
  });

  it.each(['draw', 'no_contest', 'dirty'])('uses the actual %s even if the rest of the card was clean', finish => {
    const events = loop.events.map(e => e.type !== 'match_result' ? e : { ...e, payload: {
      ...e.payload, finish: e.payload.index === 0 ? finish : 'clean',
    } });
    expect(millbrook({ ...loop, events }).buzz).toEqual({ trend: 'up', finishes: true });
  });

  it('leaves out an unsupported reason or a cost that the limit could hide', () => {
    const events = loop.events.filter(e => !(e.type === 'match_result' && e.day === 'Tue' && e.payload.index === 0));
    expect(millbrook({ ...loop, events }).buzz).toEqual({ trend: 'up', finishes: false });
    for (const buzzAfter of [-1, 1, 0.2]) {
      const towns = loop.summary.towns.map(t => ({ ...t, buzzAfter }));
      const n = millbrook({ ...loop, summary: { ...loop.summary, towns } });
      expect(n.buzz).toEqual({ trend: buzzAfter === 0.2 ? 'steady' : buzzAfter === 1 ? 'up' : 'down', finishes: buzzAfter === 0.2 });
    }
  });

  it('names a cost only when the town actually pays one under the rules in force', () => {
    const graded = { ...withStyle(start, HARBOR_STYLE), towns: start.towns.map(t => ({ ...t, smart: 0 })) };
    const read = (w: World) => weekReport(w, loop, 'live', easy).nights.find(n => n.townId === 'T-B')!.buzz;
    expect(read(graded)).toEqual({ trend: 'up', finishes: false });
    expect(read({ ...graded, style: undefined })).toEqual({ trend: 'up', finishes: true });
  });

  it('cannot assign a different town’s figures to a night without a unique record', () => {
    const town = loop.summary.towns.find(t => t.townId === 'T-B')!;
    for (const towns of [loop.summary.towns.filter(t => t !== town), [...loop.summary.towns, town]]) {
      const report = paper({ ...loop, summary: { ...loop.summary, towns } });
      expect(report.nights.find(n => n.townId === 'T-B')!.buzz).toBeUndefined();
      expect(report.nights.find(n => n.townId === 'T-A')!.buzz?.trend).toBe('down');
    }
    const nights = [...loop.summary.nights, loop.summary.nights.find(n => n.townId === 'T-B')!];
    expect(millbrook({ ...loop, summary: { ...loop.summary, nights } }).buzz).toBeUndefined();
  });

  it('reads a town on the fourth completed night on Normal and leaves Hard to the booker', () => {
    const priorNights = (id: string) => id === 'T-B' ? 3 : 2;
    const normal = weekReport(start, loop, 'live', { ...easy, difficulty: 'standard', priorNights });
    expect(normal.nights.filter(n => n.buzz).map(n => n.town)).toEqual(['Millbrook']);
    const hard = weekReport(start, loop, 'live', { ...easy, difficulty: 'hard', priorNights: () => 40 });
    expect(hard.nights.some(n => n.buzz)).toBe(false);
  });

  it('reports only the local outcome, distinguishing a finish cost from a loss on the week', () => {
    const n = millbrook(loop);
    expect(buzzLine(n, 'easy')).toBe('The finishes cost Millbrook some buzz, but interest still rose for the week.');
    expect(buzzLine(n, 'hard')).toBeNull();
    expect(buzzLine({ ...n, buzz: undefined }, 'easy')).toBeNull();
    expect(buzzLine({ ...n, buzz: { trend: 'down', finishes: true } }, 'standard')).toBe('The finishes hurt, and Millbrook lost ground this week.');
    expect(buzzLine({ ...n, buzz: { trend: 'steady', finishes: true } }, 'easy')).toBe('The finishes hurt, but interest in Millbrook held steady this week.');
    for (const [trend, word] of [['steady', 'held steady'], ['up', 'rose'], ['down', 'fell']] as const) {
      expect(buzzLine({ ...n, buzz: { trend, finishes: false } }, 'easy')).toBe(`Interest in Millbrook ${word} this week.`);
    }
  });
});

describe('Channel 6 in the week report (D172)', () => {
  it('files the station\'s offer, review and renewal as letters, and a rundown for each episode', () => {
    let { world } = startChannelSix({ seed: 3, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(C) }, C);
    const letters: Record<string, number> = {}, bodies: Record<string, string> = {}, papers: Record<string, LetterPaper> = {};
    const aired: number[] = [];
    for (let k = 0; k < 26; k++) {
      const r = play(world);
      const rep = weekReport(world, r);
      for (const it of rep.items) if (it.channel === 'tv_letter') { letters[it.id!] = rep.week; bodies[it.id!] = it.body ?? ''; papers[it.id!] = it.paper as LetterPaper; }
      if (rep.tv?.episode) {
        aired.push(rep.week);
        expect(weekReport(world, r, 'rebuild').tv!.episode!.commentator).toBeUndefined();
        expect(rep.tv.episode.commentator).toBe(nameIn(world, world.promotion!.staff.announcer.id));
        expect(rep.tv.episode.audience).toBeGreaterThan(0);
        expect(rep.tv.episode.pickedBy).toBe('booker');
        expect(rep.tv.episode.town).not.toMatch(/^town/);
      }
      if (rep.week === 26) expect(rep.tv?.review).toMatchObject({ kind: 'renewal', bar: 20.5 });
      world = r.world;
    }
    expect(letters).toEqual({ 'tv-offer': 12, 'tv-review': 20, 'tv-renewal': 26 });
    // The letters speak the renewal count (D184): the review averages the auditions and names the judged weeks; the
    // renewal averages weeks 21–26 alone.
    const eps = world.tv!.episodes, avg = (xs: typeof eps) => (xs.reduce((a, e) => a + e.audience, 0) / xs.length).toFixed(2);
    const auditions = eps.filter((e) => e.week < 21), judged = eps.filter((e) => e.week >= 21 && e.week <= 26);
    const wk = (w: number) => `the week of ${dateShort(nightDate(w, 'Mon'))}`;
    expect(bodies['tv-review']).toMatch(new RegExp(`^With seven programs on the air, your trial programs have averaged an audience of ${avg(auditions)}, .+ They do not count toward our decision: we judge the six programs from ${wk(21)} through ${wk(26)}, and renew if they average 20\\.50 or better\\.`));
    expect(bodies['tv-renewal']).toMatch(new RegExp(`^The six programs we judged, ${wk(21)} through ${wk(26)}, averaged ${avg(judged)} against the 20\\.50`));
    // Each is a letter from the station on its letterhead, signed, dated, in the words of 1952 (Parking lot 73).
    for (const [k, p] of Object.entries(papers)) {
      expect(p.kind, k).toBe('letter');
      expect(p.letterhead.name, k).toBe('Channel 6');
      expect(p.signature, k).toBe(p.signer);
      expect(p.signer.length, k).toBeGreaterThan(0);
      expect(p.title, k).toBe('Station Manager');
      expect(p.initials, k).toMatch(/^[A-Z]{2,3}:[a-z]{2,3}$/);
      expect(p.date, k).toBe(dateFull(nightDate(letters[k]!, 'Mon')));
      expect(p.salutation, k).toBe('Dear Sir:');
      expect(JSON.stringify(p), k).not.toMatch(/\btap(e|ed|es|ing)\b|pilot fee|audition|loop card|episode|year \d+, week \d+/i);
    }
    expect(new Set(Object.values(papers).map((p) => p.signer)).size).toBe(1);
    expect(aired).toEqual(Array.from({ length: 13 }, (_, k) => 14 + k));
  });
});

describe('what a broadcast was for, in the week report (I439)', () => {
  const { world: six } = startChannelSix({ seed: 5, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(C) }, C);
  const weeks: { before: World; after: World; rep: WeekReport }[] = [];
  let w: World = Object.freeze({ ...six, tvRules: 'offers-v1' as const });
  while (w.week < 26) { const r = play(w); weeks.push({ before: w, after: r.world, rep: weekReport(w, r) }); w = r.world; }
  const aired = weeks.filter((x) => x.rep.tv?.episode);

  it('keeps the offer with each episode, without the towns’ own record of it', () => {
    expect(aired).toHaveLength(13);
    for (const { after, rep } of aired) {
      const { voices: _v, ...row } = after.tv!.episodes.at(-1)!.offer!;
      expect(rep.tv!.offer).toEqual(row);
      expect(rep.tv!.episode!.audience).toBe(after.tv!.episodes.at(-1)!.audience);
      expect(tvOk(JSON.parse(JSON.stringify(rep.tv)))).toBe(true);
    }
    expect(weeks.find((x) => !x.rep.tv?.episode)!.rep.tv?.offer).toBeUndefined();
  });

  it('tells an earlier broadcast’s Saturday the week it comes', () => {
    const late = weeks.filter((x) => x.rep.tv?.late);
    expect(late.length).toBeGreaterThan(0);
    for (const { before, after, rep } of late) for (const o of rep.tv!.late!) {
      expect(o.tickets?.count !== undefined || o.lost).toBeTruthy();
      const now = after.tv!.episodes.find((e) => e.week < rep.week && e.offer!.names === o.names)!, was = before.tv!.episodes.find((e) => e.week === now.week)!;
      expect(was.offer!.tickets).not.toEqual(o.lost ? {} : o.tickets);
    }
  });

  it('refuses a record that isn’t whole', () => {
    const tv = aired[0]!.rep.tv!;
    expect(tvOk({ ...tv, offer: { ...tv.offer, reason: 'money' } })).toBe(false);
    expect(tvOk({ ...tv, offer: { ...tv.offer, hoped: [1] } })).toBe(false);
    expect(tvOk({ ...tv, offer: { ...tv.offer, names: 'C01' } })).toBe(false);
    expect(tvOk({ ...tv, late: [{}] })).toBe(false);
  });
});

describe('the station\'s offer on paper (Parking lot 73)', () => {
  it('the sandbox offer: terms in 1952 words, live from the week\'s first night, an answer asked for', () => {
    const { world } = startChannelSix({ seed: 3, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(C) }, C);
    const reach = Object.fromEntries(world.towns.slice(0, 3).map((t, k) => [t.id, 0.5 - k * 0.1]));
    const ev = { type: 'tv_offer', week: 12, payload: { station: 'Channel 6', reach, offered: 12, from: 14, review: 20, decide: 26, until: 26, production: 60_000, pilotFee: 30_000, fee: 90_000 } } as unknown as SimEvent;
    const t = tvOf(world, [ev])!;
    expect(t.week.episode).toBeUndefined();
    const p = t.letters[0]!.paper as LetterPaper;
    expect(p.kind).toBe('letter');
    const text = p.paragraphs.join(' ');
    expect(text).toContain('$600 a week');
    expect(text).toContain('$300 a week');
    expect(text).toContain(`the week of ${dateShort(nightDate(14, 'Mon'))}`);
    expect(text).toContain(world.towns[0]!.name);
    expect(text).toMatch(/live/);
    expect(text).toMatch(/answer this week/);
    expect(JSON.stringify(p)).not.toMatch(/\btap(e|ed|es|ing)\b|pilot fee|audition|loop card|episode/i);
    expect(t.letters[0]).toMatchObject({ id: 'tv-offer', channel: 'tv_letter', headline: p.subject });
  });
  it('an old report\'s item is drawn on its channel\'s paper, dated by its week', () => {
    const old = { channel: 'office_memo', masthead: 'Office memo · from Stan · Monday morning, year 1, week 3 (Jan)', headline: 'Re: X', body: 'B' };
    expect(mailPaper(old, 3)).toMatchObject({ kind: 'memo', date: dateFull(nightDate(3, 'Mon')), paragraphs: ['B'], fromName: 'Stan' });
    const kept = { ...old, paper: { kind: 'memo' as const, date: 'D', subject: 'S', from: 'F', office: 'O', to: 'T', fromName: 'F', re: 'S', paragraphs: ['P'], initial: 'F' } };
    expect(mailPaper(kept, 3)).toBe(kept.paper);
  });
});

describe('Channel 6 in a saved run (Codex, channel-6 review)', () => {
  // Seed 2 to week 25: eleven episodes aired (weeks 14-24), the three oldest of them archived by a long save.
  const start = startChannelSix({ seed: 2, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(C) }, C);
  const scenario = start.scenario;
  let world = start.world;
  const reports: WeekReport[] = [];
  while (world.week < 24) { const r = play(world); reports.push(weekReport(world, r)); world = r.world; }
  const money = (rs: readonly WeekReport[]) => rs.filter((r) => r.tv?.episode).reduce((a, r) => ({ n: a.n + 1, net: a.net + r.tv!.episode!.rights - r.tv!.episode!.production }), { n: 0, net: 0 });
  const id = { engine: ENGINE_VERSION, compatible: [] as string[], constantsHash: constantsHash(C), rulesetVersion: RULESET_VERSION, scenarioIds: [CHANNEL_SIX.id as string] };
  const saveOf = (rs: WeekReport[]): Save => ({ v: 2, engine: ENGINE_VERSION, world, scenario, answers: {}, answersWeek: world.week + 1, reports: rs, verdict: null, draft: null });

  it('keeps the comparisons only with full reports, including rounded changes in Drawing Power', () => {
    const rs = compactReports(structuredClone(reports));
    const saved = rs.at(-1)!.forecast?.causes;
    expect(saved?.power).toBeDefined();
    saved!.rest = [['heat', 'time'], ['price']];
    expect(rs[0]?.forecast).toBeUndefined();
    expect(Object.values(saved!.power).every(([a, b]) => Number.isInteger(a) && Number.isInteger(b) && a !== b)).toBe(true);
    const loaded = checkSave(JSON.parse(saveText(saveOf(rs))), id);
    if (typeof loaded === 'string') throw new Error(loaded);
    expect(loaded.reports.at(-1)?.forecast?.causes).toEqual(saved);
    // A report from before the paper named a match has no list, and still loads.
    const { by: _by, ...older } = saved!; void _by;
    Object.assign(rs.at(-1)!.forecast!, { causes: older });
    expect(typeof checkSave(JSON.parse(saveText(saveOf(rs))), id)).toBe('object');
    const at = saved!.by!.findIndex((n) => Object.keys(n).length), cause = Object.keys(saved!.by![at]!)[0]!;
    const named = (list: unknown) => ({ ...saved, by: saved!.by!.map((n, i) => (i === at ? { ...n, [cause]: list } : n)) });
    const withHouse = (house: unknown) => ({ ...saved, nights: saved!.nights.map(([, ...r]) => [house, ...r]) });
    for (const broken of [null, {}, withHouse({ price: 25 }), withHouse({ gate: 123 }), withHouse({ unknown: 300 }),
      withHouse({ price: 1, gate: 'free' }), withHouse({ heat: 0 }), { ...saved, power: { C0004: [22, 22] } }, { ...saved, power: { C0004: [2.3, 8] } },
      { ...saved, nights: [] }, { ...saved, rest: [['gate'], []] }, { ...saved, rest: [['time', 'time'], []] },
      { ...saved, rest: [['time'], ['time']] }, { ...saved, rest: ['price'] }, { ...saved, rest: [[], [], []] },
      { ...saved, nights: saved!.nights.map(([h, ...r]) => [h, ...r.map(() => [7013])]) },
      // The matches behind a hall's reasons (I491): one entry a night, only for a reason the night has, and only real matches.
      { ...saved, by: [] }, { ...saved, by: {} }, { ...saved, by: saved!.nights.map(() => ({ closer: [0] })) }, named([99]), named([]), named([0, 0]), named([-1]), named(['0']), named(0)]) {
      Object.assign(rs.at(-1)!.forecast!, { causes: broken });
      expect(checkSave(JSON.parse(saveText(saveOf(rs))), id)).toMatch(/causes/);
    }
  });

  it('keeps all the repeat towns with the printed week and rejects a damaged list', () => {
    const rs = compactReports(structuredClone(reports));
    const m = rs[0]!.nights[0]!.matches[0]!;
    m.weekly = { note: 'Millbrook has seen Malloy escape twice.', otherTowns: ['Fairview has seen Malloy escape twice.'] };
    const loaded = checkSave(JSON.parse(saveText(saveOf(rs))), id);
    if (typeof loaded === 'string') throw new Error(loaded);
    expect(loaded.reports[0]!.nights[0]!.matches[0]!.weekly).toEqual(m.weekly);
    Object.assign(m.weekly, { otherTowns: [false] });
    expect(checkSave(JSON.parse(saveText(saveOf(rs))), id)).toMatch(/weekly/);
  });

  it('keeps a weekly read in packed results and rejects a damaged estimate', () => {
    const rs = compactReports(structuredClone(reports));
    const m = rs[0]!.nights[0]!.matches[0]!;
    m.weekly = { heat: [1.1, 1.25], note: 'This feud is wearing thin.' };
    const loaded = checkSave(JSON.parse(saveText(saveOf(rs))), id);
    if (typeof loaded === 'string') throw new Error(loaded);
    expect(loaded.reports[0]!.nights[0]!.matches[0]!.weekly).toEqual(m.weekly);
    Object.assign(m.weekly, { heat: [null, 1.25] });
    expect(checkSave(JSON.parse(saveText(saveOf(rs))), id)).toMatch(/weekly/);
  });

  it('keeps the local result through a packed season, allows absent facts and rejects a damaged observation', () => {
    const rs = compactReports(structuredClone(reports));
    const n = rs[0]!.nights[0]!;
    n.buzz = { trend: 'steady', finishes: false };
    const loaded = checkSave(JSON.parse(saveText(saveOf(rs))), id);
    if (typeof loaded === 'string') throw new Error(loaded);
    expect(loaded.reports[0]!.nights[0]!.buzz).toEqual(n.buzz);
    expect(loaded.reports[0]!.nights[1]!.buzz).toBeUndefined();
    for (const bad of [{ trend: 'sellout', finishes: true }, { trend: 'down', finishes: 'false' }]) {
      Object.assign(n, { buzz: bad });
      expect(checkSave(JSON.parse(saveText(saveOf(rs))), id)).toMatch(/buzz/);
    }
  });

  it('keeps every aired episode, its money and the station\'s review through packing and a reload', () => {
    const all = money(reports);
    expect(all.n).toBe(11);
    expect(all.net).toBe(world.tv!.episodes.length * (world.tv!.pilotFee - world.tv!.production));
    const packed = compactReports(reports);
    expect(packed.filter((r) => r.archived && r.tv?.episode).length).toBeGreaterThanOrEqual(3);
    const back = unpackReports(packReports(packed) as unknown[]) as WeekReport[];
    expect(money(back)).toEqual(all);
    expect(back.map((r) => r.tv)).toEqual(packed.map((r) => r.tv));
    expect(back.find((r) => r.week === 20)?.tv?.review).toMatchObject({ kind: 'review', bar: 20.5 });
    for (const r of back) if (r.tv) expect(tvOk(r.tv)).toBe(true);
    const loaded = checkSave(JSON.parse(saveText(saveOf(packed))), id);
    if (typeof loaded === 'string') throw new Error(loaded);
    expect(money(loaded.reports)).toEqual(all);
    expect(loaded.reports.some((r) => r.tv?.episode?.recovered)).toBe(false);
  });

  it('rebuilds the episodes an older save dropped from the station\'s own record, the money exactly, marked recovered', () => {
    const all = money(reports);
    // As an older version saved it: archived weeks without their television.
    const old = compactReports(reports).map((r) => { if (!r.archived) return r; const { tv: _tv, ...rest } = r; return rest as WeekReport; });
    expect(money(old).n).toBeLessThan(11);
    const loaded = checkSave(JSON.parse(saveText(saveOf(old))), id);
    if (typeof loaded === 'string') throw new Error(loaded);
    expect(money(loaded.reports)).toEqual(all);
    const recovered = loaded.reports.filter((r) => r.tv?.episode?.recovered);
    expect(recovered.length).toBe(11 - money(old).n);
    for (const r of recovered) {
      const was = reports.find((x) => x.week === r.week)!.tv!.episode!;
      expect(r.tv!.episode).toEqual({ ...was, commentator: undefined, recovered: true });
      expect(r.tv!.episode!.commentator).toBeUndefined();
    }
    // The review in week 20 comes back too; a week that kept its own is left alone.
    expect(loaded.reports.find((r) => r.week === 20)?.tv?.review).toEqual(reports.find((r) => r.week === 20)?.tv?.review);
    const again = [...loaded.reports];
    expect(recoverTv(again, world)).toBe(0);
  });

  it('keeps each night\'s money through packing and a reload, and turns away a damaged one (the 0.53.0 review)', () => {
    const packed = compactReports(reports);
    const back = unpackReports(packReports(packed) as unknown[]) as WeekReport[];
    expect(back.flatMap((r) => r.nights.map((n) => n.money))).toEqual(reports.flatMap((r) => r.nights.map((n) => n.money)));
    expect(back.every((r) => r.nights.every((n) => typeof n.money?.net === 'number'))).toBe(true);
    const damaged = structuredClone(reports);
    (damaged.at(-1)!.nights[0]!.money as unknown as Record<string, unknown>).net = 'lots';
    expect(checkSave(JSON.parse(saveText(saveOf(damaged))), id)).toMatch(/money/);
  });

  it('turns away a damaged broadcast', () => {
    expect(tvOk({ station: 'Channel 6', episode: { day: 'Mon', town: 'Port Quinlan', pickedBy: 'owner', audience: 'x', production: 1, rights: 1, bout: null, interview: null } })).toBe(false);
    expect(tvOk({ station: 'Channel 6', review: { kind: 'renewal', score: 20.48, bar: 20.5, ok: false, episodes: 13, early: 18, late: 20.48 } })).toBe(true);
  });
});


describe('the pile, newest first (the final review)', () => {
  const at = (key: string, date: string) => ({ key, paper: { date } });
  it('orders the mail by its paper\'s date, newest first, whatever order the weeks hand it over in', () => {
    // a week's items arrive oldest first, the bids letters ahead of everything, and an older week after
    const mail = [at('bid', 'September 29, 1952'), at('letter', 'October 6, 1952'), at('memo', 'October 8, 1952'), at('clip', 'October 9, 1952'), at('premise', 'October 12, 1952'), at('old', 'September 30, 1952')];
    expect(newestFirst(mail).map((m) => m.key)).toEqual(['premise', 'clip', 'memo', 'letter', 'old', 'bid']);
  });
  it('puts the later of two papers on the same day first, and keeps a paper with no date beside the one before it', () => {
    const mail = [at('a', 'October 6, 1952'), at('b', 'October 6, 1952'), at('c', 'no date'), at('d', 'October 1, 1952')];
    expect(newestFirst(mail).map((m) => m.key)).toEqual(['c', 'b', 'a', 'd']);
  });
});

describe('loser leaves town on the page (D207)', () => {
  const ev = (type: string, participants: string[], payload: Record<string, unknown>, week = 40) => ({ id: 'E', week, day: 'Sat', townId: 'T', showId: 'S', phase: 'night', type, participants, payload } as unknown as SimEvent);
  it('gives no return beyond the last paper, but keeps a return on the last Saturday', async () => {
    const { townLines } = await import('../src/report');
    const [x, y] = Object.keys(start.wrestlers) as [string, string];
    const left = ev('left_town', [x, y], { wrestlerId: x, winnerId: y, returnWeek: 51 }, 38);
    const lead = `${nameIn(start, x)} leaves town after the loss to ${nameIn(start, y)}`;
    expect(townLines(start, [left], 38)).toEqual([lead + ', out for the rest of the season.']);
    expect(townLines(start, [left], 51)).toEqual([lead + ', back week 51.']);
  });
  it('words a status the way the paper does: a week the story reaches, or the rest of the season', async () => {
    const { awayWords } = await import('../src/report');
    expect(awayWords(54, 52)).toBe('away for the rest of the season');
    expect(awayWords(52, 52)).toBe('away, back week 52');
    // A career that goes on into the next year names the week it comes round to.
    expect(awayWords(54, Infinity)).toBe('away, back week 2');
  });
  it('says who left, when they are back, and who came back', async () => {
    const { townLines, backWeek } = await import('../src/report');
    const [x, y] = Object.keys(start.wrestlers) as [string, string];
    const left = ev('left_town', [x, y], { matchId: 'M', wrestlerId: x, winnerId: y, weeks: 12, returnWeek: 53 });
    const back = ev('returned', [y], {});
    expect(townLines(start, [left, back])).toEqual([
      `${nameIn(start, x)} leaves town after the loss to ${nameIn(start, y)}, back week 1.`,
      `${nameIn(start, y)} is back in town.`,
    ]);
    expect(townLines(start, [])).toEqual([]);
    // The return week from the weeks left: twelve to go after week 40 is week 53.
    expect(backWeek({ status: 'away', awayWeeksLeft: 12 }, 40)).toBe(53);
    expect(backWeek({ status: 'away', awayWeeksLeft: 0 }, 52)).toBe(53);
    expect(backWeek({ status: 'active' }, 40)).toBeNull();
  });
});

describe('the promo ends in the week report (D218)', () => {
  it('names the towns a closer lifts, and the night a closer lifted', async () => {
    const { promoNightLine, townIn } = await import('../src/report');
    const r = play(start);
    const n0 = weekReport(start, r).nights.find((n) => n.matches.length >= 2)!;
    const show = r.events.find((e) => e.type === 'show' && e.day === n0.day)!;
    const cardId = String(show.payload.cardId), main = n0.matches.at(-1)!, opener = n0.matches[0]!, [x] = main.ids!, [y] = opener.ids!;
    const town = String(show.payload.townId);
    const ev = (type: string, day: string | null, participants: string[], payload: Record<string, unknown>) => ({ id: 'E', week: r.world.week, day, townId: town, showId: 'S', phase: 'night', type, participants, payload } as unknown as SimEvent);
    const base = { cardId, targetId: null, focus: 'self', tone: 'heat', placed: true, ran: true, nights: 1, starPower: 1, targetStarPower: 0, feud: 'none', face: 0, heel: 0.3 };
    const events = r.events.map((e) => (e === show ? { ...e, payload: { ...e.payload, closerLift: 0.02 } } : e));
    const r2 = { ...r, events: [...events,
      ev('segment', n0.day, [x], { segmentId: 'P1', wrestlerId: x, targetId: null, ran: true, focus: 'self', tone: 'heat', at: 'after', anchorId: main.id, placed: true }),
      ev('segment', n0.day, [y], { segmentId: 'P2', wrestlerId: y, targetId: null, ran: true, focus: 'self', tone: 'heat', at: 'before', anchorId: opener.id, placed: true }),
      ev('promo_effect', null, [x], { ...base, segmentId: 'P1', wrestlerId: x, at: 'after', anchorId: main.id, closed: { lift: 0.02, towns: [town] } }),
      ev('promo_effect', null, [y], { ...base, segmentId: 'P2', wrestlerId: y, at: 'before', anchorId: opener.id, opened: 0.03 }),
    ] };
    const n = weekReport(start, r2).nights.find((m) => m.day === n0.day)!;
    expect(n.closerLift).toBe(0.02);
    const p1 = n.promos!.find((p) => p.segmentId === 'P1')!, p2 = n.promos!.find((p) => p.segmentId === 'P2')!;
    expect(p1.closedTowns).toEqual([townIn(r.world, town)]);
    expect(promoNightLine(p1, 'standard')).toBe(`${nameIn(r.world, x)}'s promo: Drawing Power +1; closed the show, next crowd +2% in ${townIn(r.world, town)}`);
    expect(promoNightLine(p2, 'standard')).toBe(`${nameIn(r.world, y)}'s promo: Drawing Power +1; opened the show, first bout +0.03★`);
    // A week without the ends has neither.
    const plain = weekReport(start, r).nights.find((m) => m.day === n0.day)!;
    expect(plain.closerLift).toBeUndefined();
  });
});

describe('promos in the week report (D211)', () => {
  it('puts a promo at its place among the bouts, says what it did, and says when one did not go on', async () => {
    const { nightRows, promoNightLine, biggestPromo } = await import('../src/report');
    const r = play(start);
    const n0 = weekReport(start, r).nights.find((n) => n.matches.length >= 2)!;
    const cardId = String(r.events.find((e) => e.type === 'show' && e.day === n0.day)!.payload.cardId);
    const main = n0.matches.at(-1)!, opener = n0.matches[0]!;
    const [x, y] = main.ids!;
    const z = Object.keys(start.wrestlers).find((id) => !n0.matches.some((m) => m.ids?.includes(id)))!;
    const ev = (type: string, day: string | null, participants: string[], payload: Record<string, unknown>) => ({ id: 'E', week: r.world.week, day, townId: 'T', showId: 'S', phase: 'night', type, participants, payload } as unknown as SimEvent);
    const eff = (seg: string, who: string, target: string | null, at: 'before' | 'after', anchorId: string, ran: boolean, sp: number) => ev('promo_effect', null, [who], {
      segmentId: seg, cardId, wrestlerId: who, targetId: target, focus: 'match', tone: 'heat', at, anchorId, placed: ran, ran, nights: ran ? 1 : 0, starPower: sp, targetStarPower: 0, feud: ran ? 'built' : 'none', face: 0, heel: 0.3 });
    const seg = (id: string, who: string, target: string | null, at: 'before' | 'after', anchorId: string, ran: boolean) => ev('segment', n0.day, [who], { segmentId: id, wrestlerId: who, targetId: target, ran, focus: 'match', tone: 'heat', at, anchorId, placed: ran });
    const r2 = { ...r, events: [...r.events, seg('P1', x, y, 'before', main.id!, true), seg('P2', z, null, 'after', opener.id!, false), eff('P1', x, y, 'before', main.id!, true, 1.2), eff('P2', z, null, 'after', opener.id!, false, 0)] };
    const n = weekReport(start, r2).nights.find((m) => m.day === n0.day)!;
    const rows = nightRows(n);
    const k1 = rows.findIndex((row) => row.kind === 'promo' && row.p.segmentId === 'P1');
    const k2 = rows.findIndex((row) => row.kind === 'promo' && row.p.segmentId === 'P2');
    // Before the main event; after the opener.
    expect(rows[k1 + 1]).toEqual({ kind: 'bout', m: n.matches.at(-1) });
    expect(rows[k2 - 1]).toEqual({ kind: 'bout', m: n.matches[0] });
    expect(rows.filter((row) => row.kind === 'bout').length).toBe(n.matches.length);
    const p1 = (rows[k1] as { p: Parameters<typeof promoNightLine>[0] }).p, p2 = (rows[k2] as { p: Parameters<typeof promoNightLine>[0] }).p;
    expect(promoNightLine(p1, 'standard')).toBe(`${nameIn(r.world, x)}'s promo: Drawing Power +1; the feud built`);
    expect(promoNightLine(p2, 'standard')).toBe(`${nameIn(r.world, z)}'s promo didn't go on: ${nameIn(r.world, z)} wasn't there`);
    // The week's biggest promo is one that went on.
    expect(biggestPromo(weekReport(start, r2))?.segmentId).toBe('P1');
    // A week without promo rules has none.
    expect(weekReport(start, r).nights.every((m) => !m.promos?.length)).toBe(true);
    expect(biggestPromo(weekReport(start, r))).toBeNull();
  });
});

it('rebuilding a logged Saturday keeps its DQ without staging a new offense or supplying a house crew', () => {
  let world = start;
  for (let i = 0; i < 8; i++) {
    const r = play(world);
    const big = r.events.find((e) => e.type === 'show' && e.payload.kind !== 'loop');
    if (big) {
      const events = r.events.map((e) => e.type === 'match_result' && e.day === big.day ?
        { ...e, payload: { ...e.payload, finish: 'dq', winnerId: e.participants[0], offenders: [] } } : e);
      const old = weekReport(world, { ...r, events }, 'rebuild').nights.find((n) => n.day === big.day)!;
      expect(old.matches[0]!.finish).toBe('dq');
      expect(old.matches[0]!.scene).toBeUndefined();
      expect(old.crew).toBeUndefined();
      return;
    }
    world = r.world;
  }
  throw new Error('Expected a big Saturday');
});

describe('the Courier injury lead', () => {
  it('retains only the public name on a consequential injury, including in an archived report', () => {
    const result = play(start);
    const m = result.events.find(e => e.type === 'match_result')!;
    const report = (out: boolean) => weekReport(start, { ...result, events: [...result.events,
      { ...m, participants: [m.participants[0]!], type: 'injury', payload: { matchId: m.payload.matchId, unavailableRestOfWeek: out } }] });
    const hurt = report(true);
    expect(hurt.injured).toBe(nameIn(result.world, m.participants[0]));
    expect(report(false).injured).toBeUndefined();
    expect(unpackReports(packReports([{ ...hurt, archived: true }]))[0]).toMatchObject({ injured: hurt.injured });
  });
});

describe('a pair’s week in the Courier', () => {
  const played = play(start);
  const bout = played.events.find(e => e.type === 'match_result' && e.day === 'Tue' && e.payload.position === 'main')!;
  const [a, b] = bout.participants;
  const read = { difficulty: 'easy' as const, priorNights: () => 0, constants: C, estimate: (world: World) => world === start ? 1.1 : 1.25 };
  const heat: SimEvent = { ...bout, day: null, type: 'heat', participants: [b!, a!], payload: { townRepeats: [{ townId: 'T-B', winner: a, kind: 'escape', count: 2 }] } };
  const bill = played.events.filter(e => e.type !== 'heat').map(e => e === bout ? { ...e, payload: { ...e.payload, winnerId: a, finish: 'dq' } } : e);
  const issued = (events: SimEvent[], mode: 'live' | 'rebuild' = 'live') => weekReport(start, { ...played, events: [...bill, ...events] }, mode, read);
  const notes = (r: WeekReport) => r.nights.flatMap(n => n.matches.flatMap(m => m.weekly ? [m.weekly] : []));
  it('recognizes the actual repeat, even when the pair gained heat, only once for the week', () => {
    expect(notes(issued([heat]))).toEqual([{ heat: [1.1, 1.25], note: `Millbrook has seen ${nameIn(played.world, a!)} escape twice.` }]);
    expect(notes(issued([{ ...heat, payload: { stale: true } }]))[0]?.note).toBe('This feud is wearing thin.');
    expect(notes(issued([], 'live'))).toEqual([]);
    expect(notes(issued([heat], 'rebuild'))).toEqual([]);
    expect(notes(issued([{ ...heat, payload: { townRepeats: [{ townId: 'absent', winner: a, kind: 'escape', count: 3 }] } }]))[0]?.note).toBeUndefined();
  });
  it('prints one weekly estimate on Saturday when the same pair worked the road as well', () => {
    const stop = played.summary.nights[0]!;
    const show = played.events.find(e => e.type === 'show' && e.day === stop.day)!;
    const result = weekReport(start, {
      ...played,
      summary: { ...played.summary, nights: [...played.summary.nights, { ...stop, day: 'Sat' }] },
      events: [...bill,
        { ...show, day: 'Sat', payload: { ...show.payload, kind: 'big' } },
        { ...bout, day: 'Sat', payload: { ...bout.payload, matchId: 'S6', winnerId: b, finish: 'clean' } }, heat],
    }, 'live', read);
    expect(result.nights.slice(0, -1).some(n => n.matches.some(m => m.weekly))).toBe(false);
    const saturday = result.nights.at(-1)!.matches[0]!;
    expect(saturday.winnerId).toBe(b);
    expect(saturday.weekly?.heat).toEqual([1.1, 1.25]);
    expect(saturday.weekly?.note).toBe(`Millbrook has seen ${nameIn(played.world, a!)} escape twice.`);
    expect(notes(result)).toHaveLength(1);
  });
  it('uses the recorded payoff instead of calling a reset a loss of interest', () => {
    const settled: SimEvent = { ...heat, type: 'blowoff', payload: {} };
    for (const paidOff of [true, false]) {
      expect(notes(issued([{ ...heat, payload: { paidOff } }, settled]))).toEqual([{ ended: true,
        note: paidOff ? 'The crowd got the finish it wanted.' : 'The crowd wanted a different finish.' }]);
    }
  });
});

describe('the booker and the paper remember', () => {
  it('names the lost pairing from the actual choice and the clean result from the record alone', () => {
    const seen = new Set<string>();
    for (let week = 10; week < 19; week++) {
      const view = syntheticBookerView({ week, roster: [['face', 60, 60, 60], ['heel', 55, 60, 60], ['face', 30, 60, 50], ['heel', 25, 60, 50]] });
      const [a, b] = ['W10', 'W11'] as const, key = pairKey(a, b);
      const pairs = new Map([...view.pairs].map(([k, p]) => [k, k === key ? { ...p, settledCost: 0.9 } : p] as const));
      const card = greedyBooker({ ...view, pairs, settledMemory: true }, C, openStreams(generateWorld({ ...start.identity, seed: 1 }, C).rng).ai).loop;
      expect(bookingReasons(card).skipped).toEqual([[a, b]]);
      const rel = { ...start.relationships[0]!, a, b, key, settled: { week: week - 2, winner: b, holder: null } };
      const before = withSettledMemory({ ...start, week: week - 1, relationships: [rel] });
      const note = proposalLines(before, card, String);
      const line = note.memory[0]!;
      expect(line).toMatch(/W11 (beat|took a clean win over) W10|W10 lost clean to W11/);
      expect(line).toContain('2 weeks ago');
      expect(note.forPair(b, a)).toEqual([line]);
      expect(proposalLines({ ...before, relationships: [] }, card, String).memory).toEqual([]);
      expect(proposalLines(before, structuredClone(card), String).memory).toEqual([]);
      seen.add(line);
    }
    expect(seen.size).toBe(9);
  });
  it('plays eight weeks in four territories, checking every return against the record before Run', () => {
    // Let each territory build and settle its own pairings before reading weeks 28 through 35.
    for (const seed of [1, 2, 5, 6]) {
      let world = withSettledMemory(generateWorld({ ...start.identity, seed }, C));
      const lines = new Set<string>();
      for (let i = 0; i < 35; i++) {
        const before = world;
        const ran = tick(before, { constants: C, hooks: DEFAULT_HOOKS });
        world = ran.world;
        if (i < 27) continue;
        const rep = weekReport(before, ran);
        for (const m of rep.nights.flatMap(n => n.matches)) {
          if (!m.weekly?.rematch) continue;
          const rel = before.relationships.find(r => m.ids?.includes(r.a) && m.ids.includes(r.b))!;
          const settled = rel.settled ?? rel.meetings!.slice(0, -1).reverse().find(x => x.blowoff && x.finish === 'clean')!;
          const line = m.weekly.rematch;
          expect(line).toContain(nameIn(before, settled.winner!));
          expect(line).toContain(nameIn(before, settled.winner === rel.a ? rel.b : rel.a));
          const age = world.week - settled.week;
          expect(line).toContain(age === 1 ? 'last week' : `${age} weeks ago`);
          expect(lines.has(line)).toBe(false);
          lines.add(line);
        }
      }
      expect(lines.size).toBeGreaterThan(0);
    }
  });

  it('prints a change of sides only on a played return and keeps silent without evidence', () => {
    const ran = play(start);
    const m = weekReport(start, ran).nights[0]!.matches.at(-1)!;
    const [a, b] = m.ids!;
    const rel = start.relationships.find(r => [a, b].includes(r.a) && [a, b].includes(r.b))!;
    const before = withSettledMemory({ ...start, relationships: [{ ...rel, a, b, key: pairKey(a, b), meetings: [],
      settled: { week: start.week - 2, winner: a, holder: null } }], wrestlers: { ...start.wrestlers, [b]: { ...start.wrestlers[b]!, turnedWeek: start.week } } });
    const rep = weekReport(before, ran);
    expect(rep.returnNews).toContain(nameIn(before, b));
    expect(majorNews(rep, null)).toContain(rep.returnNews);
    expect(weekReport(start, ran).returnNews).toBeUndefined();
  });
});

/**
 * Towns with tastes in the week (I418): each town judges the card it saw — who worked, who won, how many promos ran —
 * and its popularity moves by that and by nothing else. A world without the rules plays exactly as before.
 */
import { expectReplay } from './fixtures/replay';
import { describe, expect, it } from 'vitest';
import { constantsHash, loadPinnedConstants } from '@payoff/constants';
import {
  DEFAULT_HOOKS, ENGINE_VERSION, RULESET_VERSION, STANDARD_SCENARIO, TASTE, createDraftWorld, draftContracts, generateDraftPool, officeDraft, pairKey,
  rankOf, ringStyleOf, tastePoints, tasteScore, tasteShare, tick, withTvMarket,
  type SimEvent, type SimHooks, type TasteBout, type TownTaste, type World,
} from '../src/index';

const c = loadPinnedConstants();
const id = { seed: 7, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(c) };
const pool = generateDraftPool(id, c), economy = { version: 1 } as const;
/** A year from scratch as a new career starts it, with towns that have tastes or without. */
const draft = (tastes: boolean): World => withTvMarket(createDraftWorld(pool, officeDraft(pool, 'booker', draftContracts(pool, c, economy)), c, {
  title: true, economy, style: { featureStyle: 'balanced', rosterStyle: 'mixed' }, premises: true, presence: true, townMemory: true, styleFit: true, settledMemory: true,
  halls: true, admission: true, finishes: true, feuds: true, promos: true, promoEnds: true, starPowerRules: 'walk-v1', repeatRules: 'rotate-v1', nightRules: 'night-v1',
  ...(tastes ? { townRules: 'tastes-v1' as const } : {}),
}));
/** Every town wanting the same thing, so one card can be read five times. */
const wanting = (w: World, taste: TownTaste): World => ({ ...w, towns: w.towns.map((t) => ({ ...t, taste })) });
const run = (w: World, hooks: Partial<SimHooks> = {}) => tick(w, { constants: c, hooks: { ...DEFAULT_HOOKS, ...hooks } });
const after = (w: World, weeks: number): World => { for (let k = 0; k < weeks; k++) w = run(w).world; return w; };

interface Row { matchId: string; townId: string; winnerId: string | null; stip?: string; index: number; matchCount: number }
const rows = (events: readonly SimEvent[], townId: string) => events.filter((e) => e.type === 'match_result' && (e.payload as unknown as Row).townId === townId).map((e) => ({ ids: e.participants as readonly [string, string], ...(e.payload as unknown as Row) }));
/** The score worked out again from the week's results alone. */
function again(before: World, week: number, events: readonly SimEvent[], townId: string) {
  const stars = before.promotion!.roster.map((x) => before.wrestlers[x]!.starPower);
  const bouts = rows(events, townId).map((r): TasteBout => {
    const w = r.ids.map((x) => before.wrestlers[x]!), rel = before.relationships.find((x) => x.key === pairKey(r.ids[0], r.ids[1]));
    const last = rel?.meetings?.at(-1)?.week;
    return {
      styles: [0, 1].map((k) => ringStyleOf(before.identity.seed, before.characters[r.ids[k]!]!, w[k]!.attraction?.kind === 'giant')) as unknown as TasteBout['styles'],
      ...(r.stip ? { stip: r.stip as NonNullable<TasteBout['stip']> } : {}), alignments: [w[0]!.alignment, w[1]!.alignment],
      winner: r.winnerId === null ? null : r.ids.indexOf(r.winnerId) as 0 | 1, rank: [rankOf(w[0]!.starPower, stars), rankOf(w[1]!.starPower, stars)],
      feud: !!rel?.program, metRecently: last !== undefined && week - last < TASTE.FRESH_WEEKS,
    };
  });
  return tasteScore(bouts, events.filter((e) => e.type === 'segment' && (e.payload as { townId: string; ran: boolean }).townId === townId && (e.payload as { ran: boolean }).ran).length, c);
}

/** A career without the rules after 10, 20 and 30 weeks, hashed on the commit before the towns moved on what they saw. */
const BEFORE = {
  10: '34346b33cff93edc95db77b936428cf97ff810cc362f0dac0e93d8c2e533e4d4',
  20: '08df3d33585c4eb313ff17c984521098b48222fdac1535dfea30caaf70d5fdbe',
  30: 'dcdb7ffc5d89b65c9aa719a38ddda4bb78db0de414fed0511270bd45f91db617',
} as Record<number, string>;

describe('a week in towns with tastes', () => {
  it('adds the points to popularity and to nothing else', () => {
    const start = after(draft(true), 6), plain = { ...start, towns: start.towns.map(({ taste: _t, ...t }) => t) } as World;
    const a = run(start), b = run(plain);
    let moved = 0;
    a.summary.towns.forEach((t, i) => {
      const u = b.summary.towns[i]!;
      expect(u.taste).toBeUndefined();
      expect(t.taste!.points).toBeCloseTo(tastePoints(start.towns[i]!.taste!, t.taste!.score, t.taste!.show), 12);
      expect(t.taste!.love).toBe(tasteShare(start.towns[i]!.taste!.love, t.taste!.score, t.taste!.show));
      expect(t.taste!.hate).toBe(tasteShare(start.towns[i]!.taste!.hate, t.taste!.score, t.taste!.show));
      expect(t.popularityAfter - u.popularityAfter).toBeCloseTo(t.taste!.points, 9);
      expect({ ...t, taste: 0, popularityAfter: 0 }).toEqual({ ...u, taste: 0, popularityAfter: 0 });
      if (t.taste!.points !== 0) moved++;
    });
    expect(moved).toBeGreaterThan(2);
    expect(a.summary.nights).toEqual(b.summary.nights);
    expect(a.summary.closingCash).toBe(b.summary.closingCash);
    expect(a.events).toEqual(b.events);
  });

  it('scores the card each town saw, week after week', () => {
    let w = draft(true);
    for (let k = 1; k <= 12; k++) {
      const r = run(w);
      for (const t of r.summary.towns) {
        const s = again(w, r.summary.calendar.week, r.events, t.townId);
        // A signing or a departure this week moves everybody's place on the roster, which the results alone can't show.
        const steady = w.promotion!.roster.join() === r.world.promotion!.roster.join();
        for (const p of ['style', 'side', 'story', 'talk', ...(steady ? ['names' as const] : [])] as const) expect(t.taste!.score[p], `week ${k} ${t.townId} ${p}`).toBeCloseTo(s[p], 10);
      }
      w = r.world;
    }
  });

  it('judges the winner the town saw', () => {
    const w = wanting(after(draft(true), 4), { love: 'faces', hate: 'talk' });
    const side = (hooks?: Partial<SimHooks>) => run(w, hooks).summary.towns.find((t) => t.townId === w.towns[1]!.id)!.taste!.score.side;
    const faceOf = (ids: readonly string[]) => ids.find((x) => w.wrestlers[x]!.alignment === 'face'), heelOf = (ids: readonly string[]) => ids.find((x) => w.wrestlers[x]!.alignment === 'heel');
    const mixed = (ids: readonly string[]) => faceOf(ids) !== undefined && heelOf(ids) !== undefined;
    const end = (pick: (ids: readonly string[]) => string | null): Partial<SimHooks> => ({
      resolveMatch: (ctx) => { const o = DEFAULT_HOOKS.resolveMatch(ctx); if (!mixed(ctx.match.wrestlers)) return o; const { falls: _f, ...rest } = o; const x = pick(ctx.match.wrestlers); return { ...rest, winnerId: x, finish: x === null ? 'no_contest' : 'clean' }; },
    });
    const faces = side(end((ids) => faceOf(ids)!)), heels = side(end((ids) => heelOf(ids)!)), none = side(end(() => null));
    expect(faces).toBeGreaterThan(0.5);
    expect(heels).toBeCloseTo(-faces, 10);
    expect(none).toBeCloseTo(0, 10);
  });

  it('judges the substitute who worked, and a town whose show was called off only drifts', () => {
    const w = wanting(after(draft(true), 4), { love: 'fight', hate: 'talk' });
    // Everybody who works on the first two nights is hurt: Tuesday's card is what's left, and there's nobody on Friday.
    const r = run(w, { rollInjuries: ({ match }) => match.wrestlers.map((x) => ({ wrestlerId: x, drop: c.INJURY_UNAVAILABLE_THRESHOLD })) });
    const shows = r.summary.nights.map((n) => n.townId), dark = r.summary.towns.filter((t) => !shows.includes(t.townId)), lit = r.summary.towns.filter((t) => shows.includes(t.townId));
    expect(dark.length).toBeGreaterThan(0);
    for (const t of dark) expect(t.taste).toBeUndefined();
    const crews = lit.map((t) => rows(r.events, t.townId).map((x) => x.ids.join()).join('|'));
    expect(new Set(crews).size).toBe(lit.length);
    for (const t of lit) expect(t.taste!.score.style).toBeCloseTo(again(w, r.summary.calendar.week, r.events, t.townId).style, 10);
  });

  it('a town given what it loves warms, and one given what it hates cools', () => {
    const run52 = (taste: TownTaste) => { let w = wanting(draft(true), taste); for (let k = 0; k < 12; k++) w = run(w, { rollInjuries: () => [] }).world; return w.towns.reduce((a, t) => a + t.popularity, 0) / w.towns.length; };
    const [up, down] = [run52({ love: 'faces', hate: 'action' }), run52({ love: 'action', hate: 'faces' })];
    expect(Math.abs(up - down)).toBeGreaterThan(0.2);
  });

  it('a world without the rules is unchanged', () => {
    let w = draft(false);
    for (let k = 1; k <= 30; k++) {
      const r = run(w);
      for (const t of r.summary.towns) expect(t).not.toHaveProperty('taste');
      w = r.world;
      const expected = BEFORE[k];
      if (expected) expectReplay({ ...w, identity: { ...w.identity, engineVersion: 'x' } }, expected);
    }
  });
});

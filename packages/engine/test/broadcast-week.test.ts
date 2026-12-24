/**
 * A week with a broadcast (I439): the show goes out from the week's first road night, moves the crowds after it, and
 * leaves its mark on heat, Star Power and a town's popularity at the week's end. The dice are set by hand here.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';

const dice = vi.hoisted(() => ({ roll: 0 }));
vi.mock('../src/sim/broadcast', async (original) => ({ ...(await original<typeof import('../src/sim/broadcast')>()), airRoll: () => dice.roll }));

import {
  AIR, DEFAULT_HOOKS, calendarWeek, freezeTv, heatValue, pairKey, signalOf, sizesOf, startChannelSix, stepWeek, takeProposal, tick, weekNights, worldHash,
  ENGINE_VERSION, RULESET_VERSION,
  type AirOffer, type AirOption, type AirReason, type EpisodeOffer, type OfferContext, type SimHooks, type TickResult, type WeekAnswers, type World,
} from '../src/index';
import { constantsHash } from '@payoff/constants';
import { C, airCareer, playTo } from './air-career';
import { expectReplay } from './fixtures/replay';

const GOOD = 1.4, FIRE = 3, FLOP = -3;
interface Asked { offers: readonly AirOffer[]; context: OfferContext }
type Pick = (o: AirOffer, context: OfferContext) => AirOption | undefined;

/** Plays the world's next week with this broadcast, at this roll. */
function air(world: World, roll: number, choose: AirReason | null, pick: Pick = (o) => o.options[0], hooks: Partial<SimHooks> = {}): TickResult & { offer: EpisodeOffer } {
  dice.roll = roll;
  const r = tick(world, { constants: C, hooks: { ...DEFAULT_HOOKS, ...hooks, chooseAir: ({ offers, context }) => {
    const offer = offers.find((o) => o.reason === choose);
    if (!offer) return null;
    return { reason: offer.reason, option: pick(offer, context)!.id };
  } } });
  return { ...r, offer: r.world.tv!.episodes.at(-1)!.offer! };
}
/** The same week with nothing on the air: the deal is still there, and its first show is weeks away. */
const quiet = (world: World, hooks: Partial<SimHooks> = {}) => tick({ ...world, tv: { ...world.tv!, from: world.week + 5 } }, { constants: C, hooks: { ...DEFAULT_HOOKS, ...hooks } });
/** What the office was asked in the world's next week. */
const asked = (world: World): Asked => {
  let got: Asked | null = null;
  tick(world, { constants: C, hooks: { ...DEFAULT_HOOKS, chooseAir: ({ offers, context }) => { got = { offers, context }; return null; } } });
  return got!;
};

const start = playTo(airCareer(), 3);
const worlds: { world: World; asked: Asked }[] = [];
/** With nothing left over from earlier broadcasts for a big Saturday, so a week is moved only by its own. */
const fresh = (w: World): World => { const { waiting: _w, ...tv } = w.tv!; return { ...w, tv }; };
for (let w = start; worlds.length < 30; w = playTo(w, w.week + 1)) worlds.push({ world: fresh(w), asked: asked(fresh(w)) });
const options = (a: Asked, reason: AirReason) => a.offers.find((o) => o.reason === reason)?.options ?? [];
/** The first week in which the office has such an option. */
function week(reason: AirReason, like: (o: AirOption, offer: AirOffer, a: Asked) => boolean = () => true): { world: World; asked: Asked; pick: Pick; option: AirOption; offer: AirOffer } {
  for (const { world, asked: a } of worlds) {
    const offer = a.offers.find((o) => o.reason === reason), option = offer?.options.find((o) => like(o, offer, a));
    if (offer && option) return { world, asked: a, option, offer, pick: (o) => o.options.find((x) => x.id === option.id) };
  }
  throw new Error(`no week offers ${reason} like that`);
}
interface ShowEvent { townId: string; cardId: string; attendance: number; price: number; capacity: number; air?: { lift: number; extra: number } }
const shows = (r: TickResult) => r.events.filter((e) => e.type === 'show').map((e) => ({ day: e.day, ...(e.payload as unknown as ShowEvent) }));
const heatOf = (w: World, names: readonly string[]) => { const h = w.relationships.find((r) => r.key === pairKey(names[0]!, names[1]!))!.heat!; return heatValue(h.base, h.exponent); };
const popularity = (w: World, id: string) => w.towns.find((t) => t.id === id)!.popularity;
const meets = (a: Asked, names: readonly string[]) => [a.context.card, a.context.big].some((cd) => cd?.matches.some((m) => names.every((id) => m.wrestlers.includes(id))));
/** Nobody gets hurt, so two runs of a week differ only by the broadcast. */
const safe: Partial<SimHooks> = { rollInjuries: () => [] };
afterEach(() => { dice.roll = 0; });

/** The replay covers the engine's number, so it's read under the one the values were recorded with. */
const recorded = (w: World) => ({ ...w, identity: { ...w.identity, engineVersion: '0.75.0' } });

describe('worlds without the rule', () => {
  it('a world without the rule plays exactly as before', () => {
    // Recorded from release-next (6cd0d10c), which has the living market and none of this rule.
    const career = playTo(airCareer(7, false), 22);
    expect(career.tv!.episodes).toHaveLength(20);
    expectReplay(recorded(career), '319f67edf40b7c5a12666812df3cb6b5ac850501d138dc2a8e025af707c47bee');
    const six = playTo(startChannelSix({ seed: 5, scenarioId: 'channel_six', engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(C) }, C, { economy: { version: 1 }, premises: true, presence: true }).world, 34);
    expect(six.tv!.episodes).toHaveLength(21);
    expectReplay(recorded(six), '190e89628724e0530ad649fc5aac55df0723ac66677ff1cfb374b849a57216be');
  });

  it('never asks them what the show is for', () => {
    let calls = 0;
    tick(playTo(airCareer(7, false), 4), { constants: C, hooks: { ...DEFAULT_HOOKS, chooseAir: () => { calls++; return null; } } });
    expect(calls).toBe(0);
  });
});

describe('tickets', () => {
  it('puts the lift on later nights only, on the same luck', () => {
    const x = week('show', (_o, offer, a) => !offer.show!.big && offer.show!.week === a.context.calendar.week);
    const good = air(x.world, GOOD, 'show', x.pick, safe), flop = air(x.world, FLOP, 'show', x.pick, safe);
    expect([good.offer.result, flop.offer.result]).toEqual(['good', 'flop']);
    const [a, b] = [shows(good), shows(flop)];
    const k = a.findIndex((s) => s.day === x.offer.show!.day);
    expect(k).toBeGreaterThan(0);
    expect(a[k]!.townId).toBe(x.offer.show!.townId);
    expect(a[k]!.air!.lift).toBeCloseTo(good.offer.did.want!, 12);
    expect(a[k]!.air!.extra).toBeGreaterThan(0);
    // On the same luck: the night with a flop is the night as it would have been.
    expect(a[k]!.attendance - a[k]!.air!.extra).toBe(b[k]!.attendance);
    a.forEach((s, i) => { if (i !== k) expect(s.air).toBeUndefined(); });
    b.forEach((s) => expect(s.air).toBeUndefined());
    expect(a.slice(0, k)).toEqual(b.slice(0, k));
    expect(good.offer.tickets).toEqual({ count: a[k]!.air!.extra, cents: a[k]!.air!.extra * a[k]!.price });
    expect(flop.offer.tickets).toBeUndefined();
  });

  it('is worth three quarters in Millbrook, half in Fairview and nothing past the signal', () => {
    const seen = new Set<number>();
    for (const { world, asked: a } of worlds) {
      if (!options(a, 'audience').some((o) => o.also.want)) continue;
      const pick: Pick = (o) => o.options.find((y) => y.also.want);
      const r = air(world, GOOD, 'audience', pick, safe), reach = world.tv!.station.reach;
      for (const s of shows(r)) {
        const signal = signalOf(reach[s.townId] ?? 0);
        if (signal === 0 || s.day === r.world.tv!.episodes.at(-1)!.day) expect(s.air).toBeUndefined();
        if (s.air) { seen.add(signal); expect(s.air.extra).toBeLessThanOrEqual(0); }
      }
    }
    expect([...seen].sort()).toEqual(expect.arrayContaining([0.5, 0.75]));
  });

  it('a match seen free sells fewer tickets when it comes to town', () => {
    const x = week('audience', (o, _offer, a) => !a.context.calendar.isBigShowWeek && !!o.also.want && a.context.card.matches.find((m) => m.id === o.matchId)!.finish === 'clean');
    const r = air(x.world, GOOD, 'audience', x.pick, safe), before = shows(quiet(x.world, safe));
    const millbrook = shows(r).findIndex((s) => signalOf(x.world.tv!.station.reach[s.townId] ?? 0) === 0.75);
    const s = shows(r)[millbrook]!;
    expect(s.air!.lift).toBeCloseTo(-AIR.GIVEAWAY.ROAD * 0.75, 12);
    expect(s.attendance - s.air!.extra).toBe(before[millbrook]!.attendance);
    expect(r.offer.tickets!.count).toBe(shows(r).reduce((n, y) => n + (y.air?.extra ?? 0), 0));
  });

  it('a promise that isn’t kept that week sells nothing', () => {
    // Hurt on the night between the broadcast and the show it sold: they never meet there.
    const nights = (a: Asked) => weekNights(a.context.calendar);
    const x = week('show', (_o, offer, a) => offer.show!.week === a.context.calendar.week && nights(a).findIndex((n) => n.day === offer.show!.day) >= 2);
    const hurt = x.option.names[0]!, between = nights(x.asked)[1]!.day;
    const r = air(x.world, GOOD, 'show', x.pick, { rollInjuries: ({ match, night }) => (night.day === between && match.wrestlers.includes(hurt) ? [{ wrestlerId: hurt, drop: C.INJURY_UNAVAILABLE_THRESHOLD }] : []) });
    for (const s of shows(r)) expect(s.air).toBeUndefined();
    expect(r.offer).toMatchObject({ result: 'good', lost: true });
    expect(r.offer.tickets).toBeUndefined();
    expect(r.offer.did.want).toBeUndefined();
    // Whatever else it did still counts.
    expect(r.offer.did.audience).toBeGreaterThan(0);
  });
});

describe('what the result says is what moved', () => {
  it('heat', () => {
    const x = week('feud', (o, _offer, a) => o.form === 'challenge' && !meets(a, o.names));
    for (const roll of [GOOD, FIRE, FLOP]) {
      const r = air(x.world, roll, 'feud', x.pick, safe), was = heatOf(quiet(x.world, safe).world, x.option.names);
      expect(heatOf(r.world, x.option.names) - was).toBeCloseTo(r.offer.did.heat!, 9);
      expect(Math.sign(r.offer.did.heat!)).toBe(roll > 0 ? 1 : was > 1 ? -1 : 0);
    }
  });

  it('Star Power, in its own part of the summary', () => {
    const x = week('star', (o) => o.form === 'interview'), id = x.option.names[0]!, base = quiet(x.world, safe);
    for (const roll of [FIRE, FLOP]) {
      const r = air(x.world, roll, 'star', x.pick, safe);
      expect(Math.sign(r.offer.did.power!)).toBe(Math.sign(roll));
      expect(r.summary.starPower[id]!.after - base.summary.starPower[id]!.after).toBeCloseTo(r.offer.did.power!, 9);
      expect(r.summary.starPower[id]!.tv).toBeCloseTo(r.offer.did.power!, 9);
      // The week's fade comes after it, as after anything else that week.
      expect(r.world.wrestlers[id]!.starPower - base.world.wrestlers[id]!.starPower).toBeCloseTo(r.offer.did.power! * (1 - C.WALK_DECAY), 9);
      for (const [other, sp] of Object.entries(r.summary.starPower)) if (other !== id) expect(sp.tv).toBeUndefined();
    }
  });

  it('popularity, and what it costs in a town that hates it', () => {
    const x = week('star', (o) => o.form === 'interview');
    const towns = x.world.towns.map((t, k) => { const { taste: _t, ...rest } = t; return k === 1 ? { ...rest, taste: { love: 'talk', hate: 'fresh' } as const } : k === 2 || k === 3 ? { ...rest, taste: { love: 'stars', hate: 'talk' } as const } : rest; });
    const world: World = { ...x.world, towns }, base = quiet(world, safe).world, [, loves, hates, far] = towns;
    const r = air(world, FIRE, 'town', undefined, safe);
    const moved = (id: string) => popularity(r.world, id) - popularity(base, id);
    expect(r.offer.did.popularity).toBeGreaterThan(0);
    expect(moved(loves!.id)).toBeCloseTo(r.offer.did.popularity!, 9);
    expect(moved(hates!.id)).toBeCloseTo(-AIR.ALSO.HATED * r.offer.did.popularity!, 9);
    expect(r.offer.cooled).toEqual([{ townId: hates!.id, popularity: expect.closeTo(moved(hates!.id), 9) }]);
    expect(moved(far!.id)).toBe(0);
    // A flop costs the town it was for, and pleases nobody else.
    const flop = air(world, FLOP, 'town', undefined, safe);
    expect(flop.offer.did.popularity).toBeLessThan(0);
    expect(flop.offer.cooled).toBeUndefined();
  });

  it('a floor counts', () => {
    const x = week('feud', (o, _offer, a) => o.form === 'challenge' && !meets(a, o.names)), key = pairKey(x.option.names[0]!, x.option.names[1]!);
    const world: World = { ...x.world, relationships: x.world.relationships.map((r) => (r.key === key ? { ...r, heat: { base: 1.02, exponent: 1 } } : r)) };
    const was = heatOf(quiet(world, safe).world, x.option.names);
    expect(was).toBeGreaterThan(1);
    expect(was).toBeLessThan(1.05);
    const r = air(world, FLOP, 'feud', (o) => o.options.find((y) => y.names.every((id) => x.option.names.includes(id))), safe);
    expect(heatOf(r.world, x.option.names)).toBe(1);
    expect(r.offer.did.heat).toBeCloseTo(1 - was, 9);
  });

  it('a clean win cools the feud, a dirty one half as much, a draw not at all', () => {
    const x = week('audience', (o, _offer, a) => !!o.also.heat && !a.context.calendar.isBigShowWeek), id = x.option.matchId!;
    const as = (finish: 'clean' | 'dirty' | 'dq') => air(x.world, 0, 'audience', (o) => o.options.find((y) => y.names.every((n) => x.option.names.includes(n))) ?? o.options[0], {
      ...safe, refusalCheck: () => ({ refused: false }),
      bookCards: (i) => { const p = DEFAULT_HOOKS.bookCards(i); return { ...p, loop: { ...p.loop, matches: p.loop.matches.map((m) => (m.id === id ? (({ stip: _s, falls: _f, ...rest }) => ({ ...rest, finish }))(m) : m)) } }; },
      resolveMatch: (i) => { const o = DEFAULT_HOOKS.resolveMatch(i); return i.match.id === id ? { ...o, winnerId: i.match.plannedWinner, finish, starsRaw: 3, offenders: [] } : o; },
    }).offer.did.heat;
    const [clean, dirty] = [as('clean')!, as('dirty')!];
    expect(clean).toBeLessThanOrEqual(-AIR.GIVEAWAY.HEAT[0]);
    expect(clean).toBeGreaterThanOrEqual(-AIR.GIVEAWAY.HEAT[1]);
    expect(dirty).toBeCloseTo(clean / 2, 9);
    expect(as('dq')).toBeUndefined();
    expect(sizesOf('audience', 'match', 0, 'draw').heat).toBeUndefined();
  });
});

describe('the night itself', () => {
  it('a five-star match can’t flop in the week', () => {
    const x = week('audience'), stars = (n: number): Partial<SimHooks> => ({ ...safe, resolveMatch: (i) => { const o = DEFAULT_HOOKS.resolveMatch(i); return i.match.id === x.option.matchId ? { ...o, winnerId: i.match.plannedWinner, finish: 'clean', starsRaw: n, offenders: [] } : o; } });
    expect(air(x.world, -9, 'audience', x.pick, stars(5)).offer.result).toBe('fair');
    expect(air(x.world, -9, 'audience', x.pick, stars(3)).offer.result).toBe('flop');
  });

  it('nobody there: a flop that changes nothing else and says who', () => {
    const x = week('star', (o) => o.form === 'interview'), id = x.option.names[0]!;
    // Hurt in the ring that night, before the interview.
    const hurt: Partial<SimHooks> = { rollInjuries: ({ match }) => (match.wrestlers.includes(id) ? [{ wrestlerId: id, drop: C.INJURY_UNAVAILABLE_THRESHOLD }] : []) };
    const r = air(x.world, FIRE, 'star', x.pick, hurt), base = quiet(x.world, hurt);
    expect(r.offer).toMatchObject({ result: 'flop', missing: id, did: { audience: AIR.SIZES.audience.flop[0] - AIR.FEWER.star } });
    expect(Object.keys(r.offer.did)).toEqual(['audience']);
    expect(r.world.tv!.episodes.at(-1)!.audience).toBe(AIR.SIZES.audience.flop[0] - AIR.FEWER.star);
    expect(r.world.towns).toEqual(base.world.towns);
    for (const w of Object.keys(base.world.wrestlers)) expect(r.world.wrestlers[w]!.starPower).toBe(base.world.wrestlers[w]!.starPower);
    expect(r.world.relationships).toEqual(base.world.relationships);
    // Nobody saw them, so nobody knows them any better.
    const home = x.world.towns[0]!.id;
    expect(r.world.tv!.recognition[id]?.[home] ?? 0).toBeLessThanOrEqual(x.world.tv!.recognition[id]?.[home] ?? 0);
  });

  it('a match that breaks down on the air is nobody’s broadcast', () => {
    const x = week('audience'), walked = x.option.names[1]!;
    const r = air(x.world, FIRE, 'audience', x.pick, { ...safe, resolveMatch: (i) => { const o = DEFAULT_HOOKS.resolveMatch(i); return i.match.id === x.option.matchId ? { ...o, winnerId: null, finish: 'no_contest', starsRaw: null, offenders: [walked] } : o; } });
    expect(r.offer).toMatchObject({ result: 'flop', missing: walked });
  });

  it('the towns get to know whoever was on, by their own Talk', () => {
    const x = week('feud', (o) => o.form === 'challenge'), home = x.world.towns[0]!.id;
    const r = air(x.world, 0, 'feud', x.pick, safe), known = (w: World, id: string) => w.tv!.recognition[id]?.[home] ?? 0;
    for (const id of x.option.names) expect(known(r.world, id)).toBeGreaterThan(known(x.world, id));
  });

  it('gives the office two more looks at whoever talks', () => {
    const x = week('star', (o) => o.form === 'interview'), id = x.option.names[0]!;
    const looks = (w: World) => w.estimates.filter((e) => e.key.includes(`|${id}|`)).map((e) => e.nObs);
    expect(looks(air(x.world, 0, 'star', x.pick, safe).world)).toEqual(looks(quiet(x.world, safe).world).map((n) => n + 2));
  });

  it('adds no promo and no pay', () => {
    const x = week('star', (o) => o.form === 'interview'), r = air(x.world, 0, 'star', x.pick, safe), base = quiet(x.world, safe);
    const pay = (y: TickResult) => y.ledger.filter((l) => l.account !== 'tv_production' && l.account !== 'tv_rights').map((l) => [l.account, l.amount, l.party, l.day]);
    expect(pay(r)).toEqual(pay(base));
    const promos = (y: TickResult) => y.events.filter((e) => e.type === 'segment' || e.type === 'promo_effect').map((e) => e.payload);
    expect(promos(r)).toEqual(promos(base));
  });

  it('leaves nothing behind for the next two weeks to work out', () => {
    const tv = worlds[10]!.world.tv!;
    expect(freezeTv(tv, tv.episodes.at(-1)!.week + 1, [], undefined, true).aired).toEqual([]);
  });

  it('files the broadcast with what the office hoped for', () => {
    const x = week('star'), r = air(x.world, GOOD, 'star', x.pick, safe), e = r.events.find((y) => y.type === 'tv_episode')!;
    expect(r.offer).toMatchObject({ reason: 'star', form: x.option.form, names: x.option.names, hoped: x.option.read.range, flopChance: x.option.read.chances.flop });
    expect(e.payload.offer).toEqual(r.offer);
    expect(e.participants).toEqual(expect.arrayContaining([...x.option.names]));
    expect(r.world.tv!.episodes.at(-1)).toMatchObject({ pickedBy: 'owner', interview: null });
  });

  it('the same choice gives the same week twice', () => {
    const x = week('show');
    expect(worldHash(air(x.world, GOOD, 'show', x.pick).world)).toBe(worldHash(air(x.world, GOOD, 'show', x.pick).world));
  });
});

describe('asking the player', () => {
  const upTo = (world: World, more: WeekAnswers = {}) => {
    let answers: WeekAnswers = {};
    for (;;) {
      const r = stepWeek(world, C, { ...answers, ...more });
      if (r.kind !== 'decision' || r.decision.kind === 'air') return { r, answers };
      answers = takeProposal(answers, r.decision);
    }
  };

  it('asks once the cards are set, and the booker’s own pick stays the booker’s', () => {
    const { world } = worlds[4]!, { r, answers } = upTo(world);
    if (r.kind !== 'decision' || r.decision.kind !== 'air') throw new Error(`expected the broadcast, got ${r.kind}`);
    const d = r.decision;
    expect(d.key).toBe('broadcast');
    expect(d.offers[0]!.reason).toBe('audience');
    expect(d.card.matches.length).toBeGreaterThan(0);
    const finish = (a: WeekAnswers) => { const x = upTo(world, a); if (x.r.kind !== 'done') throw new Error(JSON.stringify(x.r).slice(0, 200)); return x.r.result.world.tv!.episodes.at(-1)!; };
    expect(finish({ ...answers, air: d.proposal }).pickedBy).toBe('booker');
    const own = d.offers.at(-1)!;
    expect(finish({ ...answers, air: { reason: own.reason, option: own.options.at(-1)!.id } })).toMatchObject({ pickedBy: 'owner', offer: { reason: own.reason, names: own.options.at(-1)!.names } });
  });

  it('an offer whose people left the card is asked again', () => {
    const { world } = worlds[4]!;
    for (const answer of [{ reason: 'audience', option: 'match/nobody/no-one' }, { reason: 'visitor', option: 'match/x/y' }] as never[]) {
      expect(upTo(world, { air: answer }).r).toMatchObject({ kind: 'invalid', key: 'broadcast' });
    }
  });

  it('counts how many want in from what the office knows, by night', () => {
    for (const { asked: a, world } of worlds) {
      const cal = a.context.calendar, keys = Object.keys(a.context.wanted);
      for (const n of weekNights(cal)) if (n.card !== 'big') expect(keys).toContain(`${cal.week}/${n.day}`);
      // A hall nobody has played yet has no books to read.
      for (const n of weekNights(calendarWeek(cal.week + 1))) if (n.card === 'big') {
        const played = world.history.some((h) => h.shows.some((s) => s.kind !== 'loop' && s.townId === world.towns[n.townIndex]!.id));
        expect(keys.includes(`${cal.week + 1}/${n.day}`)).toBe(played);
      }
      // Close to what those halls really draw: within a third, on the middle night.
      const r = quiet(world, safe), off = r.summary.nights.filter((n) => keys.includes(`${cal.week}/${n.day}`)).map((n) => a.context.wanted[`${cal.week}/${n.day}`]! / n.demand!).sort((p, q) => p - q);
      expect(off[Math.floor(off.length / 2)]).toBeGreaterThan(2 / 3);
      expect(off[Math.floor(off.length / 2)]).toBeLessThan(1.5);
    }
  });
});

/**
 * Local television (D166): the station's footprint, local recognition by town, the broadcast picked from the loop card,
 * the free show against the paid one, the deal's money and the station's renewal. A world without a deal is unchanged.
 */
import { describe, expect, it } from 'vitest';
import { constantsHash, loadPinnedConstants } from '@payoff/constants';
import {
  AFTERGLOW, BUILD, SPEND_DIRTY, DEFAULT_HOOKS, DecisionRejected, ENGINE_VERSION, FADE, RECOGNITION_APPEAL, RENEW_BAR, RULESET_VERSION, SELL, SPEND, STANDARD_SCENARIO,
  CHANNEL_SIX, bookerBroadcast, bookerViewOf, calendarWeek, protectedOnAir, channelSix, generateWorld, judgeChannelSix, startChannelSix, stepWeek, type WeekAnswers, nextRecognition, onAir, openTelevision, renewalCount, stationScore, tick, tvAppealMult, worldHash,
  type Episode, type FrozenTv, type SimHooks, type Television, type World,
} from '../src/index';
import { cents } from '../src/core/money';

const c = loadPinnedConstants();
const id = (seed: number) => ({ seed, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(c) });
const station = channelSix(['A', 'B', 'C', 'D', 'E']);
const deal = (from = 2): Television => openTelevision({ station, offered: from - 1, from, review: from + 2, decide: from + 4, until: from + 8, production: cents(15_000), pilotFee: cents(10_000), fee: cents(25_000) });
const withTv = (world: World, tv: Television): World => Object.freeze({ ...world, tv });
const run = (world: World, weeks: number, hooks: SimHooks = DEFAULT_HOOKS) => {
  const out: Array<ReturnType<typeof tick>> = [];
  for (let k = 0; k < weeks; k++) { const r = tick(world, { constants: c, hooks }); out.push(r); world = r.world; }
  return { world, weeks: out };
};
const ep = (over: Partial<Episode>): Episode => ({ week: 1, day: 'Mon', townId: 'A', pickedBy: 'booker', bout: null, interview: null, audience: 10, ...over });

describe('the station', () => {
  it('reaches home strongly, a stop or two usably, and some towns not at all', () => {
    expect(station.reach).toEqual({ A: 1, B: 0.55, C: 0.3 });
  });

  it('broadcasts from its first week through the pilot, and on through the renewal only if renewed', () => {
    const tv = deal(4);
    expect([3, 4, 8, 9].map((w) => onAir(tv, w))).toEqual([false, true, true, false]);
    expect(onAir({ ...tv, status: 'renewed' }, 12)).toBe(true);
    expect(onAir({ ...tv, status: 'renewed' }, 13)).toBe(false);
    expect(onAir({ ...tv, status: 'passed' }, 9)).toBe(false);
    expect(onAir(undefined, 4)).toBe(false);
    expect(() => openTelevision({ ...deal(4), from: 2, offered: 3 })).toThrow();
  });
});

describe('the free show against the paid one', () => {
  const frozen = (aired: FrozenTv['aired'], recognition: FrozenTv['recognition'] = {}): FrozenTv => ({ reach: station.reach, recognition, aired });

  it('is nothing without a signal or a familiar face', () => {
    expect(tvAppealMult(frozen([]), 'w1', 'w2', 'A')).toBe(1);
    expect(tvAppealMult(frozen([{ age: 1, pair: ['w1', 'w2'], finish: 'clean', interview: 'w1', talk: 1 }]), 'w1', 'w2', 'D')).toBe(1);
    expect(tvAppealMult(frozen([]), 'w1', 'w2', undefined)).toBe(1);
  });

  it('lifts a match in a town that knows its wrestlers, wherever the signal is', () => {
    expect(tvAppealMult(frozen([], { w1: { A: 0.5, D: 0.2 } }), 'w1', 'w2', 'A')).toBeCloseTo(1 + RECOGNITION_APPEAL * 0.5, 12);
    expect(tvAppealMult(frozen([], { w1: { A: 0.5, D: 0.2 } }), 'w2', 'w1', 'D')).toBeCloseTo(1 + RECOGNITION_APPEAL * 0.2, 12);
  });

  it('spends a pairing settled on the air (clean more than dirty), builds one left unsettled, for two weeks', () => {
    const settled = (age: number, finish: 'clean' | 'dirty' = 'clean') => frozen([{ age, pair: ['w1', 'w2'], finish, interview: null, talk: 0 }]);
    expect(tvAppealMult(settled(1), 'w2', 'w1', 'A')).toBeCloseTo(1 - SPEND, 12);
    expect(tvAppealMult(settled(1, 'dirty'), 'w2', 'w1', 'A')).toBeCloseTo(1 - SPEND_DIRTY, 12);
    expect(SPEND_DIRTY).toBeLessThan(SPEND);
    expect(tvAppealMult(settled(2), 'w1', 'w2', 'B')).toBeCloseTo(1 - SPEND * 0.55 * AFTERGLOW[1], 12);
    expect(AFTERGLOW).toHaveLength(2);
    for (const finish of ['dq', 'draw', 'no_contest'] as const) expect(tvAppealMult(frozen([{ age: 1, pair: ['w1', 'w2'], finish, interview: null, talk: 0 }]), 'w1', 'w2', 'A')).toBeCloseTo(1 + BUILD, 12);
    // Another pairing isn't touched by it.
    expect(tvAppealMult(settled(1), 'w1', 'w3', 'A')).toBe(1);
  });

  it('sells the interviewed wrestler\'s next paid matches, by how well he talks', () => {
    expect(tvAppealMult(frozen([{ age: 1, pair: null, finish: null, interview: 'w3', talk: 0.8 }]), 'w3', 'w4', 'A')).toBeCloseTo(1 + SELL * 0.8, 12);
  });
});

describe('local recognition', () => {
  const tv = deal();
  it('grows where the signal reaches, more for the winner, with diminishing returns', () => {
    const e = ep({ bout: { matchId: 'm', wrestlers: ['w1', 'w2'], winnerId: 'w1', finish: 'clean', starsRaw: 4, decisive: true } });
    const r1 = nextRecognition(tv, e);
    expect(Object.keys(r1.w1!)).toEqual(['A', 'B', 'C']);
    expect(r1.w1!.A).toBeGreaterThan(r1.w2!.A!);
    expect(r1.w1!.A).toBeGreaterThan(r1.w1!.B!);
    const r2 = nextRecognition({ ...tv, recognition: r1 }, e);
    expect(r2.w1!.A! - r1.w1!.A!).toBeLessThan(r1.w1!.A!);
  });

  it('fades off the air, and is dropped once it\'s negligible', () => {
    const r = nextRecognition({ ...tv, recognition: { w1: { A: 0.4, B: 0.004 } } }, null);
    expect(r).toEqual({ w1: { A: Math.round(0.4 * (1 - FADE) * 10_000) / 10_000 } });
  });

  it('comes from an interview by the talk', () => {
    const r = nextRecognition(tv, ep({ interview: { wrestlerId: 'w5', talk: 0.9 } }));
    expect(r.w5!.A).toBeGreaterThan(0);
    expect(nextRecognition(tv, ep({ interview: { wrestlerId: 'w5', talk: 0.3 } })).w5!.A).toBeLessThan(r.w5!.A!);
  });
});

describe('the station\'s judgment', () => {
  it('judges the last six episodes, with the first for the trend', () => {
    const rising = [2, 6, 10, 14, 18, 22, 26, 30].map((audience, k) => ep({ week: k + 1, audience }));
    const s = stationScore(rising);
    expect(s.score).toBe(20);
    expect(s.late).toBe(20);
    expect(s.early).toBe(8);
    expect(stationScore(rising.slice(0, 4))).toMatchObject({ score: 8, early: 4, episodes: 4 });
    expect(stationScore([]).episodes).toBe(0);
  });
});

describe('the renewal count', () => {
  // A pilot from week 15 decided at the end of week 26: weeks 21–26 are judged, 15–20 are auditions.
  const aired = (to: number, audience = (w: number) => (w === 20 ? 21.6 : 20.86)) => Array.from({ length: to - 14 }, (_, k) => ep({ week: 15 + k, audience: audience(15 + k) }));
  const pilot = (to: number) => ({ status: 'pilot', from: 15, decide: 26, episodes: aired(to), reviews: [] }) as unknown as Parameters<typeof renewalCount>[0];
  it('counts only the judged weeks, so an audition never moves the average', () => {
    const r = renewalCount(pilot(25), 26)!;
    expect(r.counted.map((e) => e.week)).toEqual([21, 22, 23, 24, 25]);
    expect(r.auditions.map((e) => e.week)).toEqual([15, 16, 17, 18, 19, 20]);
    expect(r.average).toBe(20.86);
    expect(r.toCome).toBe(1);
    expect(r.need).toBe(18.7);
  });
  it('leaves all six to come before the judging starts', () => {
    const r = renewalCount(pilot(17), 18)!;
    expect(r.counted).toEqual([]);
    expect(r.average).toBeNull();
    expect(r.toCome).toBe(6);
    expect(r.need).toBe(20.5);
  });
  it('has nothing pending once the station has decided', () => {
    expect(renewalCount({ ...pilot(26), status: 'passed' } as Parameters<typeof renewalCount>[0], 27)).toBeNull();
  });
});

describe('a world with a deal', () => {
  const base = generateWorld(id(7), c);

  it('is unchanged by a deal that hasn\'t aired yet, apart from the offer', () => {
    const plain = tick(base, { constants: c, hooks: DEFAULT_HOOKS });
    const tv = tick(withTv(base, deal(3)), { constants: c, hooks: DEFAULT_HOOKS });
    expect(tv.events.filter((e) => e.type === 'tv_offer')).toHaveLength(0);
    expect(tv.ledger).toEqual(plain.ledger);
    expect(tv.events).toEqual(plain.events);
    const offered = tick(withTv(base, deal(2)), { constants: c, hooks: DEFAULT_HOOKS });
    expect(offered.events.filter((e) => e.type === 'tv_offer')).toHaveLength(1);
    expect(offered.events.filter((e) => e.type !== 'tv_offer').map((e) => ({ ...e, id: null }))).toEqual(plain.events.map((e) => ({ ...e, id: null })));
    expect({ ...tv.world, tv: undefined }).toEqual({ ...plain.world, tv: undefined });
  });

  it('airs a weekly episode from the loop card, pays production, and is judged at the end of the pilot', () => {
    const { world, weeks } = run(withTv(base, deal(2)), 10);
    const episodes = weeks.flatMap((r) => r.events.filter((e) => e.type === 'tv_episode'));
    const tv = world.tv!;
    const renewed = tv.status === 'renewed';
    expect(tv.status).not.toBe('pilot');
    expect(tv.episodes.map((e) => e.week)).toEqual(renewed ? [2, 3, 4, 5, 6, 7, 8, 9, 10] : [2, 3, 4, 5, 6]);
    expect(episodes).toHaveLength(tv.episodes.length);
    for (const r of weeks) {
      const week = r.summary.calendar.week;
      const e = tv.episodes.find((x) => x.week === week);
      const loop = r.summary.cards.loop;
      expect(r.ledger.filter((l) => l.account === 'tv_production').map((l) => l.amount)).toEqual(e ? [-15_000] : []);
      expect(r.ledger.filter((l) => l.account === 'tv_rights').map((l) => l.amount)).toEqual(e ? [week > 6 ? 25_000 : 10_000] : []);
      if (!e) continue;
      expect(e.pickedBy).toBe('booker');
      if (e.bout) expect(loop.matches.some((m) => m.id === e.bout!.matchId)).toBe(true);
      if (e.interview) expect(loop.matches.some((m) => m.wrestlers.includes(e.interview!.wrestlerId))).toBe(true);
      expect(e.audience).toBeGreaterThan(0);
    }
    expect(tv.reviews.map((r) => [r.week, r.kind])).toEqual([[4, 'review'], [6, 'renewal']]);
    expect(tv.reviews[1]!.ok).toBe(renewed);
    expect(tv.reviews[1]!.bar).toBe(RENEW_BAR);
    // Recognition only where the signal reaches.
    const towns = new Set(Object.values(tv.recognition).flatMap((byTown) => Object.keys(byTown)));
    expect([...towns].sort()).toEqual(['A', 'B', 'C']);
  });

  it('features the owner\'s pick, and refuses one that isn\'t on the loop card', () => {
    const hooks = (pick: (card: { matches: ReadonlyArray<{ id: string; wrestlers: readonly [string, string] }> }) => { matchId: string | null; interview: string | null }): SimHooks =>
      ({ ...DEFAULT_HOOKS, chooseBroadcast: ({ card }) => pick(card) });
    const w = withTv(base, deal(1));
    const main = tick(w, { constants: c, hooks: hooks((card) => ({ matchId: card.matches.at(-1)!.id, interview: card.matches[0]!.wrestlers[0] })) });
    const e = main.world.tv!.episodes[0]!;
    expect(e.pickedBy).toBe('owner');
    expect(e.bout?.matchId).toBe(main.summary.cards.loop.matches.at(-1)!.id);
    expect(e.interview?.wrestlerId).toBe(main.summary.cards.loop.matches[0]!.wrestlers[0]);
    expect(() => tick(w, { constants: c, hooks: hooks(() => ({ matchId: 'nope', interview: null })) })).toThrow(DecisionRejected);
    expect(() => tick(w, { constants: c, hooks: hooks(() => ({ matchId: null, interview: 'nobody' })) })).toThrow(DecisionRejected);
  });

  it('runs the same twice', () => {
    expect(worldHash(run(withTv(base, deal(2)), 6).world)).toBe(worldHash(run(withTv(base, deal(2)), 6).world));
  });
});

describe('Wrestling on Channel 6', () => {
  it('starts a fresh territory at week 1 with the deal on the scenario\'s dates', () => {
    const { world, scenario } = startChannelSix(id(4), c, { economy: { version: 1 } });
    expect(world.week).toBe(0);
    expect(scenario).toMatchObject({ id: 'channel-6', startWeek: 1, endWeek: CHANNEL_SIX.endWeek, startCash: world.promotion!.cash });
    expect(world.tv).toMatchObject({ offered: 12, from: 14, review: 20, decide: 26, until: 38, status: 'pilot', episodes: [], reviews: [] });
    expect(world.tv!.station.reach).toEqual({ [world.towns[0]!.id]: 1, [world.towns[1]!.id]: 0.55, [world.towns[2]!.id]: 0.3 });
    expect(CHANNEL_SIX.pilotFee).toBeLessThan(CHANNEL_SIX.production);
    expect(CHANNEL_SIX.fee).toBeGreaterThanOrEqual(CHANNEL_SIX.production);
  });
});

describe('the broadcast at the desk (D172)', () => {
  /** Play a week by the session, taking every proposal but the broadcast, which `pick` may change. */
  const play = (world: World, pick?: (p: ReturnType<typeof bookerBroadcast>) => ReturnType<typeof bookerBroadcast>) => {
    let a: WeekAnswers = {};
    const kinds: string[] = [];
    for (let k = 0; k < 40; k++) {
      const s = stepWeek(world, c, a);
      if (s.kind === 'done') return { result: s.result, kinds, answers: a };
      if (s.kind !== 'decision') throw new Error(s.kind);
      const d = s.decision;
      kinds.push(d.kind);
      a = d.kind === 'owner' ? { ...a, owner: d.proposal } : d.kind === 'cards' ? { ...a, cards: d.proposal }
        : d.kind === 'broadcast' ? { ...a, broadcast: pick ? pick(d.proposal) : d.proposal }
        : d.kind === 'air' ? { ...a, air: d.proposal }
        : d.kind === 'refusal' ? { ...a, refusals: { ...a.refusals, [d.key]: d.proposal } }
        : d.kind === 'renewal' ? { ...a, renewals: { ...a.renewals, [d.key]: d.proposal } }
        : { ...a, recoveries: { ...a.recoveries, [d.key]: d.proposal } };
    }
    throw new Error('too many decisions');
  };
  const onAirWorld = () => withTv(generateWorld(id(6), c), deal(1));

  it('asks after the cards lock, with the booker\'s pick proposed and how each voice on the card talks', () => {
    let seen: Extract<ReturnType<typeof stepWeek>, { kind: 'decision' }>['decision'] | null = null;
    const r = play(onAirWorld(), (p) => p);
    expect(r.kinds.indexOf('broadcast')).toBeGreaterThan(r.kinds.indexOf('cards'));
    const s = stepWeek(onAirWorld(), c, { owner: r.answers.owner!, cards: r.answers.cards! });
    if (s.kind === 'decision') seen = s.decision;
    if (seen?.kind !== 'broadcast') throw new Error('no broadcast decision');
    const voices = [...new Set(seen.card.matches.flatMap((m) => [...m.wrestlers]))].sort();
    expect(Object.keys(seen.talk).sort()).toEqual(voices);
    expect(Object.values(seen.talk).every((x) => x >= 0 && x <= 1)).toBe(true);
    expect(seen.card.matches.some((m) => m.id === seen!.proposal.matchId)).toBe(true);
  });
  it('airs the booker\'s pick as his when kept, and the owner\'s when changed', () => {
    const kept = play(onAirWorld()).result.world.tv!.episodes[0]!;
    expect(kept.pickedBy).toBe('booker');
    const changed = play(onAirWorld(), () => ({ matchId: null, interview: null })).result.world.tv!.episodes[0]!;
    expect(changed).toMatchObject({ pickedBy: 'owner', bout: null, interview: null });
  });
  it('doesn\'t ask off the air', () => {
    expect(play(withTv(generateWorld(id(6), c), deal(5))).kinds).not.toContain('broadcast');
  });
});

describe('Wrestling on Channel 6\'s verdict (D172)', () => {
  it('is open until September\'s big show, then judges the renewal, the cash and the show\'s gross', () => {
    const start = startChannelSix(id(4), c, { economy: { version: 1 } });
    const mid = run(start.world, 20);
    expect(judgeChannelSix(start.scenario, mid.world, mid.weeks.at(-1)!.events).finished).toBe(false);
    const end = run(mid.world, CHANNEL_SIX.endWeek - 20);
    const v = judgeChannelSix(start.scenario, end.world, end.weeks.at(-1)!.events);
    expect(v.finished).toBe(true);
    expect(v.goals.map((g) => g.id)).toEqual(['renewed', 'cash', 'house']);
    const tv = end.world.tv!, show = end.weeks.at(-1)!.events.find((e) => e.type === 'show' && e.payload.kind !== 'loop')!;
    const gate = end.weeks.at(-1)!.events.find((e) => e.type === 'night_settled' && e.day === show.day)!.payload.gate as number;
    expect(v.goals[0]!.met).toBe(tv.status === 'renewed');
    expect(v.goals[1]!.met).toBe(end.world.promotion!.cash > start.scenario.startCash);
    expect(v.goals[2]!.met).toBe(gate >= CHANNEL_SIX.houseGate);
    expect(v.won).toBe(v.goals.every((g) => g.met));
  });
});

describe('the booker\'s pick before a big show (I234)', () => {
  const sameP = (x: readonly [string, string], y: readonly [string, string]) => (x[0] === y[0] && x[1] === y[1]) || (x[0] === y[1] && x[1] === y[0]);
  /** Channel 6 by the booker to September's big show: each episode with the pairs he protected that week. */
  const season = (seed: number) => {
    let world = startChannelSix(id(seed), c, { economy: { version: 1 } }).world;
    const weeks: Array<{ week: number; status: Television['status']; protect: Array<readonly [string, string]>; e: Episode | undefined }> = [];
    while (world.week < CHANNEL_SIX.endWeek) {
      const wk = world.week + 1, tv = world.tv!;
      const protect = protectedOnAir(tv, wk, world.towns[0]!.id, bookerViewOf(world, c)!.pairs);
      world = tick(world, { constants: c, hooks: DEFAULT_HOOKS }).world;
      weeks.push({ week: wk, status: tv.status, protect, e: world.tv!.episodes.find((x) => x.week === wk) });
    }
    return weeks;
  };

  it('protects nobody during the pilot, and once renewed only in the two weeks before a big show', () => {
    const weeks = season(2);
    for (const w of weeks) {
      if (w.status !== 'renewed') expect(w.protect).toEqual([]);
      const reaches = [1, 2].some((k) => calendarWeek(w.week + k).isBigShowWeek);
      if (!reaches) expect(w.protect).toEqual([]);
    }
  });

  it('never settles a protected pair on the air with a result', () => {
    let protectedWeeks = 0;
    for (const seed of [2, 3, 5, 8]) {
      for (const w of season(seed)) {
        if (!w.protect.length || !w.e) continue;
        protectedWeeks++;
        expect(w.protect).toHaveLength(2);
        const b = w.e.bout;
        expect(!!b && b.decisive && w.protect.some((p) => sameP(p, b.wrestlers))).toBe(false);
      }
    }
    expect(protectedWeeks).toBeGreaterThan(0);
  });
});

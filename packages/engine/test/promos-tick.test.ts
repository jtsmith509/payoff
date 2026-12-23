/**
 * The promo rules in the week (D211): what each promo does to its speaker's Star Power, the feud's heat, the target and
 * the grades; promo-only appearances; the before and after places; and a world without the rules playing as before.
 */
import { expectReplay } from './fixtures/replay';
import { describe, expect, it } from 'vitest';
import { earlierWorldJSON } from './fixtures/earlier-world';
import { constantsHash, loadPinnedConstants } from '@payoff/constants';
import {
  DEFAULT_HOOKS, ENGINE_VERSION, PROMO_AFTER_WIN, PROMO_BEFORE_LIFT, PROMO_REPEAT_FADE, PROMO_SHOWUP_SP, RULESET_VERSION, STANDARD_SCENARIO,
  cardMinutes, createDraftWorld, traitValue, generateDraftPool, greedyBooker, officeDraft, pairKey, positionLabel, showMinutes, tick,
  withPromos, worldHash,
  type Card, type MatchBooking, type MatchContext, type PromoEffect, type SegmentBooking, type SimHooks, type TickResult,
  type WeekCards, type World,
} from '../src/index';

const c = loadPinnedConstants();
const id = (seed: number) => ({ seed, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(c) });
const draft = (seed = 7): World => {
  const pool = generateDraftPool(id(seed), c);
  return createDraftWorld(pool, officeDraft(pool, 'booker'), c, { halls: true, admission: true, finishes: true });
};
const step = (world: World, hooks: SimHooks = DEFAULT_HOOKS) => tick(world, { constants: c, hooks });
const hooksWith = (add: (cards: WeekCards, week: number) => WeekCards): SimHooks => ({
  ...DEFAULT_HOOKS,
  bookCards: (input) => add(greedyBooker(input.view, input.constants, input.rng), input.calendar.week),
});
/** A card with these promos in place of the booker's, its last bout shortened if they'd run it over the show. */
const withSegs = (card: Card, segments: SegmentBooking[]): Card => {
  const matches = card.matches.map((m) => ({ ...m }));
  const over = () => cardMinutes({ matches, segments }, c) - showMinutes(card.kind, c);
  for (let k = matches.length - 1; over() > 0 && k >= 0; k--) matches[k] = { ...matches[k]!, minutes: Math.max(5, matches[k]!.minutes - over()) };
  return { ...card, matches, segments };
};
const effects = (r: TickResult): PromoEffect[] => r.events.filter((e) => e.type === 'promo_effect').map((e) => e.payload as unknown as PromoEffect);
const relOf = (world: World, a: string, b: string) => world.relationships.find((r) => r.key === pairKey(a, b))!;
const tone = (world: World, x: string) => (world.wrestlers[x]!.alignment === 'face' ? 'over' : 'heat') as 'over' | 'heat';
const booked = (cards: WeekCards) => new Set([cards.loop, cards.big].flatMap((cd) => (cd ? cd.matches.flatMap((m) => [...m.wrestlers]) : [])));
const men = (world: World) => world.promotion!.roster.filter((x) => world.wrestlers[x]!.status === 'active' && world.characters[x]!.division !== 'women');

const W = (() => { let w = withPromos(draft()); for (let k = 0; k < 3; k++) w = step(w).world; return w; })();
/** The loop's bout whose pair is a running program as the week begins, and the speaker and rival in it. */
const rivalBout = (cards: WeekCards): MatchBooking => {
  const m = cards.loop.matches.find((x) => relOf(W, x.wrestlers[0], x.wrestlers[1]).program);
  if (!m) throw new Error('no running program on the loop card');
  return m;
};
/** One week from W with these loop promos (in place of the booker's). */
const weekWith = (mk: (cards: WeekCards) => SegmentBooking[], world = W, hooks: Partial<SimHooks> = {}) => {
  let cards0: WeekCards | undefined;
  const r = step(world, { ...hooksWith((cards) => { cards0 = cards; return { ...cards, loop: withSegs(cards.loop, mk(cards)) }; }), ...hooks });
  return { r, cards: cards0! };
};

describe('a world without the rules', () => {
  it('hashes as before', () => {
    let w = draft(7);
    for (let k = 0; k < 10; k++) w = step(w).world;
    const { identity: _i, ...x } = w;
    expectReplay(earlierWorldJSON(x), 'e18ef020167fd2a6267ffddac78850a2ecb6bc4e4e8d485f41e597911886d2cd');
  });
});

describe('the dilemma: selling the match or himself', () => {
  const run = (focus: 'self' | 'match' | null, aimed = true) => weekWith((cards) => {
    const m = rivalBout(cards);
    const [a, b] = m.wrestlers;
    return focus ? [{ id: 'p1', wrestlerId: a, ...(aimed ? { targetId: b } : {}), focus, tone: tone(W, a), at: { before: m.id } }] : [];
  });
  const none = run(null), match = run('match'), self = run('self'), selfAlone = run('self', false);
  const [a, b] = rivalBout(match.cards).wrestlers;
  const eM = effects(match.r).find((e) => e.segmentId === 'p1')!, eS = effects(self.r).find((e) => e.segmentId === 'p1')!;

  it('a match push builds the feud and gives the speaker a little', () => {
    expect(relOf(match.r.world, a, b).heat!.exponent).toBeGreaterThan(relOf(none.r.world, a, b).heat!.exponent);
    expect(eM.ran).toBe(true);
    expect(eM.feud).toBe('built');
    expect(eM.starPower).toBeGreaterThan(0);
    expect(eM.starPower).toBeLessThan(eS.starPower);
    expect(eM.targetStarPower).toBe(0);
  });

  it('a self push gives the speaker more, the feud nothing and the rival less', () => {
    expect(relOf(self.r.world, a, b).heat!.exponent).toBeLessThan(relOf(match.r.world, a, b).heat!.exponent);
    expect(relOf(self.r.world, a, b).heat!.exponent).toBeLessThan(relOf(none.r.world, a, b).heat!.exponent);
    expect(eS.feud).toBe('cooled');
    expect(eS.targetStarPower).toBeCloseTo(-PROMO_SHOWUP_SP * eS.starPower, 9);
    // Against the same self push aimed at nobody: the rival's loss is the shown-up share (less the week's own Star Power fade).
    const lost = self.r.world.wrestlers[b]!.starPower - selfAlone.r.world.wrestlers[b]!.starPower;
    expect(lost / eS.targetStarPower).toBeGreaterThan(0.98);
    expect(lost / eS.targetStarPower).toBeLessThanOrEqual(1 + 1e-9);
    expect(relOf(self.r.world, a, b).program!.weeks).toBe(relOf(match.r.world, a, b).program!.weeks);
  });

  it('a self push at a non-rival costs the target nothing', () => {
    const r = weekWith((cards) => {
      const [x] = rivalBout(cards).wrestlers;
      const other = cards.loop.matches.flatMap((m) => [...m.wrestlers]).find((y) => y !== x && !relOf(W, x, y).program && W.characters[y]!.division === W.characters[x]!.division)!;
      return [{ id: 'p1', wrestlerId: x, targetId: other, focus: 'self', tone: tone(W, x) }];
    });
    const e = effects(r.r).find((x) => x.segmentId === 'p1')!;
    expect(e.ran).toBe(true);
    expect(e.targetStarPower).toBe(0);
    expect(e.feud).toBe('none');
  });
});

describe('repetition', () => {
  it('repeat self pushes fade, and a week without one clears the count', () => {
    let w = W;
    let speaker = '';
    for (let k = 0; k < 3; k++) {
      const seg = (cards: WeekCards): SegmentBooking[] => {
        speaker ||= men(w).find((x) => !booked(cards).has(x))!;
        return [{ id: `p${k}`, wrestlerId: speaker, focus: 'self', tone: tone(w, speaker) }];
      };
      const r = weekWith(seg, w);
      // The same week with no streak behind him: the k-th in a row pays PROMO_REPEAT_FADE^k of it.
      const { selfPromos: _s, ...fresh } = w.wrestlers[speaker] ?? ({} as World['wrestlers'][string]);
      const r0 = k === 0 ? r : weekWith(seg, { ...w, wrestlers: { ...w.wrestlers, [speaker]: fresh as World['wrestlers'][string] } });
      expect(effects(r.r)[0]!.starPower / effects(r0.r)[0]!.starPower).toBeCloseTo(PROMO_REPEAT_FADE ** k, 9);
      w = r.r.world;
      expect(w.wrestlers[speaker]!.selfPromos).toBe(k + 1);
    }
    w = weekWith(() => [], w).r.world;
    expect(w.wrestlers[speaker]!.selfPromos).toBeUndefined();
  });

  it('working the main event clears the count', () => {
    let main = '';
    const r = step(W, hooksWith((cards) => {
      const ms = cards.loop.matches;
      main = ms[ms.findIndex((_, i) => positionLabel(i, ms.length) === 'main')]!.wrestlers[0];
      return { ...cards, loop: withSegs(cards.loop, [{ id: 'p1', wrestlerId: main, focus: 'self', tone: tone(W, main) }]) };
    }));
    // Primed: two in a row behind him.
    const primed: World = { ...W, wrestlers: { ...W.wrestlers, [main]: { ...W.wrestlers[main]!, selfPromos: 2 } } };
    const r2 = step(primed, hooksWith((cards) => ({ ...cards, loop: withSegs(cards.loop, [{ id: 'p1', wrestlerId: main, focus: 'self', tone: tone(W, main) }]) })));
    expect(r.world.wrestlers[main]!.selfPromos).toBeUndefined();
    expect(r2.world.wrestlers[main]!.selfPromos).toBeUndefined();
    // His third in a row paid less than a first.
    expect(effects(r2)[0]!.starPower).toBeLessThan(effects(r)[0]!.starPower);
  });
});

describe('tone builds grades', () => {
  it('off-side tone builds the other grade and dips his own', () => {
    const faces = men(W).filter((x) => W.wrestlers[x]!.alignment === 'face');
    const f = faces.sort((x, y) => traitValue(W.characters[y]!, 'charisma') - traitValue(W.characters[x]!, 'charisma'))[0]!;
    let on = W, off = W;
    let faceDrivers = 0;
    for (let k = 0; k < 6; k++) {
      on = step(on).world;
      const r = weekWith(() => [{ id: `p${k}`, wrestlerId: f, focus: 'self', tone: 'heat' }], off);
      off = r.r.world;
      const e = effects(r.r)[0]!;
      expect(e.heel).toBeGreaterThan(0);
      faceDrivers += e.face;
    }
    expect(off.wrestlers[f]!.grades.heel.value).toBeGreaterThan(on.wrestlers[f]!.grades.heel.value);
    expect(faceDrivers).toBeLessThan(0);
  });
});

describe('promo-only appearances', () => {
  it('a promo-only speaker runs, is paid as the opener and counts as booked', () => {
    let x = '';
    const { r } = weekWith((cards) => {
      x = men(W).find((y) => !booked(cards).has(y))!;
      return [{ id: 'p1', wrestlerId: x, focus: 'self', tone: tone(W, x) }];
    });
    const e = effects(r)[0]!;
    expect(e.ran).toBe(true);
    expect(e.starPower).toBeGreaterThan(0);
    expect(r.ledger.filter((l) => l.account === 'payoff' && l.party === x).length).toBeGreaterThan(0);
    expect(r.world.wrestlers[x]!.weeksUnbooked).toBe(0);
    expect(r.world.wrestlers[x]!.careerMatches).toBe(W.wrestlers[x]!.careerMatches);
  });

  it("a promo-only speaker out tonight doesn't run", () => {
    // A big-show week: he works the loop, is hurt on his first night, and was booked for a promo only on the Saturday.
    let w = W;
    let res: { r: TickResult } | null = null;
    for (let k = 0; k < 8 && !res; k++) {
      let hurt = '';
      let first: string | undefined;
      const hooks: SimHooks = {
        ...hooksWith((cards) => {
          if (!cards.big) return cards;
          // The loop's first man; if he's on the Saturday too, a spare from his division takes his bout there.
          const x = cards.loop.matches[0]!.wrestlers[0];
          const onBig = new Set(cards.big.matches.flatMap((m) => [...m.wrestlers]));
          let big = cards.big;
          if (onBig.has(x)) {
            const spare = w.promotion!.roster.find((y) => y !== x && !onBig.has(y) && w.wrestlers[y]!.status === 'active' && !w.wrestlers[y]!.attraction && w.characters[y]!.division === w.characters[x]!.division);
            if (!spare) return cards;
            big = { ...big, matches: big.matches.map((m) => (m.wrestlers.includes(x) ? { ...m, wrestlers: m.wrestlers.map((y) => (y === x ? spare : y)) as unknown as typeof m.wrestlers, plannedWinner: m.plannedWinner === x ? spare : m.plannedWinner, title: undefined } : m)) };
          }
          hurt = x;
          return { ...cards, big: withSegs(big, [{ id: 'p1', wrestlerId: hurt, focus: 'self', tone: tone(w, hurt) }]) };
        }),
        rollInjuries: ({ match, night }) => (hurt && match.wrestlers.includes(hurt) && (first ??= night.day) === night.day ? [{ wrestlerId: hurt, drop: 12 }] : []),
      };
      const r = step(w, hooks);
      if (hurt) res = { r };
      w = r.world;
    }
    const e = effects(res!.r).find((x) => x.segmentId === 'p1')!;
    expect(e.ran).toBe(false);
    expect(e.starPower).toBe(0);
    expect(e.face).toBe(0);
    expect(e.heel).toBe(0);
  });
});

describe('placement', () => {
  it('before lift: the anchored bout runs with PROMO_BEFORE_LIFT, the others without', () => {
    const lifts = new Map<string, number | undefined>();
    let anchor = '';
    weekWith((cards) => {
      const m = rivalBout(cards);
      anchor = m.id;
      return [{ id: 'p1', wrestlerId: m.wrestlers[0], targetId: m.wrestlers[1], focus: 'match', tone: tone(W, m.wrestlers[0]), at: { before: m.id } }];
    }, W, { resolveMatch: (ctx: MatchContext) => { lifts.set(ctx.match.id, ctx.heatLift); return DEFAULT_HOOKS.resolveMatch(ctx); } });
    expect(lifts.get(anchor)).toBe(PROMO_BEFORE_LIFT);
    for (const [k, v] of lifts) if (k !== anchor) expect(v).toBeUndefined();
  });

  it('after a win and after a loss', () => {
    const afterOf = (who: 0 | 1, focus: 'self' | 'match', at: boolean) => weekWith((cards) => {
      const m = rivalBout(cards);
      const sp = m.wrestlers[who], tg = m.wrestlers[1 - who]!;
      return [{ id: 'p1', wrestlerId: sp, targetId: tg, focus, tone: focus === 'match' ? 'heat' : tone(W, sp), ...(at ? { at: { after: m.id } } : {}) }];
    });
    const m = rivalBout(afterOf(0, 'self', false).cards);
    const win = m.plannedWinner === m.wrestlers[0] ? 0 : 1;
    const placed = effects(afterOf(win, 'self', true).r)[0]!, loose = effects(afterOf(win, 'self', false).r)[0]!;
    expect(placed.at).toBe('after');
    expect(placed.starPower / loose.starPower).toBeCloseTo(PROMO_AFTER_WIN, 1);
    const lose = (1 - win) as 0 | 1;
    const [x, y] = m.wrestlers;
    const lossPlaced = afterOf(lose, 'match', true).r.world, lossLoose = afterOf(lose, 'match', false).r.world;
    expect(relOf(lossPlaced, x, y).heat!.exponent).toBeGreaterThan(relOf(lossLoose, x, y).heat!.exponent);
  });

  it('anchor pulled tonight keeps the promo, drops the placement', () => {
    // A promo-only speaker sells the anchored bout by aiming at one of its two, who is hurt on the first night. From then
    // on the promo runs aimed at nobody, and lifts the bout only on a night its speaker or target is in it.
    let first: string | undefined;
    let pair: readonly [string, string] = ['', ''];
    let anchor = '', x = '';
    const nights: Array<{ lift: number | undefined; ws: readonly string[] }> = [];
    const { r } = weekWith((cards) => {
      const m = rivalBout(cards);
      pair = m.wrestlers; anchor = m.id;
      x = men(W).find((y) => !booked(cards).has(y) && W.characters[y]!.division === W.characters[pair[1]]!.division)!;
      return [{ id: 'p1', wrestlerId: x, targetId: pair[1], focus: 'match', tone: tone(W, x), at: { before: m.id } }];
    }, W, {
      rollInjuries: ({ match, night }) => (match.id === anchor && (first ??= night.day) === night.day ? [{ wrestlerId: pair[1], drop: 12 }] : []),
      resolveMatch: (ctx: MatchContext) => { if (ctx.match.id === anchor) nights.push({ lift: ctx.heatLift, ws: ctx.match.wrestlers }); return DEFAULT_HOOKS.resolveMatch(ctx); },
    });
    const e = effects(r).find((y) => y.segmentId === 'p1')!;
    expect(nights.length).toBeGreaterThan(1);
    expect(nights[0]!.lift).toBe(PROMO_BEFORE_LIFT);
    for (const n of nights.slice(1)) expect(n.lift !== undefined).toBe(n.ws.includes(x) || n.ws.includes(pair[1]));
    expect(e.ran).toBe(true);
    expect(e.nights).toBe(nights.length);
  });
});

describe('replay', () => {
  it('owner promos replay to the same world', () => {
    const run = (roundTrip: boolean) => {
      let w = W;
      for (let k = 0; k < 4; k++) {
        w = weekWith((cards) => {
          const m = cards.loop.matches[0]!;
          return [{ id: `p${k}`, wrestlerId: m.wrestlers[0], targetId: m.wrestlers[1], focus: k % 2 ? 'self' : 'match', tone: 'heat', at: { after: m.id } }];
        }, w).r.world;
        if (roundTrip && k === 1) w = JSON.parse(JSON.stringify(w)) as World;
      }
      return worldHash(w);
    };
    expect(run(true)).toBe(run(false));
  });
});

describe("the booker's view in the week", () => {
  it('carries the rules and a self-push streak, so his loop promos name their focus and tone', () => {
    let seen: { promos?: true; streak?: number } | undefined;
    const x = men(W)[0]!;
    const world: World = { ...W, wrestlers: { ...W.wrestlers, [x]: { ...W.wrestlers[x]!, selfPromos: 2 } } };
    let cards: WeekCards | undefined;
    step(world, { ...DEFAULT_HOOKS, bookCards: (input) => {
      seen = { ...(input.view.promos ? { promos: input.view.promos } : {}), ...(input.view.roster.find((r) => r.id === x)?.selfPromos !== undefined ? { streak: input.view.roster.find((r) => r.id === x)!.selfPromos } : {}) };
      cards = DEFAULT_HOOKS.bookCards(input);
      return cards;
    } });
    expect(seen).toEqual({ promos: true, streak: 2 });
    const segs = cards!.loop.segments ?? [];
    expect(segs.length).toBeGreaterThan(0);
    for (const s of segs) expect(s.focus && s.tone).toBeTruthy();
  });
});

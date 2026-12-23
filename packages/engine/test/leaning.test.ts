/**
 * The booker leans toward a named town (I418): on the draws he already made, never past 3% of the expected crowd, only
 * on the card that town will see, and never over the owner's own choices.
 */
import { describe, expect, it } from 'vitest';
import { constantsHash, loadPinnedConstants } from '@payoff/constants';
import {
  DEFAULT_HOOKS, ENGINE_VERSION, RULESET_VERSION, RngStream, STANDARD_SCENARIO, TASTE, TASTE_OF, cardMinutes, cardTaste, createDraftWorld, draftContracts, drawFactor,
  generateDraftPool, greedyBooker, leaningFor, nameTown, officeDraft, pairKey, showMinutes, stepWeek, takeProposal, tastePoints, tasteShare, tick, withTvMarket,
  type BookerView, type Card, type Leaning, type RngStreamState, type SimHooks, type Taste, type TownTaste, type WeekAnswers, type WeekCards, type World,
} from '../src/index';

const c = loadPinnedConstants();
const economy = { version: 1 } as const;
const draft = (seed: number): World => {
  const pool = generateDraftPool({ seed, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(c) }, c);
  return withTvMarket(createDraftWorld(pool, officeDraft(pool, 'booker', draftContracts(pool, c, economy)), c, {
    title: true, economy, style: { featureStyle: 'balanced', rosterStyle: 'mixed' }, premises: true, presence: true, townMemory: true, styleFit: true, settledMemory: true,
    halls: true, admission: true, finishes: true, feuds: true, promos: true, promoEnds: true, starPowerRules: 'walk-v1', repeatRules: 'rotate-v1', nightRules: 'night-v1', townRules: 'tastes-v1',
  }));
};
const TASTES = Object.keys(TASTE_OF) as Taste[];
type Rng = RngStream;
type Input = Parameters<SimHooks['bookCards']>[0];
/** Books one week on the stream as it stood, so every way of booking it starts from the same draws. */
const bookOn = (input: Input, state: RngStreamState, view: BookerView): { cards: WeekCards; after: RngStreamState } => {
  const rng = new RngStream(state);
  return { cards: greedyBooker(view, input.constants, rng, input.check), after: rng.snapshot() };
};
/** Runs a career on the plain card, handing each week to `look` before it's played. */
function career(w: World, weeks: number, look: (input: Input, state: RngStreamState, world: World) => void): World {
  for (let k = 0; k < weeks; k++) {
    const before = w;
    w = tick(w, { constants: c, hooks: { ...DEFAULT_HOOKS, bookCards: (input) => {
      const state = (input.rng as Rng).snapshot();
      look(input, state, before);
      const { leaning: _l, keep: _k, ...plain } = input.view;
      return greedyBooker(plain, input.constants, input.rng);
    } } }).world;
  }
  return w;
}
const bare = ({ notes: _n, lean: _l, ...x }: WeekCards): WeekCards => x;
const keyOf = (m: Card['matches'][number]) => pairKey(m.wrestlers[0], m.wrestlers[1]);
const whole = (m: Card['matches'][number]) => { const { id: _i, minutes: _m, ...x } = m; return x; };

describe('what a town asks for', () => {
  it('leans toward its love and away from its hate', () => {
    expect(leaningFor({ love: 'fight', hate: 'talk' })).toEqual({ style: -1, talk: -1 });
    expect(leaningFor({ love: 'faces', hate: 'fresh' })).toEqual({ side: 1, story: 1 });
  });

  it('naming nobody books exactly the same card', () => {
    for (const seed of [1, 2]) {
      const w = draft(seed), named = nameTown(w, 'T-B', ['x']);
      expect(named.promotion!.winOver).toEqual({ town: 'T-B', keep: ['x'] });
      expect(nameTown(named, null)).toEqual(w);
      expect(() => nameTown(w, 'nowhere')).toThrow();
      career(nameTown(named, null), 4, ({ view }) => { expect(view.leaning).toBeUndefined(); expect(view.keep).toBeUndefined(); });
    }
  });

  it('a world without tastes has nobody to win over', () => {
    const { townRules: _t, ...w } = draft(1);
    expect(nameTown(w as World, 'T-B')).toEqual(w);
  });
});

describe('a leaned card', () => {
  const plain: number[][] = [], leaned: number[][] = [];
  const seen = { cards: 0, big: 0, changed: 0, over: [] as number[], stips: new Set<string | undefined>(), problems: [] as string[], drew: 0, noLean: 0, less: [] as string[] };
  {
    for (let seed = 1; seed <= 20; seed++) career(draft(seed), 12, (input, state) => {
      const base = bookOn(input, state, input.view);
      if (base.cards.lean) seen.noLean++;
      TASTES.forEach((t, k) => {
        const toward: Leaning = { [TASTE_OF[t].pair]: TASTE_OF[t].sign };
        const r = bookOn(input, state, { ...input.view, leaning: { toward, cards: 'both' } });
        seen.cards++;
        if (JSON.stringify(r.after) !== JSON.stringify(base.after)) seen.drew++;
        (plain[k] ??= []).push(tasteShare(t, cardTaste(input.view, base.cards.loop, c)));
        (leaned[k] ??= []).push(tasteShare(t, cardTaste(input.view, r.cards.loop, c)));
        if (r.cards.lean!.bouts.length) seen.changed++;
        // The whole week, each card counted from a full night of the opposite to a full night of what they want.
        const gives = (w: WeekCards) => (['loop', 'big'] as const).reduce((a, kind) => {
          const s = w[kind] && cardTaste(input.view, w[kind]!, c), other = TASTES.find((x) => TASTE_OF[x].pair === TASTE_OF[t].pair && x !== t)!;
          return s ? a + tasteShare(t, s, kind) - tasteShare(other, s, kind) : a;
        }, 0);
        if (gives(r.cards) < gives(base.cards) - 1e-9) seen.less.push(`${t} ${gives(base.cards)} → ${gives(r.cards)}`);
        for (const kind of ['loop', 'big'] as const) {
          const cd = r.cards[kind];
          if (!cd) continue;
          if (kind === 'big') seen.big++;
          seen.over.push(drawFactor(input.view, cd, base.cards[kind]!, c));
          if (cardMinutes(cd, c) > showMinutes(cd.kind, c)) seen.problems.push(`${cd.id} runs long`);
          if (cd.matches.length !== base.cards[kind]!.matches.length) seen.problems.push(`${cd.id} has ${cd.matches.length} matches`);
        }
        try { input.check!(r.cards); } catch (e) { seen.problems.push(String(e)); }
        if (t === 'fight') for (const m of r.cards.loop.matches) seen.stips.add(m.stip);
      });
    });
  }
  const mean = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;

  it('never moves the draws, and is always legal', () => {
    expect(seen.cards).toBe(20 * 12 * 10);
    expect(seen.big).toBeGreaterThan(500);
    expect(seen.noLean).toBe(0);
    expect(seen.drew).toBe(0);
    expect(seen.problems).toEqual([]);
  });

  it('moves the card toward the town, whatever it wants', () => {
    TASTES.forEach((t, k) => expect(mean(leaned[k]!), t).toBeGreaterThan(mean(plain[k]!) + 0.02));
    expect(seen.changed).toBeGreaterThan(seen.cards / 3);
  });

  it('never gives the town less than his usual week does', () => {
    expect(seen.less).toEqual([]);
  });

  it('weighs its love and its hate at what each is worth to it', () => {
    const worse: string[] = [];
    let better = 0;
    for (let seed = 1; seed <= 8; seed++) career(draft(seed), 12, (input, state) => {
      const base = bookOn(input, state, input.view).cards.loop, week = input.view.calendar.week;
      for (let k = 0; k < 6; k++) {
        const taste: TownTaste = { love: TASTES[(seed + week + k) % 10]!, hate: TASTES[(seed * 3 + week * 7 + k * 3) % 10]! };
        if (TASTE_OF[taste.love].pair === TASTE_OF[taste.hate].pair) continue;
        const lean = bookOn(input, state, { ...input.view, leaning: { toward: leaningFor(taste), cards: 'loop', taste } }).cards.loop;
        const [was, now] = [base, lean].map((cd) => tastePoints(taste, cardTaste(input.view, cd, c))) as [number, number];
        if (now < was - 1e-9) worse.push(`${taste.love}/${taste.hate} ${was.toFixed(3)} → ${now.toFixed(3)}`);
        else if (now > was + 1e-9) better++;
      }
    });
    expect(worse).toEqual([]);
    expect(better).toBeGreaterThan(200);
  });

  it('never gives up more than 3% of the expected crowd', () => {
    expect(Math.min(...seen.over)).toBeGreaterThanOrEqual(TASTE.GIVE);
  });

  it('books no No DQ or cage on the road to win a town', () => {
    expect([...seen.stips].filter((s) => s !== undefined && s !== 'falls')).toEqual([]);
  });
});

describe('what he leaves alone', () => {
  it('leans only the card the town will see on a big week', () => {
    let big = 0, moved = 0;
    for (let seed = 1; seed <= 6; seed++) for (const town of ['T-A', 'T-B']) career(nameTown(draft(seed), town), 8, (input, state) => {
      const { leaning, ...view } = input.view;
      const base = bookOn(input, state, view).cards, lean = bookOn(input, state, input.view).cards;
      expect(leaning!.cards).toBe(town === 'T-A' && base.big ? 'big' : 'loop');
      if (!base.big) return;
      big++;
      if (town === 'T-A') { expect(lean.loop).toEqual(base.loop); expect(bare(lean).feuds).toEqual(bare(base).feuds); } else expect(lean.big).toEqual(base.big);
      if (JSON.stringify(bare(lean)) !== JSON.stringify(bare(base))) moved++;
      // What his usual card gives, on the card he leaned, and how hard he leaned: 0 only when the week stands as it was.
      expect(lean.lean!.was).toEqual({ [leaning!.cards]: cardTaste(input.view, base[leaning!.cards as 'loop' | 'big']!, c) });
      expect(lean.lean!.k === 0).toBe(JSON.stringify(bare(lean)) === JSON.stringify(bare(base)));
    });
    expect(big).toBe(24);
    expect(moved).toBeGreaterThan(10);
  });

  it('leaves the owner’s feuds, pinned wrestlers, blowoffs and title matches alone', () => {
    let owned = 0, pinned = 0, blown = 0, titled = 0, promos = 0;
    for (let seed = 1; seed <= 10; seed++) {
      let w = draft(seed);
      // Two feuds the owner started: the first two pairings across the alignments on the first card.
      const start = greedyBookerOf(w).matches.filter((m) => w.wrestlers[m.wrestlers[0]]!.alignment !== w.wrestlers[m.wrestlers[1]]!.alignment).slice(0, 2).map((m) => [...m.wrestlers].sort() as [string, string]);
      w = { ...w, relationships: w.relationships.map((r) => (start.some(([a, b]) => r.a === a && r.b === b) ? { ...r, program: { startWeek: 1, weeks: 1, by: 'owner' as const } } : r)) } as World;
      const mine = new Set(start.flat()), pin = w.promotion!.roster.filter((x) => !mine.has(x)).slice(0, 2);
      TASTES.filter((_, k) => k % 2 === seed % 2).forEach((t) => career(nameTown(w, 'T-B', pin), 8, (input, state) => {
        const { leaning: _l, ...view } = input.view;
        const toward: Leaning = { [TASTE_OF[t].pair]: TASTE_OF[t].sign };
        const base = bookOn(input, state, view).cards, lean = bookOn(input, state, { ...view, leaning: { toward, cards: 'both' } }).cards;
        const ownerNow = [...view.pairs.values()].filter((p) => p.program?.by === 'owner').flatMap((p) => [p.a, p.b]);
        for (const kind of ['loop', 'big'] as const) for (const m of base[kind]?.matches ?? []) {
          const [isOwned, isPinned] = [m.wrestlers.some((x) => ownerNow.includes(x)), m.wrestlers.some((x) => pin.includes(x))];
          if (!isOwned && !isPinned && !m.blowoff && !m.title) continue;
          const now = lean[kind]!.matches.find((x) => keyOf(x) === keyOf(m));
          expect(now && whole(now), `seed ${seed} ${t} ${m.id}`).toEqual(whole(m));
          owned += Number(isOwned); pinned += Number(isPinned); blown += Number(!!m.blowoff); titled += Number(!!m.title);
        }
        const speak = (cards: WeekCards) => (cards.loop.segments ?? []).filter((s) => [s.wrestlerId, s.targetId].some((x) => x !== undefined && (ownerNow.includes(x) || pin.includes(x)))).map((s) => `${s.wrestlerId}>${s.targetId}`).sort();
        expect(speak(lean)).toEqual(speak(base));
        promos += speak(base).length;
      }));
    }
    for (const n of [owned, pinned, titled, promos]) expect(n).toBeGreaterThan(50);
    expect(blown).toBeGreaterThan(5);
  });

  it('still books a legal card with nobody to lean on, and says who is short', () => {
    career(draft(3), 2, (input, state) => {
      const faces = { ...input.view, roster: input.view.roster.map((r) => ({ ...r, alignment: 'face' as const })) };
      const a = bookOn(input, state, { ...faces, leaning: { toward: { side: -1 }, cards: 'loop' } }).cards;
      input.check!(a);
      expect(a.lean!.short).toBe('side');
      const two = { ...input.view, roster: input.view.roster.map((r, k) => ({ ...r, ringStyle: k < 2 ? 'brawler' as const : 'technical' as const })) };
      const b = bookOn(input, state, { ...two, leaning: { toward: { style: -1 }, cards: 'loop' } }).cards;
      input.check!(b);
      expect(b.lean!.short).toBe('style');
      expect(bookOn(input, state, { ...two, leaning: { toward: { style: 1 }, cards: 'loop' } }).cards.lean!.short).toBeUndefined();
    });
  });

  it('names what he did and the matches he changed', () => {
    let named = 0;
    career(draft(5), 8, (input, state) => {
      const base = bookOn(input, state, input.view).cards, lean = bookOn(input, state, { ...input.view, leaning: { toward: { talk: 1, side: -1 }, cards: 'loop' } }).cards;
      const s0 = cardTaste(input.view, base.loop, c), s1 = cardTaste(input.view, lean.loop, c);
      expect(lean.lean!.did.includes('talk')).toBe(s1.talk - s0.talk >= 0.25);
      for (const id of lean.lean!.bouts) { const m = lean.loop.matches.find((x) => x.id === id)!; const was = base.loop.matches.find((x) => x.id === id); expect(was && keyOf(was) === keyOf(m) && was.plannedWinner === m.plannedWinner).toBeFalsy(); }
      if (lean.lean!.did.includes('talk')) named++;
      expect(lean.loop.segments!.length).toBeLessThanOrEqual(5);
    });
    expect(named).toBeGreaterThan(5);
  });
});

describe('the week as the owner plays it', () => {
  it('tells the owner what he did, and keeps it out of the cards he approves', () => {
    const w = nameTown(draft(4), 'T-C');
    let answers: WeekAnswers = {};
    for (let k = 0; k < 40; k++) {
      const s = stepWeek(w, c, answers);
      if (s.kind === 'done') {
        expect(s.result.summary.cards).not.toHaveProperty('lean');
        expect(s.result.world.promotion!.winOver).toEqual({ town: 'T-C' });
        return;
      }
      if (s.kind !== 'decision') throw new Error(s.message);
      if (s.decision.kind === 'cards') {
        expect(s.decision.lean!.k).toBeGreaterThan(0);
        expect(s.decision.proposal).not.toHaveProperty('lean');
        expect(s.decision.fault).toBeUndefined();
      }
      answers = takeProposal(answers, s.decision);
    }
    throw new Error('the week never finished');
  });
});

/** The first week's road card as he'd book it. */
function greedyBookerOf(w: World): Card {
  let card: Card | undefined;
  tick(w, { constants: c, hooks: { ...DEFAULT_HOOKS, bookCards: (input) => { const cards = greedyBooker(input.view, input.constants, input.rng); card = cards.loop; return cards; } } });
  return card!;
}

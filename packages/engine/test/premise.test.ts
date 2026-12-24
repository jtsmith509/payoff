/**
 * Feud premises (D178, docs/LEVERAGE-PLAN.md slice 1): the fit tests, the weekly verdicts and their effect on the
 * chapter, the payoff at the blowoff, the tick's checks, the booker's pick and his route, and parity without the rules.
 */
import { describe, expect, it } from 'vitest';
import { constantsHash, loadPinnedConstants } from '@payoff/constants';
import {
  DEFAULT_HOOKS, ENGINE_VERSION, HARBOR_STYLE, NEWCOMER_MATCHES, PREMISE_OPEN, PREMISE_ROUTE, PREMISE_STALL, RULESET_VERSION, STANDARD_SCENARIO, VETERAN_MATCHES,
  billedWeight, bookerPremise, generateWorld, heatWeek, openPremise, pairKey, premiseFactor, premiseIdea, premisePaidOff, premiseProblems, premiseWeek,
  keptPremises, readPremise, startRoadToDecember, stepWeek, suggestBout, takeProposal, tick, withPremises, withStyle, wrestlerProfile,
  type AssistCard, type BoutPlan, type WeekAnswers,
  type PairWeek, type PremiseSubject, type ProgramPremise, type Relationship, type SimEvent, type SimHooks, type World,
} from '../src/index';

const c = loadPinnedConstants();
const id = (seed: number) => ({ seed, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(c) });
const subj = (o: Partial<PremiseSubject> & { id: string }): PremiseSubject => ({
  alignment: 'face', starPower: 50, careerMatches: 600, est: { physicality: 50, storytelling: 50 }, weightLb: 230, ...o,
});
const play = (world: World, weeks: number, hooks: SimHooks = DEFAULT_HOOKS) => {
  const events: SimEvent[] = [];
  for (let k = 0; k < weeks; k++) { const r = tick(world, { constants: c, hooks }); events.push(...r.events); world = r.world; }
  return { world, events };
};

describe('the fit tests (readPremise)', () => {
  it('Cut Him Down to Size: a size gap, the big man the bigger name and the small one a face is strong; the small one is favoured', () => {
    const big = subj({ id: 'B', weightLb: 290, starPower: 70, alignment: 'heel' }), small = subj({ id: 'S', weightLb: 215, starPower: 40 });
    const r = readPremise('size', big, small);
    expect(r).toMatchObject({ kind: 'size', favoured: 'S', fit: 'strong' });
    expect(readPremise('size', small, big)).toEqual(r);
    expect(readPremise('size', big, { ...small, alignment: 'heel' })).toMatchObject({ favoured: 'S', fit: 'fair' });
    expect(readPremise('size', { ...big, starPower: 30 }, { ...small, alignment: 'heel' }).fit).toBe('weak');
    expect(readPremise('size', { ...big, weightLb: 240 }, { ...small, weightLb: 225 }).fit).toBe('weak'); // no gap, same class
    expect(readPremise('size', big, small).reasons).toContain('size_gap');
  });
  it('a big face against a small heel: the hero is the one who wins in the end, and it is worth selling only when the heel has the name (I502)', () => {
    const hero = subj({ id: 'B', weightLb: 290, starPower: 40 }), rat = subj({ id: 'S', weightLb: 215, starPower: 70, alignment: 'heel' });
    const r = readPremise('size', hero, rat);
    expect(r).toEqual({ kind: 'size', favoured: 'B', fit: 'fair', reasons: ['hero_size', 'heel_name'] });
    expect(readPremise('size', rat, hero)).toEqual(r);
    expect(readPremise('size', { ...hero, starPower: 70 }, { ...rat, starPower: 40 })).toEqual({ kind: 'size', favoured: 'B', fit: 'weak', reasons: ['hero_size', 'hero_name'] });
    expect(readPremise('size', { ...hero, weightLb: 225 }, rat).fit).toBe('weak');
    // The heel stealing wins builds it, the hero's clean win pays it off, and his clean win too soon stalls it.
    const p = openPremise(r);
    expect(premiseWeek(p, { matches: [{ winner: 'S', finish: 'dirty', blowoff: false }], segment: false }).verdict).toBe('route');
    expect(premiseWeek(p, { matches: [{ winner: 'B', finish: 'clean', blowoff: false }], segment: false }).verdict).toBe('stall');
    expect(premisePaidOff(p, { winner: 'B', finish: 'clean', blowoff: true })).toBe(true);
    expect(premisePaidOff(p, { winner: 'S', finish: 'clean', blowoff: true })).toBe(false);
  });

  it('Last Word: two talkers or a lead talker against a worker is strong; one talker is fair; none is weak', () => {
    const talk = (id: string, s: number, p = 50) => subj({ id, est: { storytelling: s, physicality: p } });
    expect(readPremise('lastWord', talk('A', 65), talk('B', 62))).toMatchObject({ fit: 'strong', favoured: 'A' });
    expect(readPremise('lastWord', talk('A', 75), talk('B', 40, 65))).toMatchObject({ fit: 'strong', reasons: ['talker_vs_worker'] });
    expect(readPremise('lastWord', talk('A', 62), talk('B', 40))).toMatchObject({ fit: 'fair', favoured: 'A' });
    expect(readPremise('lastWord', talk('A', 50), talk('B', 40)).fit).toBe('weak');
  });

  it('The Old Guard: a veteran against a newcomer is strong, against a mid-career man fair; no veteran or two is weak', () => {
    const at = (id: string, n: number) => subj({ id, careerMatches: n });
    expect(readPremise('oldGuard', at('V', VETERAN_MATCHES), at('N', NEWCOMER_MATCHES - 1))).toMatchObject({ fit: 'strong', favoured: 'N' });
    expect(readPremise('oldGuard', at('V', VETERAN_MATCHES + 100), at('M', 800))).toMatchObject({ fit: 'fair', favoured: 'M' });
    expect(readPremise('oldGuard', at('V', 900), at('M', 100))).toMatchObject({ fit: 'weak', reasons: ['no_veteran'] });
    expect(readPremise('oldGuard', at('V', VETERAN_MATCHES), at('W', VETERAN_MATCHES + 5))).toMatchObject({ fit: 'weak', reasons: ['two_veterans'] });
  });

  it("the booker's pick: the first strong fit, else the first fair one, else none", () => {
    const vet = subj({ id: 'V', careerMatches: VETERAN_MATCHES, est: { storytelling: 62, physicality: 50 } }), kid = subj({ id: 'K', careerMatches: 100 });
    expect(bookerPremise(vet, kid)?.kind).toBe('oldGuard'); // strong beats Last Word's fair
    expect(bookerPremise(subj({ id: 'A', est: { storytelling: 62, physicality: 50 } }), subj({ id: 'B' }))).toMatchObject({ kind: 'lastWord', fit: 'fair' });
    expect(bookerPremise(subj({ id: 'A' }), subj({ id: 'B' }))).toBeNull();
  });

  it("billed weight is the profile's weight, a billed giant included", () => {
    const w = generateWorld(id(7), c);
    for (const ch of Object.values(w.characters).slice(0, 12)) {
      for (const giant of [false, true]) {
        const p = wrestlerProfile({ seed: w.identity.seed, character: ch, billedName: ch.name, alignment: null, ...(giant ? { role: { kind: 'giant' } as never } : {}) });
        expect(billedWeight(w.identity.seed, ch, giant)).toBe(p.weightLb);
      }
    }
  });
});

describe('the weekly verdicts (premiseWeek)', () => {
  const m = (winner: string | null, finish: 'clean' | 'dirty' | 'dq' = 'clean') => ({ winner, finish, blowoff: false });
  const size = openPremise({ kind: 'size', favoured: 'S', fit: 'strong' });
  it('Cut Him Down to Size: the underdog surviving is the route; his clean win stalls it; the big man\'s second clean win in a row stalls it', () => {
    expect(premiseWeek(size, { matches: [m('B', 'dq')], segment: false }).verdict).toBe('route');
    expect(premiseWeek(size, { matches: [m('S')], segment: false }).verdict).toBe('stall');
    const one = premiseWeek(size, { matches: [m('B')], segment: false });
    expect(one).toEqual({ verdict: 'neither', streak: 1 });
    expect(premiseWeek({ ...size, streak: 1 }, { matches: [m('B')], segment: false }).verdict).toBe('stall');
    expect(premiseWeek(size, { matches: [], segment: true }).verdict).toBe('neither');
  });
  it('Last Word: a promo is the route; a second week without one stalls it', () => {
    const lw = openPremise({ kind: 'lastWord', favoured: 'A', fit: 'fair' });
    expect(premiseWeek(lw, { matches: [], segment: true })).toEqual({ verdict: 'route', streak: 0 });
    expect(premiseWeek(lw, { matches: [m('A')], segment: false })).toEqual({ verdict: 'neither', streak: 1 });
    expect(premiseWeek({ ...lw, streak: 1 }, { matches: [m('A')], segment: false }).verdict).toBe('stall');
  });
  it("The Old Guard: the prospect's clean win stalls it; anything else is the route", () => {
    const og = openPremise({ kind: 'oldGuard', favoured: 'K', fit: 'strong' });
    expect(premiseWeek(og, { matches: [m('K')], segment: false }).verdict).toBe('stall');
    expect(premiseWeek(og, { matches: [m('V')], segment: false }).verdict).toBe('route');
    expect(premiseWeek(og, { matches: [m('K', 'dirty')], segment: false }).verdict).toBe('route');
  });
  it('the factors, and the payoff at the blowoff', () => {
    expect([premiseFactor('route'), premiseFactor('stall'), premiseFactor('neither')]).toEqual([PREMISE_ROUTE, PREMISE_STALL, 1]);
    expect(premisePaidOff(size, { winner: 'S', finish: 'clean', blowoff: true })).toBe(true);
    expect(premisePaidOff(size, { winner: 'B', finish: 'clean', blowoff: true })).toBe(false);
    expect(premisePaidOff(size, { winner: 'S', finish: 'dq', blowoff: true })).toBe(false);
    expect(premisePaidOff({ kind: 'lastWord', favoured: 'A' }, { winner: 'B', finish: 'clean', blowoff: true })).toBe(true);
  });
  it("the booker's route: his second idea when the first would stall it, and the payoff at a blowoff", () => {
    const ideas = [{ winner: 'S', finish: 'clean' as const }, { winner: 'B', finish: 'dq' as const }];
    expect(premiseIdea(size, ideas, false, false)).toBe(1);
    expect(premiseIdea(size, [...ideas].reverse(), false, false)).toBe(0);
    expect(premiseIdea(size, [...ideas].reverse(), true, false)).toBe(1);
    expect(premiseIdea(size, [ideas[0]!], false, false)).toBe(0);
  });
});

describe('the weekly effect (heatWeek)', () => {
  const staff = { longTermPlanning: 50, framing: 50 };
  const rel = (premise?: ProgramPremise): Pick<Relationship, 'heat' | 'program' | 'storyAngleWeeksLeft'> =>
    ({ heat: { base: 1.1, exponent: 2 }, program: { startWeek: 1, weeks: 2, ...(premise ? { premise } : {}) }, storyAngleWeeksLeft: 0 });
  const week = (winner: string, finish: 'clean' | 'dq'): PairWeek => ({ matches: ['T-A', 'T-B'].map((townId) => ({ stars: 2.5, finish, blowoff: false, townId, winner })), segment: false });
  const size = openPremise({ kind: 'size', favoured: 'S', fit: 'strong' });
  const gain = (r: ReturnType<typeof heatWeek>) => r.heat.exponent - 2;

  it('a program without a premise plays as before, and the route and a stall scale the chapter', () => {
    const plain = heatWeek(rel(), 3, week('B', 'dq'), staff, c);
    expect(plain.premise).toBeUndefined();
    const route = heatWeek(rel(size), 3, week('B', 'dq'), staff, c);
    expect(route.premise).toMatchObject({ kind: 'size', verdict: 'route', opened: false });
    expect(gain(route) / gain(plain)).toBeCloseTo(PREMISE_ROUTE, 9);
    expect(route.program!.premise).toMatchObject({ routes: 1, stalls: 0 });
    const stall = heatWeek(rel(size), 3, week('S', 'clean'), staff, c);
    expect(gain(stall) / gain(heatWeek(rel(), 3, week('S', 'clean'), staff, c))).toBeCloseTo(PREMISE_STALL, 9);
    expect(stall.program!.premise).toMatchObject({ routes: 0, stalls: 1 });
  });

  it('a premise opening this week scales its first chapter by the fit', () => {
    const plain = gain(heatWeek(rel(), 3, week('B', 'dq'), staff, c));
    for (const fit of ['strong', 'fair', 'weak'] as const) {
      const h = heatWeek(rel(), 3, week('B', 'dq'), staff, c, { ...size, fit });
      expect(h.premise!.opened).toBe(true);
      expect(gain(h) / plain).toBeCloseTo(PREMISE_ROUTE * PREMISE_OPEN[fit], 9);
      expect(h.program!.premise).toMatchObject({ fit, routes: 1 });
    }
  });
});

describe("the tick's checks (premiseProblems)", () => {
  const bouts = [{ wrestlers: ['A', 'B'] as const }, { wrestlers: ['C', 'D'] as const, blowoff: true }];
  const none = () => null;
  it('accepts a booked pair without a premise, and nothing when there are no premises', () => {
    expect(premiseProblems(undefined, false, bouts, none)).toEqual([]);
    expect(premiseProblems([{ a: 'B', b: 'A', kind: 'size' }], true, bouts, none)).toEqual([]);
  });
  it('refuses premises without the rules, an unknown kind, an unbooked pair, a blowoff, a duplicate and a running premise', () => {
    expect(premiseProblems([{ a: 'A', b: 'B', kind: 'size' }], false, bouts, none)[0]).toMatch(/no premise rules/);
    expect(premiseProblems([{ a: 'A', b: 'B', kind: 'feud' as never }], true, bouts, none)[0]).toMatch(/unknown premise/);
    expect(premiseProblems([{ a: 'A', b: 'C', kind: 'size' }], true, bouts, none)[0]).toMatch(/aren't booked/);
    expect(premiseProblems([{ a: 'C', b: 'D', kind: 'size' }], true, bouts, none)[0]).toMatch(/blown off/);
    expect(premiseProblems([{ a: 'A', b: 'B', kind: 'size' }, { a: 'B', b: 'A', kind: 'lastWord' }], true, bouts, none).at(-1)).toMatch(/more than one/);
    expect(premiseProblems([{ a: 'A', b: 'B', kind: 'size' }], true, bouts, () => ({ premise: {} }))[0]).toMatch(/already sold/);
  });
});

describe('the AI office under the premise rules', () => {
  const start = withStyle(generateWorld(id(3), c), HARBOR_STYLE);
  const weeks = 20;
  const ruled = play(withPremises(start), weeks);

  it('picks premises, opens them with their programs, and records them on the program', () => {
    const opened = ruled.events.filter((e) => e.type === 'program_start' && typeof (e.payload as { premise?: unknown }).premise === 'string');
    expect(opened.length).toBeGreaterThan(0);
    const heats = ruled.events.filter((e) => e.type === 'heat' && (e.payload as { verdict?: unknown }).verdict);
    expect(heats.length).toBeGreaterThan(0);
    const routes = heats.filter((e) => (e.payload as { verdict: string }).verdict === 'route').length;
    const stalls = heats.filter((e) => (e.payload as { verdict: string }).verdict === 'stall').length;
    expect(routes).toBeGreaterThan(stalls);
  });

  it('without the rules, the world plays exactly as it did; and a quiet booker under them changes nothing', () => {
    const without = play(start, weeks);
    expect(without.events.some((e) => (e.payload as { premise?: unknown }).premise !== undefined)).toBe(false);
    const quiet: SimHooks = { ...DEFAULT_HOOKS, bookCards: (input) => { const { premises: _p, ...rest } = DEFAULT_HOOKS.bookCards(input); return rest; } };
    const q = play(withPremises(start), weeks, quiet);
    expect(JSON.stringify(q.events)).toBe(JSON.stringify(without.events));
  });

  it('a career keeps the casting it began with: version 1 has the small heel win in the end, version 2 the big hero (I502)', () => {
    // Who the premise has winning in the end, and over whom, the week the office opens its feuds.
    const cast = (seed: number, rules: 1 | 2) => {
      const w = withStyle(generateWorld(id(seed), c), HARBOR_STYLE), side = (x: string) => {
        const giant = w.wrestlers[x]!.attraction?.kind === 'giant';
        return `${billedWeight(w.identity.seed, w.characters[x]!, giant)} lb ${w.wrestlers[x]!.alignment}`;
      };
      return play(withPremises(w, rules), 1).events.flatMap((e) => {
        const p = e.payload as { premise?: string; favoured?: string };
        return e.type === 'program_start' && p.premise === 'size' ? [[p.favoured!, (e.participants as string[]).find((x) => x !== p.favoured)!].map(side).join(' over ')] : [];
      });
    };
    expect([cast(6, 1), cast(6, 2)]).toEqual([[expect.stringMatching(/heel over .*face/)], []]);
    const hero = cast(4, 2);
    expect([cast(4, 1), hero]).toEqual([[], [expect.stringMatching(/face over .*heel/)]]);
    const [f, o] = hero[0]!.split(' over ').map(parseFloat);
    expect(f).toBeGreaterThan(o!);
    expect(withPremises(start).premises).toEqual({ version: 1 });
    expect(withPremises(start, 2).premises).toEqual({ version: 2 });
    const heel = subj({ id: 'S', weightLb: 215, starPower: 70, alignment: 'heel' }), big = subj({ id: 'B', weightLb: 290 });
    expect(readPremise('size', big, heel, 1)).toMatchObject({ favoured: 'S', fit: 'weak' });
    expect(readPremise('size', big, heel, 2)).toMatchObject({ favoured: 'B', fit: 'fair' });
    expect([1, 2].map((v) => bookerPremise(big, heel, undefined, v as 1 | 2)?.favoured)).toEqual([undefined, 'B']);
  });

  it('refuses a premise the world has no rules for', () => {
    let pair: [string, string] | null = null;
    const hooks: SimHooks = {
      ...DEFAULT_HOOKS,
      bookCards: (input) => {
        const cards = DEFAULT_HOOKS.bookCards(input);
        const m = cards.loop.matches[0]!;
        pair = [m.wrestlers[0], m.wrestlers[1]];
        return { ...cards, premises: [{ a: pair[0], b: pair[1], kind: 'lastWord' }] };
      },
    };
    expect(() => tick(start, { constants: c, hooks })).toThrow(/premise rules/);
    expect(pair).not.toBeNull();
  });

  it('a saved world reloads and plays on the same, premises and all', () => {
    // Save on a week with a premise running.
    let mid = withPremises(start);
    for (let k = 0; k < 30 && !mid.relationships.some((r) => r.program?.premise); k++) mid = play(mid, 1).world;
    expect(mid.relationships.some((r) => r.program?.premise)).toBe(true);
    const reloaded = JSON.parse(JSON.stringify(mid)) as World;
    const a = play(mid, 10), b = play(reloaded, 10);
    expect(JSON.stringify(b.events)).toBe(JSON.stringify(a.events));
    expect(JSON.stringify(b.world.relationships)).toBe(JSON.stringify(a.world.relationships));
  });

  it("the owner's cards drop a premise whose pairing they no longer book, and keep the rest", () => {
    const w = withPremises(start);
    let answers: WeekAnswers = {};
    let cardsSeen = false;
    for (let k = 0; k < 20; k++) {
      const s = stepWeek(w, c, answers);
      if (s.kind === 'done') break;
      expect(s.kind).toBe('decision');
      if (s.kind !== 'decision') break;
      answers = takeProposal(answers, s.decision);
      if (s.decision.kind === 'cards') {
        cardsSeen = true;
        const cards = answers.cards!;
        const [x, y] = cards.loop.matches[0]!.wrestlers;
        const stray = [...cards.loop.matches.flatMap((m) => m.wrestlers)].find((id) => id !== x && id !== y)!;
        const kept = { a: x, b: y, kind: 'lastWord' as const }, gone = { a: x, b: stray, kind: 'size' as const };
        const withBoth = { ...cards, premises: [kept, gone] };
        expect(keptPremises(withBoth).premises).toEqual([kept]);
        expect(keptPremises({ ...cards, premises: [gone] }).premises).toBeUndefined();
        answers = { ...answers, cards: { ...cards, premises: [gone] } };
      }
    }
    expect(cardsSeen).toBe(true);
    expect(stepWeek(w, c, answers).kind).toBe('done');
  });

  it("the booking assistant books an opening premise feud to its route (0.40.0): his other idea when his first would stall it", () => {
    let answers: WeekAnswers = {};
    const w = withPremises(start);
    let changed = 0, checked = 0;
    for (let k = 0; k < 10; k++) {
      const s = stepWeek(w, c, answers);
      if (s.kind !== 'decision') break;
      if (s.decision.kind === 'cards') {
        const d = s.decision, card = d.proposal.loop, n = card.matches.length;
        card.matches.forEach((m, i) => {
          const pair = m.wrestlers, index = n - 1 - i;
          if (d.view.pairs.get(pairKey(pair[0], pair[1]))?.program) return;
          const slots: Array<BoutPlan | null> = new Array<BoutPlan | null>(n).fill(null);
          slots[index] = { wrestlers: pair };
          const plain = suggestBout({ view: d.view, kind: card.kind } satisfies AssistCard, slots, index, c);
          if (!plain?.plannedWinner || !plain.finish) return;
          // The Old Guard favouring his pick for the winner: a clean win by the prospect stalls it.
          const p: ProgramPremise = openPremise({ kind: 'oldGuard', favoured: plain.plannedWinner, fit: 'fair' });
          const steered = suggestBout({ view: d.view, kind: card.kind, premises: new Map([[pairKey(pair[0], pair[1]), p]]) }, slots, index, c)!;
          const verdict = (x: BoutPlan) => premiseWeek(p, { matches: [{ winner: x.plannedWinner!, finish: x.finish!, blowoff: false }], segment: false }).verdict;
          checked++;
          if (verdict(plain) === 'stall') {
            if (verdict(steered) !== 'stall') changed++;
            else expect(steered).toEqual(plain); // both his ideas stall it: he keeps his first
          } else expect(steered).toEqual(plain);
        });
        break;
      }
      answers = takeProposal(answers, s.decision);
    }
    expect(checked).toBeGreaterThan(0);
    expect(changed).toBeGreaterThan(0);
  });

  it('a scenario start takes the rules only when asked', () => {
    expect(startRoadToDecember(id(5), c).world.premises).toBeUndefined();
    expect(startRoadToDecember(id(5), c, { premises: true }).world.premises).toEqual({ version: 1 });
    expect(pairKey('B', 'A')).toBe(pairKey('A', 'B'));
  });
});

/**
 * The booking philosophy (D158, docs/STYLE-PLAN.md step 1): close-call nudges on the booker's featured bouts, a feud's
 * promo and a proven feud's blowoff. Balanced under the style rules plays as the legacy rules, a style never moves the
 * draws, and every change the style makes carries the booker's line.
 */
import { describe, expect, it } from 'vitest';
import { constantsHash, loadPinnedConstants } from '@payoff/constants';
import {
  ENGINE_VERSION, FEUD_PROVEN_HEAT, NEWCOMER_MATCHES, ROSTER_LIFT, RULESET_VERSION, SPEAKER_MARGIN, STANDARD_SCENARIO, STYLE_BAND, FEUD_SPEAKER_MARGIN, VETERAN_MATCHES,
  DEFAULT_HOOKS, bookerViewOf, credibleNewcomer, experienceBand, ownerPolicy, rosterLift, rosterStyleOf, calendarWeek, closeCall, featuredSlots, feudRunsOn, generateWorld, greedyBooker, matchValue, openStreams,
  pairKey, pairQuality, promoSpeaker, runningPrograms, seedStreams, styleNote, styledOrder, styleOf, suggestBout, tick,
  HARBOR_STYLE, startRoadToDecember, stepWeek, styleChoiceOf, withBookableNewcomer, withStyle, type WeekAnswers,
  CIRCUIT_TASTE, SMART_FINISH_K, nextBuzz, smartFactor, townFinishCost, syntheticWeek, calendarWeek as calWeek,
  type BookerRosterEntry, type BookerView, type BoutPlan, type FeatureStyle, type OwnerView, type RosterStyle, type SimEvent, type WeekCards, type World,
} from '../src/index';

const c = loadPinnedConstants();
const id = (seed: number) => ({ seed, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(c) });
const styled = (world: World, style: FeatureStyle): World => Object.freeze({ ...world, style: { version: 1 as const }, promotion: { ...world.promotion!, featureStyle: style } });
/** A world under the style rules with a roster philosophy (the feature style at Balanced). */
const built = (world: World, rosterStyle: RosterStyle): World => Object.freeze({ ...world, style: { version: 1 as const }, promotion: { ...world.promotion!, featureStyle: 'balanced' as const, rosterStyle } });
const arm = (world: World, s: FeatureStyle | RosterStyle) => (s === 'veteran' || s === 'develop' || s === 'mixed' ? built(world, s) : styled(world, s));
const play = (world: World, weeks: number) => {
  const events: SimEvent[][] = [];
  for (let k = 0; k < weeks; k++) { const r = tick(world, { constants: c, hooks: DEFAULT_HOOKS }); events.push([...r.events]); world = r.world; }
  return { world, events };
};
// Six weeks in: the office has signed its roster and the feuds are running.
const base = play(generateWorld(id(6), c), 6).world;
const view0 = bookerViewOf(base, c)!;
/** A card's running order, bottom to top, as pairs. */
const order = (wc: WeekCards['loop'] | undefined) => (wc ? wc.matches.map((m) => pairKey(m.wrestlers[0], m.wrestlers[1])).join(',') : null);

describe('the style rules', () => {
  it('reads the style only under the rules, and Balanced as no style', () => {
    expect(styleOf(base)).toBeUndefined();
    expect(styleOf({ ...base, promotion: { ...base.promotion!, featureStyle: 'ring' } })).toBeUndefined();
    expect(styleOf(styled(base, 'balanced'))).toBeUndefined();
    expect(styleOf(styled(base, 'feud'))).toBe('feud');
    expect(bookerViewOf(styled(base, 'ring'), c)!.style).toBe('ring');
    expect('style' in bookerViewOf(styled(base, 'balanced'), c)!).toBe(false);
  });

  it('plays Balanced under the style rules event for event as the legacy rules', () => {
    const legacy = play(base, 30), balanced = play(styled(base, 'balanced'), 30);
    expect(JSON.stringify(balanced.events)).toBe(JSON.stringify(legacy.events));
  });

  it('never moves the booker\'s draws, whatever the style', () => {
    for (const week of [1, 5, 9]) {
      const view = { ...view0, calendar: calendarWeek(week) };
      const counts = ([undefined, 'ring', 'feud', 'attraction'] as const).map((style) => {
        const rng = openStreams(seedStreams(11)).ai;
        greedyBooker(style ? { ...view, style } : view, c, rng);
        return rng.draws;
      });
      expect(new Set(counts).size).toBe(1);
    }
  });
});

describe('the close calls', () => {
  const r = view0.roster;
  const pairs: Array<[BookerRosterEntry, BookerRosterEntry]> = [];
  for (let i = 0; i < r.length; i++) for (let j = i + 1; j < r.length; j++) pairs.push([r[i]!, r[j]!]);
  pairs.sort((p, q) => pairQuality(...p) - pairQuality(...q));
  const [lo, hi] = [pairs[0]!, pairs.at(-1)!];
  const item = ([x, y]: [BookerRosterEntry, BookerRosterEntry], s: number, program = false) => ({ a: x.id, b: y.id, program, s });
  const ring: BookerView = { ...view0, style: 'ring' };

  it('Ring-first puts the better-working pair on top within the band, and leaves a clear winner alone', () => {
    const close = [item(hi, 1 - STYLE_BAND / 2), item(lo, 1)];
    expect(closeCall(ring, close, (p) => p.s)).toBe(close[0]);
    const { order, decided } = styledOrder(ring, close, (p) => p.s, 'loop');
    expect(order.at(-1)).toBe(close[0]);
    expect(decided).toEqual([close[0]]);
    const clear = [item(hi, 1 - STYLE_BAND * 2), item(lo, 1)];
    expect(styledOrder(ring, clear, (p) => p.s, 'loop')).toEqual({ order: clear, decided: [] });
  });

  it('Balanced keeps the booker\'s order', () => {
    const close = [item(hi, 0.95), item(lo, 1)];
    expect(closeCall(view0, close, (p) => p.s)).toBeNull();
    expect(styledOrder(view0, close, (p) => p.s, 'big')).toEqual({ order: close, decided: [] });
  });

  it('Feud-first takes a running feud over a slightly better standalone match', () => {
    const feud: BookerView = { ...view0, style: 'feud' };
    const close = [item(lo, 0.92, true), item(hi, 1)];
    expect(closeCall(feud, close, (p) => p.s)).toBe(close[0]);
  });

  it('decides the featured slots only: the main event, the top two on a big card for Ring-first, and nothing on the loop for Attraction-led', () => {
    expect([featuredSlots({ style: 'ring' }, 'loop'), featuredSlots({ style: 'ring' }, 'big'), featuredSlots({ style: 'feud' }, 'tentpole'), featuredSlots({ style: 'attraction' }, 'loop'), featuredSlots({ style: 'attraction' }, 'big'), featuredSlots({}, 'big')]).toEqual([1, 2, 1, 0, 1, 0]);
  });

  it('Attraction-led bills the biggest name only against someone who can carry the match', () => {
    const att: BookerView = { ...view0, style: 'attraction' };
    const star = [...r].sort((x, y) => y.starPower + y.est.persona - (x.starPower + x.est.persona))[0]!;
    const others = r.filter((x) => x.id !== star.id);
    const carrier = others.find((x) => (x.est.physicality + x.est.storytelling) / 2 >= 45);
    const weak = others.find((x) => (x.est.physicality + x.est.storytelling) / 2 < 45);
    const tw = others.filter((x) => x !== carrier && x !== weak).slice(0, 2) as [BookerRosterEntry, BookerRosterEntry];
    if (carrier) expect(closeCall(att, [item(tw, 1), item([star, carrier], 0.95)], (p) => p.s)?.a).toBe(item([star, carrier], 0).a);
    if (weak) {
      const pick = closeCall(att, [item([star, weak], 1)], (p) => p.s);
      expect(pick).toBeNull();
    }
  });
});

describe('Feud-first on the microphone and at the blowoff', () => {
  const [x, y] = view0.roster as [BookerRosterEntry, BookerRosterEntry];
  const talker = (talk: number, xAlign: 'face' | 'heel') => [{ ...x, alignment: xAlign, est: { ...x.est, storytelling: 50 + talk } }, { ...y, alignment: xAlign === 'face' ? 'heel' : 'face', est: { ...y.est, storytelling: 50 } }] as const;

  it('gives a feud\'s promo to the better-talking face on a smaller margin', () => {
    const [face, heel] = talker(FEUD_SPEAKER_MARGIN + 1, 'face');
    expect(FEUD_SPEAKER_MARGIN).toBeLessThan(SPEAKER_MARGIN);
    expect(promoSpeaker(face, heel, SPEAKER_MARGIN)[0].id).toBe(heel.id);
    expect(promoSpeaker(face, heel, FEUD_SPEAKER_MARGIN)[0].id).toBe(face.id);
  });

  it('runs a proven feud on to the next big show while it stays fresh, never at the tentpole', () => {
    let big = 1;
    while (!calendarWeek(big).isBigShowWeek || calendarWeek(big).isTentpole) big++;
    let tentpole = 1;
    while (!calendarWeek(tentpole).isTentpole) tentpole++;
    const feud: BookerView = { ...view0, style: 'feud', calendar: calendarWeek(big) };
    const p = (estHeat: number, weeks: number) => ({ estHeat, program: { startWeek: 1, weeks } });
    expect(feudRunsOn(feud, p(FEUD_PROVEN_HEAT, 4), c)).toBe(true);
    expect(feudRunsOn(feud, p(FEUD_PROVEN_HEAT - 0.1, 4), c)).toBe(false);
    expect(feudRunsOn(feud, p(FEUD_PROVEN_HEAT, c.MAX_RUN), c)).toBe(false);
    expect(feudRunsOn({ ...feud, calendar: calendarWeek(tentpole) }, p(9, 4), c)).toBe(false);
    expect(feudRunsOn({ ...feud, style: 'ring' }, p(9, 4), c)).toBe(false);
    expect(feudRunsOn({ ...feud, calendar: calendarWeek(big + 1) }, p(9, 4), c)).toBe(false);
  });
});

describe('the booker\'s line', () => {
  const [x, y] = view0.roster as [BookerRosterEntry, BookerRosterEntry];
  const none = { featured: [], extended: [], speakers: [] };

  it('names what decided the card, and nothing when the style changed nothing', () => {
    expect(styleNote(view0, { ...none, featured: [[x.id, y.id]] })).toBeNull();
    expect(styleNote({ ...view0, style: 'ring' }, none)).toBeNull();
    expect(styleNote({ ...view0, style: 'ring' }, { ...none, featured: [[x.id, y.id]] })).toContain(`${x.name} and ${y.name} should have the best match`);
    expect(styleNote({ ...view0, style: 'feud' }, { ...none, featured: [[x.id, y.id]] })).toContain('keep the feud on top');
    expect(styleNote({ ...view0, style: 'feud' }, { ...none, extended: [[x.id, y.id]] })).toContain(`One more month for ${x.name} and ${y.name}`);
    expect(styleNote({ ...view0, style: 'feud' }, { ...none, speakers: [[x.id, y.id]] })).toContain(`${x.name} takes the microphone`);
    expect(styleNote({ ...view0, style: 'attraction' }, { ...none, featured: [[x.id, y.id]] })).toContain('is the name on the poster');
  });

  it('comes with every card the style changed, week after week', () => {
    for (const style of ['ring', 'feud', 'attraction', 'veteran', 'develop'] as const) {
      let w = arm(base, style), changed = 0;
      for (let k = 0; k < 52; k++) {
        const view = bookerViewOf(w, c)!;
        const s = seedStreams(100 + k);
        const mine = greedyBooker(view, c, openStreams(s).ai);
        const bal = greedyBooker({ ...view, style: undefined, rosterStyle: undefined }, c, openStreams(s).ai);
        const speak = (card: WeekCards['loop']) => JSON.stringify(card.segments ?? []);
        const blow = (wc: WeekCards) => JSON.stringify((wc.big?.matches ?? []).map((m) => !!m.blowoff));
        const loop = order(mine.loop) !== order(bal.loop) || speak(mine.loop) !== speak(bal.loop);
        const big = order(mine.big) !== order(bal.big) || blow(mine) !== blow(bal);
        if (loop) expect(mine.notes?.loop, `${style}, week ${w.week}: the loop`).toBeTruthy();
        if (big) expect(mine.notes?.big, `${style}, week ${w.week}: the big card`).toBeTruthy();
        if (!loop && !big) expect(mine.notes).toBeUndefined();
        if (loop || big) changed++;
        expect(bal.notes).toBeUndefined();
        w = tick(w, { constants: c, hooks: DEFAULT_HOOKS }).world;
        if (w.status !== 'running') break;
      }
      expect(changed, style).toBeGreaterThan(0);
    }
  });
});

describe('the booking assistant', () => {
  const card = { view: { ...view0, style: 'ring' as const }, kind: 'loop' as const };
  const empty = (n: number): Array<BoutPlan | null> => new Array<BoutPlan | null>(n).fill(null);

  it('suggests the main event by the same close call, and the undercard as before', () => {
    const slots = empty(5);
    const pick = suggestBout(card, slots, 0, c)!.wrestlers!;
    // Every bout the booker could make: a running feud, or a standalone match across the alignments.
    const heat = (a: string, b: string) => view0.pairs.get(pairKey(a, b))?.estHeat ?? 1;
    const r = view0.roster;
    const items: Array<{ a: string; b: string; program: boolean; s: number; q: number }> = [];
    for (let i = 0; i < r.length; i++) for (let j = i + 1; j < r.length; j++) {
      const x = r[i]!, y = r[j]!;
      const program = !!view0.pairs.get(pairKey(x.id, y.id))?.program;
      if ((x.division ?? 'men') !== (y.division ?? 'men') || (!program && x.alignment === y.alignment)) continue;
      items.push({ a: x.id, b: y.id, program, s: matchValue(x, y, heat(x.id, y.id), c) * heat(x.id, y.id) * (program ? 1.5 : 1), q: pairQuality(x, y) });
    }
    const top = Math.max(...items.map((p) => p.s));
    const best = Math.max(...items.filter((p) => p.s >= (1 - STYLE_BAND) * top).map((p) => p.q));
    const x = r.find((e) => e.id === pick[0])!, y = r.find((e) => e.id === pick[1])!;
    expect(pairQuality(x, y)).toBe(best);
    expect(suggestBout(card, slots, 3, c)).toEqual(suggestBout({ ...card, view: view0 }, slots, 3, c));
  });
});

describe('the roster philosophy (step 2)', () => {
  it('reads the philosophy only under the rules, and Mixed as none; the booker sees career matches', () => {
    expect(rosterStyleOf({ ...base, promotion: { ...base.promotion!, rosterStyle: 'develop' } })).toBeUndefined();
    expect(rosterStyleOf(built(base, 'mixed'))).toBeUndefined();
    expect(rosterStyleOf(built(base, 'veteran'))).toBe('veteran');
    const view = bookerViewOf(built(base, 'develop'), c)!;
    expect(view.rosterStyle).toBe('develop');
    expect(view.roster.every((r) => r.careerMatches === base.wrestlers[r.id]!.careerMatches)).toBe(true);
  });

  it('plays Mixed under the style rules event for event as the legacy rules', () => {
    expect(JSON.stringify(play(built(base, 'mixed'), 30).events)).toBe(JSON.stringify(play(base, 30).events));
  });

  it('bands experience by career matches', () => {
    expect([0, NEWCOMER_MATCHES - 1, NEWCOMER_MATCHES, VETERAN_MATCHES - 1, VETERAN_MATCHES].map(experienceBand)).toEqual(['newcomer', 'newcomer', 'journeyman', 'journeyman', 'veteran']);
  });

  const [a, b, d, e] = view0.roster as [BookerRosterEntry, BookerRosterEntry, BookerRosterEntry, BookerRosterEntry];
  const rookie = (r: BookerRosterEntry, matches: number, boost = 0): BookerRosterEntry => ({ ...r, careerMatches: matches, est: { ...r.est, physicality: r.est.physicality + boost } });
  const vet = rookie(a, VETERAN_MATCHES), mid = rookie(b, NEWCOMER_MATCHES), best = rookie(d, 10, 50), next = rookie(e, 20);
  const roster = [vet, mid, best, next];

  it('Develop prospects lifts its one credible newcomer\'s bouts, most with a veteran opposite him', () => {
    const view: BookerView = { ...view0, roster, rosterStyle: 'develop' };
    expect(credibleNewcomer(view)?.id).toBe(best.id);
    expect(credibleNewcomer({ ...view, rosterStyle: 'veteran' })).toBeNull();
    expect(rosterLift(view, best, vet)).toBeCloseTo(1 + ROSTER_LIFT);
    expect(rosterLift(view, mid, best)).toBeCloseTo(1 + ROSTER_LIFT / 2);
    expect(rosterLift(view, next, vet)).toBe(1);
    expect(rosterLift({ ...view, rosterStyle: undefined }, best, vet)).toBe(1);
  });

  it('Develop prospects keeps a weak newcomer\'s regular spot, against a veteran, where Mixed leaves him off (I240)', () => {
    // Everyone a veteran but one rookie, far below the rest on the booker's estimates.
    const weak = { physicality: 5, storytelling: 5, persona: 5 };
    // Four more hands (copies of the first four under new IDs), so the loop can't take everyone.
    const more = view0.roster.slice(0, 4).map((r, k) => ({ ...r, id: `ZX${k}`, name: `Extra ${k}` }));
    const rost = [...view0.roster, ...more].map((r, k) => (k === 0 ? { ...r, careerMatches: 0, est: { ...r.est, ...weak } } : { ...r, careerMatches: VETERAN_MATCHES }));
    const nc = rost[0]!;
    const card = (rosterStyle?: 'develop') => greedyBooker({ ...view0, roster: rost, ...(rosterStyle ? { rosterStyle } : {}) }, c, openStreams(seedStreams(12)).ai);
    const on = (wc: WeekCards) => wc.loop.matches.find((m) => m.wrestlers.includes(nc.id));
    expect(rost.length).toBeGreaterThan(2 * card().loop.matches.length);
    expect(on(card())).toBeUndefined();
    const dev = card('develop'), bout = on(dev)!;
    expect(bout).toBeDefined();
    expect(experienceBand(rost.find((r) => r.id === bout.wrestlers.find((w) => w !== nc.id))!.careerMatches)).toBe('veteran');
    expect(dev.notes?.loop).toMatch(/gets his regular spot, with .+ across the ring: a veteran to bring him along\./);
    expect(dev.loop.matches.length).toBe(card().loop.matches.length);
    // The booking assistant, filling a card slot by slot, keeps his spot too (after the feuds), and only under Develop.
    const fill = (rosterStyle?: 'develop') => {
      const view = { ...view0, roster: rost, ...(rosterStyle ? { rosterStyle } : {}) };
      const slots: (BoutPlan | null)[] = Array.from({ length: dev.loop.matches.length }, () => null);
      for (let k = slots.length - 1; k >= 0; k--) slots[k] = suggestBout({ kind: 'loop', view }, slots, k, c);
      return slots.flatMap((p) => p?.wrestlers ?? []);
    };
    expect(fill('develop')).toContain(nc.id);
    expect(fill()).not.toContain(nc.id);
  });

  it('Develop prospects passes over a newcomer with no legal, free opponent for the next one (BACKLOG 52a)', () => {
    const view: BookerView = { ...view0, roster, rosterStyle: 'develop', bookableNewcomer: true };
    // The best newcomer alone in his division: no legal opponent, so the next newcomer is the credible one.
    const alone: BookerView = { ...view, roster: roster.map((r) => (r.id === best.id ? { ...r, division: 'women' as const } : r)) };
    expect(credibleNewcomer(alone)?.id).toBe(next.id);
    // A run from before the fix (0.66.0) keeps the old choice: the best-rated, bookable or not.
    const { bookableNewcomer: _b, ...old } = alone;
    expect(credibleNewcomer(old)?.id).toBe(best.id);
    expect(credibleNewcomer({ ...view, bookableNewcomer: undefined }, new Set([next.id]))?.id).toBe(best.id);
    // The best newcomer already booked (not free): the next, who has a free opponent.
    expect(credibleNewcomer(view, new Set([vet.id, mid.id, next.id]))?.id).toBe(next.id);
    // The next newcomer free but every opponent taken: none.
    expect(credibleNewcomer(view, new Set([next.id]))).toBeNull();
    // With everyone free, the best as before.
    expect(credibleNewcomer(view, new Set(roster.map((r) => r.id)))?.id).toBe(best.id);
    // His bouts take the lift, and the unbookable newcomer's don't.
    expect(rosterLift(alone, next, vet)).toBeCloseTo(1 + ROSTER_LIFT);
    expect(rosterLift(alone, best, vet)).toBe(1);
  });

  it('Develop prospects gives the second newcomer his regular spot when the first can\'t be booked (BACKLOG 52a)', () => {
    const weak = { physicality: 5, storytelling: 5, persona: 5 };
    const more = view0.roster.slice(0, 4).map((r, k) => ({ ...r, id: `ZX${k}`, name: `Extra ${k}` }));
    // Two rookies far below the rest: the better-rated one the only wrestler in his division.
    const rost = [...view0.roster, ...more].map((r, k) => (k === 0 ? { ...r, careerMatches: 0, est: { ...r.est, ...weak, physicality: 9 }, division: 'women' as const }
      : k === 1 ? { ...r, careerMatches: 0, est: { ...r.est, ...weak } } : { ...r, careerMatches: VETERAN_MATCHES }));
    const second = rost[1]!;
    const card = (rosterStyle?: 'develop', fixed = true) => greedyBooker({ ...view0, roster: rost, ...(rosterStyle ? { rosterStyle } : {}), ...(fixed ? { bookableNewcomer: true as const } : {}) }, c, openStreams(seedStreams(12)).ai);
    const on = (wc: WeekCards) => wc.loop.matches.find((m) => m.wrestlers.includes(second.id));
    expect(on(card())).toBeUndefined();
    // Before the fix he was skipped.
    expect(on(card('develop', false))).toBeUndefined();
    const bout = on(card('develop'));
    expect(bout).toBeDefined();
    expect(experienceBand(rost.find((r) => r.id === bout!.wrestlers.find((w) => w !== second.id))!.careerMatches)).toBe('veteran');
    expect(card('develop').notes?.loop).toMatch(new RegExp(`^${second.name.replace(/[.*+?^${}()|[\]\\"]/g, '\\$&')} gets his regular spot`));
    // The booking assistant's undercard fill gives him the spot too.
    const fill = (fixed: boolean) => {
      const view = { ...view0, roster: rost, rosterStyle: 'develop' as const, ...(fixed ? { bookableNewcomer: true as const } : {}) };
      const slots: (BoutPlan | null)[] = Array.from({ length: card().loop.matches.length }, () => null);
      for (let k = slots.length - 1; k >= 0; k--) slots[k] = suggestBout({ kind: 'loop', view }, slots, k, c);
      return slots.flatMap((p) => p?.wrestlers ?? []);
    };
    expect(fill(true)).toContain(second.id);
  });

  it('with the best newcomer in a running feud, the line, the lifted bout and the booked newcomer are the same man (BACKLOG 52a review)', () => {
    // Seed 2's stock world under Develop with the bookable newcomer, two years: in each week whose best-rated newcomer is
    // in a running program while another is free, the card's newcomer is the free one (the review found seed 2 week 70).
    let w = withBookableNewcomer(built(generateWorld(id(2), c), 'develop'));
    let weeks = 0;
    for (let k = 0; k < 104 && w.status === 'running'; k++) {
      const hooks = { ...DEFAULT_HOOKS, bookCards: (input: Parameters<typeof DEFAULT_HOOKS.bookCards>[0]) => {
        const out = DEFAULT_HOOKS.bookCards(input);
        const view = input.view;
        const busy = new Set(runningPrograms(view, c).flatMap((p) => [p.a, p.b]));
        const best = credibleNewcomer(view);
        const booked = credibleNewcomer(view, new Set(view.roster.filter((r) => !busy.has(r.id) && !r.attraction).map((r) => r.id)));
        if (!best || !booked || !busy.has(best.id) || booked.id === best.id) return out;
        weeks++;
        // The line names the newcomer he booked in his regular spot, not the one in the feud.
        const named = /^(.+?) gets his regular spot/.exec(out.notes?.loop ?? '')?.[1];
        if (named !== undefined) expect(named).toBe(booked.name);
        // The running order is the one the same week would have with the feuding newcomer a veteran: his feud isn't lifted.
        const veteranView: BookerView = { ...view, roster: view.roster.map((r) => (r.id === best.id ? { ...r, careerMatches: VETERAN_MATCHES } : r)) };
        const order = (wc: WeekCards) => wc.loop.matches.map((m) => m.wrestlers.join('-'));
        const again = (v: BookerView) => order(greedyBooker(v, input.constants, openStreams(seedStreams(w.week)).ai));
        expect(again(view)).toEqual(again(veteranView));
        return out;
      } };
      w = tick(w, { constants: c, hooks }).world;
    }
    expect(weeks).toBeGreaterThan(0);
  });

  it('the bookable newcomer changes nothing outside Develop: a written scenario under Harbor\'s Mixed plays event for event the same (BACKLOG 52a)', () => {
    const start = (bookableNewcomer: boolean) => startRoadToDecember(id(5), c, { style: HARBOR_STYLE, economy: { version: 1 }, feuds: true, promos: true, ...(bookableNewcomer ? { bookableNewcomer } : {}) }).world;
    const on = start(true);
    expect(on.bookableNewcomer).toEqual({ version: 1 });
    const { bookableNewcomer: _b, ...rest } = on;
    expect(JSON.stringify(play(on, 8).events)).toBe(JSON.stringify(play(rest as World, 8).events));
  });

  it('the week\'s own booker view carries the bookable newcomer, so a Develop world with it books by it (BACKLOG 52a)', () => {
    const develop = (seed: number) => built(generateWorld(id(seed), c), 'develop');
    const seen: Array<true | undefined> = [];
    const spy = (w: World) => tick(w, { constants: c, hooks: { ...DEFAULT_HOOKS, bookCards: (input) => { seen.push(input.view.bookableNewcomer); return DEFAULT_HOOKS.bookCards(input); } } });
    spy(withBookableNewcomer(develop(3)));
    spy(develop(3));
    expect(seen).toEqual([true, undefined]);
    // Seed 3's stock world meets a week whose best-rated newcomer is already in a program: the two rules part.
    expect(JSON.stringify(play(withBookableNewcomer(develop(3)), 104).events)).not.toBe(JSON.stringify(play(develop(3), 104).events));
  });

  it('under Develop prospects the office never releases a newcomer, even the least value for the money (I240)', () => {
    // An office losing money below its buffer releases its least value per dollar: here the rookie (no Star Power).
    const entry = (id: string, sp: number, careerMatches: number): OwnerView['roster'][number] => ({ id, starPower: sp, status: 'active', careerMatches, est: { physicality: 50, storytelling: 50, persona: 50 } });
    const roster = [entry('R0', 0, 5), ...Array.from({ length: 11 }, (_, k) => entry(`W${k + 10}`, k + 1, VETERAN_MATCHES))];
    const view = (rosterStyle?: 'develop'): OwnerView => ({
      calendar: calWeek(6), cash: 3_000_000 as OwnerView['cash'], ticketPrice: 150 as OwnerView['cash'], archetype: 'old_schooler',
      owner: { talentEvaluation: 50, negotiation: 50, promotion: 50, financialMgmt: 50, lockerRoomLeadership: 50 }, payoffPct: 0.35,
      roster, pool: [], history: [1, 2, 3, 4, 5].map((wk) => syntheticWeek(wk, 150 as OwnerView['cash'], { outflow: 300_000, net: -10_000 })),
      ...(rosterStyle ? { rosterStyle } : {}),
    });
    expect(ownerPolicy(view(), c).release).toBe('R0');
    const dev = ownerPolicy(view('develop'), c).release;
    expect(dev).not.toBeNull();
    expect(dev).not.toBe('R0');
  });

  it('Veteran-led lowers a bout for each newcomer in it, and takes the featured close calls for veterans', () => {
    const view: BookerView = { ...view0, roster, rosterStyle: 'veteran' };
    expect(rosterLift(view, vet, mid)).toBe(1);
    expect(rosterLift(view, vet, best)).toBeCloseTo(1 - ROSTER_LIFT);
    expect(rosterLift(view, next, best)).toBeCloseTo((1 - ROSTER_LIFT) ** 2);
    expect([featuredSlots(view, 'loop'), featuredSlots(view, 'big'), featuredSlots({ rosterStyle: 'develop' }, 'big'), featuredSlots({ style: 'attraction', rosterStyle: 'veteran' }, 'loop')]).toEqual([1, 2, 0, 0]);
    const items = [{ a: vet.id, b: mid.id, program: false, s: 0.9 }, { a: best.id, b: next.id, program: false, s: 1 }];
    expect(closeCall(view, items, (p) => p.s)).toBe(items[0]);
    expect(closeCall(view, [{ ...items[0]!, s: 0.5 }, items[1]!], (p) => p.s)?.a).toBe(best.id);
  });

  it('never moves the booker\'s draws', () => {
    const counts = ([undefined, 'veteran', 'develop'] as const).map((rosterStyle) => {
      const rng = openStreams(seedStreams(12)).ai;
      greedyBooker({ ...view0, roster, ...(rosterStyle ? { rosterStyle } : {}) }, c, rng);
      return rng.draws;
    });
    expect(new Set(counts).size).toBe(1);
  });

  it('names the newcomer and his veteran, or the proven hands', () => {
    const none = { featured: [], extended: [], speakers: [] };
    const named = (v: BookerView) => ({ ...v, roster: roster.map((r, k) => ({ ...r, name: `N${k}` })) });
    expect(styleNote(named({ ...view0, rosterStyle: 'develop' }), { ...none, roster: [[vet.id, best.id]] })).toBe('N2 gets his regular spot, with N0 across the ring: a veteran to bring him along.');
    expect(styleNote(named({ ...view0, rosterStyle: 'develop' }), { ...none, roster: [[best.id, mid.id]] })).toBe('N2 gets his regular spot on the undercard, against N1.');
    expect(styleNote(named({ ...view0, rosterStyle: 'veteran' }), { ...none, roster: [[vet.id, mid.id]] })).toContain('Proven hands first: N0 and N1');
    expect(styleNote(named({ ...view0, rosterStyle: 'veteran' }), { ...none, featured: [[vet.id, mid.id]] })).toContain('Proven hands on top');
    expect(styleNote(named({ ...view0, rosterStyle: 'veteran' }), none)).toBeNull();
  });

  it('hires within a close call by age: the youngest for Develop prospects, the oldest for Veteran-led', () => {
    // A week the AI owner hires in, on its own view.
    let w = base, seen: OwnerView | null = null;
    for (let k = 0; k < 80 && !seen; k++) {
      const r = tick(w, { constants: c, hooks: { ...DEFAULT_HOOKS, ownerDecisions: (input) => { const dd = DEFAULT_HOOKS.ownerDecisions(input); if (dd.hire && input.view.pool.length > 2) seen = input.view; return dd; } } });
      w = r.world;
    }
    expect(seen).not.toBeNull();
    const view = seen! as OwnerView;
    const est = (p: OwnerView['pool'][number]) => p.est.physicality + p.est.storytelling + p.est.persona;
    const top = Math.max(...view.pool.map(est));
    const close = view.pool.filter((p) => est(p) >= (1 - STYLE_BAND) * top);
    const hire = (rosterStyle?: 'veteran' | 'develop') => ownerPolicy({ ...view, ...(rosterStyle ? { rosterStyle } : {}) }, c).hire;
    const mixed = view.pool.find((p) => p.id === hire())!;
    expect(est(mixed)).toBe(top);
    expect(view.pool.find((p) => p.id === hire('develop'))!.age).toBe(Math.min(...close.map((p) => p.age!)));
    expect(view.pool.find((p) => p.id === hire('veteran'))!.age).toBe(Math.max(...close.map((p) => p.age!)));
  });
});

describe('starting under the style rules (step 3)', () => {
  /** The world's cards decision on the office's own answers before it. */
  const cardsDecision = (w: World) => {
    let answers: WeekAnswers = {};
    for (let g = 0; g < 10; g++) {
      const s = stepWeek(w, c, answers);
      if (s.kind !== 'decision') throw new Error(s.kind);
      const d = s.decision;
      if (d.kind === 'cards') return d;
      if (d.kind === 'owner') answers = { ...answers, owner: d.proposal };
      else if (d.kind === 'recovery') answers = { ...answers, recoveries: { ...answers.recoveries, [d.key]: d.proposal } };
      else if (d.kind === 'renewal') answers = { ...answers, renewals: { ...answers.renewals, [d.key]: d.proposal } };
      else throw new Error(`unexpected ${d.kind} before the cards`);
    }
    throw new Error('no cards decision');
  };
  const legacyOf = (w: World): World => { const { style: _s, ...rest } = w; return rest as World; };

  it('hands over the same territory, under the rules from the takeover with Harbor City\'s style', () => {
    const legacy = startRoadToDecember(id(7), c).world, feud = startRoadToDecember(id(7), c, { style: HARBOR_STYLE }).world;
    expect(feud.style).toEqual({ version: 1 });
    expect(styleOf(feud)).toBe('feud');
    expect(rosterStyleOf(feud)).toBeUndefined();
    expect(styleChoiceOf(feud)).toEqual(HARBOR_STYLE);
    expect(styleChoiceOf(legacy)).toBeNull();
    const { featureStyle: _f, rosterStyle: _r, ...plain } = feud.promotion!;
    // The circuit's crowds come with the rules (step 4): Harbor City mark-leaning, Millbrook smart, the rest ordinary.
    expect(feud.towns.map((t) => t.smart)).toEqual([35, 75, undefined, undefined, undefined]);
    const towns = feud.towns.map(({ smart: _s, ...t }) => t);
    const handed: Record<string, unknown> = { ...feud, promotion: plain, towns };
    delete handed.style;
    expect(JSON.stringify(handed)).toBe(JSON.stringify(legacy));
  });

  it('a styled run from before the Smart grade keeps ordinary crowds when it is rebuilt (I245)', () => {
    const feud = startRoadToDecember(id(2), c, { style: HARBOR_STYLE }).world;
    // A 0.35.0 save: styled, its towns without a crowd taste.
    const old = { ...feud, towns: feud.towns.map(({ smart: _s, ...t }) => t) } as World;
    const choice = styleChoiceOf(old)!;
    expect(choice).toEqual({ ...HARBOR_STYLE, crowds: 'ordinary' });
    const rebuilt = startRoadToDecember(id(2), c, { style: choice }).world;
    expect(rebuilt.towns.every((t) => t.smart === undefined)).toBe(true);
    expect(rebuilt.promotion!.featureStyle).toBe('feud');
    // Today's runs keep the circuit's crowds on a rebuild.
    expect(styleChoiceOf(feud)).toEqual(HARBOR_STYLE);
    expect(() => withStyle(base, { ...HARBOR_STYLE, crowds: 'loud' as never })).toThrow(/unknown crowds/);
  });

  it('refuses a style it doesn\'t know, and leaves a world alone without one', () => {
    expect(withStyle(base, undefined)).toBe(base);
    expect(() => withStyle(base, { featureStyle: 'loud' as FeatureStyle, rosterStyle: 'mixed' })).toThrow(/unknown style/);
  });

  it('offers the booker\'s line apart from the cards, with the cards he\'d have booked without his style on the same draws', () => {
    // Territory 11: Feud-first decides most of its weeks (in some territories it decides none).
    let w = startRoadToDecember(id(11), c, { style: HARBOR_STYLE }).world;
    let changed = 0;
    for (let k = 0; k < 4; k++) {
      const d = cardsDecision(w);
      expect('notes' in d.proposal).toBe(false);
      const legacy = cardsDecision(legacyOf(w));
      expect(legacy.notes).toBeUndefined();
      expect(legacy.usual).toBeUndefined();
      if (d.notes) {
        changed++;
        // The usual cards are exactly the legacy booker's on this world, and the style's cards differ from them.
        expect(JSON.stringify(d.usual)).toBe(JSON.stringify(legacy.proposal));
        expect(JSON.stringify(d.proposal)).not.toBe(JSON.stringify(legacy.proposal));
      } else {
        expect(d.usual).toBeUndefined();
        expect(JSON.stringify(d.proposal)).toBe(JSON.stringify(legacy.proposal));
      }
      w = tick(w, { constants: c, hooks: DEFAULT_HOOKS }).world;
    }
    expect(changed).toBeGreaterThan(0);
  });
});

describe('the Smart grade (step 4)', () => {
  it('scales a finish\'s cost 1.5× at Smart 75 and 0.7× at Smart 35, held to [0, 2], and leaves it alone without a grade', () => {
    expect(SMART_FINISH_K).toBe(1);
    expect(smartFactor(undefined)).toBe(1);
    expect(smartFactor(50)).toBe(1);
    expect(smartFactor(75)).toBeCloseTo(1.5, 12);
    expect(smartFactor(35)).toBeCloseTo(0.7, 12);
    expect(smartFactor(0)).toBe(0);
    expect(smartFactor(100)).toBe(2);
    expect(smartFactor(150)).toBe(2);
    expect(townFinishCost(['dirty', 'dq', 'clean'], 50, 75, c)).toBeCloseTo(-1.5 * (c.FINISH_COST_DIRTY + c.FINISH_COST_DQ), 12);
    expect(townFinishCost(['dirty', 'dq'], 50, undefined, c)).toBeCloseTo(-(c.FINISH_COST_DIRTY + c.FINISH_COST_DQ), 12);
    const show = { stars: [2], occupancy: 1, finishes: ['dq'] as const, boothPhases: 0, sells: 0 };
    expect(nextBuzz({ buzz: 0, show, credibility: 50, damageControl: 50, smart: 75 }, c)).toBeCloseTo(-1.5 * c.FINISH_COST_DQ, 12);
    expect(nextBuzz({ buzz: 0, show, credibility: 50, damageControl: 50, smart: 50 }, c)).toBe(nextBuzz({ buzz: 0, show, credibility: 50, damageControl: 50 }, c));
  });

  it('comes with the style rules: Harbor City mark-leaning, Millbrook smart, the rest ordinary', () => {
    expect(CIRCUIT_TASTE).toEqual({ 'T-A': 35, 'T-B': 75 });
    const w = withStyle(generateWorld(id(3), c), HARBOR_STYLE);
    expect(w.towns.map((t) => [t.name, t.smart])).toEqual([['Harbor City', 35], ['Millbrook', 75], ['Fairview', undefined], ['Cedar Falls', undefined], ['Lone Pine', undefined]]);
  });

  it('does nothing without the style rules, even on a town that carries a grade', () => {
    const w = play(generateWorld(id(4), c), 3).world;
    const graded: World = Object.freeze({ ...w, towns: w.towns.map((t) => (t.id === 'T-B' ? { ...t, smart: 90 } : t)) });
    const a = tick(w, { constants: c, hooks: DEFAULT_HOOKS }).world, b = tick(graded, { constants: c, hooks: DEFAULT_HOOKS }).world;
    expect(b.towns.map((t) => t.buzz)).toEqual(a.towns.map((t) => t.buzz));
  });

  it('costs Millbrook more buzz and Harbor City less for the same week\'s finishes, and the ordinary towns the same', () => {
    let tasted = withStyle(play(generateWorld(id(5), c), 4).world, HARBOR_STYLE);
    let plain: World = Object.freeze({ ...tasted, towns: tasted.towns.map(({ smart: _s, ...t }) => t) });
    // The same cards on the same draws: a week's buzz differs only by the crowds' tastes, which reach the draw a week later.
    const r1 = tick(tasted, { constants: c, hooks: DEFAULT_HOOKS }), r2 = tick(plain, { constants: c, hooks: DEFAULT_HOOKS });
    const screwy = [r1.summary.cards.loop, r1.summary.cards.big].flatMap((cd) => cd?.matches ?? []).filter((m) => m.finish !== 'clean').length;
    expect(screwy).toBeGreaterThan(0);
    expect(JSON.stringify(r1.summary.cards)).toBe(JSON.stringify(r2.summary.cards));
    tasted = r1.world; plain = r2.world;
    const buzz = (w: World, id: string) => w.towns.find((t) => t.id === id)!.buzz;
    expect(buzz(tasted, 'T-B')).toBeLessThan(buzz(plain, 'T-B'));
    expect(buzz(tasted, 'T-A')).toBeGreaterThan(buzz(plain, 'T-A'));
    for (const t of ['T-C', 'T-D', 'T-E']) expect(buzz(tasted, t)).toBe(buzz(plain, t));
  });
});

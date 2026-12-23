/** The live moment (I439): now and then the show stops once and asks, and the answer makes both ends likelier or neither. */
import { afterEach, describe, expect, it, vi } from 'vitest';

const dice = vi.hoisted(() => ({ roll: null as number | null }));
vi.mock('../src/sim/broadcast', async (original) => {
  const real = await original<typeof import('../src/sim/broadcast')>();
  return { ...real, airRoll: (seed: number, week: number) => dice.roll ?? real.airRoll(seed, week) };
});

import {
  DEFAULT_HOOKS, MOMENTS, MOMENT_REST, autoWeek, leanOf, momentFor, stepWeek, takeProposal, tick,
  type AirReason, type Decision, type Episode, type SimHooks, type WeekAnswers, type World,
} from '../src/index';
import { C, airCareer, playTo } from './air-career';

afterEach(() => { dice.roll = null; });
const AIR_REASONS = Object.keys(MOMENTS) as AirReason[];

/** A broadcast that week for this reason, with the question it asked if there was one. */
const ep = (week: number, reason: AirReason, id?: string): Episode => ({ week, day: 'Mon', townId: 'T-B', pickedBy: 'owner', bout: null, interview: null, audience: 20,
  offer: { reason, form: 'interview', names: ['a'], result: 'fair', hoped: [3, 25], flopChance: 0.17, did: {}, ...(id ? { moment: { id, answer: 'safe' } } : {}) } }) as unknown as Episode;

describe('when the show stops', () => {
  it('about one in three, and never the first', () => {
    let asked = 0;
    for (let week = 1; week <= 3000; week++) if (momentFor(7, week, AIR_REASONS[week % AIR_REASONS.length]!, [ep(week - 1, 'audience')])) asked++;
    expect(asked / 3000).toBeGreaterThan(0.3);
    expect(asked / 3000).toBeLessThan(0.37);
    for (let seed = 1; seed <= 200; seed++) expect(momentFor(seed, 3, 'audience', [])).toBeNull();
    // The same week asks the same thing every time it's played.
    for (let week = 1; week <= 50; week++) expect(momentFor(7, week, 'feud', [ep(1, 'star')])).toBe(momentFor(7, week, 'feud', [ep(1, 'star')]));
  });

  it('at least two questions a reason, none twice in six weeks', () => {
    const all = Object.values(MOMENTS).flat();
    expect(new Set(all).size).toBe(all.length);
    for (const reason of AIR_REASONS) {
      expect(MOMENTS[reason].length).toBeGreaterThanOrEqual(2);
      const aired: Episode[] = [ep(0, reason)], seen = new Set<string>();
      for (let week = 1; week <= 400; week++) {
        const id = momentFor(11, week, reason, aired);
        aired.push(ep(week, reason, id ?? undefined));
        if (id === null) continue;
        expect(MOMENTS[reason]).toContain(id);
        expect(aired.slice(0, -1).some((e) => e.offer?.moment?.id === id && week - e.week < 6)).toBe(false);
        seen.add(id);
      }
      expect(seen.size).toBe(MOMENTS[reason].length);
    }
    expect(MOMENT_REST).toBe(6);
    // Both asked lately: the week goes by without one, whatever its luck.
    const [a, b] = MOMENTS.star;
    for (let week = 10; week < 40; week++) expect(momentFor(3, week, 'star', [ep(week - 2, 'star', a), ep(week - 1, 'star', b)])).toBeNull();
  });

  it('leans on what the office expects', () => {
    expect([0.6, 0.25, 0.24, 0, -0.24, -0.25, -1].map((mean) => leanOf({ mean }))).toEqual(['bold', 'bold', null, null, null, 'safe', 'safe']);
  });
});

/** Every week with a question in a career on the booker's own picks. */
const asking = (() => {
  const out: World[] = [];
  for (let w = playTo(airCareer(), 3); w.week < 24; w = playTo(w, w.week + 1)) {
    let asked = false;
    tick(w, { constants: C, hooks: { ...DEFAULT_HOOKS, answerMoment: (i) => { asked = true; return i.proposal; } } });
    if (asked) out.push(w);
  }
  return out;
})();

/** Steps a week, taking every proposal but the moment's answer. */
function play(world: World, answer?: 'bold' | 'safe') {
  let answers: WeekAnswers = {};
  const decisions: Decision[] = [];
  for (let k = 0; k < 40; k++) {
    const r = stepWeek(world, C, answers);
    if (r.kind === 'done') return { result: r.result, decisions, answers };
    if (r.kind !== 'decision') throw new Error(JSON.stringify(r));
    decisions.push(r.decision);
    answers = r.decision.kind === 'moment' && answer ? { ...answers, air: { ...answers.air!, moment: answer } } : takeProposal(answers, r.decision);
  }
  throw new Error('the week never ended');
}
const row = (w: World) => w.tv!.episodes.at(-1)!;

describe('the week it stops in', () => {
  it('asks after the pick and before the week runs', () => {
    expect(asking.length).toBeGreaterThan(0);
    const { result, decisions, answers } = play(asking[0]!), kinds = decisions.map((d) => d.kind);
    expect(kinds.filter((k) => k === 'moment')).toHaveLength(1);
    expect(kinds.indexOf('moment')).toBe(kinds.indexOf('air') + 1);
    expect(kinds.indexOf('air')).toBeGreaterThan(kinds.indexOf('cards'));
    const d = decisions.find((x) => x.kind === 'moment')!;
    if (d.kind !== 'moment') throw new Error('no moment');
    expect(MOMENTS[d.offer.reason]).toContain(d.id);
    expect(d.offer.options.map((o) => o.id)).toContain(d.option.id);
    expect(d.lean).toBe(leanOf(d.option.read));
    expect(d.proposal).toBe(d.lean ?? 'safe');
    expect(answers.air!.moment).toBe(d.proposal);
    expect(row(result.world).offer!.moment).toEqual({ id: d.id, answer: d.proposal });
    // The booker's own pick and answer: nobody chose it for him.
    expect(row(result.world).pickedBy).toBe('booker');
    // The first broadcast goes straight on.
    expect(play(playTo(airCareer(), 2)).decisions.map((x) => x.kind).slice(-1)).toEqual(['air']);
  });

  it('the answer changes the spread, not the roll', () => {
    const w = asking[0]!;
    // Something other than a match, so nothing but the roll and the answer decides it.
    const at = (roll: number, answer: 'bold' | 'safe') => {
      dice.roll = roll;
      let mean = 0;
      const hooks: SimHooks = { ...DEFAULT_HOOKS, answerMoment: () => answer, chooseAir: ({ offers }) => { const o = offers.find((x) => x.options.some((y) => y.form !== 'match'))!, y = o.options.find((z) => z.form !== 'match')!; mean = y.read.mean; return { reason: o.reason, option: y.id }; } };
      return { offer: row(tick(w, { constants: C, hooks }).world).offer!, mean };
    };
    expect(at(1.2, 'bold').offer.moment!.answer).toBe('bold');
    expect(at(1.2, 'bold').offer.did.audience).toBeGreaterThan(at(1.2, 'safe').offer.did.audience!);
    expect(at(-1.2, 'bold').offer.did.audience).toBeLessThan(at(-1.2, 'safe').offer.did.audience!);
    expect(at(0, 'bold').offer.did.audience).toBeCloseTo(at(0, 'safe').offer.did.audience!);
  });

  it('refuses an answer that isn\'t one of the two', () => {
    const w = asking[0]!;
    let answers: WeekAnswers = {}, r = stepWeek(w, C, answers);
    while (r.kind === 'decision' && r.decision.kind !== 'moment') { answers = takeProposal(answers, r.decision); r = stepWeek(w, C, answers); }
    const bad = stepWeek(w, C, { ...answers, air: { ...answers.air!, moment: 'loud' as 'bold' } });
    expect(bad).toMatchObject({ kind: 'invalid', key: 'moment' });
  });

  it('forgets an answer to a question nobody asked', () => {
    // A pick changed after the show had stopped can leave an answer behind on a week that asks nothing.
    const w = playTo(airCareer(), 2), first = play(w);
    const r = stepWeek(w, C, { ...first.answers, air: { ...first.answers.air!, moment: 'bold' } });
    if (r.kind !== 'done') throw new Error(r.kind);
    expect(row(r.result.world).offer).toEqual(row(first.result.world).offer);
  });

  it('playing ahead never stops for one', () => {
    let w = playTo(airCareer(), 2), stopped = 0;
    for (let k = 0; k < 26; k++) {
      w = autoWeek(w, C).world;
      const o = row(w).offer!;
      if (!o.moment) continue;
      stopped++;
      expect(['bold', 'safe']).toContain(o.moment.answer);
    }
    expect(w.tv!.episodes).toHaveLength(26);
    expect(w.tv!.episodes[0]!.offer!.moment).toBeUndefined();
    expect(stopped).toBeGreaterThan(3);
  });
});

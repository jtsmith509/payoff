/**
 * The page's week report and ringside critic (D113, D114): estimates per show night, names from the world after the
 * week, cancellations, and unrated matches.
 */
import { describe, expect, it } from 'vitest';
import { constantsHash, loadPinnedConstants } from '@payoff/constants';
import { DEFAULT_HOOKS, ENGINE_VERSION, RULESET_VERSION, STANDARD_SCENARIO, startChannelSix, startRoadToDecember, stepWeek, takeProposal, type InboxItem, type SimEvent, type SimHooks, type TickResult, type WeekAnswers, type World } from '@payoff/engine';
import { criticStars, matchLine, nameIn, ownsMail, weekReport } from '../src/report';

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

  it('lists shows cancelled for want of wrestlers', () => {
    const everyoneHurt: SimHooks = { ...DEFAULT_HOOKS, rollInjuries: (ctx) => (ctx.night.day === 'Mon' ? ctx.match.wrestlers.map((wrestlerId) => ({ wrestlerId, drop: 16 })) : []), chooseSubstitute: () => null };
    const rep = weekReport(start, play(start, everyoneHurt));
    expect(rep.cancelled.length).toBeGreaterThan(0);
  });
});

describe('Channel 6 in the week report (D172)', () => {
  it('files the station\'s offer, review and renewal as letters, and a rundown for each episode', () => {
    let { world } = startChannelSix({ seed: 3, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(C) }, C);
    const letters: Record<string, number> = {};
    const aired: number[] = [];
    for (let k = 0; k < 26; k++) {
      const r = play(world);
      const rep = weekReport(world, r);
      for (const it of rep.items) if (it.channel === 'tv_letter') letters[it.id!] = rep.week;
      if (rep.tv?.episode) {
        aired.push(rep.week);
        expect(rep.tv.episode.audience).toBeGreaterThan(0);
        expect(rep.tv.episode.pickedBy).toBe('booker');
        expect(rep.tv.episode.town).not.toMatch(/^town/);
      }
      if (rep.week === 26) expect(rep.tv?.review).toMatchObject({ kind: 'renewal', bar: 20.5 });
      world = r.world;
    }
    expect(letters).toEqual({ 'tv-offer': 12, 'tv-review': 20, 'tv-renewal': 26 });
    expect(aired).toEqual(Array.from({ length: 13 }, (_, k) => 14 + k));
  });
});

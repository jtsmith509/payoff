import { describe, expect, it } from 'vitest';
import { constantsHash, loadPinnedConstants } from '@payoff/constants';
import { ENGINE_VERSION, RULESET_VERSION, STANDARD_SCENARIO, startRoadToDecember, stepWeek, takeProposal, type BookerView, type MatchBooking, type WeekCards } from '@payoff/engine';
import { finishOffer, reviewBooking, undoFinish, type FinishContext } from '../src/finish-change';

const C = loadPinnedConstants();
const matches: MatchBooking[] = ['X', 'Y', 'Z', 'A', 'B', 'C'].map((id, i) => ({
  id, wrestlers: [id, id + '2'], plannedWinner: id, finish: i < 3 ? 'clean' : 'dq', minutes: 12,
}));
const view = { calendar: { week: 43 }, roster: matches.flatMap(m => m.wrestlers).map((id, i) =>
  ({ id, name: id, starPower: 100 - i, doBusiness: 70 })) } as unknown as BookerView;
const cards: WeekCards = { loop: { id: 'L', kind: 'loop', matches: [] }, big: { id: 'S', kind: 'big', matches } };
const change = (patch: Partial<MatchBooking>): WeekCards => ({ ...cards, big: { ...cards.big!, matches: matches.map(m => m.id === 'A' ? { ...m, ...patch } : m) } });
const onlyA = (m: MatchBooking) => m.id === 'A';
const offer = (ctx: Partial<FinishContext> = {}, week = cards) => finishOffer(week, { view, check: () => {}, booker: onlyA, ...ctx }, C);
const loser = (patch: object) => ({ ...view, roster: view.roster.map(w => w.id === 'A2' ? { ...w, ...patch } : w) });

describe('one finish in the flagged span', () => {
  it('starts at the first eligible bout and skips a protected or refused loss', () => {
    expect(offer({ booker: m => m.id !== 'C', view: loser({ starPower: 500 }) })).toMatchObject({ index: 4 });
    expect(offer({ view: loser({ doBusiness: 30 }) })).toMatchObject({ reason: 'risk' });
    expect(offer({ refusals: { 'refusal:A:A2': 'pay' } })).toMatchObject({ reason: 'refusal' });
    expect(offer({ view: loser({ attraction: { terms: true, lossAgreed: false } }) })).toMatchObject({ reason: 'manager' });
    expect(offer({ view: loser({ attraction: { terms: true, lossAgreed: true } }) })).toMatchObject({ index: 3 });
    expect(offer({ view: { ...view, roster: view.roster.filter(w => w.id !== 'A2') } })).toMatchObject({ reason: 'unavailable' });
  });
  it('keeps player bookings, scripts, pins and the championship outcome', () => {
    expect(offer({ booker: () => false })).toEqual({ reason: 'locked' });
    expect(offer({ plans: [{ id: 'P', who: ['A2'], kind: 'protect', made: 41, until: 43 }] })).toEqual({ reason: 'protected' });
    expect(offer({ scripts: [{ id: 'S', who: ['A', 'A2'], start: 41, end: 43, beats: { '43': { winner: 'A', finish: 'dq' } } }] })).toEqual({ reason: 'script' });
    const belt = change({ title: true });
    expect(offer({ view: { ...view, title: { id: 'B', holder: 'A2' } } }, belt)).toEqual({ reason: 'title' });
    expect(offer({ view: { ...view, title: { id: 'B', holder: null } } }, belt)).toEqual({ reason: 'title' });
    expect(offer({ view: { ...view, title: { id: 'B', holder: 'A' } } }, belt)).toMatchObject({ index: 3 });
  });
  it('checks both cards and keeps the pay split, stipulation, falls and move calls', () => {
    const week = change({ stip: 'falls', falls: '2-1', minutes: 20, moves: { A: 'save' } });
    const allocation = matches.map((_, i) => ({ focus: +!i, hype: +!i, production: +!i }));
    const split = { ...week, big: { ...week.big!, allocation } };
    const result = offer({}, split);
    if (!result || 'reason' in result) throw new Error('expected a finish');
    expect(result.cards.big!.allocation).toBe(allocation);
    expect(result.cards.big!.matches[3]).toEqual({ ...week.big!.matches[3], finish: 'clean' });
    expect(offer({ check: candidate => {
      if (candidate.loop === cards.loop && candidate.big?.matches[3]?.finish === 'clean') throw new Error('illegal card');
    } })).toEqual({ reason: 'rules' });
  });
  it('leaves clean shows quiet, ignores draws and considers dirty wins in a mixed span', () => {
    expect(offer({}, change({ finish: 'draw' }))).toBeNull();
    const mixed = { ...cards, big: { ...cards.big!, matches: matches.map((m, i) =>
      ({ ...m, finish: (['clean', 'dirty', 'draw', 'dirty', 'dirty', 'dq'] as const)[i]! })) } };
    expect(offer({ booker: () => true }, mixed)).toMatchObject({ index: 1, edit: { from: 'dirty' } });
  });
  it('undo leaves later edits to other rows alone and expires if the edited bout or week changes', () => {
    const o = offer();
    if (!o || 'reason' in o) throw new Error('expected a finish');
    const later = (index: number) => ({ ...o.cards, big: { ...o.cards.big!, matches: o.cards.big!.matches.map((m, i) => i === index ? { ...m, minutes: 14 } : m) } });
    expect(undoFinish(later(4), o.edit, 43)?.big!.matches[4]?.minutes).toBe(14);
    expect(undoFinish(later(3), o.edit, 43)).toBeNull();
    expect(undoFinish(o.cards, o.edit, 44)).toBeNull();
    expect(undoFinish(o.cards, { ...o.edit, from: 'draw' } as never, 43)).toBeNull();
  });
  it('uses the actual Office and card rules without running the week', () => {
    const { world } = startRoadToDecember({ seed: 2, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(C) }, C);
    const start = JSON.stringify(world);
    const s = stepWeek(world, C, {});
    if (s.kind !== 'decision' || s.decision.kind !== 'owner') throw new Error('expected the Office');
    const r = reviewBooking(world, takeProposal({}, s.decision), C)!;
    expect(() => r.check(r.proposal)).not.toThrow();
    const broken = (patch: Partial<MatchBooking>) => ({ ...r.proposal, loop: { ...r.proposal.loop, matches: r.proposal.loop.matches.map((m, i) => i ? m : { ...m, ...patch }) } });
    expect(() => r.check(broken({ minutes: 999 }))).toThrow();
    expect(() => r.check(broken({ wrestlers: ['unknown', 'unavailable'] }))).toThrow();
    expect(() => r.check(broken({ stip: 'nodq', finish: 'dq' }))).toThrow();
    expect(JSON.stringify(world)).toBe(start);
  });
});

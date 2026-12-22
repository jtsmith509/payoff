import { describe, expect, it } from 'vitest';
import { constantsHash, loadPinnedConstants } from '@payoff/constants';
import { ENGINE_VERSION, RULESET_VERSION, cents, stepWeek, takeProposal, type WeekAnswers, type World } from '@payoff/engine';
import { NEW_GAME, PROMOTION, runIdentity } from '../src/scenarios';
import { COMPATIBLE_ENGINES, checkSave, draftedOf } from '../src/save';

const c = loadPinnedConstants();
const opts = { ...NEW_GAME, economy: { version: 2 }, tvOffers: true, style: { featureStyle: 'balanced', rosterStyle: 'mixed' },
  premises: true, presence: true, townMemory: true, styleFit: true, settledMemory: true } as const;
const seed = 2;
const opening = PROMOTION.start(seed, c, undefined, opts);

describe('the saved opening pay rule', () => {
  it('uses the trade on a fresh career and preserves an older start with no opening rule', () => {
    expect(opening.world.starPowerRules).toBe('walk-v1');
    expect(opening.world.wrestlers.C0028!.deal?.traded).toBe(9500);
    expect(opening.drafted?.careerRecord?.openingPay).toBe('trade-v1');
    expect(COMPATIBLE_ENGINES).toContain('0.69.3');
    const { careerRecord, ...drafted } = opening.drafted!;
    const { openingPay: _pay, ...old } = careerRecord!;
    for (const draft of [drafted, { ...drafted, careerRecord: old }, { ...drafted, career: [] }]) {
      const start = PROMOTION.start(seed, c, { drafted: draft }, opts);
      expect(start.world.career).not.toHaveProperty('openingPay');
      for (const id of start.world.promotion!.roster) expect(start.world.wrestlers[id]!.deal).not.toHaveProperty('traded');
    }
    expect(draftedOf({ drafted: { ...drafted, careerRecord: { ...old, openingPay: 'unknown' } } })).toBeNull();
  });

  it('loads both 0.70.0 builds directly, keeping the preview trade or the released walk independently', () => {
    const id = { engine: ENGINE_VERSION, compatible: COMPATIBLE_ENGINES, constantsHash: constantsHash(c),
      rulesetVersion: RULESET_VERSION, scenarioIds: [PROMOTION.id] };
    const { starPowerRules: _walk, ...beforeWalk } = opts;
    const { openingPay: _pay, ...ordinary } = opening.drafted!.careerRecord!;
    const preview = PROMOTION.start(seed, c, undefined, beforeWalk);
    const released = PROMOTION.start(seed, c, { drafted: { ...opening.drafted!, careerRecord: ordinary } }, opts);
    for (const start of [preview, released]) {
      const raw = JSON.parse(JSON.stringify({ ...start, v: 2, engine: '0.70.0', reports: [], answers: {}, answersWeek: 1, log: [] }));
      raw.world.identity.engineVersion = raw.engine;
      if (start === preview) raw.world.identity.constantsHash = '99408f5a38e9723b240788aa6605c141249971d8307ef23e61347930fec240a3';
      const loaded = checkSave(raw, id);
      if (typeof loaded === 'string') throw new Error(loaded);
      expect(loaded.world).toStrictEqual(raw.world);
      expect(loaded.world.starPowerRules).toBe(start === released ? 'walk-v1' : undefined);
      expect(loaded.drafted?.careerRecord?.openingPay).toBe(start === preview ? 'trade-v1' : undefined);
      expect(loaded.world.wrestlers.C0028!.deal?.traded).toBe(start === preview ? 9500 : undefined);
    }
  });

  it('rebuilds every week and the pending counter from the draft and decision log alone, including a two-for-two change', () => {
    const log: WeekAnswers[] = [], results = [];
    let world = opening.world;
    const roster = world.promotion!.roster;
    const finish = (w: World, a: WeekAnswers) => {
      for (;;) {
        const s = stepWeek(w, c, a);
        if (s.kind === 'done') return { result: s.result, answers: a };
        if (s.kind !== 'decision') throw new Error(JSON.stringify(s));
        a = takeProposal(a, s.decision);
      }
    };
    const owner = { ticketPrice: world.promotion!.ticketPrice, release: roster.at(-1)!, extraReleases: [roster.at(-2)!],
      hire: world.talentPool[0]!.id, extraHires: [world.talentPool[1]!.id] };
    for (let week = 1; week <= 52; week++) {
      const s = stepWeek(world, c, {});
      if (s.kind === 'decision' && s.decision.kind === 'renewal' && s.decision.situation.deal.traded) break;
      const { result, answers } = finish(world, week === 1 ? { owner } : {});
      results.push(result);
      log.push(answers);
      world = result.world;
    }
    expect(results[0]!.events.filter(e => e.type === 'release' || e.type === 'hire')).toHaveLength(4);
    for (const id of [owner.hire, ...owner.extraHires]) expect(results[0]!.world.wrestlers[id]!.deal).not.toHaveProperty('traded');
    const due = stepWeek(world, c, {});
    if (due.kind !== 'decision' || due.decision.kind !== 'renewal') throw new Error('No pending renewal');
    const { key, situation: { ask, deal } } = due.decision;
    expect(deal.traded).toBeTruthy();
    const pending: WeekAnswers = { renewals: { [key]: { kind: 'counter', guarantee: cents(ask.guarantee - 100), points: ask.points } } };
    const saved = JSON.parse(JSON.stringify({ drafted: opening.drafted, log, pending }));
    const draft = draftedOf(saved)!;
    expect(draft.careerRecord?.openingPay).toBe('trade-v1');
    let rebuilt = PROMOTION.start(seed, c, { drafted: draft }, opts).world;
    expect(rebuilt).toStrictEqual(opening.world);
    for (const [i, answers] of saved.log.entries()) {
      const s = stepWeek(rebuilt, c, answers);
      if (s.kind !== 'done') throw new Error('Rebuild refused week ' + (i + 1));
      expect(s.result.events).toStrictEqual(results[i]!.events);
      expect(s.result.ledger).toStrictEqual(results[i]!.ledger);
      expect(s.result.world).toStrictEqual(results[i]!.world);
      rebuilt = s.result.world;
    }
    expect(stepWeek(rebuilt, c, {})).toStrictEqual(due);
    expect(stepWeek(rebuilt, c, saved.pending)).toStrictEqual(stepWeek(world, c, pending));
    const next = finish(rebuilt, saved.pending);
    expect(next).toStrictEqual(finish(world, pending));
    expect(next.result.world.identity).toEqual(runIdentity(seed, c));
    expect(next.result.events.some(e => e.type === 'deal' && e.payload.how === 'countered')).toBe(true);
    expect(next.result.world.wrestlers[due.decision.situation.wrestlerId]!.deal).not.toHaveProperty('traded');
  });
});

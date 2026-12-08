/**
 * The office's ticket-price forecast (D125 E1), checked against simulated weeks: at each week's office decision, the
 * forecast at the price the office chose is compared with each loop town's crowd that week. The centre is unbiased,
 * the range holds about 80% of crowds (a floor-only town counts when the crowd reaches the floor), and it answers the
 * price question it's for: a higher price draws a smaller crowd.
 */
import { describe, expect, it } from 'vitest';
import { constantsHash, loadPinnedConstants } from '@payoff/constants';
import { ENGINE_VERSION, RULESET_VERSION, STANDARD_SCENARIO, priceForecast, startRoadToDecember, stepWeek, weekNights, type OwnerView, type PriceForecast, type WeekAnswers, type World } from '../src';

/** This week's loop towns, from the calendar: a big-show week's loop skips Saturday's town (I126). */
const scheduled = (w: World, view: OwnerView) => weekNights(view.calendar).filter((n) => n.card === 'loop').map((n) => w.towns[n.townIndex]!.id);

const C = loadPinnedConstants();

describe('the office\'s ticket-price forecast', () => {
  it('is unbiased with an 80% range across territories', () => {
    const rows: Array<{ low: number; mid: number; high: number; actual: number; floorOnly: boolean }> = [];
    for (const seed of [2, 3, 5, 7, 11, 13]) {
      let w = startRoadToDecember({ seed, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(C) }, C).world;
      for (let wk = 0; wk < 12 && w.status !== 'folded'; wk++) {
        let a: WeekAnswers = {};
        let f: PriceForecast | null = null;
        for (let g = 0; g < 20; g++) {
          const s = stepWeek(w, C, a);
          if (s.kind === 'done') {
            const shows = s.result.world.history.at(-1)?.shows ?? [];
            for (const t of f?.towns ?? []) {
              const show = shows.find((x) => x.kind === 'loop' && x.townId === t.townId);
              // Every town forecast must have had a loop show that week: none is skipped silently (I126).
              expect(show, `week ${s.result.world.week}: ${t.townId} was forecast but had no loop show`).toBeDefined();
              rows.push({ low: t.low, mid: t.mid, high: t.high, actual: show!.attendance, floorOnly: t.floorOnly });
            }
            w = s.result.world;
            break;
          }
          if (s.kind !== 'decision') throw new Error(s.kind);
          const d = s.decision;
          if (d.kind === 'owner') {
            f = priceForecast(d.view as OwnerView, d.proposal.ticketPrice, C, scheduled(w, d.view as OwnerView));
            if (f) expect(f.towns.map((t) => t.townId).sort()).toEqual([...scheduled(w, d.view as OwnerView)].sort());
            // The towns add up to the loop line, within rounding (the text pilot's rent warning reads a town's own share).
            if (f && f.towns.length) expect(Math.abs(f.towns.reduce((s, t) => s + t.mid, 0) - f.crowd.mid)).toBeLessThanOrEqual(f.towns.length);
            a = { ...a, owner: d.proposal };
          }
          else if (d.kind === 'cards') a = { ...a, cards: d.proposal };
          else if (d.kind === 'recovery') a = { ...a, recoveries: { ...a.recoveries, [d.key]: d.proposal } };
          else if (d.kind === 'refusal') a = { ...a, refusals: { ...a.refusals, [d.key]: d.proposal } };
        }
      }
    }
    const ranged = rows.filter((r) => !r.floorOnly);
    const inside = rows.filter((r) => (r.floorOnly ? r.actual >= r.low : r.actual >= r.low && r.actual <= r.high)).length / rows.length;
    const bias = ranged.reduce((x, r) => x + Math.log(Math.max(1, r.actual) / Math.max(1, r.mid)), 0) / ranged.length;
    expect(rows.length).toBeGreaterThan(200);
    expect(Math.abs(bias)).toBeLessThan(0.06);
    expect(inside).toBeGreaterThan(0.72);
    expect(inside).toBeLessThan(0.92);
  }, 600000);
  it('projects a smaller crowd at a higher price, reads sell-outs as a floor, and nets payoffs and rent from the gate', () => {
    let w = startRoadToDecember({ seed: 2, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(C) }, C).world;
    let view: OwnerView | undefined;
    for (let wk = 0; wk < 6; wk++) {
      let a: WeekAnswers = {};
      for (let g = 0; g < 20; g++) {
        const s = stepWeek(w, C, a);
        if (s.kind === 'done') { w = s.result.world; break; }
        if (s.kind !== 'decision') throw new Error(s.kind);
        const d = s.decision;
        if (d.kind === 'owner') { view = d.view as OwnerView; a = { ...a, owner: d.proposal }; }
        else if (d.kind === 'cards') a = { ...a, cards: d.proposal };
        else if (d.kind === 'recovery') a = { ...a, recoveries: { ...a.recoveries, [d.key]: d.proposal } };
        else if (d.kind === 'refusal') a = { ...a, refusals: { ...a.refusals, [d.key]: d.proposal } };
      }
    }
    const now = view!.ticketPrice;
    const here = priceForecast(view!, now, C)!, dearer = priceForecast(view!, (now + 50) as typeof now, C)!, cheaper = priceForecast(view!, (now - 25) as typeof now, C)!;
    expect(here.towns.length).toBeGreaterThanOrEqual(5);
    expect(dearer.crowd.mid).toBeLessThan(here.crowd.mid);
    expect(cheaper.crowd.mid).toBeGreaterThanOrEqual(here.crowd.mid);
    for (const t of here.towns) {
      expect(t.low).toBeLessThanOrEqual(t.mid);
      expect(t.mid).toBeLessThanOrEqual(t.high);
      expect(t.high).toBeLessThanOrEqual(t.capacity);
      if (t.floorOnly) expect(t.high).toBe(t.capacity);
    }
    expect(here.gate.mid).toBe(here.crowd.mid * now);
    expect(here.take.mid).toBeLessThan(here.gate.mid + here.crowd.mid * C.CONCESSION_PER_HEAD * 100);
    expect(here.spread).toBeGreaterThan(0.05);
    expect(priceForecast({ ...view!, history: [] }, now, C)).toBeNull();
  });
});

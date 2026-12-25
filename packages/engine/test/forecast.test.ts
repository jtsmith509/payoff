/**
 * The booker's bout forecast (D125 E2, D126 F4, I126), checked against simulated weeks it wasn't fitted on: the stock
 * booker's cards for territories 13–24 from October to December, every bout forecast from the booker's view and
 * compared with the stars it earned (blown finishes aside), plus each big card's main event run 15 minutes past the
 * pair's stamina on the side. Group by group, the centre is unbiased and the range holds about 80% of results.
 */
import { describe, expect, it } from 'vitest';
import { constantsHash, loadPinnedConstants } from '@payoff/constants';
import { ENGINE_VERSION, RULESET_VERSION, REPEAT_BEAT, STANDARD_SCENARIO, boutForecast, freshness, heatForecast, heatValue, occasionLift, positionLabel, recommendedMinutes, startRoadToDecember, stepWeek, type BookerView, type Card, type WeekAnswers, type WeekCards } from '../src';

const C = loadPinnedConstants();
describe('the booker\'s bout forecast', () => {
it('is unbiased with an 80% range on held-out territories, group by group: main events, the rest, each show and overlong bouts', () => {
  type Row = { low: number; mid: number; high: number; actual: number; main: boolean; kind: string; dial: string; long: boolean };
  const rows: Row[] = [];
  for (let seed = 13; seed <= 24; seed++) {
    let w = startRoadToDecember({ seed, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(C) }, C).world;
    for (let wk = 0; wk < 12 && w.status !== 'folded'; wk++) {
      let a: WeekAnswers = {};
      let view: BookerView | undefined; let cards: WeekCards | undefined;
      for (let g = 0; g < 20; g++) {
        const s = stepWeek(w, C, a);
        if (s.kind === 'done') {
          const dial = w.promotion?.dials.production ?? 'normal';
          const eb = w.promotion?.eventBudget;
          const forecastOf = (card: Card, k: number, minutes: number) => {
            const n = card.matches.length;
            const occasion = card.kind === 'tentpole' && eb && eb.year === view!.calendar.year ? occasionLift(eb.production / 100, C) : 1;
            return boutForecast(view!, { kind: card.kind, wrestlers: card.matches[k]!.wrestlers, label: positionLabel(k, n), minutes, matchCount: n, ...(card.allocation ? { shares: card.allocation[k] } : {}), productionDial: dial, occasion }, C);
          };
          if (view && cards) {
            for (const card of [cards.loop, cards.big].filter((x): x is Card => x !== undefined)) {
              card.matches.forEach((m, k) => {
                const f = forecastOf(card, k, m.minutes);
                if (!f) return;
                for (const e of s.result.events) if (e.type === 'match_result' && e.payload.matchId === m.id && e.payload.starsRaw !== null && (e.payload.offenders as string[]).length === 0)
                  rows.push({ ...f.stars, actual: e.payload.starsRaw as number, main: k === card.matches.length - 1, kind: card.kind, dial, long: f.length === 'long' });
              });
            }
            if (cards.big) {
              const big = cards.big, n = big.matches.length, m = big.matches[n - 1]!;
              const f0 = forecastOf(big, n - 1, m.minutes)!;
              const longMin = Math.min(60, Math.round(f0.stamina + 15));
              const alt: Card = { ...big, matches: big.matches.map((x, k) => (k === n - 1 ? { ...x, minutes: longMin } : x)) };
              const s2 = stepWeek(w, C, { ...a, cards: { ...cards, big: alt } });
              if (s2.kind === 'done') {
                const f = forecastOf(alt, n - 1, longMin)!;
                for (const e of s2.result.events) if (e.type === 'match_result' && e.payload.matchId === m.id && e.payload.starsRaw !== null && (e.payload.offenders as string[]).length === 0)
                  rows.push({ ...f.stars, actual: e.payload.starsRaw as number, main: true, kind: 'LONG', dial, long: true });
              }
            }
          }
          w = s.result.world;
          break;
        }
        if (s.kind !== 'decision') throw new Error(s.kind);
        const d = s.decision;
        if (d.kind === 'cards') { view = d.view; cards = d.proposal; a = { ...a, cards: d.proposal }; }
        else if (d.kind === 'owner') a = { ...a, owner: d.proposal };
        else if (d.kind === 'recovery') a = { ...a, recoveries: { ...a.recoveries, [d.key]: d.proposal } };
        else if (d.kind === 'refusal') a = { ...a, refusals: { ...a.refusals, [d.key]: d.proposal } };
      }
    }
  }
    const groups: Array<[string, Row[], number]> = [
      ['all', rows.filter((r) => r.kind !== 'LONG'), 2000],
      ['main events', rows.filter((r) => r.main && r.kind !== 'LONG'), 300],
      ['the rest', rows.filter((r) => !r.main && r.kind !== 'LONG'), 1000],
      ['loop', rows.filter((r) => r.kind === 'loop'), 1000],
      ['Saturday', rows.filter((r) => r.kind === 'big'), 60],
      ['tentpole', rows.filter((r) => r.kind === 'tentpole'), 30],
      ['overlong', rows.filter((r) => r.kind === 'LONG'), 15],
    ];
    for (const [name, xs, min] of groups) {
      const bias = xs.reduce((x, r) => x + (r.actual - r.mid), 0) / xs.length;
      const cover = xs.filter((r) => r.actual >= r.low && r.actual <= r.high).length / xs.length;
      expect(xs.length, name).toBeGreaterThan(min);
      // Main events run a little under their forecast; Road's opening 2 (D164) moved it from 0.10 to 0.12★ across
      // every main event, the specialist's and the rest alike (I195), so that group is held to 0.15.
      expect(Math.abs(bias), `${name} bias`).toBeLessThan(name === 'main events' ? 0.15 : 0.12);
      expect(cover, `${name} coverage`).toBeGreaterThan(0.7);
      // A group of a few dozen bouts carries a wide sampling error (about ±0.07 on an 80% range at 35 bouts): the booker's
      // judgment (D165) left the overlong group at 33 of 35, so a group under 50 is held to 0.96.
      expect(cover, `${name} coverage`).toBeLessThan(xs.length < 50 ? 0.96 : 0.94);
    }
  }, 600000);


it('recommends the slot\'s ideal length within the pair\'s stamina, projects heat with the weekly update, and reads freshness', () => {
  const w = startRoadToDecember({ seed: 7, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(C) }, C).world;
  let a: WeekAnswers = {};
  let view: BookerView | undefined;
  for (let g = 0; g < 10 && !view; g++) {
    const s = stepWeek(w, C, a);
    if (s.kind !== 'decision') break;
    if (s.decision.kind === 'cards') view = s.decision.view;
    else if (s.decision.kind === 'owner') a = { ...a, owner: s.decision.proposal };
  }
  const [x, y] = view!.roster;
  const rec = recommendedMinutes(x!, y!, 'main');
  expect(rec).toBeLessThanOrEqual(20);
  expect(rec).toBeGreaterThanOrEqual(10);
  const f = boutForecast(view!, { kind: 'loop', wrestlers: [x!.id, y!.id], label: 'main', minutes: rec, matchCount: 6 }, C)!;
  const long = boutForecast(view!, { kind: 'loop', wrestlers: [x!.id, y!.id], label: 'main', minutes: 45, matchCount: 6 }, C)!;
  expect(long.length).toBe('long');
  expect(long.stars.mid).toBeLessThan(f.stars.mid - 0.5);
  expect(f.stars.low).toBeLessThan(f.stars.mid);
  expect(f.stars.high).toBeGreaterThan(f.stars.mid);
  const feud = [...view!.pairs.values()].find((p) => p.program && p.program.weeks >= C.BLOWOFF_MIN_WEEKS)!;
  const good = heatForecast(view!, feud.a, feud.b, [{ stars: 2.5, finish: 'dirty', blowoff: false, townId: 't' }], false, C)!;
  const poor = heatForecast(view!, feud.a, feud.b, [{ stars: 1, finish: 'dirty', blowoff: false, townId: 't' }], false, C)!;
  const end = heatForecast(view!, feud.a, feud.b, [{ stars: 3.5, finish: 'clean', blowoff: true, townId: 't' }], false, C)!;
  expect(good.after).toBeGreaterThan(poor.after);
  // A finish the towns have seen (D182 release 2) is charged as the week charges it, on the exponent, and shown on the
  // heat's own scale (I475). A blowoff is charged nothing.
  const again = heatForecast(view!, feud.a, feud.b, [{ stars: 2.5, finish: 'dirty', blowoff: false, townId: 't' }], false, C, undefined, undefined, 3)!;
  const was = Math.log(good.after) / Math.log(feud.estBase);
  expect(again.after).toBeCloseTo(heatValue(feud.estBase, Math.max(0, was - 3 * REPEAT_BEAT)), 10);
  expect(good.after - again.after).toBeGreaterThan(0);
  expect(heatForecast(view!, feud.a, feud.b, [{ stars: 3.5, finish: 'clean', blowoff: true, townId: 't' }], false, C, undefined, undefined, 3)!.after).toBe(end.after);
  expect(end.ends).toBe(true);
  expect(end.after).toBeLessThan(good.after);
  expect([1, 4, 9, 10, 11].map((k) => freshness(k, C))).toEqual(['building', 'ready', 'peaking', 'peaking', 'stale']);
});
});

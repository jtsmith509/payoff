/**
 * The booker's bout forecast (D125 E2, D126 F4), checked against simulated weeks: the stock booker's cards for three
 * territories from October to December, every bout forecast from the booker's view and compared with the stars it
 * earned (blown finishes aside), plus each big card's main event run 15 minutes past the pair's stamina on the side.
 * The forecast's centre is unbiased and its range holds about 80% of results, long bouts included.
 */
import { describe, expect, it } from 'vitest';
import { constantsHash, loadPinnedConstants } from '@payoff/constants';
import { ENGINE_VERSION, RULESET_VERSION, STANDARD_SCENARIO, boutForecast, freshness, heatForecast, occasionLift, positionLabel, recommendedMinutes, startRoadToDecember, stepWeek, type BookerView, type Card, type WeekAnswers, type WeekCards } from '../src';

const C = loadPinnedConstants();
describe('the booker\'s bout forecast', () => {
it('is unbiased with an 80% range, on ordinary and overlong bouts', () => {
  const rows: Array<{ low: number; mid: number; high: number; actual: number; long: boolean; kind: string }> = [];
  const longRows: typeof rows = [];
  for (const seed of [2, 7, 11]) {
    let w = startRoadToDecember({ seed, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(C) }, C).world;
    for (let wk = 0; wk < 12 && w.status !== 'folded'; wk++) {
      let a: WeekAnswers = {};
      let view: BookerView | undefined; let cards: WeekCards | undefined;
      for (let g = 0; g < 20; g++) {
        const s = stepWeek(w, C, a);
        if (s.kind === 'done') {
          if (view !== undefined && cards !== undefined) {
            const v = view;
            for (const card of [cards.loop, cards.big].filter((x): x is Card => x !== undefined)) {
              const n = card.matches.length;
              card.matches.forEach((m, k) => {
                const label = positionLabel(k, n);
                const eb = w.promotion?.eventBudget;
                const occasion = card.kind === 'tentpole' && eb && eb.year === v.calendar.year ? occasionLift(eb.production / 100, C) : 1;
                const f = boutForecast(v, { kind: card.kind, wrestlers: m.wrestlers, label, minutes: m.minutes, matchCount: n, ...(card.allocation ? { shares: card.allocation[k] } : {}), occasion }, C);
                if (!f) return;
                for (const e of s.result.events) if (e.type === 'match_result' && e.payload.matchId === m.id && e.payload.starsRaw !== null && ((e.payload.offenders as string[]).length === 0)) rows.push({ ...f.stars, actual: e.payload.starsRaw as number, long: f.length === 'long', kind: card.kind });
              });
            }
          }
          if (view && cards?.big) {
            const big = cards.big; const n = big.matches.length; const m = big.matches[n - 1]!;
            const label = positionLabel(n - 1, n);
            const f0 = boutForecast(view, { kind: big.kind, wrestlers: m.wrestlers, label, minutes: m.minutes, matchCount: n }, C)!;
            const longMin = Math.min(60, Math.round(f0.stamina + 15));
            const alt: Card = { ...big, matches: big.matches.map((x, k) => (k === n - 1 ? { ...x, minutes: longMin } : x)) };
            const s2 = stepWeek(w, C, { ...a, cards: { ...cards, big: alt } });
            if (s2.kind === 'done') {
              const eb = w.promotion?.eventBudget;
              const occasion = big.kind === 'tentpole' && eb && eb.year === view.calendar.year ? occasionLift(eb.production / 100, C) : 1;
              const f = boutForecast(view, { kind: big.kind, wrestlers: m.wrestlers, label, minutes: longMin, matchCount: n, ...(big.allocation ? { shares: big.allocation[n - 1] } : {}), occasion }, C)!;
              for (const e of s2.result.events) if (e.type === 'match_result' && e.payload.matchId === m.id && e.payload.starsRaw !== null && (e.payload.offenders as string[]).length === 0) longRows.push({ ...f.stars, actual: e.payload.starsRaw as number, long: true, kind: 'long' });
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
  const stats = (xs: typeof rows) => ({ n: xs.length, bias: xs.reduce((x, r) => x + (r.actual - r.mid), 0) / xs.length, cover: xs.filter((r) => r.actual >= r.low && r.actual <= r.high).length / xs.length });
  const all = stats(rows), long = stats(longRows);
  expect(all.n).toBeGreaterThan(500);
  expect(Math.abs(all.bias)).toBeLessThan(0.08);
  expect(all.cover).toBeGreaterThan(0.72);
  expect(all.cover).toBeLessThan(0.9);
  expect(long.n).toBeGreaterThan(3);
  expect(Math.abs(long.bias)).toBeLessThan(0.35);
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
  expect(end.ends).toBe(true);
  expect(end.after).toBeLessThan(good.after);
  expect([1, 4, 9, 10, 11].map((k) => freshness(k, C))).toEqual(['building', 'ready', 'peaking', 'peaking', 'stale']);
});
});

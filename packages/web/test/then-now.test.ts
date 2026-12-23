import { describe, expect, it } from 'vitest';
import { letterBand, type OwnerRosterEntry, type OwnerView, type World } from '@payoff/engine';
import type { Difficulty, Save } from '../src/save';
import { fileRows, readOpenings, recordOpenings, townComparisonRows } from '../src/then-now';

const person = (id = 'a', starPower = 607, pay = 12300) => ({
  id, status: 'active', age: 32, starPower, est: { physicality: 57.9, storytelling: 68.5, persona: 44 },
  deal: { guarantee: pay },
}) as OwnerRosterEntry;
const view = (roster: OwnerRosterEntry[], pool: OwnerRosterEntry[] = []) => ({ roster, pool }) as unknown as OwnerView;
const town = { id: 'T-A', popularity: 42 };
const game = (week = 0, difficulty: Difficulty = 'standard') => ({
  scenario: { startWeek: 1 }, difficulty, world: { week, towns: [town], promotion: { roster: ['a'] } },
}) as unknown as Save;
const after = (...roster: string[]) => ({ promotion: { roster } }) as unknown as World;
const visit = (attendance: number) => ({ n: { attendance, gate: attendance * 200 } });
const nights = [900, 600, 500, 400, 300, 200].map(visit);

describe('Opening and current', () => {
  it('shows only Current for four weeks and until the fifth visit, then compares overlapping sets of four', () => {
    const g = game();
    recordOpenings(g, view([person()]), 0);
    for (let week = 0; week < 4; week++) {
      g.world = { ...g.world, week };
      expect(fileRows(g, person(), 0).map(x => x.label)).toEqual(['Current']);
      expect(townComparisonRows(g, town, nights)).toHaveLength(1);
    }
    g.world = { ...g.world, week: 4 };
    expect(townComparisonRows(g, town, [])).toMatchObject([{ cells: ['Cool', '—', '—'] }]);
    expect(townComparisonRows(g, town, nights.slice(2))).toHaveLength(1);
    expect(townComparisonRows(g, { ...town, popularity: 57 }, nights)).toMatchObject([
      { label: 'Opening', cells: ['Cool', '350.0', '$700'] },
      { label: 'Current', cells: ['Warm', '600.0', '$1,200'] },
      { label: 'Change', cells: ['↑', '+250.0', '+$500'] },
    ]);
  });

  it.each(['easy', 'standard', 'hard'] as const)('keeps only the file’s letters on %s, with signed changes to the guarantee', level => {
    const g = game(0, level);
    recordOpenings(g, view([person()]), 0);
    g.world = { ...g.world, week: 8 };
    const rows = fileRows(g, { ...person('a', 590, 9800), est: { physicality: 70, storytelling: 68.2, persona: 34 } }, 0);
    const letters = [57.9, 68.5, 44].map(x => letterBand(x).replace('-', '−'));
    expect(rows[0]).toMatchObject({ label: 'Opening', cells: ['607.0', ...letters, '32.0', '$123'] });
    expect(rows[2]?.cells).toEqual(['−17.0', '↑', '=', '↓', '0.0', '−$25']);
    expect(JSON.stringify(g.openings)).not.toContain('57.9');
  });

  it('names the first observable week on an older save and keeps the earliest town book', () => {
    const g = game(16);
    g.townBooks = { 'T-A': { years: [{ from: 7, start: 15 }] } } as unknown as Save['townBooks'];
    recordOpenings(g, view([person()]), 0);
    const saved = JSON.parse(JSON.stringify(g.openings));
    expect(readOpenings(saved, 1, 17)).toEqual(g.openings);
    expect(readOpenings({ ...saved, files: { a: { ...saved.files.a, ring: 99 } } }, 1, 17)).toBeUndefined();
    g.world = { ...g.world, week: 19 };
    expect(fileRows(g, person(), 0)[0]?.label).toContain('Week 17');
    expect(townComparisonRows(g, town, nights)[0]?.label).toContain('Week 7');
    expect(townComparisonRows(g, town, nights)[0]?.cells[0]).toBe('Cold');
  });

  it('keeps the offer in week ten through a renewal, drops it on departure and starts over on return', () => {
    const g = game();
    recordOpenings(g, view([person()]), 0);
    const { deal, ...agent } = person('b');
    const offer = { ...agent, ask: { guarantee: deal!.guarantee, points: 1 } };
    g.world = { ...g.world, week: 9 };
    recordOpenings(g, view([person()], [offer]), 0, after('a', 'b'));
    g.world = { ...g.world, week: 10 };
    recordOpenings(g, view([person(), person('b', 650, 23400)]), 0);
    const hired = fileRows(g, person('b', 650, 23400), 0);
    expect(hired[0]?.label).toContain('Week 10');
    expect(hired[0]?.cells.at(-1)).toBe('$123');
    expect(hired[2]?.cells.at(-1)).toBe('+$111');
    recordOpenings(g, undefined, 0, after('a'));
    expect(g.openings?.files.b).toBeUndefined();
    g.world = { ...g.world, week: 13 };
    recordOpenings(g, view([person()], [{ ...offer, starPower: 700 }]), 0, after('a', 'b'));
    g.world = { ...g.world, week: 14 };
    const back = fileRows(g, person('b'), 0);
    expect(back[0]?.label).toContain('Week 14');
    expect(back[0]?.cells[0]).toBe('700.0');
  });

  it('stays under 10 KB with 40 places turning over every week for eight years', () => {
    const g = game();
    g.world = { ...g.world, towns: Array.from({ length: 5 }, (_, i) => ({ ...town, id: 'T-' + i })) as unknown as World['towns'] };
    let peak = 0;
    for (let week = 0; week < 416; week++) {
      const roster = Array.from({ length: 40 }, (_, i) => person(`C${week}-${i}`));
      g.world = { ...g.world, week };
      recordOpenings(g, view(roster), 0, after(...roster.map(x => x.id)));
      const { openings: _openings, ...without } = g;
      peak = Math.max(peak, JSON.stringify(g).length - JSON.stringify(without).length);
    }
    expect(peak).toBeGreaterThan(0);
    expect(peak).toBeLessThanOrEqual(10000);
  });
});

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { constantsHash, loadPinnedConstants } from '@payoff/constants';
import { ENGINE_VERSION, ROAD_TO_DECEMBER, RULESET_VERSION, STANDARD_SCENARIO, startRoadToDecember } from '@payoff/engine';
import { paperName } from '@payoff/media';
import { checkSave, COMPATIBLE_ENGINES, saveInfo, saveText, type Save } from '../src/save';
import { homeNames } from '../src/port-quinlan';
import { venueOf } from '../src/bill';

const C = loadPinnedConstants();
const id = { engine: ENGINE_VERSION, compatible: [], constantsHash: constantsHash(C), rulesetVersion: RULESET_VERSION, scenarioIds: [ROAD_TO_DECEMBER.id] };
const { world, scenario } = startRoadToDecember({ seed: 2, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: id.constantsHash }, C);
const profile = {
  ...world.promotion!.profile!, shortName: 'HCW', circuitName: 'the Harbor Circuit', tentpoleName: 'Harbor City Lamplight Classic',
  tagline: 'Promoting wrestling on the Harbor Circuit since 1946.',
  history: 'HCW made its name on weeknight cards in five towns. In the smaller halls, the same fans sit ringside every week and remember who cheated whom. Harbor City gets the big Saturday cards, and the Lamplight Classic is where the promotion settles its biggest score of the year.',
};
const old = () => ({
  v: 2, engine: ENGINE_VERSION, scenario, answersWeek: world.week + 1, answers: {}, draft: null, reports: [], verdict: null,
  world: { ...world, towns: world.towns.map(t => t.id === 'T-A' ? { ...t, name: 'Harbor City' } : t),
    promotion: { ...world.promotion!, name: 'Harbor City Wrestling', profile: { ...profile } } },
});

describe('Port Quinlan on the Tidewater Circuit', () => {
  it('opens a new game with the local paper, hall and the promotion on the same circuit', () => {
    expect(world.towns[0]).toMatchObject({ id: 'T-A', name: 'Port Quinlan', capacity: 4000 });
    expect(world.promotion).toMatchObject({ name: 'Port Quinlan Wrestling', profile: {
      shortName: 'PQW', tagline: 'Promoting wrestling on the Tidewater Circuit since 1946.',
      circuitName: 'the Tidewater Circuit', tentpoleName: 'Port Quinlan Lamplight Classic',
    } });
    expect(venueOf('T-A', 'Port Quinlan').name).toBe('Port Quinlan Memorial Hall');
    expect(paperName('Port Quinlan')).toBe('The Port Quinlan Courier');
  });

  it('reads old defaults consistently before and after opening a saved game, without changing the source', () => {
    const raw = { ...old(), name: 'Harbor City on my first try' };
    const before = JSON.stringify(raw);
    const info = saveInfo(raw, id, () => ({ year: 1, weekOfYear: 40 }));
    expect(info).toMatchObject({ promotion: 'Port Quinlan Wrestling', name: raw.name });
    const g = checkSave(raw, id);
    if (typeof g === 'string') throw new Error(g);
    expect(g.world.promotion?.profile).toEqual(world.promotion!.profile);
    expect(g.world.wrestlers).toEqual(raw.world.wrestlers);
    expect(saveText(g)).not.toMatch(/Harbor City|HCW|Harbor Circuit/);
    expect(checkSave(JSON.parse(saveText(g)), id)).toEqual(g);
    expect(JSON.stringify(raw)).toBe(before);
  });

  it('keeps the billed wrestler in the 0.63.0 contract memo through direct export, import and reload', () => {
    const ring = 'Harbor City Jack';
    const source = readFileSync(new URL('./fixtures/road-0.63.0.json', import.meta.url), 'utf8').replaceAll('The Weasel', ring);
    const raw = JSON.parse(source) as Save & Record<string, unknown>;
    const before = JSON.stringify(raw);
    const original = raw.reports[1]!.items[0]!;
    expect(original.paper?.subject).toBe(`${ring}'s contract`);
    const expected = { ...original, paper: { ...original.paper, office: 'Port Quinlan Wrestling' } };
    const read = (input: unknown) => {
      const game = checkSave(input, { ...id, compatible: COMPATIBLE_ENGINES });
      if (typeof game === 'string') throw new Error(game);
      return game;
    };
    const direct = homeNames(raw);
    const imported = read(raw);
    for (const game of [read(direct), imported, read(JSON.parse(saveText(imported)))]) {
      expect(game.world.wrestlers.C0004?.ringName).toBe(ring);
      expect(game.reports[1]!.nights[0]!).toMatchObject({ town: 'Port Quinlan', townId: 'T-A' });
      expect(game.reports[1]!.nights[0]!.matches[1]!.a).toBe(ring);
      expect(game.reports[1]!.items[0]).toEqual(expected);
    }
    expect(JSON.stringify(raw)).toBe(before);
  });

  it('keeps personal names in the same line as a town, venue, event and promotion', () => {
    const raw = old();
    const world = { ...raw.world, characters: { owner: { name: 'Ray (HCW) Smith' } }, inbox: [{ names: { former: 'The Harbor Circuit Kid' } }] };
    const names = ['Harbor City Jack', 'Harbor City M']; // The second is also a prefix of Memorial Hall.
    const story = 'Ray (HCW) Smith saw Harbor City Jack fight The Harbor Circuit Kid in Harbor City. HCW filled Harbor City Memorial Hall for the Harbor City Winter Classic.';
    const migrated = homeNames({ ...raw, world, reports: [{ names, items: [{ body: story }] }] });
    expect(migrated.reports).toEqual([{ names, items: [{
      body: 'Ray (HCW) Smith saw Harbor City Jack fight The Harbor Circuit Kid in Port Quinlan. PQW filled Port Quinlan Memorial Hall for the Port Quinlan Lamplight Classic.',
    }] }]);
  });

  it('keeps the crowd forecast keyed to the home town and the selected belt on the books', () => {
    const crowd = { low: 600, mid: 750, high: 900, floorOnly: false };
    const raw = { ...old(), forecast: { week: world.week + 1, value: { towns: { 'Harbor City': crowd } } },
      answers: { owner: { commission: { name: 'HCW Heavyweight Championship', crowning: 43 } } } };
    const g = checkSave(raw, id);
    if (typeof g === 'string') throw new Error(g);
    expect(g.forecast?.value.towns).toEqual({ 'Port Quinlan': crowd });
    expect(g.answers.owner?.commission).toEqual({ name: 'PQW Heavyweight Championship', crowning: 43 });
  });

  it('keeps player billing on old posters while updating champion cards and printed reports', () => {
    const bill = { promotion: 'Harbor City Athletic Club', short: 'WHCW', event: 'Harbor City Open', bouts: [{ a: 'Harbor City Jack', b: 'The Hawk' }] };
    const card = { name: 'Harbor City Jack', from: 'Harbor City', line: 'Harbor City Heavyweight Championship' };
    const report = { items: [{ paper: { story: ['Harbor City sold out.'] } }] };
    const raw = { ...old(), bills: [bill], cards: [card], reports: [report] };
    const save = homeNames(raw);
    expect(save.bills).toEqual([bill]);
    expect(save.cards).toEqual([{ ...card, line: 'Port Quinlan Heavyweight Championship' }]);
    expect(save.reports).toEqual([{ items: [{ paper: { story: ['Port Quinlan sold out.'] } }] }]);
    expect(homeNames(save)).toBe(save);
  });

  it('leaves custom names and unrelated places alone, even when they include the old words', () => {
    const raw = old();
    const p = raw.world.promotion;
    p.name = 'Harbor City Athletic Club';
    p.profile.shortName = 'WHCW';
    p.profile.tentpoleName = 'Harbor City Open';
    p.profile.history = 'Founded as a visitor to Harbor City.';
    raw.world.towns[1] = { ...raw.world.towns[1]!, name: 'Harbor City' };
    const g = checkSave(raw, id);
    if (typeof g === 'string') throw new Error(g);
    expect(g.world.promotion?.name).toBe(p.name);
    expect(g.world.promotion?.profile).toMatchObject({ shortName: 'WHCW', tentpoleName: 'Harbor City Open', history: p.profile.history });
    expect(g.world.towns.map(t => t.name).slice(0, 2)).toEqual(['Port Quinlan', 'Harbor City']);
  });
});

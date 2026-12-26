import { expect, it } from 'vitest';
import { constantsHash, loadPinnedConstants } from '@payoff/constants';
import {
  DEFAULT_HOOKS, ENGINE_VERSION, RULESET_VERSION, STANDARD_SCENARIO, createDraftWorld,
  draftContracts, generateDraftPool, letterBand, officeDraft, tick, type OwnerRosterEntry,
} from '@payoff/engine';
import { missing, tier } from '../src/screens/roster-shape';

it('uses the displayed Drawing Power at both boundaries', () => {
  expect([199, 199.8, 200, 449, 450].map(tier)).toEqual([2, 1, 1, 1, 0]);
});

it('says nothing for a balanced group and never guesses at a side or age', () => {
  const rows = Array.from({ length: 10 }, (_, i) => ({
    id: String(i), status: 'active', alignment: i % 2 ? 'heel' : 'face', starPower: 800 - i * 80,
    est: { physicality: 85, storytelling: 70, persona: 76 },
  } as const));
  expect(missing(rows)).toEqual([]);
  expect(missing([])).toEqual([]);
  expect(missing(rows.slice(0, 1))).toEqual(['No heels on top.']);
  expect(missing(rows.map(({ alignment: _side, ...rest }) => rest))).toEqual([]);
});

// Read the actual office estimates before the booker acts, not the wrestlers' hidden grades.
it('checks every sentence against weeks 1 and 40 in ten territories', () => {
  const constants = loadPinnedConstants(), hash = constantsHash(constants);
  let rosters = 0, lines = 0;
  function verify(rows: readonly OwnerRosterEntry[]) {
    rosters++;
    const said = missing(rows);
    expect(said.length).toBeLessThanOrEqual(3);
    const ordered = [...rows].sort((a, b) => Math.round(b.starPower) - Math.round(a.starPower));
    for (const line of said) {
      lines++;
      const side = /^(Four of your five|Your five) biggest names are (faces|heels)\.$/.exec(line);
      const old = /^(\d+) of (\d+) are 35 or older\.$/.exec(line);
      const skill = /^(Nobody|Only one wrestler|Only two wrestlers) grades? above C\+ for (Ring|Talk|Look)\.$/.exec(line);
      if (side) {
        expect(ordered.slice(0, 5).filter(r => r.alignment + 's' === side[2])).toHaveLength(side[1] === "Four of your five" ? 4 : 5);
      } else if (old) {
        expect(rows).toHaveLength(Number(old[2]));
        expect(rows.filter(r => (r.age ?? 0) >= 35)).toHaveLength(Number(old[1]));
      } else if (skill) {
        const key = skill[2] === 'Ring' ? 'physicality' : skill[2] === 'Talk' ? 'storytelling' : 'persona';
        expect(rows.filter(r => /^[AB]/.test(letterBand(r.est[key])))).toHaveLength(['Nobody', 'Only one wrestler', 'Only two wrestlers'].indexOf(skill[1]!));
      } else {
        expect(line).toMatch(/^No (faces|heels) on top\.$/);
        expect(rows.some(r => Math.round(r.starPower) >= 450 && line.includes(r.alignment + 's'))).toBe(false);
      }
    }
  }
  for (let seed = 1; seed <= 10; seed++) {
    const pool = generateDraftPool({ seed, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: hash }, constants);
    const contracts = draftContracts(pool, constants, { version: 2 })!;
    let world = createDraftWorld(pool, officeDraft(pool, 'booker', contracts), constants, { economy: { version: 2 } });
    for (let week = 1; week <= 40; week++) {
      world = tick(world, { constants, hooks: { ...DEFAULT_HOOKS, ownerDecisions(input) {
        if (week === 1 || week === 40) verify(input.view.roster);
        return DEFAULT_HOOKS.ownerDecisions(input);
      } } }).world;
    }
  }
  expect(rosters).toBe(20);
  expect(lines).toBeGreaterThan(0);
}, 30000);

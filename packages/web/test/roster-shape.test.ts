import { expect, it } from 'vitest';
import { constantsHash, loadPinnedConstants } from '@payoff/constants';
import {
  DEFAULT_HOOKS, ENGINE_VERSION, RULESET_VERSION, STANDARD_SCENARIO, createDraftWorld,
  draftContracts, generateDraftPool, letterBand, officeDraft, tick, type OwnerRosterEntry,
} from '@payoff/engine';
import { numberWords } from '../src/paper-tell';
import { missing, tier } from '../src/screens/roster-shape';

const who = (id: string) => `Wrestler ${id}`;

it('uses the displayed Drawing Power at both boundaries', () => {
  expect([199, 199.8, 200, 449, 450].map(tier)).toEqual([2, 1, 1, 1, 0]);
});

it('says nothing for a balanced group and never guesses at a side or age', () => {
  const rows = Array.from({ length: 10 }, (_, i) => ({
    id: String(i), status: 'active', alignment: i % 2 ? 'heel' : 'face', starPower: 800 - i * 80,
    est: { physicality: 85, storytelling: 70, persona: 76 },
  } as const));
  expect(missing(rows, who)).toEqual([]);
  expect(missing([], who)).toEqual([]);
  expect(missing(rows.slice(0, 1), who)).toEqual(['No heels on top.']);
  expect(missing(rows.map(({ alignment: _side, ...rest }) => rest), who)).toEqual([]);
});

// The approved drawing's three sentences (D254): each says who, and a nickname never stands inside one.
it('names the wrestlers it means', () => {
  const NAMES = ['Professor Wilder', '"Mad Dog" Otto Wade', 'The Iron Cobra', 'Ernie Kowalski', 'Count Gunther', 'Buster Barlow', 'The Gladiator', '"Gentleman" Don Bruno'];
  const face = [3, 5], ages = [32, 32, 38, 36, 39, 39, 27, 26], talk = [40, 40, 40, 90, 40, 80, 40, 40];
  const rows = NAMES.map((_, i) => ({
    id: String(i), status: 'active', alignment: face.includes(i) ? 'face' : 'heel', starPower: 640 - i * 50, age: ages[i]!,
    est: { physicality: 85, storytelling: talk[i]!, persona: 85 },
  } as const)), name = (id: string) => NAMES[Number(id)]!;
  const aged = rows.map((r) => (r.id === '0' ? { ...r, age: 41 } : r));
  expect(missing(aged, name)).toEqual([
    'Four of your five biggest names are heels. Ernie Kowalski is the only face up there.',
    'Five of 8 are 35 or older. Under 30, you have The Gladiator and Don Bruno.',
    'Only Ernie Kowalski and Buster Barlow grade better than a C+ for Talk.',
  ]);
  const old = aged.map((r) => ({ ...r, age: Math.max(30, r.age), est: { ...r.est, storytelling: r.id === '1' ? 90 : 40 } }));
  expect(missing(old, name).slice(1)).toEqual(['Five of 8 are 35 or older. Nobody is under 30.', 'Only Otto Wade grades better than a C+ for Talk.']);
  expect(missing(old.slice(0, 1).map((r) => ({ ...r, age: 41 })), name)).toEqual(['No faces on top.']);
});

// Read the actual office estimates before the booker acts, not the wrestlers' hidden grades.
it('checks every sentence against weeks 1 and 40 in ten territories', () => {
  const constants = loadPinnedConstants(), hash = constantsHash(constants);
  let rosters = 0, lines = 0;
  function verify(rows: readonly OwnerRosterEntry[]) {
    rosters++;
    const said = missing(rows, who), named = (words: string) => [...words.matchAll(/Wrestler (\S+?)(?=[ ,.]|$)/g)].map((m) => m[1]!).sort();
    expect(said.length).toBeLessThanOrEqual(3);
    const ordered = [...rows].sort((a, b) => Math.round(b.starPower) - Math.round(a.starPower));
    for (const line of said) {
      lines++;
      const side = /^(Four of your five|Your five) biggest names are (faces|heels)\.(?: (.+) is the only (?:face|heel) up there\.)?$/.exec(line);
      const old = /^(\S+) of (\d+) are 35 or older\.(?: (Nobody is under 30|Under 30, you have .+)\.)?$/.exec(line);
      const skill = /^(Nobody grades|Only .+ grades?) better than a C\+ for (Ring|Talk|Look)\.$/.exec(line);
      if (side) {
        const five = ordered.slice(0, 5), odd = five.filter(r => r.alignment + 's' !== side[2]);
        expect(five.length - odd.length).toBe(side[1] === 'Four of your five' ? 4 : 5);
        expect(named(side[3] ?? '')).toEqual(odd.map(r => r.id));
      } else if (old) {
        expect(rows).toHaveLength(Number(old[2]));
        expect(numberWords(rows.filter(r => (r.age ?? 0) >= 35).length)).toBe(old[1]!.toLowerCase());
        const young = rows.filter(r => (r.age ?? 0) < 30).map(r => r.id).sort();
        expect(old[3] ? named(old[3]) : young.length > 2).toEqual(old[3] ? young : true);
      } else if (skill) {
        const key = skill[2] === 'Ring' ? 'physicality' : skill[2] === 'Talk' ? 'storytelling' : 'persona';
        expect(named(skill[1]!)).toEqual(rows.filter(r => /^[AB]/.test(letterBand(r.est[key]))).map(r => r.id).sort());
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

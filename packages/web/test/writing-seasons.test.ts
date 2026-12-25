import { expect, it } from 'vitest';
import { DEFAULT_HOOKS, generateDraftPool, tick } from '@payoff/engine';
import { loadPinnedConstants } from '@payoff/constants';
import { dealFiles } from '../src/biography';
import { CARD_AT } from '../src/office-cards';
import { isTold, mustLead, type Editions, type Told } from '../src/paper-choice';
import { peopleIn, tell } from '../src/paper-tell';
import { truths, weekStory } from '../src/paper-week';
import { NEW_GAME, PROMOTION, runIdentity } from '../src/scenarios';
import { nameIn, weekReport, type WeekReport } from '../src/report';
import { archiveWeek, packWeek, unpackWeek } from '../src/year';

it('checks sixty opening pools and the front pages of sixty seasons, including archived copies', () => {
  const constants = loadPinnedConstants();
  const CLASSIC = 'Lamplight Classic', kept = (r: WeekReport): WeekReport => unpackWeek(JSON.parse(JSON.stringify(packWeek(archiveWeek(r)))));
  let cards = 0, people = 0, led = 0, weeks = 0, open = 0;
  const openings: number[][] = [];
  for (let seed = 1; seed <= 60; seed++) {
    let { world } = PROMOTION.start(seed, constants, undefined, {
      ...NEW_GAME, economy: { version: 2 }, tvOffers: true, style: { featureStyle: 'balanced', rosterStyle: 'mixed' },
      premises: true, presence: true, townMemory: true, styleFit: true, settledMemory: true, moves: true,
    });
    const pool = generateDraftPool(runIdentity(seed, constants), constants);
    const roster = new Set(world.promotion!.roster);
    const ids = Object.keys(world.wrestlers).sort().sort((a, b) => Number(roster.has(b)) - Number(roster.has(a)));
    const { choices } = dealFiles(ids.map(id => {
      const w = world.wrestlers[id]!, specialist = pool.specialists?.find(x => x.id === id);
      return { seed, character: world.characters[id]!, billedName: nameIn(world, id), alignment: w.alignment, careerMatches: w.careerMatches,
        talk: w.grades.storytelling.value, look: w.grades.persona.value,
        ...(specialist ? { role: { kind: 'specialist' as const, skill: specialist.skill } } : {}) };
    }));
    const used = new Set<number>();
    for (const id of ids) {
      const row = choices[id]!;
      people++;
      if (row.length === 3) {
        expect(used.has(row[2]!)).toBe(false);
        used.add(row[2]!);
        // Everybody has a card of the office's (I496) except the written cast, who keep their biographies.
        expect(row[2]).toBeGreaterThanOrEqual(CARD_AT);
        cards++;
      } else expect(row).toHaveLength(2);
    }
    const editions: Editions = {}, past: WeekReport[] = [], short: WeekReport[] = [], last = new Map<number, number>();
    for (let k = 0; k < 52; k++) {
      const result = tick(world, { constants, hooks: DEFAULT_HOOKS });
      const r = weekReport(world, result), at = `week ${r.week} of career ${seed}`;
      world = result.world;
      weeks++;
      const told = weekStory(r, past, result, CLASSIC, editions, false);
      if (!mustLead(r, false)) open++;
      if (told) {
        led++;
        editions[r.week] = told;
        const { headline, story } = tell(told.n, told.v), night = told.at === undefined ? undefined : r.nights[told.at]!;
        expect(`${headline} ${story}`, at).not.toMatch(/[{}[\]|]|undefined|NaN/);
        // Its photograph is of a night it names, and everybody in it has worked here or is leaving.
        if (night && typeof told.v.t === 'string') expect([told.v.t, told.v.u], `${at}: ${headline}`).toContain(night.town);
        const known = new Set([...past, r].flatMap((x) => [...x.nights.flatMap((n) => n.matches.flatMap((m) => [m.a, m.b])), ...(x.rosterEvents ?? []).map((e) => nameIn(world, e.id))]));
        for (const who of peopleIn(told.v)) expect(known.has(who), `${at}: ${who}`).toBe(true);
        expect(r.week - (last.get(told.n) ?? -Infinity), at).toBeGreaterThanOrEqual(52);
        last.set(told.n, r.week);
      }
      // Weeks kept in short tell the same stories (year.ts keeps the last eight whole).
      if (k % 13 === 12) expect(truths(kept(r), short, result, CLASSIC), at).toEqual(truths(r, past, result, CLASSIC));
      past.push(r);
      short.push(kept(r));
      if (result.summary.folded) break;
    }
    if (seed <= 40) openings.push(Object.values(editions).filter((e): e is Told => isTold(e)).slice(0, 11).map((e) => e.n));
  }
  // Nine papers in ten lead with one of the stories, and two careers share few of their first eleven.
  expect(led / open).toBeGreaterThan(0.85);
  const common = openings.flatMap((a, i) => openings.slice(0, i).map((b) => a.filter((n) => b.includes(n)).length));
  expect(common.reduce((a, b) => a + b, 0) / common.length).toBeLessThanOrEqual(4);
  console.log({ cards, people, weeks, led, open, common: common.reduce((a, b) => a + b, 0) / common.length });
}, 180_000);

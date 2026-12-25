import { expect, it } from 'vitest';
import { DEFAULT_HOOKS, generateDraftPool, tick } from '@payoff/engine';
import { loadPinnedConstants } from '@payoff/constants';
import { chooseEdition, loopLead, majorNews, type RoadEdition } from '../src/courier';
import { dealFiles } from '../src/biography';
import { CARD_AT } from '../src/office-cards';
import { STORIES, type RoadStory } from '../src/road-stories';
import { NEW_GAME, PROMOTION, runIdentity } from '../src/scenarios';
import { nameIn, weekReport, type NightLine, type WeekReport } from '../src/report';
import { archiveWeek, packWeek, unpackWeek } from '../src/year';

// Check the printed claim independently of the selector, directly against the night's ledger.
function verify(column: RoadStory, n: NightLine, week: WeekReport, prior?: WeekReport) {
  const m = n.matches.at(-1)!;
  const big = week.nights.filter(x => x.attendance >= n.attendance).length === 1;
  const top = m.critic !== null && week.nights.every(x => x === n ||
    (x.matches.at(-1)!.critic ?? Infinity) < m.critic!);
  const meetings = prior && prior.week + 1 === week.week ? prior.nights.flatMap(x => x.matches)
    .filter(x => x.ids && m.ids && x.ids.every(id => m.ids!.includes(id))) : [];
  // A week the road drew less than the last has no biggest crowd to boast of (I516).
  const road = (r?: WeekReport) => (r?.nights ?? []).filter(x => x.kind === 'loop'), paid = (r?: WeekReport) => road(r).reduce((a, x) => a + x.attendance, 0);
  const less = !!prior && prior.week + 1 === week.week && road(prior).length === road(week).length && paid(week) < paid(prior);
  const facts = {
    biggest: big && !less && n.attendance < n.capacity,
    thin: n.attendance * 2 < n.capacity,
    ordinary: !top && (!big || less) && n.attendance < n.capacity && n.attendance * 2 >= n.capacity,
    best: top,
    sold: n.capacity > 0 && n.attendance === n.capacity,
    repeat: !!meetings.length && meetings.every(x => x.winner && x.winner === m.winner && x.winnerId === m.winnerId),
    revenge: !!meetings.length && meetings.every(x => x.winner && x.winner !== m.winner && x.winnerId !== m.winnerId),
    main: meetings.some(x => x.slot === 'main'),
  };
  if (column.finish !== m.finish || !facts[column.fact]) throw new Error('False claim in ' + column.headline);
}

/** The week's own news (I516), checked against every week so far: a first full house, or a road down in every town. */
function verifyNews(form: string, n: NightLine, week: WeekReport, past: readonly WeekReport[]) {
  if (form === 'first-full') return n.attendance === n.capacity && past.length > 0 && past.every(r => r.nights.every(x => x.townId !== n.townId || x.attendance < x.capacity));
  const last = past.at(-1)!;
  return last.week === week.week - 1 && week.nights.every(x => last.nights.some(y => y.kind === 'loop' && y.townId === x.townId && y.attendance > x.attendance));
}

it('checks sixty opening pools and sixty seasons of actual nights, including archived copies', () => {
  const constants = loadPinnedConstants();
  let cards = 0, people = 0, papers = 0, columns = 0, weeks = 0, flipped = false;
  const gaps: number[] = [], openings: string[][] = [], news: Record<string, number> = {}, claims: string[][] = [];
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
    const history: RoadEdition[] = [], last = new Map<string, number>(), past: WeekReport[] = [];
    let previous: WeekReport | undefined;
    for (let k = 0; k < 52; k++) {
      const result = tick(world, { constants, hooks: DEFAULT_HOOKS });
      const r = weekReport(world, result);
      world = result.world;
      weeks++;
      const edition = !r.cancelled.length && !majorNews(r, null) && chooseEdition(r.nights, r.week, history, previous, history, seed, past);
      if (edition) {
        papers++;
        history.push(edition);
        if (edition.form === 'first-full' || edition.form === 'down') {
          const n = r.nights.find(x => x.town === edition.town)!;
          news[edition.form] = (news[edition.form] ?? 0) + 1;
          expect(verifyNews(edition.form, n, r, past), `${edition.form} week ${r.week} seed ${seed}`).toBe(true);
          const said = loopLead(r.nights, r.week, edition, past)!;
          expect(said.lead).toContain(n.attendance.toLocaleString('en-US'));
          expect(said.headline).toContain(edition.town);
        }
        if (edition.form.startsWith('story/')) {
          columns++;
          const n = r.nights.find(x => x.town === edition.town)!;
          const story = STORIES[Number(edition.form.slice(6)) - 1]!;
          verify(story, n, r, previous);
          if (!flipped && story.fact === 'sold') {
            expect(() => verify(story, { ...n, attendance: n.capacity - 1 }, r, previous)).toThrow('False claim');
            flipped = true;
          }
          const old = last.get(edition.form);
          if (old !== undefined) gaps.push(r.week - old);
          last.set(edition.form, r.week);
          const packed = unpackWeek(JSON.parse(JSON.stringify(packWeek(archiveWeek(r)))));
          expect(loopLead(packed.nights, r.week, edition)).toEqual(loopLead(r.nights, r.week, edition));
        }
      }
      previous = r;
      past.push(r);
      if (result.summary.folded) break;
    }
    claims.push(history.map(e => e.form.startsWith('story/') ? STORIES[Number(e.form.slice(6)) - 1]!.fact : e.form));
    if (seed <= 40) openings.push(history.map(e => e.form).filter(x => x.startsWith('story/')).slice(0, 11));
  }
  expect(openings.every(stories => stories.length === 11)).toBe(true);
  const common = openings.flatMap((a, i) => openings.slice(0, i).map(b => a.filter(form => b.includes(form)).length));
  expect(common.reduce((a, b) => a + b, 0) / common.length).toBeLessThanOrEqual(4);
  expect(flipped).toBe(true);
  expect(gaps).toHaveLength(0);
  const again = claims.flatMap(c => c.map((f, i) => f !== 'sold' && f !== 'ordinary' && i > 0 && f === c[i - 1]));
  expect(again.filter(Boolean).length / again.length).toBeLessThan(0.03);
  console.log({ cards, people, columns, papers, weeks, returns: gaps.length, news, again: again.filter(Boolean).length });
}, 180_000);

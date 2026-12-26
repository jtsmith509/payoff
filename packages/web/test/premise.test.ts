/**
 * Feud premises on the page (D178 slice 1b): the booker's words for a fit, the bout-step marks, the poster's tagline and
 * the Courier's headline, the owner's premise desk merged into the cards, and the week report's premise lines, payoffs
 * and clippings from a played run.
 */
import { describe, expect, it } from 'vitest';
import { constantsHash, loadPinnedConstants } from '@payoff/constants';
import {
  DEFAULT_HOOKS, ENGINE_VERSION, HARBOR_STYLE, ROAD_TO_DECEMBER, RULESET_VERSION, STANDARD_SCENARIO, generateWorld, startRoadToDecember, openPremise, readPremise, tick, withPremises, withStyle,
  type PremiseSubject, type WeekCards, type World,
} from '@payoff/engine';
import {
  boutPremise, deskCards, fitWhy, markWords, openingWords, optionMark, premiseGuide, premiseHeadline, premiseOpened, premiseTagline, premiseTaglines, validDesk,
} from '../src/premise';
import { premisesOf, weekReport, type WeekReport } from '../src/report';
import { premiseFeuds } from '../src/records';
import { billOf, validShowBill, type BillSource } from '../src/bill';
import { checkSave } from '../src/save';

const C = loadPinnedConstants();
const name = (id: string) => ({ G: 'the Giant', K: 'Kid Nolan', V: 'Old Hank', A: 'Ace', B: 'Bo' }[id] ?? id);
const subj = (o: Partial<PremiseSubject> & { id: string }): PremiseSubject => ({ alignment: 'face', starPower: 50, careerMatches: 600, est: { physicality: 50, storytelling: 50 }, weightLb: 230, ...o });

describe("the booker's words", () => {
  const big = subj({ id: 'G', weightLb: 300, starPower: 70, alignment: 'heel' }), small = subj({ id: 'K', weightLb: 210, starPower: 40 });
  const size = readPremise('size', big, small);
  it('say why it fits, with names, one sentence a reason', () => {
    const why = fitWhy(size, 'G', 'K', name);
    expect(why.length).toBe(size.reasons.length);
    expect(why.join(' ')).toContain('the Giant has the size on Kid Nolan');
    expect(why.every((s) => /[.:]/.test(s) && !/\b(he|him|his|she|her)\b/i.test(s))).toBe(true);
  });
  it('a big hero against a small heel: every line has the hero winning in the end, and nobody calling the hero an underdog (I502)', () => {
    const hero = readPremise('size', subj({ id: 'G', weightLb: 300, starPower: 40 }), subj({ id: 'K', weightLb: 210, starPower: 70, alignment: 'heel' }));
    expect(fitWhy(hero, 'G', 'K', name)).toEqual(['the Giant has the size on Kid Nolan, so Kid Nolan has to steal every win.', 'Kid Nolan has the bigger name, and the crowd wants to see it taken away.']);
    expect(fitWhy({ ...hero, reasons: ['hero_name'] }, 'G', 'K', name)).toEqual(["the Giant is already the bigger name, so there isn't much of Kid Nolan to cut down."]);
    expect(premiseGuide(hero, 'G', 'K', name)).toMatchObject({ payoff: 'the Giant wins clean at the blowoff.', route: 'Neither wins clean yet: a dirty finish, a DQ or a draw keeps it going.' });
    expect(premiseHeadline(hero, 'G', 'K', { paidOff: true, winner: 'G' }, name).headline).toBe('the Giant cuts Kid Nolan down to size');
    expect(JSON.stringify([premiseHeadline(hero, 'G', 'K', 'stall', name), premiseTaglines(hero, 'G', 'K', name)])).not.toMatch(/upset|underdog/);
  });
  it('say how to book it, what stalls it and the payoff', () => {
    const g = premiseGuide(size, 'G', 'K', name);
    expect(g.payoff).toBe('Kid Nolan wins clean at the blowoff.');
    expect(g.stall).toContain('two weeks running');
  });
  it('say what the fit does to the first week, numbers only on Easy', () => {
    expect(openingWords('fair', true)).toBeNull();
    expect(openingWords('weak', true)).toMatch(/15% less heat/);
    expect(openingWords('weak', false)).toMatch(/opens weaker/);
    expect(openingWords('weak', false)).not.toMatch(/%/);
    expect(openingWords('strong', true)).toMatch(/10% more heat/);
  });
  it('put the tagline on the poster and the headline in the Courier', () => {
    expect(premiseTagline(size, 'G', 'K', name)).toBe('Can anyone cut the Giant down to size?');
    expect(premiseTagline({ kind: 'lastWord', favoured: 'A' }, 'A', 'B', name)).toBe('Who gets the last word?');
    expect(premiseTagline({ kind: 'oldGuard', favoured: 'K' }, 'V', 'K', name)).toBe('Can Kid Nolan get past the old guard?');
    expect(premiseHeadline(size, 'G', 'K', { paidOff: true, winner: 'K' }, name).headline).toBe('Kid Nolan cuts the Giant down to size');
  });
  it('give each premise four different lines, the first being the tagline (the owner\'s screenshot, 2026-12-13)', () => {
    expect(premiseTaglines(size, 'G', 'K', name)).toEqual([
      'Can anyone cut the Giant down to size?', 'Who finally stops the Giant?',
      'The Giant has run through everyone. Is Kid Nolan the one?', 'Kid Nolan says the Giant\'s luck runs out tonight.']);
    expect(premiseTaglines({ kind: 'lastWord', favoured: 'A' }, 'A', 'B', name)).toEqual([
      'Who gets the last word?', 'They\'ve said plenty. Tonight it\'s settled in the ring.',
      'Words are cheap. Who backs them up?', 'One of them eats those words tonight.']);
    expect(premiseTaglines({ kind: 'oldGuard', favoured: 'K' }, 'V', 'K', name)).toEqual([
      'Can Kid Nolan get past the old guard?', 'Old Hank has seen kids like Kid Nolan before.',
      'The young lion against the old pro.', 'Has Old Hank got one more good night left?']);
    for (const p of [size, { kind: 'lastWord' as const, favoured: 'A' }, { kind: 'oldGuard' as const, favoured: 'K' }]) {
      const [a, b] = p.kind === 'size' ? ['G', 'K'] : p.kind === 'lastWord' ? ['A', 'B'] : ['V', 'K'];
      expect(premiseTaglines(p, a, b, name)[0]).toBe(premiseTagline(p, a, b, name));
    }
  });
  it('say how a premise feud ended in the Courier', () => {
    expect(premiseHeadline(size, 'G', 'K', { paidOff: false, winner: 'G' }, name).headline).toMatch(/not the ending/);
    expect(premiseHeadline(size, 'G', 'K', 'stall', name).headline).toMatch(/cut the Giant down to size/);
  });
});

describe('the bout-step marks', () => {
  const p = openPremise({ kind: 'size', favoured: 'K', fit: 'strong' });
  it('mark each winner and finish on the route, a stall, or neither; and the payoff at a blowoff', () => {
    expect(optionMark(p, 'G', 'dirty', false, false)).toBe('route');
    expect(optionMark(p, 'K', 'clean', false, false)).toBe('stall');
    expect(optionMark(p, 'K', 'clean', true, false)).toBe('payoff');
    expect(optionMark(p, 'G', 'clean', true, false)).toBe('nopayoff');
    const lw = openPremise({ kind: 'lastWord', favoured: 'A', fit: 'fair' });
    expect(optionMark(lw, 'A', 'clean', false, true)).toBe('route');
  });
  it('word them by level: Easy the heat effect, Normal in words', () => {
    expect(markWords('route', 'Cut Him Down to Size', true)).toMatch(/× 1\.2/);
    expect(markWords('stall', 'Cut Him Down to Size', true)).toMatch(/× 0\.75/);
    expect(markWords('stall', 'Cut Him Down to Size', false)).toBe('stalls Cut Him Down to Size');
    expect(markWords('payoff', 'X', true)).toMatch(/15% more Drawing Power/);
  });
});

describe("the owner's premise desk", () => {
  const cards = { loop: { id: 'l', kind: 'loop', matches: [] }, premises: [{ a: 'A', b: 'B', kind: 'size' }, { a: 'C', b: 'D', kind: 'lastWord' }] } as unknown as WeekCards;
  it("replaces the booker's pick, clears one, adds one, and leaves the rest", () => {
    const out = deskCards(cards, { week: 5, set: { 'A|B': 'oldGuard', 'C|D': 'none', 'E|F': 'lastWord' } }, 5);
    expect(out.premises).toEqual([{ a: 'A', b: 'B', kind: 'oldGuard' }, { a: 'E', b: 'F', kind: 'lastWord' }]);
  });
  it("is the week's only, and an empty one is no change", () => {
    expect(deskCards(cards, { week: 4, set: { 'A|B': 'none' } }, 5)).toBe(cards);
    expect(deskCards(cards, { week: 5, set: {} }, 5)).toBe(cards);
    expect(deskCards({ ...cards, premises: [cards.premises![0]!] }, { week: 5, set: { 'A|B': 'none' } }, 5).premises).toBeUndefined();
  });
  it('is checked when it loads', () => {
    expect(validDesk({ week: 3, set: { 'A|B': 'size', 'C|D': 'none' } })).toBe(true);
    expect(validDesk({ week: 3, set: { AB: 'size' } })).toBe(false);
    expect(validDesk({ week: 3, set: { 'A|B': 'giant' } })).toBe(false);
    expect(validDesk({ week: '3', set: {} })).toBe(false);
  });
});

describe('a played run under the premise rules', () => {
  const ident = { seed: 1, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(C) };
  let w: World = withPremises(withStyle(generateWorld(ident, C), HARBOR_STYLE));
  const reports: WeekReport[] = [];
  for (let k = 0; k < 30; k++) { const r = tick(w, { constants: C, hooks: DEFAULT_HOOKS }); reports.push(weekReport(w, r)); w = r.world; }
  const lines = reports.flatMap((r) => r.premises ?? []);

  it("lines up each premise feud's week with its verdict, and names the premise an ended feud was sold on", () => {
    expect(lines.length).toBeGreaterThan(0);
    expect(lines.some((x) => x.opened)).toBe(true);
    expect(lines.filter((x) => x.verdict === 'route').length).toBeGreaterThan(lines.filter((x) => x.verdict === 'stall').length);
    const ended = reports.flatMap((r) => r.feudsEnded.filter((f) => f.premise));
    expect(ended.length).toBeGreaterThan(0);
    expect(ended.filter((f) => f.how === 'blowoff').every((f) => typeof f.paidOff === 'boolean')).toBe(true);
  });
  it('files the Courier after a payoff, and the record book keeps the feud with its premise', () => {
    const clips = reports.flatMap((r) => r.items.filter((it) => it.id?.startsWith('premise-')));
    expect(clips.length).toBeGreaterThan(0);
    expect(clips.every((it) => it.channel === 'sports_page' && it.subjects?.length === 2 && /^The /.test(it.masthead))).toBe(true);
    const book = premiseFeuds(reports);
    expect(book.length).toBeGreaterThan(0);
    expect(book[0]!.week).toBeGreaterThanOrEqual(book.at(-1)!.week);
  });
  it('finds the premise a program opened on, and nothing in a week with no premise', () => {
    let v: World = withPremises(withStyle(generateWorld(ident, C), HARBOR_STYLE));
    let found = false;
    for (let k = 0; k < 30 && !found; k++) {
      const r = tick(v, { constants: C, hooks: DEFAULT_HOOKS });
      const start = r.events.find((e) => e.type === 'program_start' && typeof e.payload.premise === 'string');
      if (start) { expect(premiseOpened(r.events, start.participants[1]!, start.participants[0]!)?.kind).toBe(start.payload.premise); found = true; }
      v = r.world;
    }
    expect(found).toBe(true);
    expect(premisesOf(v, [], v)).toEqual({ lines: [], clips: [] });
  });
  it('a report with premises saves and loads; a damaged premise line is turned away', () => {
    const rep = reports.find((r) => r.premises?.length)!;
    // A Road to December save carrying a premise week's report and the owner's desk.
    const road = startRoadToDecember(ident, C);
    const base = { v: 2, engine: ENGINE_VERSION, world: road.world, scenario: road.scenario, answers: {}, answersWeek: road.world.week + 1, reports: [rep], verdict: null, draft: null, premiseDesk: { week: road.world.week + 1, set: { 'A|B': 'size' } } };
    const id = { engine: ENGINE_VERSION, compatible: [] as string[], constantsHash: constantsHash(C), rulesetVersion: RULESET_VERSION, scenarioIds: [ROAD_TO_DECEMBER.id as string] };
    const ok = checkSave(JSON.parse(JSON.stringify(base)), id);
    expect(ok).toBeTypeOf('object');
    expect((ok as { premiseDesk?: unknown }).premiseDesk).toEqual(base.premiseDesk);
    const bad = JSON.parse(JSON.stringify(base)); bad.reports[0].premises[0].verdict = 'great';
    expect(checkSave(bad, id)).toMatch(/premises/);
    const odd = JSON.parse(JSON.stringify(base)); odd.reports[0].premises[0].said = 4;
    expect(checkSave(odd, id)).toMatch(/premises/);
    const badDesk = JSON.parse(JSON.stringify(base)); badDesk.premiseDesk = { week: 1, set: { x: 'size' } };
    expect((checkSave(badDesk, id) as { premiseDesk?: unknown }).premiseDesk).toBeUndefined();
  });
});

describe('the bill', () => {
  it('carries the tagline for a premise feud, and keeps it on reload', () => {
    const src: BillSource = { week: 10, kind: 'big', townId: 'T-A', town: 'Port Quinlan', capacity: 4000, price: 150, promotion: 'P', short: 'P', name, title: () => undefined, attraction: () => false,
      premise: (a, b) => (a === 'G' || b === 'G' ? ['Can anyone cut the Giant down to size?'] : undefined) };
    const bill = billOf([{ id: 'm1', wrestlers: ['A', 'B'] }, { id: 'm2', wrestlers: ['G', 'K'] }], src);
    expect(bill.bouts[0]).toMatchObject({ a: 'the Giant', premise: 'Can anyone cut the Giant down to size?' });
    expect(bill.bouts[1]!.premise).toBeUndefined();
    expect(validShowBill(JSON.parse(JSON.stringify(bill)))).toBe(true);
    expect(validShowBill({ ...bill, bouts: [{ ...bill.bouts[0]!, premise: 3 }] })).toBe(false);
  });
  it('never prints the same line twice on one bill: each bout takes its first line not yet used, or none', () => {
    const lines = ['Line one?', 'Line two?'];
    const src: BillSource = { week: 10, kind: 'big', townId: 'T-A', town: 'Port Quinlan', capacity: 4000, price: 150, promotion: 'P', short: 'P', name, title: () => undefined, attraction: () => false,
      premise: () => lines };
    const bill = billOf([{ id: 'm1', wrestlers: ['A', 'B'] }, { id: 'm2', wrestlers: ['C', 'D'] }, { id: 'm3', wrestlers: ['G', 'K'] }], src);
    // main event first: it gets the first line, the semi-main the second, the opener none
    expect(bill.bouts.map((b) => b.premise)).toEqual(['Line one?', 'Line two?', undefined]);
  });
});

it('joins the billing to a complete payoff sentence for each premise', () => {
  for (const kind of ['size', 'oldGuard', 'lastWord'] as const) {
    const read = { kind, favoured: 'K' };
    expect(boutPremise(read, 'K', 'G', name, true)).toBe(kind === 'lastWord'
      ? 'A clean finish at the blowoff settles the argument, whoever wins.'
      : 'Kid Nolan wins clean at the blowoff.');
    expect(boutPremise(read, 'K', 'G', name, false)).toMatch(/^[A-Z].+\.$/);
  }
});

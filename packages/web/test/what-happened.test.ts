import { describe, expect, it } from 'vitest';
import { loadPinnedConstants } from '@payoff/constants';
import { DEFAULT_HOOKS, tick } from '@payoff/engine';
import { billOf, type BillSource } from '../src/bill';
import { biography } from '../src/biography';
import { issueReport, type Brief } from '../src/booker-reports';
import { openingAssessment } from '../src/career-file';
import { chooseEdition, loopLead, roadNews, type RoadEdition } from '../src/courier';
import { beltLetter, complaintPaper } from '../src/desk-letters';
import { nightLine } from '../src/night-words';
import { formOf, premiseHeadline, premiseTaglines } from '../src/premise';
import { paperPicks } from '../src/recap-notes';
import { packRating, weekReport, type MatchLine, type NightLine, type WeekReport } from '../src/report';
import { STORIES } from '../src/road-stories';
import { saturdayLead } from '../src/saturday-lead';
import { NEW_GAME, PROMOTION } from '../src/scenarios';

/** The cold review (backlog 213): what the game says is what happened. */
const PINNED = loadPinnedConstants();
const names: Record<string, string> = { G: 'the Giant', K: 'Kid Nolan', B: 'Herb Baker', W: 'Professor Wilder' };
const name = (id: string) => names[id]!;
const line = (x: Partial<MatchLine> = {}): MatchLine => ({ id: 'card-6', slot: 'main', a: 'Herb Baker', b: 'Professor Wilder', ids: ['B', 'W'], winner: 'Herb Baker', winnerId: 'B',
  finish: 'clean', minutes: 24, blowoff: false, critic: 3.25, official: 3, broken: false, ...x });
const towns = [['T-A', 'Port Quinlan', 4000], ['T-B', 'Millbrook', 2500], ['T-C', 'Fairview', 1800], ['T-D', 'Cedar Falls', 1200], ['T-E', 'Lone Pine', 600]] as const;
const road = (paid: readonly number[], x: Partial<MatchLine> = {}): NightLine[] => (['Mon', 'Tue', 'Wed', 'Thu', 'Fri'] as const).map((day, i) =>
  ({ day, kind: 'loop', townId: towns[i]![0], town: towns[i]![1], capacity: towns[i]![2], attendance: paid[i]!, gate: 150 * paid[i]!, matches: [line({ critic: 3, ...x })] }));
const issue = (week: number, nights: NightLine[]) => ({ week, nights });

describe('a poster never sells a wrestler on wins that never came', () => {
  const size = { kind: 'size' as const, favoured: 'K' };
  const bouts = (won: number, lost: number) => [issue(1, [{ ...road([1, 1, 1, 1, 1])[0]!, matches: [
    ...Array.from({ length: won }, () => line({ a: 'the Giant', b: 'X', ids: ['G', 'X'], winner: 'the Giant', winnerId: 'G' })),
    ...Array.from({ length: lost }, () => line({ a: 'the Giant', b: 'X', ids: ['G', 'X'], winner: 'X', winnerId: 'X' }))] }])];
  it('reads the last ten decided bouts, a draw left out', () => {
    expect(formOf('G', bouts(8, 2))).toEqual({ won: 8, of: 10 });
    expect(formOf('G', bouts(20, 0))).toEqual({ won: 10, of: 10 });
    expect(formOf('G', [])).toEqual({ won: 0, of: 0 });
  });
  it('asks who can stop somebody only when nobody has', () => {
    const lines = (won: number, lost: number) => premiseTaglines(size, 'G', 'K', name, (id) => formOf(id, bouts(won, lost)));
    expect(lines(10, 0)[0]).toBe('Can anyone cut the Giant down to size?');
    expect(lines(10, 0)).toContain('The Giant has run through everyone. Is Kid Nolan the one?');
    expect(lines(8, 2)[0]).toBe('Can anyone cut the Giant down to size?');
    expect(lines(8, 2).join()).not.toMatch(/run through everyone/);
    for (const [w, l] of [[0, 10], [5, 5], [3, 0], [0, 0]] as const) {
      const said = lines(w, l);
      expect(said.join()).not.toMatch(/Can anyone|Who finally|run through|luck runs out/);
      expect(new Set(said).size).toBeGreaterThanOrEqual(4);
    }
  });
  it('leaves out a line a recent bill used, unless that is all there is', () => {
    const src = { week: 8, kind: 'big', townId: 'T-A', town: 'Port Quinlan', capacity: 4000, price: 150, promotion: 'P', short: 'P', name, title: () => undefined,
      attraction: () => false, premise: () => ['one', 'two', 'three'] } as unknown as BillSource;
    const bout = { id: 'm', wrestlers: ['G', 'K'] as [string, string] };
    expect(billOf([bout], src).bouts[0]!.premise).toBe('one');
    expect(billOf([bout], { ...src, recent: ['one', 'two'] }).bouts[0]!.premise).toBe('three');
    expect(billOf([bout], { ...src, recent: ['one', 'two', 'three'] }).bouts[0]!.premise).toBe('one');
  });
});

describe('the mail', () => {
  it('has the booker speak for himself on the belt, dated the week it came', () => {
    const l = beltLetter({ week: 9, window: { introduction: 2 } as never, earned: false, filed: false, town: 'Port Quinlan', date: 'January 7, 1952', booker: 'Stan Colter' })!;
    expect(l.body).toBe("I've sketched a championship. Win The First Champion to bring titles into your next promotion. This promotion stays exactly as it is.");
    expect(l.paper).toMatchObject({ date: 'January 7, 1952' });
  });
  it('gives each raise request its own reason, and none it can\'t show', () => {
    const body = (x?: Parameters<typeof complaintPaper>[2]) => (complaintPaper('d', ['Herb Baker'], x) as unknown as { paragraphs: string[] }).paragraphs[0]!;
    expect(body()).toBe('I want a raise.');
    expect(body({ champ: true, mains: 9, nights: 20, since: '' })).toBe("I carry the belt, and I'm paid like I carry the bags.");
    expect(body({ champ: false, mains: 9, nights: 20, since: '' })).toBe("I've been in your main event nine nights in the last four weeks. I want to be paid for it.");
    expect(body({ champ: false, mains: 1, nights: 20, since: '' })).toBe('I worked 20 nights for you in the last four weeks. I want a raise.');
    expect(body({ champ: false, mains: 0, nights: 1, since: 'March' })).toBe("I want a raise. I've been waiting on one since March.");
    expect(complaintPaper('d', ['The Weasel'])).toMatchObject({ paragraphs: ['You know what I draw. I want a raise.'] });
  });
  it('writes up two payoffs in one week in different words, with the town and the time', () => {
    const at = { town: 'Port Quinlan', minutes: 18 };
    for (const p of [{ kind: 'size' as const, favoured: 'K' }, { kind: 'lastWord' as const, favoured: 'K' }, { kind: 'oldGuard' as const, favoured: 'K' }]) {
      for (const what of [{ paidOff: true, winner: 'K' }, { paidOff: false, winner: 'G' }, 'stall' as const]) {
        const said = [0, 1, 2].map((n) => premiseHeadline(p, 'G', 'K', what, name, { ...at, variant: n }).body);
        expect(new Set(said).size, `${p.kind} ${JSON.stringify(what)}`).toBeGreaterThanOrEqual(2);
        for (const s of said) expect(s).not.toMatch(/undefined|null|\{|talk about it for weeks/);
      }
    }
    expect(premiseHeadline({ kind: 'size', favoured: 'K' }, 'G', 'K', { paidOff: true, winner: 'K' }, name, { ...at, variant: 0 }).body).toContain('18 minutes');
  });
  it('rotates the booker\'s word on the books by the month', () => {
    const brief = (week: number, level: Brief['level'], change: number): Brief => ({ week, office: 'P', from: 'Stan', takeover: false, cash: 4_000_000, change, costs: 900_000, level });
    for (const level of ['easy', 'standard', 'hard'] as const) for (const change of [-50_000, 50_000]) {
      const said = [5, 9, 14].map((w) => issueReport(brief(w, level, change)).notes.find((n) => n.title === 'The books')!.text);
      expect(new Set(said).size, `${level} ${change}`).toBe(3);
    }
  });
});

describe('the crowd', () => {
  it('never gives a good reason for a hall going quiet', () => {
    const { world } = PROMOTION.start(2, PINNED, undefined, NEW_GAME);
    const r = tick(world, { constants: PINNED, hooks: DEFAULT_HOOKS }), a = r.summary.reactions![0]!;
    const quiet = (reason: string) => weekReport(world, { ...r, summary: { ...r.summary, reactions: [{ ...a, tail: 'cold' as const, swing: { direction: 'cold' as const, reason, size: 9, line: `Millbrook went quiet for Dale: ${reason}.` } }] } } as never).crowd;
    for (const good of ['classic', 'upset', 'home', 'signature', 'wins', 'luck']) expect(quiet(good) ?? [], good).toEqual([]);
    for (const bad of ['stale', 'losses', 'back']) expect(quiet(bad), bad).toHaveLength(1);
  });
});

describe('the Courier prints the news', () => {
  const full = [4000, 1500, 900, 500, 200];
  it('leads with a town\'s first full house, and says where it started', () => {
    const past = [issue(1, road([2310, 900, 700, 400, 150])), issue(4, road([3900, 1400, 900, 500, 200]))];
    expect(roadNews(road(full), 5, past)).toEqual({ form: 'first-full', town: 'Port Quinlan' });
    const history: RoadEdition[] = [{ town: 'Port Quinlan', form: 'story/1', repeat: false }, { town: 'Port Quinlan', form: 'story/2', repeat: false }];
    const ed = chooseEdition(road(full), 5, history, past.at(-1), history, 3, past)!;
    expect(ed).toMatchObject({ town: 'Port Quinlan', form: 'first-full' });
    const said = loopLead(road(full), 5, ed, past)!;
    expect(said.headline).toBe('Not a seat left in Port Quinlan');
    expect(said.lead).toBe('Every seat in Port Quinlan Memorial Hall was sold on Monday, all 4,000. The first week there were 2,310. They saw Herb Baker beat Professor Wilder.');
    expect(roadNews(road(full), 6, [...past, issue(5, road(full))])).toBeNull();
    expect(roadNews(road(full), 1, [])).toBeNull();
  });
  it('knows which towns filled first when the next one does', () => {
    const past = [issue(1, road([2310, 900, 700, 400, 150])), issue(2, road([4000, 1400, 900, 500, 200])), issue(4, road([4000, 2500, 900, 500, 200]))];
    const second = road([4000, 2500, 900, 500, 200]), third = road([4000, 2500, 1800, 500, 200]);
    const lead = (now: ReturnType<typeof road>, week: number, town: string, before: typeof past) => loopLead(now, week, { town, form: 'first-full', repeat: false }, before)!;
    expect(lead(second, 4, 'Millbrook', past.slice(0, 2))).toEqual({ headline: 'Now Millbrook sells out too',
      lead: 'Every seat in Millbrook Armory was sold on Tuesday, all 2,500, which until now only Port Quinlan had managed. The first week there were 900. They saw Herb Baker beat Professor Wilder.' });
    expect(lead(third, 5, 'Fairview', past)).toEqual({ headline: 'Fairview is the latest to sell out',
      lead: 'Fairview Sports Arena was full on Wednesday, all 1,800 seats. The first week there were 700, and you could pick your row. They saw Herb Baker beat Professor Wilder.' });
  });
  it('says so when every town came down, instead of praising the biggest', () => {
    const before = [issue(2, road([3000, 1500, 1000, 700, 336]))], now = road([2100, 1000, 800, 500, 213]);
    expect(roadNews(now, 3, before)).toEqual({ form: 'down', town: 'Port Quinlan' });
    const ed = chooseEdition(now, 3, [], before[0], [], 3, before)!;
    const said = loopLead(now, 3, ed, before)!;
    expect(said.headline).toBe('Port Quinlan stays home');
    expect(said.lead).toBe('Last Monday 3,000 people came to Port Quinlan Memorial Hall. This Monday there were 2,100, and every other town on the road was down too. The ones who came saw Herb Baker beat Professor Wilder.');
    // One town holding up, or a small slip, is an ordinary week.
    expect(roadNews(road([2100, 1000, 800, 500, 336]), 3, before)).toBeNull();
    expect(roadNews(road([2900, 1400, 950, 650, 330]), 3, before)).toBeNull();
  });
  it('never calls it the biggest crowd in a week the road drew less', () => {
    const before = issue(9, road([3000, 1500, 1000, 700, 336])), now = road([2500, 1300, 1000, 600, 300]);
    for (let seed = 0; seed < 40; seed++) {
      const ed = chooseEdition(now, 10, [], before, [], seed, [before])!;
      expect(STORIES[Number(ed.form.slice(6)) - 1]?.fact).not.toBe('biggest');
    }
  });
  it('doesn\'t make the same claim in the next two papers when another is true', () => {
    const now = road([2500, 1300, 800, 500, 100]).map((n, i) => ({ ...n, matches: [line({ critic: i === 2 ? 4 : 3 })] }));
    const best = STORIES.findIndex((s) => s.fact === 'best' && s.finish === 'clean') + 1;
    const history: RoadEdition[] = [{ town: 'Lone Pine', form: `story/${best}`, repeat: false }, { town: 'Cedar Falls', form: 'clean/1', repeat: false }];
    for (let seed = 0; seed < 20; seed++) {
      const ed = chooseEdition(now, 10, history, undefined, history, seed)!;
      expect(STORIES[Number(ed.form.slice(6)) - 1]?.fact, ed.form).not.toBe('best');
    }
  });
  it('doesn\'t review its own sentences in anything new it files', () => {
    const live = STORIES.filter((s) => !s.retired);
    expect(live.map((s) => s.lead).join(' ')).not.toMatch(/plain line|flat line/);
    expect(STORIES.length - live.length).toBe(2);
  });
  it('writes up a Saturday in sentences, with how often they have met', () => {
    const at = { town: 'Port Quinlan', day: 'Saturday', attendance: 4000, capacity: 4000 };
    expect(saturdayLead(line({ stip: 'falls', falls: '2-1', minutes: 10, critic: 4.5, blowoff: true }), at, { n: 12, a: 7, b: 5 })).toBe(
      'Herb Baker beat Professor Wilder, two falls to one, in the main event in Port Quinlan on Saturday, with all 4,000 seats sold. It went 10 minutes, and our critic gave it 4.5★. That settles it after 12 meetings: seven for Herb Baker, five for Professor Wilder.');
    expect(saturdayLead(line({ stip: 'falls', falls: '2-0', minutes: 30 }), { ...at, attendance: 3401 }, { n: 1, a: 1, b: 0 })).toBe(
      'Herb Baker beat Professor Wilder in straight falls in the main event in Port Quinlan on Saturday, before 3,401. It went 30 minutes, and our critic gave it 3.25★.');
    expect(saturdayLead(line({ finish: 'dq' }), { ...at, attendance: 1500 }, { n: 4, a: 3, b: 1 })).toBe(
      'Herb Baker beat Professor Wilder by disqualification in the main event in Port Quinlan on Saturday, before 1,500 in a hall that holds 4,000. It went 24 minutes, and our critic gave it 3.25★. They have met four times, and Herb Baker has won three.');
    const draw = saturdayLead(line({ winner: null, winnerId: undefined, finish: 'draw' }), { ...at, classic: 'Lamplight Classic' }, { n: 5, a: 2, b: 2 });
    expect(draw).toMatch(/^Herb Baker and Professor Wilder went to a draw in the main event of the Lamplight Classic, with all 4,000 seats sold\./);
    for (const m of [line({ finish: 'dirty' }), line({ finish: 'no_contest', winner: null, winnerId: undefined, broken: true }), line({ stip: 'cage' }), line({ stip: 'llt', finish: 'dirty' }), line({ critic: null, minutes: 1 })]) {
      const said = saturdayLead(m, at, { n: 0, a: 0, b: 0 });
      expect(said).not.toMatch(/ · |undefined|null|\(| {2}/);
      expect(said).toMatch(/\.$/);
    }
  });
});

describe('a comment has something to say', () => {
  it('says nothing about a match that ran long or short with no better or worse for it', () => {
    expect(nightLine({ minutes: 26, booked: 18, broken: false, night: { turn: 0 } as never })).toBeNull();
    expect(nightLine({ minutes: 10, booked: 20, broken: false, night: { turn: 0 } as never })).toBeNull();
    expect(nightLine({ minutes: 26, booked: 18, broken: false, night: { turn: 0, cause: 'full' } as never })).toBe('A full house kept them going.');
    expect(nightLine({ minutes: 26, booked: 18, broken: false, night: { turn: 1 } as never })).toBe('It caught fire and kept going.');
  });
});

describe('What Worked', () => {
  const report = (houses: Array<Record<string, number>>, ratings: Array<Array<Record<string, number>>> = []): WeekReport => {
    const nights = road([1000, 1000, 1000, 1000, 1000]);
    return { week: 9, nights, forecast: { causes: { rest: [[], []], power: {}, nights: nights.map((_, i) => [houses[i] ?? {}, ...(ratings[i] ?? [{}]).map((r) => packRating(r as never))]) } } } as unknown as WeekReport;
  };
  it('puts a price by the money it made, not the tickets', () => {
    const { up, down } = paperPicks(report([{ price: 200, gate: -9000 }]), [], false, PINNED);
    expect(up).toHaveLength(0);
    expect(down[0]).toMatchObject({ key: 'price' });
    const dear = paperPicks(report([{ price: -120, gate: 15000 }]), [], false, PINNED);
    expect(dear.up[0]).toMatchObject({ key: 'price' });
    expect(dear.down).toHaveLength(0);
  });
  it('never has one pairing in both lists', () => {
    const { up, down } = paperPicks(report([], [[{ heat: 50 }], [{ partner: -40 }], [{ slot: -30 }]]), [], false, PINNED);
    expect(up.map((x) => x.subject)).toHaveLength(1);
    expect(down.some((x) => x.subject === up[0]!.subject)).toBe(false);
  });
});

describe('a wrestler\'s file', () => {
  it('has more than one thing to say about a room of veterans', () => {
    const styles = ['brawler', 'technical', 'power', 'aerial', 'allRounder'] as const;
    const said = Array.from({ length: 28 }, (_, i) => openingAssessment(2000 + i, { key: `Wrestler ${i}`, style: styles[i % 5]! }));
    expect(new Set(said).size).toBeGreaterThanOrEqual(14);
    expect(Math.max(...said.map((s) => said.filter((x) => x === s).length))).toBeLessThanOrEqual(5);
    expect(new Set(Array.from({ length: 12 }, (_, i) => openingAssessment(40, { key: `New ${i}` }))).size).toBeGreaterThanOrEqual(3);
    expect(openingAssessment(2000)).toBe('Plenty of miles on the road. I’ll watch how the crowd takes to the first few holds.');
  });
  it('tells the Weasel\'s story only of somebody billed as the Weasel', () => {
    const lou = { id: 'C0004', name: 'Lou Tolliver', birthWeek: -1500, source: 'warmup', division: undefined } as never, look = { masked: false, style: 'technical' as const };
    expect(biography(2, lou, look, undefined, false, 'The Weasel').story).toContain('The Weasel');
    expect(biography(2, lou, look, undefined, false, 'Brick Tolliver').story).not.toContain('Weasel');
  });
});

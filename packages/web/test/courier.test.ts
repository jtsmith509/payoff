import { describe, expect, it } from 'vitest';
import { newsBout, newsLine, airNews, chooseEdition, type RoadEdition, boutGroups, weeklyLine, business, loopLead, majorNews, seriesOf, storyNight, turnNews } from '../src/courier';
import type { MatchLine, NightLine } from '../src/report';
import { pronouns, type AirReason, type EpisodeOffer } from '@payoff/engine';

const top: MatchLine = { id: 'card-6', slot: 'main', a: 'Lefty Logan', b: 'Otto Rourke', winner: 'Lefty Logan', finish: 'dq', minutes: 15,
  ids: ['L', 'R'], winnerId: 'L', blowoff: false, critic: 2.5, official: 3, broken: false };
const towns = ['Port Quinlan', 'Millbrook', 'Fairview', 'Cedar Falls', 'Lone Pine'];
const nights: NightLine[] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].map((day, i) => {
  const attendance = [4000, 1308, 800, 398, 142][i]!;
  return { day, kind: 'loop', town: towns[i]!, capacity: [4000, 2400, 1600, 1200, 600][i]!, attendance, gate: 225 * attendance, matches: [{ ...top }] };
});
const changed = (patch: Partial<MatchLine>) => nights.map((n, i) => i === 2 ? { ...n, matches: [{ ...top, ...patch }] } : n);

describe('the Courier reads each night on the bill', () => {
  it('names the disqualified wrestler and contrasts the real houses, with separate business and critic figures', () => {
    expect(seriesOf(nights)?.critic).toBe('Critic · 2.5 stars on average');
    expect(business(nights, 61600)).toBe('6,648 paid · $14,958 gate · +$616 net');
    expect(business(nights, -1)).toContain('−$0.01 net');
    expect(loopLead(nights.slice(0, 1), 12)).toBeNull();
    expect(loopLead([{ ...nights[0]!, matches: [top, top, top] }], 12)).toBeNull();
  });
  it('picks the sold-out night, else a standout main event, else the biggest crowd, earlier on ties', () => {
    expect(storyNight(nights)?.town).toBe('Port Quinlan');
    const noSell = nights.map((n, i) => i === 0 ? { ...n, attendance: 3999 } : n);
    expect(storyNight(noSell)?.town).toBe('Port Quinlan');
    const star = noSell.map((n, i) => i === 3 ? { ...n, matches: [{ ...top, critic: 3.5 }] } : n);
    expect(storyNight(star)?.town).toBe('Cedar Falls');
    expect(storyNight(nights.map(n => ({ ...n, capacity: 0 })))?.town).toBe('Port Quinlan');
    expect(storyNight(nights.map(n => ({ ...n, attendance: 500, capacity: 1000 })))?.town).toBe('Port Quinlan');
    expect(storyNight(nights.slice(0, 1))).toBeNull();
  });
  it('tells one town\'s night without counting the week', () => {
    const lead = loopLead(nights, 12)!;
    expect(lead.headline).toMatch(/Port Quinlan/);
    expect(lead.headline).not.toMatch(/again|another|still|running|\btimes\b/);
    expect(lead.lead).toBe('4,000 filled the hall in Port Quinlan on Monday, the best house of the week, to see Lefty Logan win on a disqualification. It ended the same way at every stop on the loop. Only 142 turned up in Lone Pine.');
    const small = nights.map((n, i) => i === 0 ? { ...n, attendance: 3000 } : i === 4 ? { ...n, attendance: 600 } : n);
    expect(loopLead(small, 12)!.lead).toMatch(/^600 filled the hall in Lone Pine on Friday, a full house, to see /);
    expect(loopLead(small, 12)!.lead).not.toMatch(/best house/);
    const late = nights.map((n, i) => i === 0 ? { ...n, attendance: 3000 } : i === 3 ? { ...n, attendance: 1200 } : n);
    for (const w of [1, 2, 3, 4, 5, 6]) {
      expect(loopLead(late, w)!.headline).toMatch(/Cedar Falls/);
      expect(loopLead(late, w)!.headline).toMatch(/again|another|still/);
    }
    expect(loopLead(nights, 12)).toEqual(loopLead(nights, 12));
    expect(new Set([1, 2, 3, 4, 5, 6].map(w => loopLead(nights, w)!.headline)).size).toBeGreaterThan(1);
    const bare = loopLead(nights.map(n => ({ ...n, capacity: 0 })), 12)!;
    expect(bare.lead).toBe('4,000 came out in Port Quinlan on Monday, the biggest crowd of the week, to see Lefty Logan win on a disqualification. It ended the same way at every stop on the loop.');
    const star = nights.map((n, i) => i === 0 ? { ...n, attendance: 3999 } : i === 2 ? { ...n, matches: [{ ...top, critic: 4 }] } : n);
    expect(loopLead(star, 12)!.lead).toMatch(/^In Fairview on Wednesday, the week's best main event: 800 saw Lefty Logan win on a disqualification\./);
    expect(loopLead(nights.slice(0, 2), 12)!.lead).toMatch(/It ended the same way both nights/);
    for (const w of [1, 2, 3, 4]) {
      const clean = loopLead(nights.map(n => ({ ...n, matches: [{ ...top, finish: 'clean' as const }] })), w)!;
      expect(clean.headline).toMatch(/Logan/);
      expect(clean.lead).toMatch(/to see Lefty Logan beat Otto Rourke\./);
      expect(loopLead(nights.map(n => ({ ...n, matches: [{ ...top, finish: 'dirty' as const }] })), w)!.lead).toMatch(/Lefty Logan get away with one over Otto Rourke/);
    }
  });
  it('rejects changes in opponents, outcome, finish, a broken result or a gap even when the same card ID ran', () => {
    for (const patch of [{ ids: ['L', 'S'] as [string, string] }, { b: 'Sam Hale' }, { winner: 'Otto Rourke', winnerId: 'R' }, { finish: 'clean' }, { broken: true }]) {
      expect(loopLead(changed(patch), 12)).toBeNull();
    }
    expect(loopLead(nights.filter(n => n.day !== 'Tue'), 12)).toBeNull();
    expect(loopLead(nights.map(n => ({ ...n, matches: [] })), 12)).toBeNull();
    expect(loopLead(changed({ a: top.b, b: top.a, ids: ['R', 'L'] }), 12)).toEqual(loopLead(nights, 12));
    expect(loopLead(nights.map(n => ({ ...n, matches: [{ ...top, finish: 'draw', winner: null }] })), 12)?.headline).toMatch(/No winner|level/);
    expect(loopLead(nights.map(n => ({ ...n, capacity: 0 })), 12)?.lead).not.toMatch(/filled|only/);
  });
  it('gives a champion, cancelled Saturday, confirmed injury or advertised main event change precedence over the loop', () => {
    const change = { was: ['Logan', 'Rourke'] as [string, string], now: null, id: 'm' };
    const news = { injured: 'Hale', cancelled: [], champ: { kind: 'new' as const, name: 'Boyle', title: 'Belt' } };
    expect(majorNews(news, change)).toBe('Boyle is champion');
    expect(majorNews({ cancelled: ['Sat · Fairview'], injured: 'Hale' }, change)).toMatch(/off in Fairview/);
    expect(majorNews({ cancelled: [], injured: 'Hale' }, change)).toMatch(/Hale.*injured/i);
    expect(majorNews({ cancelled: [] }, change)).toMatch(/Logan.*Rourke/);
    expect(majorNews({ cancelled: [] }, null)).toBeNull();
  });
});

describe('every pairing in the Courier', () => {
  const opener: MatchLine = { ...top, slot: 'opener', id: 'o', a: 'Pyotr Zaitsev', b: 'Jake Zane', ids: ['Z', 'J'], winnerId: 'Z', winner: 'Pyotr Zaitsev', finish: 'clean', critic: 3.5 };
  const road = nights.slice(1).map(n => ({ ...n, matches: [{ ...opener }, { ...top }] }));
  it('prints the undercard once, includes mixed finishes and counts only rated nights', () => {
    const stops = road.map((n, i) => i ? n : { ...n, matches: [{ ...opener, a: opener.b, b: opener.a, ids: ['J', 'Z'] as [string, string], finish: 'dq', critic: null }, top] });
    const groups = boutGroups(stops);
    expect(groups.map(g => g.runs.length)).toEqual([4, 4]);
    expect(groups[0]!.decision).toContain('by DQ');
    expect(groups[0]!.decision).toContain('clean three times');
    expect(groups[0]!.critic).toBe('Critic · 3.5★ average (3 of 4 rated)');
    expect(groups[1]!.decision).toBe('Lefty Logan won by DQ all week');
    expect(boutGroups([{ ...road[0]!, matches: [{ ...opener, critic: null }] }])[0]!.critic).toBe('Critic · unrated');
  });
  it('says all week, both nights or each night it ran, and names the best night', () => {
    const all = boutGroups(road)[1]!;
    expect(all.decision).toBe('Lefty Logan won by DQ all week');
    expect(all.critic).toBe('Critic · 2.5★ every night');
    expect(boutGroups(road.slice(0, 2))[1]!.decision).toBe('Lefty Logan won by DQ both nights');
    expect(boutGroups(road.slice(0, 2))[1]!.critic).toBe('Critic · 2.5★ both nights');
    const varied = road.map((n, i) => ({ ...n, matches: [n.matches[0]!, { ...top, critic: [2, 2.5, 3, 2][i]! }] }));
    expect(boutGroups(varied)[1]!.critic).toBe('Critic · 2.5★ average, best 3★ in Cedar Falls');
    // An average that rounds up to the best night is told as the average.
    const near = road.map((n, i) => ({ ...n, matches: [n.matches[0]!, { ...top, critic: [2.5, 2.5, 2.25, 2.5][i]! }] }));
    expect(boutGroups(near)[1]!.critic).toBe('Critic · 2.5★ average');
    const late = road.map((n, i) => i < 2 ? { ...n, matches: [n.matches[0]!] } : n);
    expect(boutGroups(late).find(g => g.runs[0]!.m.slot === 'main')!.decision).toBe('Lefty Logan won by DQ each night it ran');
    expect(boutGroups(late).find(g => g.runs[0]!.m.slot === 'main')!.critic).toBe('Critic · 2.5★ each night it ran');
    const draws = road.map(n => ({ ...n, matches: [{ ...top, winner: null, finish: 'draw' as const }] }));
    expect(boutGroups(draws)[0]!.decision).toBe('All week · Time-limit draw · 15 min');
    for (const g of [all, ...boutGroups(road.slice(0, 2)), ...boutGroups(late)]) expect(g.decision + g.critic).not.toMatch(/\btimes\b|nights running|on all/);
  });
  it('keeps a replacement separate and reports a different winner even under one match number', () => {
    const stops = changed({ b: 'Hale', ids: ['L', 'H'] });
    stops[1] = { ...stops[1]!, matches: [{ ...top, winnerId: 'R', winner: top.b }] };
    const [pair, sub] = boutGroups(stops);
    expect(pair!.runs.map(x => x.n.day)).toEqual(['Mon', 'Tue', 'Thu', 'Fri']);
    expect(pair!.decision).toContain('Otto Rourke won by DQ');
    expect(sub!.runs.map(x => x.m.b)).toEqual(['Hale']);
    const old = { ...opener };
    delete old.id;
    expect(boutGroups([{ ...road[0]!, matches: [old, top] }])).toHaveLength(2);
  });
  it('keeps a substitute opener beside the original, ahead of the main event', () => {
    const stops = road.map((n, i) => i !== 1 ? n : { ...n, matches: [{ ...opener, b: 'Hale', ids: ['Z', 'H'] as [string, string] }, top] });
    expect(boutGroups(stops).map(g => g.runs[0]!.m.b)).toEqual([opener.b, 'Hale', top.b]);
  });
  it('counts repeated draws and falls matches without mistaking the count for the finish', () => {
    const stops = road.map(n => ({ ...n, matches: [
      { ...opener, finish: 'draw', winner: null },
      { ...top, stip: 'falls' as const, falls: '2-1' as const },
    ] }));
    expect(boutGroups(stops).map(g => g.decision)).toEqual([
      'All week · Time-limit draw · 15 min', 'All week · Lefty Logan won two falls to one · by DQ',
    ]);
  });
  it('retains the fall score, draws, broken results and no contests without guessing a winner', () => {
    const bouts = [{ ...opener, stip: 'falls' as const, falls: '2-1' as const }, { ...top, winner: null, finish: 'draw' },
      { ...top, broken: true, finish: 'no_contest', winner: null, falls: '2-1' as const }];
    const rows = boutGroups([{ ...road[0]!, kind: 'big', matches: bouts }]);
    expect(rows[0]!.decision).toContain('two falls to one');
    expect(rows[1]!.decision).toContain('draw');
    expect(rows[2]!.decision).toBe('No contest · Broken finish');
  });
});

it('separates the critic from the weekly estimates, respecting Hard and missing reports', () => {
  expect(weeklyLine(undefined, 'easy')).toBeNull();
  expect(weeklyLine({ heat: [1.1, 1.25] }, 'standard')).toBe('Heat this week 1.10 → 1.25');
  expect(weeklyLine({ heat: [1.1, 1.25] }, 'hard')).toBe('Heat rose this week.');
  expect(weeklyLine({ heat: [1.25, 1.1] }, 'hard')).toBe('Heat fell this week.');
  expect(weeklyLine({ heat: [1.1, 1.1] }, 'hard')).toBe('Heat held steady this week.');
  expect(weeklyLine({ ended: true, note: 'The crowd got the finish it wanted.' }, 'easy')).toBe('Feud settled. The crowd got the finish it wanted.');
  expect(weeklyLine({ note: 'This feud is wearing thin.' }, 'hard')).toBe('This feud is wearing thin.');
});

describe('the road desk', () => {
  const run = () => {
    const history: RoadEdition[] = [];
    return Array.from({ length: 12 }, (_, k) => {
      const choice = chooseEdition(nights, k + 1, history)!;
      history.push(choice);
      return { choice, ...loopLead(nights, k + 1, choice)! };
    });
  };
  it('rests each town twice and claims no distinction for an ordinary house', () => {
    const stories = run();
    expect(stories.map(x => x.choice.town)).toEqual(Array(4).fill(towns.slice(0, 3)).flat());
    expect(stories[1]!.lead).toMatch(/1,308 .*Millbrook.*Tuesday/);
    expect(stories[1]!.lead).not.toMatch(/biggest|best|filled/);
    expect(stories[2]!.lead).not.toMatch(/biggest|best|filled/);
    const two = nights.slice(0, 2);
    expect(chooseEdition(two, 3, stories.slice(0, 2).map(x => x.choice))!.town).toBe(towns[0]);
  });
  it('uses the least recently printed true wording and mentions the repeated ending only every third story', () => {
    const stories = run();
    for (const [i, s] of stories.entries()) {
      expect(s.choice.form).not.toBe(stories[i - 1]?.choice.form);
      expect(s.lead.includes('It ended the same way')).toBe(i % 3 === 2);
      if (s.choice.town === towns[0]) expect(s.headline).not.toMatch(/again/);
    }
    expect(new Set(stories.slice(0, 3).map(x => x.choice.form)).size).toBe(3);
  });
  it('counts the first and later stops’ identical clean headline only once', () => {
    const clean = nights.map(n => ({ ...n, matches: [{ ...top, finish: 'clean' as const }] }));
    const history: RoadEdition[] = [];
    for (let week = 1; week <= 12; week++) {
      const ed = chooseEdition(clean, week, history)!;
      history.push(ed);
      expect(loopLead(clean, week, ed)!.headline).not.toContain('again');
    }
    expect(new Set(history.map(x => x.form)).size).toBe(3);
  });
  it('keeps the original lead when reopening a printed choice from a packed week', () => {
    const story = run()[1]!;
    const old = JSON.parse(JSON.stringify(story.choice));
    expect(loopLead(nights, 2, old)).toMatchObject({ headline: story.headline, lead: story.lead });
    expect(loopLead(nights, 2, old)!.lead).toContain('Millbrook');
    // A week that ran one of the older stories (before I522) prints as a plain account of the same town's night.
    for (const form of ['story/37', 'first-full', 'down']) expect(loopLead(nights, 2, { ...old, form })).toEqual(loopLead(nights, 2, { ...old, form: 'dq/0' }));
  });
});

describe('a town turning (I418)', () => {
  it('is news by the promotion\'s name', () => {
    expect(turnNews('Millbrook', 'hot', 'Harbor City Wrestling')).toBe('There\'s no hotter ticket in Millbrook than Harbor City Wrestling.');
    expect(turnNews('Millbrook', 'cold', 'Harbor City Wrestling')).toBe('Millbrook has lost its taste for Harbor City Wrestling.');
  });
});

describe('a broadcast that catches fire', () => {
  const names: Record<string, string> = { a: 'Boyle', b: 'Becker' }, say = { nameOf: (id: string) => names[id]!, townName: () => 'Fairview', pro: () => pronouns('women') };
  const on = (reason: AirReason, x: Partial<EpisodeOffer> = {}): EpisodeOffer => ({ reason, form: 'brawl', names: ['a', 'b'], result: 'fire', hoped: [0, 1], flopChance: 0.1, did: {}, ...(reason === 'town' ? { townId: 'T-C' } : {}), ...x });
  it('is in the paper that week, with who it was and the station', () => {
    expect(airNews(on('star', { form: 'interview', names: ['a'] }), 'Channel 6', say)).toBe('Everybody’s talking about Boyle, and most of them only met her on Channel 6.');
    expect(airNews(on('star', { form: 'match' }), 'Channel 6', say)).toBe('Everybody’s talking about Boyle, and most of them only met her on Channel 6.');
    expect(airNews(on('audience'), 'Channel 6', say)).toBe('Nobody was answering the door. They were all watching Boyle and Becker on Channel 6.');
    expect(airNews(on('feud'), 'Channel 6', say)).toBe('Everybody has picked a side since Boyle and Becker were on Channel 6.');
    expect(airNews(on('show'), 'Channel 6', say)).toBe('There was a line at the box office the morning after Boyle and Becker were on Channel 6.');
    expect(airNews(on('town'), 'Channel 6', say)).toBe('Fairview is still talking about Boyle and Becker on Channel 6.');
  });
  it('is the only kind that is', () => {
    for (const result of ['flop', 'fair', 'good'] as const) expect(airNews(on('feud', { result }), 'Channel 6', say)).toBeNull();
  });
});

it('keeps the title change on the front page beside the reason for a return', () => {
  const news = majorNews({ cancelled: [], title: ['Oakes won the vacant championship'], returnNews: 'Sutter switched sides. Sutter and Irwin meet again' }, null)!;
  expect(news).toContain('Oakes is champion');
  expect(news).toContain('Sutter switched sides');
});

describe('the match behind the headline', () => {
  const semi: MatchLine = { ...top, id: 'card-5', slot: 'semi', a: 'Rocky Oakes', b: 'Bob Tully', ids: ['O', 'T'], winnerId: 'O', winner: 'Rocky Oakes', finish: 'clean' };
  const week = nights.map(n => ({ ...n, matches: [semi, top] }));
  const sat: NightLine = { ...nights[0]!, day: 'Sat', kind: 'saturday', matches: [semi, top] };
  const change = { matchId: 'card-5', day: 'Sat', to: 'O', from: null as string | null, finish: 'clean', title: 'Heavyweight Championship' };
  const base = { week: 9, cancelled: [] as string[] };
  const crowned = { ...base, nights: [...week, sat], champ: { kind: 'new' as const, name: 'Rocky Oakes', title: 'Heavyweight Championship' }, titleChanges: [change] };
  it('finds the match that made the champion, and says who lost and where it ran', () => {
    const hit = newsBout(crowned)!;
    expect([hit.n.day, hit.m.id]).toEqual(['Sat', 'card-5']);
    expect(newsLine(crowned, hit)).toBe('Rocky Oakes beat Bob Tully for the vacant Heavyweight Championship on Saturday’s undercard.');
    expect(newsLine(crowned, { ...hit, change: { ...change, from: 'T' } })).toBe('Rocky Oakes beat Bob Tully for the Heavyweight Championship on Saturday’s undercard.');
    const road = { ...crowned, nights: week, titleChanges: [{ ...change, day: 'Wed' }] };
    expect(newsLine(road, newsBout(road)!)).toBe('Rocky Oakes beat Bob Tully for the vacant Heavyweight Championship in Fairview on Wednesday.');
  });
  it('leaves a title won in the big show’s main event to the main event’s own sentence', () => {
    const main = { ...crowned, champ: { ...crowned.champ, name: 'Lefty Logan' }, nights: [...week, { ...sat, matches: [semi, { ...top, finish: 'clean' }] }], titleChanges: [{ ...change, matchId: 'card-6', to: 'L' }] };
    expect(newsBout(main)?.m.id).toBe('card-6');
    expect(newsLine(main, newsBout(main)!)).toBeNull();
  });
  it('finds the last match of the wrestler who was hurt, and says whether they missed any nights', () => {
    const hurt = { ...base, injured: 'Bob Tully', nights: week.map((n, i) => i > 2 ? { ...n, matches: [top] } : n) };
    const hit = newsBout(hurt)!;
    expect(hit.n.day).toBe('Wed');
    expect(newsLine(hurt, hit)).toBe('Bob Tully was hurt against Rocky Oakes in Fairview on Wednesday and missed the rest of the week.');
    const late = { ...base, injured: 'Bob Tully', nights: week };
    expect(newsLine(late, newsBout(late)!)).toBe('Bob Tully was hurt against Rocky Oakes in Lone Pine on Friday.');
  });
  it('stays quiet when something else is the headline, or an older report does not say which match it was', () => {
    expect(newsBout({ ...base, nights: week })).toBeNull();
    expect(newsBout({ ...base, cancelled: ['Sat · Fairview'], injured: 'Bob Tully', nights: week })).toBeNull();
    expect(newsBout({ ...crowned, titleChanges: undefined })).toBeNull();
    expect(newsBout({ ...crowned, champ: { kind: 'vacant', name: null, title: 'Heavyweight Championship' }, injured: 'Bob Tully' })).toBeNull();
  });
});

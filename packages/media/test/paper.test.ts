/**
 * The mail as 1952 paper (Parking lot 73): each item becomes a letter, memo, phone slip, wire or clipping whose parts
 * are data, in the words of the time, saying nothing the item doesn't hold, and the same every time it is drawn.
 */
import { describe, expect, it } from 'vitest';
import type { FactClaim, InboxItem } from '@payoff/engine';
import { RENDERED_CLAIMS, isPaper, legacyPaper, madeUpName, paperName, paperText, renderItem, rivalTown, type Directory, type Paper } from '../src';
import { dateFull, dateShort, nightDate } from '../src/civil';

const taken = new Set(['Al Dolan', 'Sid Sabre', 'Bob Booker', 'Walt Draper']);
const dir: Directory = {
  townName: (id) => ({ 'T-A': 'Millbrook' } as Record<string, string>)[id] ?? id,
  officeOf: (id) => (id === 'X1' ? 'the Lakeshore office' : undefined),
  office: { name: 'Port Quinlan Wrestling', town: 'Port Quinlan', building: 'the Armory' },
  buildingOf: () => 'the Millbrook Arena',
  taken,
};
const item = (o: Partial<InboxItem>): InboxItem => ({
  id: 'IE1.0@O', seq: 10, channel: 'office_memo', recipient: 'O', sender: 'B', factRef: 'E1.0', eventRef: 'E1', correctsRef: null, claim: 'finish_deviation', subjects: [], incident: 'W23-Wed/C23-L-6',
  occurredWeek: 23, occurredDay: 'Wed', publishedWeek: 23, publishedDay: 'Wed', deliveredWeek: 23, deliveredDay: 'Wed', deliveredPhase: 'night',
  names: { A: 'Al Dolan', S: 'Sid Sabre', B: 'Bob Booker', X1: 'Walt Draper' }, content: {}, ...o,
});

/** One item for every claim the package renders, with full content. */
const FULL: Record<string, InboxItem> = {
  match_result: item({ channel: 'sports_page', claim: 'match_result', sender: 'press:T-A', subjects: ['A', 'S'], deliveredDay: 'Thu', content: { matchId: 'M', position: 'main', winnerId: 'A', finish: 'dirty', minutes: 14 } }),
  title_change: item({ channel: 'sports_page', claim: 'title_change', sender: 'press:T-A', subjects: ['A', 'S'], content: { title: 'Heavyweight Championship', from: 'S', to: 'A', finish: 'clean' } }),
  title_vacated: item({ channel: 'sports_page', claim: 'title_vacated', sender: 'press:T-A', subjects: ['S'], content: { title: 'Heavyweight Championship', holder: 'S', reason: 'retired' } }),
  finish_deviation: item({ content: { matchId: 'M', booked: { winner: 'A', finish: 'clean' }, actual: { winner: null, finish: 'no_contest' }, offenders: ['S'] } }),
  outside_account: item({ channel: 'phone_call', claim: 'outside_account', sender: 'X1', subjects: ['S'], deliveredDay: null, deliveredPhase: 'end_of_week', content: { about: 'S', account: 'unreliable', contactId: 'X1', incident: 'W23-Wed/M' } }),
  recovery_deferred: item({ claim: 'recovery_deferred', content: { offenders: ['S'] } }),
  booker_finding: item({ claim: 'booker_finding', deliveredDay: null, deliveredPhase: 'start_of_week', content: { about: 'S', account: 'reliable', incident: 'W23-Wed/M' } }),
  locker_room_reaction: item({ claim: 'locker_room_reaction', content: { wrestlerId: 'S' } }),
  deal_ending: item({ claim: 'deal', subjects: ['S'], content: { kind: 'ending', wrestlerId: 'S', endsWeek: 27, guarantee: 60_000, points: 2, trend: 'more' } }),
  deal_renewed: item({ claim: 'deal', subjects: ['S'], content: { kind: 'renewed', how: 'countered', wrestlerId: 'S', guarantee: 60_000, points: 2, ask: 70_000 } }),
  deal_left: item({ claim: 'deal', subjects: ['S'], content: { kind: 'left', how: 'refused', wrestlerId: 'S', offer: { guarantee: 50_000 }, holdsTitle: true } }),
  jumped: item({ claim: 'jumped', subjects: ['S'], content: { wrestlerId: 'S', office: 'the Lakeshore office', promoter: 'Walt Draper', officeId: 'X1' } }),
  allowance_refund: item({ claim: 'allowance_refund', subjects: ['S'], content: { wrestlerId: 'S', charge: 250_000, left: 600_000, until: 8, why: 'retired' } }),
  case_closed: item({ claim: 'case_closed', content: { reason: 'fold' } }),
};
/** The same claims with as little as the engine might send. */
const THIN: Record<string, InboxItem> = {
  match_result: item({ channel: 'sports_page', claim: 'match_result', sender: 'press:T-A', subjects: ['A', 'Q'], deliveredDay: null, occurredDay: null, deliveredPhase: 'start_of_week', content: { position: 'main', winnerId: null, finish: 'no_contest', minutes: 9 } }),
  outside_account: item({ channel: 'phone_call', claim: 'outside_account', sender: 'X2', subjects: ['Q'], content: { about: 'Q', account: 'reliable', contactId: 'X2' } }),
  deal_ending: item({ claim: 'deal', subjects: ['S'], content: { kind: 'ending', wrestlerId: 'S', guarantee: 60_000, points: 2 } }),
  jumped: item({ claim: 'jumped', subjects: ['S'], content: { wrestlerId: 'S' } }),
  booker_finding: item({ claim: 'booker_finding', content: { about: 'Q', account: 'unreliable' } }),
  title_vacated: item({ channel: 'sports_page', claim: 'title_vacated', sender: 'press:T-A', subjects: ['S'], content: { holder: 'S' } }),
};

const when = (it: InboxItem) => dateFull(nightDate(it.deliveredWeek, it.deliveredDay ?? (it.deliveredPhase === 'end_of_week' ? 'Sat' : 'Mon')));

describe('each claim on its paper', () => {
  it('a result is a clipping from the town paper, dated, with the building, the length and the finish', () => {
    const p = renderItem(FULL.match_result!, dir);
    if (p.kind !== 'clipping') throw new Error(p.kind);
    expect(p.paper).toBe(paperName('Millbrook'));
    expect(p.date).toBe(when(FULL.match_result!));
    expect(p.headline).toBe(p.headline.toUpperCase());
    const story = p.story.join(' ');
    expect(story).toMatch(/Al Dolan/);
    expect(story).toMatch(/14 minutes/);
    expect(story).toMatch(/the Millbrook Arena/);
    expect(p.from).toBe(paperName('Millbrook'));
  });
  it('a clipping\'s deck is set in headline capitals, every word (the final review)', () => {
    const p = renderItem(FULL.match_result!, dir);
    if (p.kind !== 'clipping') throw new Error(p.kind);
    expect(p.deck).toBe('Main Event Goes 14 Minutes');
    const semi = renderItem({ ...FULL.match_result!, content: { ...FULL.match_result!.content, position: 'semi' } }, dir);
    if (semi.kind !== 'clipping') throw new Error(semi.kind);
    expect(semi.deck).toBe('Semi-Final Goes 14 Minutes');
  });
  it('an outside office\'s call is a phone slip taken by the switchboard', () => {
    const p = renderItem(FULL.outside_account!, dir);
    if (p.kind !== 'slip') throw new Error(p.kind);
    expect(p.caller).toBe('Walt Draper');
    expect(p.of).toBe('the Lakeshore office');
    expect(p.boxes).toContain('please_call');
    expect(p.message).toMatch(/Sid Sabre/);
    expect(taken.has(p.takenBy)).toBe(false);
    expect(p.time).toMatch(/^\d{1,2}:\d{2} [ap]\.m\.$/);
    expect(p.date).toBe(when(FULL.outside_account!));
  });
  it('the booker\'s word is an inter-office memo, initialled', () => {
    for (const k of ['finish_deviation', 'recovery_deferred', 'booker_finding', 'locker_room_reaction', 'deal_ending', 'deal_renewed', 'deal_left', 'jumped', 'allowance_refund', 'case_closed']) {
      const p = renderItem(FULL[k]!, dir);
      if (p.kind !== 'memo') throw new Error(`${k}: ${p.kind}`);
      expect(p.fromName, k).toBe('Bob Booker');
      expect(p.to, k).toBe('The Boss');
      expect(p.office, k).toBe('Port Quinlan Wrestling');
      expect(p.initial, k).toBe('B');
      expect(p.paragraphs.length, k).toBeGreaterThan(0);
      expect(p.re.length, k).toBeGreaterThan(0);
    }
  });
  it('a refund is the signing money in the booker\'s words', () => {
    const p = renderItem(FULL.allowance_refund!, dir);
    expect(JSON.stringify(p)).toMatch(/signing money/);
  });
});

describe('the voice of 1952', () => {
  const BANNED = [/\btap(e|ed|es|ing)\b/i, /pilot fee/i, /audition/i, /loop card/i, /year \d+, week \d+/i];
  it('no paper uses a word the time didn\'t, or the game\'s week numbers', () => {
    for (const [k, it] of Object.entries({ ...FULL, ...THIN })) {
      const p = renderItem(it, dir), s = JSON.stringify(p);
      for (const re of BANNED) expect(s, `${k} ${re}`).not.toMatch(re);
      if (p.kind === 'memo') expect(s, k).not.toMatch(/allowance/i);
    }
  });
  it('every claim the package renders has a fixture here', () => {
    const covered = new Set(Object.values(FULL).map((x) => x.claim));
    expect(RENDERED_CLAIMS.filter((c: FactClaim) => !covered.has(c))).toEqual([]);
  });
});

describe('thin facts still make whole papers', () => {
  it('no field says undefined, NaN or null', () => {
    for (const [k, it] of Object.entries(THIN)) {
      const p = renderItem(it, dir);
      expect(isPaper(p), k).toBe(true);
      expect(JSON.stringify(p), k).not.toMatch(/undefined|NaN|null/);
    }
  });
});

describe('the same paper every time', () => {
  it('renders word for word the same', () => {
    for (const it of Object.values(FULL)) expect(renderItem(it, dir)).toEqual(renderItem(it, dir));
  });
  it('a made-up name never matches a name already taken', () => {
    const seen = new Set<string>();
    for (let k = 0; k < 200; k++) {
      const n = madeUpName(`seed-${k}`, seen);
      expect(seen.has(n)).toBe(false);
      seen.add(n);
    }
    expect(madeUpName('x', new Set())).toBe(madeUpName('x', new Set()));
  });
  it('a rival office\'s town is never one of the game\'s towns', () => {
    const GAME = ['Port Quinlan', 'Millbrook', 'Cedar Falls', 'Fairview', 'Lone Pine', 'Port Adair'];
    for (let k = 0; k < 60; k++) {
      const first = rivalTown(`o${k}`, new Set());
      expect(GAME).not.toContain(first);
      expect(rivalTown(`o${k}`, new Set([first]))).not.toBe(first);
      expect(rivalTown(`o${k}`, new Set())).toBe(first);
    }
  });
});

describe('paperText flattens a paper for a list line', () => {
  it('a memo and a clipping', () => {
    const m = paperText(renderItem(FULL.booker_finding!, dir));
    expect(m.masthead).toBe(`Memo · from Bob Booker · ${when(FULL.booker_finding!)}`);
    expect(m.headline).toMatch(/^Re: /);
    expect(m.body.length).toBeGreaterThan(0);
    const c = paperText(renderItem(FULL.match_result!, dir));
    expect(c.masthead).toBe(`${paperName('Millbrook')} · ${when(FULL.match_result!)}`);
  });
});

describe('an old save\'s mail on its channel\'s paper', () => {
  const D = 'January 21, 1952';
  it('a clipping', () => {
    const p = legacyPaper({ channel: 'sports_page', masthead: 'The Millbrook Courier · Thursday, year 1, week 3 (Jan)', headline: 'A WINS', body: 'B.' }, D);
    expect(p).toMatchObject({ kind: 'clipping', paper: 'The Millbrook Courier', headline: 'A WINS', story: ['B.'], date: D });
  });
  it('a memo', () => {
    const p = legacyPaper({ channel: 'office_memo', masthead: 'Office memo · from Stan Novak · Monday morning, year 1, week 3 (Jan)', headline: "Re: Sid's deal", body: 'B.' }, D);
    expect(p).toMatchObject({ kind: 'memo', fromName: 'Stan Novak', re: "Sid's deal", paragraphs: ['B.'], date: D });
  });
  it('a slip', () => {
    expect(legacyPaper({ channel: 'phone_call', masthead: 'While you were out · x', headline: 'Walt called re: Sid', body: 'B.' }, D)).toMatchObject({ kind: 'slip', message: 'B.', date: D });
  });
  it('a station letter', () => {
    const p = legacyPaper({ channel: 'tv_letter', masthead: 'Channel 6 · WHCT', headline: 'Channel 6 renews the show', body: 'B.' }, D);
    expect(p).toMatchObject({ kind: 'letter', paragraphs: ['B.'], signature: '', date: D });
    if (p.kind === 'letter') expect(p.letterhead.name).toBe('Channel 6 · WHCT');
  });
  it('an item with no channel is a memo', () => {
    expect(legacyPaper({ masthead: 'M', headline: 'H', body: 'B' }, D).kind).toBe('memo');
  });
  it('every legacy paper is a paper and says nothing undefined', () => {
    for (const ch of ['sports_page', 'office_memo', 'phone_call', 'tv_letter', undefined, 'other']) {
      const p = legacyPaper({ channel: ch, masthead: 'M', headline: 'H', body: 'B' }, D);
      expect(isPaper(p)).toBe(true);
      expect(JSON.stringify(p)).not.toMatch(/undefined/);
    }
  });
});

describe('isPaper', () => {
  it('accepts each kind and rejects what isn\'t one', () => {
    for (const it of Object.values(FULL)) expect(isPaper(renderItem(it, dir))).toBe(true);
    expect(isPaper({ kind: 'note' })).toBe(false);
    expect(isPaper(null)).toBe(false);
    const m = renderItem(FULL.case_closed!, dir) as Paper & { paragraphs: unknown };
    expect(isPaper({ ...m, paragraphs: 'x' })).toBe(false);
  });
});

describe('the wire (D205): a rival office wires the news of a jump', () => {
  const GAME = new Set(['Port Quinlan', 'Millbrook', 'Cedar Falls', 'Fairview', 'Lone Pine', 'Port Adair']);
  const wired = item({ channel: 'telegram', claim: 'jumped', sender: 'X1', subjects: ['S'], deliveredDay: null, deliveredPhase: 'start_of_week', content: { wrestlerId: 'S', office: 'the Lakeshore office', promoter: 'Walt Draper', officeId: 'X1', age: 34 } });
  it('is a telegram in capitals with STOP, naming him, signed by the promoter of that office', () => {
    const p = renderItem(wired, { ...dir, gameTowns: GAME });
    if (p.kind !== 'wire') throw new Error(p.kind);
    expect(p.from).toBe('Walt Draper');
    expect(p.date).toBe(when(wired));
    for (const s of p.strips) { expect(s).toBe(s.toUpperCase()); expect(s).toMatch(/ STOP$/); }
    expect(p.strips.join(' ')).toContain('SID SABRE');
    expect(p.signed).toBe('WALT DRAPER LAKESHORE OFFICE');
    expect(p.to).toBe('PORT QUINLAN WRESTLING PORT QUINLAN');
    const town = /=(.+?) \d+ \d{3,4}[AP]=$/.exec(p.routing)?.[1];
    expect(town).toBeTruthy();
    for (const g of GAME) expect(town).not.toBe(g.toUpperCase());
    expect(renderItem(wired, { ...dir, gameTowns: GAME })).toEqual(p);
  });
  it('the same jump without an office is still the booker\'s memo', () => {
    expect(renderItem(THIN.jumped!, dir).kind).toBe('memo');
  });
});

describe('the facts\' added colour, only when the item holds it', () => {
  it('a retirement says his age', () => {
    const back = renderItem(item({ claim: 'allowance_refund', subjects: ['S'], content: { wrestlerId: 'S', charge: 250_000, left: 600_000, until: 8, why: 'retired', age: 41 } }), dir);
    expect(paperText(back).body).toMatch(/^At 41, Sid Sabre has retired, so the \$2,500/);
    const vacant = renderItem(item({ channel: 'sports_page', claim: 'title_vacated', sender: 'press:T-A', subjects: ['S'], content: { title: 'Heavyweight Championship', holder: 'S', reason: 'retired', age: 41 } }), dir);
    expect(paperText(vacant).body).toMatch(/^Sid Sabre, 41, has retired from the ring/);
    expect(paperText(renderItem(FULL.allowance_refund!, dir)).body).not.toMatch(/\bAt \d/);
  });
  it('a deal running out says since when', () => {
    const ending = renderItem(item({ claim: 'deal', subjects: ['S'], content: { kind: 'ending', wrestlerId: 'S', endsWeek: 27, guarantee: 60_000, points: 2, trend: 'more', signedWeek: 10 } }), dir);
    expect(paperText(ending).body).toContain(`signed the week of ${dateShort(nightDate(10, 'Mon'))}`);
    expect(paperText(renderItem(FULL.deal_ending!, dir)).body).not.toContain('signed the week');
  });
  it('salary talks say what was offered, what he named and what came of it (D253)', () => {
    const memo = (content: Record<string, unknown>) => paperText(renderItem(item({ claim: 'deal', subjects: ['S'], content: { wrestlerId: 'S', ask: 70_000, ...content } }), dir)).body;
    const offer = { guarantee: 60_000, points: 1.8 }, last = { guarantee: 65_000, points: 1.9 };
    expect(memo({ kind: 'renewed', how: 'countered', guarantee: 65_000, points: 1.9, offer, last })).toMatch(/^Sid Sabre wouldn't sign for \$600 a week and 1\.8 points\. He named his last price, \$650 a week and 1\.9 points, and you paid it\. He's signed for another year\.$/);
    expect(memo({ kind: 'renewed', how: 'countered', guarantee: 60_000, points: 1.8, offer })).toMatch(/^Sid Sabre took your offer: \$600 a week and 1\.8 points for another year\. He wanted \$700\.$/);
    expect(memo({ kind: 'renewed', how: 'countered', guarantee: 60_000, points: 1.8, offer: { ...offer, weeks: 26 } })).toContain('for half a year.');
    expect(memo({ kind: 'renewed', how: 'countered', guarantee: 65_000, points: 1.9, offer: { ...offer, weeks: 26 }, last: { ...last, weeks: 26 } })).toContain("He's signed for half a year.");
    expect(memo({ kind: 'not_renewed', how: 'let_go', offer, last, holdsTitle: false })).toMatch(/^Sid Sabre named his last price, \$650 a week and 1\.9 points, and you let him go\. He works this week/);
    expect(memo({ kind: 'not_renewed', how: 'refused', offer, insult: true, holdsTitle: true })).toMatch(/^Sid Sabre took \$600 a week and 1\.8 points as an insult and walked out\. He works this week .+ He takes the belt with him/);
    // An older career's one refusal still reads as it did.
    expect(memo({ kind: 'not_renewed', how: 'refused', offer, holdsTitle: false })).toMatch(/^Sid Sabre turned down \$600 a week\./);
  });
});

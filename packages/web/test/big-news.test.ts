/** The week's big news beside the lead (I501): who retired or left, a show called off, and a station that won't renew. */
import { describe, expect, it } from 'vitest';
import { bigNews } from '../src/big-news';
import { rosterEvents, validRosterEvents } from '../src/career-file';
import { recapNotes } from '../src/recap-notes';

const names: Record<string, string> = { a: 'Bob Tully', b: 'Doc Reilly', c: 'The Weasel', d: 'Hank Cole', e: 'Goliath Grimm' };
const nameOf = (id: string) => names[id] ?? id;
const event = (type: 'retirement' | 'departure' | 'hire', id: string, payload: Record<string, unknown> = {}) => ({ type, participants: [id], payload: { ...payload, wrestlerId: id } });
const week = (over: object = {}) => ({ cancelled: [], ...over });
/** A line as the paper has it, without Home's short words for it. */
const paper = (xs: ReturnType<typeof bigNews>) => xs.map(({ head: _h, brief: _b, ...x }) => x);

describe('the week’s big news', () => {
  it('says who retired, who jumped, whose contract ended and who left, each with their file', () => {
    const events = rosterEvents([event('retirement', 'a', { age: 42, longevity: 6.4 }), event('departure', 'b', { reason: 'jumped', office: 'the Lakeshore office', promoter: 'Mel Doyle' }),
      event('departure', 'c', { reason: 'not_renewed', promoterLoyalty: 35.6 }), event('departure', 'd', { promoterLoyalty: 31.9 }), event('departure', 'e', { reason: 'tour_ended' }), event('hire', 'a')]);
    expect(JSON.stringify(events)).not.toMatch(/longevity|oyalty|6\.4|31\.9/);
    expect(validRosterEvents(events)).toBe(true);
    expect(paper(bigNews(week({ rosterEvents: events }), nameOf))).toEqual([
      { stamp: 'Retired', text: 'Bob Tully has retired at 42.', id: 'a' },
      { stamp: 'Jumped', text: 'Doc Reilly has jumped to the Lakeshore office.', id: 'b' },
      { stamp: 'Gone', text: 'The Weasel is gone. The contract ended without a new one.', id: 'c' },
      { stamp: 'Gone', text: 'Hank Cole has left the promotion.', id: 'd' },
      { stamp: 'Moved on', text: 'Goliath Grimm’s tour is over.', id: 'e' },
    ]);
  });
  it('reads a save from before the reasons were kept, and refuses a damaged one', () => {
    expect(bigNews(week({ rosterEvents: [{ kind: 'retirement', id: 'a' }, { kind: 'departure', id: 'b' }] }), nameOf).map(x => x.text)).toEqual(['Bob Tully has retired.', 'Doc Reilly has left the promotion.']);
    expect(validRosterEvents([{ kind: 'departure', id: 'b', why: 7 }])).toBe(false);
    expect(validRosterEvents([{ kind: 'departure', id: 'b', to: {} }])).toBe(false);
    expect(validRosterEvents([{ kind: 'retirement', id: 'b', age: 'old' }])).toBe(false);
  });
  it('puts a show called off in one line, by its day or by its towns', () => {
    expect(paper(bigNews(week({ cancelled: ['Mon · Millbrook'] }), nameOf))).toEqual([{ stamp: 'Called off', text: 'Monday’s show in Millbrook was called off, for want of wrestlers.' }]);
    expect(bigNews(week({ cancelled: ['Mon · Millbrook', 'Tue · Fairview', 'Sat · Port Quinlan'] }), nameOf)[0]!.text).toBe('The shows in Millbrook, Fairview and Port Quinlan were called off, for want of wrestlers.');
  });
  it('says the station won’t renew, with its reason and its letter, and nothing when it does or only looks in', () => {
    const tv = (kind: 'renewal' | 'review', ok: boolean) => ({ station: 'Channel 6', review: { kind, score: 19.2, bar: 20.5, ok, episodes: 6, early: 19, late: 19.4 } });
    expect(paper(bigNews(week({ tv: tv('renewal', false) }), nameOf))).toEqual([{ stamp: 'Off the air', text: 'Channel 6 isn’t renewing. The audience averaged 19.20 against the 20.50 it asked for, and this week’s broadcast was the last.', letter: true }]);
    expect(bigNews(week({ tv: tv('renewal', true) }), nameOf)).toEqual([]);
    expect(bigNews(week({ tv: tv('review', false) }), nameOf)).toEqual([]);
  });
  it('has a head and a few words for Home', () => {
    const lines = bigNews(week({ rosterEvents: [{ kind: 'retirement', id: 'a', age: 42 }, { kind: 'departure', id: 'b', why: 'jumped', to: 'the Lakeshore office' }, { kind: 'departure', id: 'c', why: 'not_renewed' }, { kind: 'departure', id: 'd' }, { kind: 'departure', id: 'e', why: 'tour_ended' }], cancelled: ['Mon · Millbrook'] }), nameOf);
    expect(lines.map((x) => `${x.head} | ${x.brief}`)).toEqual(['Bob Tully · Retired | Retired last week at 42', 'Doc Reilly · Jumped | Now with the Lakeshore office', 'The Weasel · Gone | The contract ended without a new one',
      'Hank Cole · Gone | Left the promotion last week', 'Goliath Grimm · Moved on | The tour is over', 'Monday’s show · Called off | For want of wrestlers']);
    expect(bigNews(week({ cancelled: ['Mon · Millbrook', 'Tue · Fairview'] }), nameOf)[0]).toMatchObject({ head: 'Two shows · Called off', brief: 'For want of wrestlers' });
  });
  it('leads the week’s note in Play ahead, once', () => {
    const rep = { nights: [], feudsEnded: [], cancelled: ['Mon · Millbrook'], rosterEvents: [{ kind: 'retirement' as const, id: 'a', age: 42 }], tv: { station: 'Channel 6', review: { kind: 'renewal' as const, score: 19.2, bar: 20.5, ok: false, episodes: 6, early: 19, late: 19.4 } } };
    expect(recapNotes(rep as never, 20.5, {}, nameOf)).toEqual(['Bob Tully has retired at 42', 'Monday’s show in Millbrook was called off, for want of wrestlers',
      'Channel 6 isn’t renewing. The audience averaged 19.20 against the 20.50 it asked for, and this week’s broadcast was the last']);
  });
});

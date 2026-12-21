/**
 * Period prose for inbox items [overrides O91, O97]: each voice renders exactly the claim it received, with the names
 * as published, and nothing more (Codex review: no invented crowds, rematches, interviews or prior stunts).
 */
import { describe, expect, it } from 'vitest';
import { CHANNELS, type InboxItem } from '@payoff/engine';
import { RENDERED_CLAIMS, paperLead, paperName, paperText, renderItem as renderPaper, type Directory } from '../src';
import { dateFull, dateShort, nightDate } from '../src/civil';
/** The old assertions read a paper as text. */
const renderItem = (it: InboxItem, d: Directory) => paperText(renderPaper(it, d));

const dir: Directory = { townName: (id) => ({ 'T-A': 'Millbrook' } as Record<string, string>)[id] ?? id, officeOf: (id) => (id === 'X1' ? 'the Lakeshore office' : undefined), office: { name: 'Port Quinlan Wrestling', town: 'Port Quinlan', building: 'the Armory' }, taken: new Set() };
const item = (o: Partial<InboxItem>): InboxItem => ({
  id: 'IE1.0@O', seq: 10, channel: 'office_memo', recipient: 'O', sender: 'B', factRef: 'E1.0', eventRef: 'E1', correctsRef: null, claim: 'finish_deviation', subjects: [], incident: 'W23-Wed/C23-L-6',
  occurredWeek: 23, occurredDay: 'Wed', publishedWeek: 23, publishedDay: 'Wed', deliveredWeek: 23, deliveredDay: 'Wed', deliveredPhase: 'night',
  names: { A: 'Al Dolan', S: 'Sid Sabre', B: 'Bob Booker', X1: 'Walt Draper' }, content: {}, ...o,
});
/** Words that would assert something no item carries. */
const INVENTED = /packed|rematch|matched again|every job|stunt|two of them|won't work with|interview|fans who/i;

describe('each voice renders only its claim', () => {
  it('the sports page: the result as the crowd saw it, in character', () => {
    const r = renderItem(item({ channel: 'sports_page', claim: 'match_result', sender: 'press:T-A', subjects: ['A', 'S'], deliveredDay: 'Thu', content: { matchId: 'C23-L-6', position: 'main', winnerId: null, finish: 'no_contest', minutes: 18 } }), dir);
    expect(r.masthead).toBe(`${paperName('Millbrook')} · ${dateFull(nightDate(23, 'Thu'))}`);
    expect(r.body).toBe('The main event at the Millbrook arena Wednesday night between Al Dolan and Sid Sabre ended without a decision after 18 minutes, when the referee stopped the contest.');
    expect(r.body).not.toMatch(INVENTED);
  });

  it('the booker\'s memo: the booked finish and who broke it', () => {
    const r = renderItem(item({ content: { matchId: 'M', booked: { winner: 'A', finish: 'clean' }, actual: { winner: null, finish: 'no_contest' }, offenders: ['S'] } }), dir);
    expect(r.masthead).toMatch(/^Memo · from Bob Booker · /);
    expect(r.body).toMatch(/^It was booked for Al Dolan to go over, clean\. Sid Sabre wouldn't do business/);
    expect(r.body).not.toMatch(INVENTED);
  });

  it('the phone slip: the caller\'s binary claim, attributed to him, nothing about what he asked of the man', () => {
    for (const account of ['reliable', 'unreliable'] as const) {
      const r = renderItem(item({ channel: 'phone_call', claim: 'outside_account', sender: 'X1', deliveredDay: null, deliveredPhase: 'end_of_week', content: { about: 'S', account, contactId: 'X1', incident: 'W23-Wed/M' } }), dir);
      expect(r.masthead).toBe(`While you were out · ${dateFull(nightDate(23, 'Sat'))}`);
      expect(r.headline).toBe('Walt Draper, the Lakeshore office, called');
      expect(r.body).toContain(account === 'reliable' ? 'Says Sid Sabre is a reliable hand.' : 'Says Sid Sabre is trouble');
      expect(r.body).not.toMatch(INVENTED);
      expect(r.body).not.toMatch(/honest|stake|friend|grudge/i);
    }
  });

  it('the booker\'s finding: his verdict, not invented interviews', () => {
    for (const account of ['reliable', 'unreliable'] as const) {
      const r = renderItem(item({ claim: 'booker_finding', deliveredDay: null, deliveredPhase: 'start_of_week', content: { about: 'S', account, incident: 'W23-Wed/M' } }), dir);
      expect(r.body).toMatch(account === 'reliable' ? /My read: he's reliable\. Whatever happened Wednesday night/ : /My read: he's trouble\.$/);
      expect(r.body).not.toMatch(INVENTED);
    }
  });

  it('the dressing room, the deferral and a closed case', () => {
    expect(renderItem(item({ claim: 'locker_room_reaction', content: { wrestlerId: 'S' } }), dir).body).toBe('A lot of the boys think Sid Sabre got a raw deal.');
    expect(renderItem(item({ claim: 'recovery_deferred', content: { offenders: ['S'] } }), dir).body).toMatch(/^I'll ask around about Sid Sabre/);
    expect(renderItem(item({ claim: 'case_closed', content: { reason: 'fold' } }), dir).body).toMatch(/doors closing/);
    // Parking lot 70: a man who went without the office choosing it returns his charge to the opening allowance.
    const back = renderItem(item({ claim: 'allowance_refund', content: { wrestlerId: 'S', charge: 250_000, left: 600_000, until: 8, why: 'retired' } }), dir);
    expect(back.headline).toBe('Re: Sid Sabre\'s signing');
    expect(back.body).toBe(`Sid Sabre has retired, so the $2,500 we put against the signing money for him comes back to us: $6,000 left to sign with, through the week of ${dateShort(nightDate(8, 'Mon'))}.`);
    expect(renderItem(item({ claim: 'allowance_refund', content: { wrestlerId: 'S', charge: 100_000, left: 100_000, until: 8, why: 'jumped' } }), dir).body).toMatch(/^Sid Sabre has jumped to another office, so the \$1,000/);
  });

  it('uses the names as published, even if a name changed since', () => {
    const r = renderItem(item({ claim: 'locker_room_reaction', names: { S: 'The Masked Sabre', B: 'Bob Booker' }, content: { wrestlerId: 'S' } }), dir);
    expect(r.body).toContain('The Masked Sabre');
  });

  it('every claim a channel carries has a renderer; anything else is an error, not a data dump', () => {
    expect([...RENDERED_CLAIMS].sort()).toEqual([...new Set(Object.values(CHANNELS).flatMap((ch) => ch.claims))].sort());
    expect(() => renderItem(item({ claim: 'night_books', content: { gate: 1 } }), dir)).toThrow(/no renderer/);
  });
});

describe('the paper leads with what happened (D182)', () => {
  const bout = { key: '30/Sat/C30-B-6', winner: 'Al Dolan', loser: 'Sid Sabre', finish: 'clean', blowoff: false, upset: false };
  it('a routine result stays short', () => {
    expect(paperLead(bout, [])).toEqual({ kind: 'routine', headline: 'Al Dolan beats Sid Sabre' });
  });
  it('a third escape running leads with the pattern; a second does not', () => {
    const esc = { ...bout, finish: 'dq' };
    expect(paperLead(esc, [{ winner: 'Al Dolan', finish: 'dirty' }, { winner: 'Al Dolan', finish: 'dq' }]).kind).toBe('escape');
    expect(paperLead(esc, [{ winner: 'Sid Sabre', finish: 'clean' }, { winner: 'Al Dolan', finish: 'dq' }]).kind).toBe('routine');
  });
  it('a first win over a bigger name is an upset; a second is not', () => {
    expect(paperLead({ ...bout, upset: true }, [{ winner: 'Sid Sabre', finish: 'clean' }]).kind).toBe('upset');
    expect(paperLead({ ...bout, upset: true }, [{ winner: 'Al Dolan', finish: 'clean' }]).kind).toBe('routine');
  });
  it('a blowoff leads with what got settled, and catching an escape artist says so', () => {
    expect(paperLead({ ...bout, blowoff: true }, []).kind).toBe('settled');
    expect(paperLead({ ...bout, blowoff: true }, [{ winner: 'Sid Sabre', finish: 'dirty' }, { winner: 'Sid Sabre', finish: 'dq' }]).kind).toBe('caught');
  });
  it('picks its wording by the event key: the same key the same words, and the keys spread over the variants', () => {
    const esc = { ...bout, finish: 'dirty' }, past = [{ winner: 'Al Dolan', finish: 'dirty' }, { winner: 'Al Dolan', finish: 'dq' }];
    expect(paperLead(esc, past)).toEqual(paperLead(esc, past));
    const words = new Set(Array.from({ length: 30 }, (_, k) => paperLead({ ...esc, key: `${k}/Sat/C${k}-B-6` }, past).headline));
    expect(words.size).toBe(3);
    expect([...words]).toContain('Al Dolan escapes Sid Sabre a third time');
  });
});

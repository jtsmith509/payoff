/**
 * The desk's letters (audit pass 2): the answers someone puts to the promoter arrive as paper carrying their reply, the
 * waiting ones first, each answered one stamped with its reply.
 */
import { describe, expect, it } from 'vitest';
import type { Paper } from '@payoff/media';
import { FIRST_CHAMPION_WINDOW } from '@payoff/engine';
import { beltLetter, deskLetters, emptyDeskLine, inboxGroups, letterSeen, replyStamp, type DeskInput } from '../src/desk-letters';

const base: DeskInput = {
  date: 'March 3, 1952', stampDate: 'Mar. 3', booker: 'Stan Colter', promoter: 'The promoter', office: 'Port Quinlan Wrestling',
  renewals: [], refusals: [], underpaid: [], prices: null,
};
const x = (o: Partial<DeskInput>): DeskInput => ({ ...base, ...o });
const money = (c: number) => `$${c / 100}`;
/** Every word a paper puts on the page. */
const words = (p: Paper): string => JSON.stringify(p);

describe('deskLetters', () => {
  it('renewal owed: a memo from Stan, waiting and owed', () => {
    const [l] = deskLetters(x({ renewals: [{ key: 'renewal:k1', name: 'Sid Tully', answer: null, pending: true }] }));
    expect(l).toMatchObject({ key: 'renewal:k1', kind: 'renewal', waiting: true, owed: true, stamp: null });
    // the memo doesn't promise terms it can't keep: renewing is at the wrestler's ask, on the slip below
    expect(JSON.stringify(l!.paper)).not.toMatch(/as it stands/);
    expect(words(l!.paper)).not.toMatch(/The ask and my advice|slip below/);
    expect(l!.paper).toMatchObject({ kind: 'memo', from: 'Stan Colter', re: 'Sid Tully · Contract up this week', date: 'March 3, 1952' });
  });

  it('the memo says what the deal pays, what the ask is and when it ends, and keeps its words once answered (I502)', () => {
    const r = { key: 'renewal:k1', name: 'Sid Tully', now: { pay: '$425', points: '1.20' }, ask: { pay: '$460', points: '1.35' } };
    const [open] = deskLetters(x({ renewals: [{ ...r, answer: null, pending: true }] })), [done] = deskLetters(x({ renewals: [{ ...r, answer: { kind: 'accept' }, pending: false }] }));
    expect((open!.paper as unknown as { paragraphs: string[] }).paragraphs).toEqual([
      "Sid Tully's deal runs out this week. It pays $425 a week and 1.20 points. The ask is $460 and 1.35 points, for another year.",
      'Without a new deal, this is the last week that name is on the bill.',
    ]);
    expect(done!.paper).toEqual(open!.paper);
    const [champ] = deskLetters(x({ renewals: [{ ...r, title: 'Heavyweight Championship', answer: null, pending: true }] }));
    expect(words(champ!.paper)).toMatch(/on the bill, and the Heavyweight Championship is vacant\./);
    // Terms that can't be read back leave the memo the facts it has, never an empty page.
    const [bare] = deskLetters(x({ renewals: [{ key: 'renewal:k1', name: 'Sid Tully', answer: null, pending: true }] }));
    expect((bare!.paper as unknown as { paragraphs: string[] }).paragraphs[0]).toBe("Sid Tully's deal runs out this week.");
  });

  it('two renewals: the answered one stamped, the next waiting', () => {
    const ls = deskLetters(x({ renewals: [
      { key: 'renewal:k1', name: 'Sid Tully', answer: { kind: 'accept' }, pending: false },
      { key: 'renewal:k2', name: 'Bob Kane', answer: null, pending: true },
    ] }));
    expect(ls.find((l) => l.key === 'renewal:k1')).toMatchObject({ waiting: false, stamp: 'RENEWED · Mar. 3' });
    expect(ls.find((l) => l.key === 'renewal:k2')).toMatchObject({ waiting: true, stamp: null });
  });

  it('refusal owed: a While-you-were-out slip from the wrestler', () => {
    const [l] = deskLetters(x({ refusals: [{ key: 'refusal:r1', name: 'Rocky Oakes', answer: null, pending: true }] }));
    expect(l).toMatchObject({ key: 'refusal:r1', kind: 'refusal', waiting: true, owed: true });
    expect(l!.paper).toMatchObject({ kind: 'slip', caller: 'Rocky Oakes', boxes: ['telephoned'], message: "Won't do the job. Wants to talk." });
  });

  it('refusal answered: stamped, no longer waiting', () => {
    const [l] = deskLetters(x({ refusals: [{ key: 'refusal:r1', name: 'Rocky Oakes', answer: 'pay', pending: false }] }));
    expect(l).toMatchObject({ waiting: false, stamp: 'PAID' });
  });

  it('gives the Weasel a dated personal letter with one signature and no invented demand in dollars', () => {
    const [l] = deskLetters(x({ underpaid: [{ key: 'underpaid:w1', names: [{ id: 'w1', name: 'The Weasel', raisable: true, raised: false }] }] }));
    expect(l!.paper).toMatchObject({ kind: 'letter', date: base.date, salutation: 'Boss,', paragraphs: ['You know what I draw. I want a raise.'],
      signature: 'The Weasel', signer: '', close: '', inside: [], letterhead: { name: '' } });
    expect(words(l!.paper)).not.toMatch(/\$/);
  });

  it('underpaid optional: waiting until every raisable name is raised', () => {
    const one = (raised: boolean) => deskLetters(x({ underpaid: [{ key: 'underpaid:w1', names: [{ id: 'w1', name: 'Al Vance', raisable: true, raised }] }] }))[0]!;
    expect(one(false)).toMatchObject({ kind: 'underpaid', waiting: true, owed: false, stamp: null });
    expect(one(true)).toMatchObject({ waiting: false, stamp: 'RAISED' });
  });

  it('no raisable name: straight to Earlier, unstamped', () => {
    const [l] = deskLetters(x({ underpaid: [{ key: 'underpaid:w1', names: [{ id: 'w1', name: 'Al Vance', raisable: false, raised: false }] }] }));
    expect(l).toMatchObject({ waiting: false, stamp: null });
  });

  it('grouped underpaid: one letter from the dressing room', () => {
    const names = ['A', 'B', 'C'].map((n) => ({ id: n, name: n, raisable: true, raised: false }));
    const [l] = deskLetters(x({ underpaid: [{ key: 'underpaid', names }] }));
    expect(l!.paper).toMatchObject({ kind: 'letter', from: 'The dressing room', subject: 'About our pay', paragraphs: ['A, B and C are working below the going rate.'] });
    const [s] = deskLetters(x({ underpaid: [{ key: 'underpaid:A', names: names.slice(0, 1) }] }));
    expect(s!.paper).toMatchObject({ kind: 'letter', from: 'A', subject: 'About my pay', paragraphs: ['I want a raise.'] });
  });

  it('stamps only the number raised when another member must wait for a renewal', () => {
    const names = [{ id: 'a', name: 'Ann', raisable: true, raised: true }, { id: 'b', name: 'Bea', raisable: false, raised: false }];
    const [l] = deskLetters(x({ underpaid: [{ key: 'underpaid', names }] }));
    expect(l).toMatchObject({ waiting: false, stamp: '1 RAISED' });
    names[1]!.raisable = true;
    const [waiting] = deskLetters(x({ underpaid: [{ key: 'underpaid', names }] }));
    expect(waiting).toMatchObject({ waiting: true, stamp: null });
  });

  it('prices: Stan says what he changed; kept and changed stamp it', () => {
    const p = (o: { kept?: boolean; changed?: boolean }) => deskLetters(x({ prices: { key: 'prices', was: '$1.50', now: '$1.75', kept: !!o.kept, changed: !!o.changed } }))[0]!;
    expect(p({})).toMatchObject({ kind: 'prices', waiting: true, owed: false, stamp: null });
    expect(words(p({}).paper)).toContain("I've put tickets at $1.75; last week was $1.50.");
    expect(p({ kept: true })).toMatchObject({ waiting: false, stamp: 'KEPT' });
    expect(p({ changed: true })).toMatchObject({ waiting: false, stamp: 'PRICE CHANGED' });
  });

  it('no wrestler pronouns anywhere', () => {
    const ls = deskLetters(x({
      renewals: [{ key: 'renewal:k1', name: 'Sid Tully', answer: null, pending: true }],
      refusals: [{ key: 'refusal:r1', name: 'Rocky Oakes', answer: null, pending: true }],
      underpaid: [{ key: 'underpaid:w1', names: [{ id: 'w1', name: 'Al Vance', raisable: true, raised: false }] }, { key: 'underpaid', names: [{ id: 'b', name: 'B', raisable: true, raised: false }, { id: 'c', name: 'C', raisable: false, raised: false }] }],
    }));
    for (const l of ls) expect(words(l.paper)).not.toMatch(/\b(his|her|He|She|him)\b/);
  });
});

describe('replyStamp', () => {
  it('words each reply', () => {
    expect(replyStamp('renewal', { kind: 'accept' })).toBe('RENEWED');
    expect(replyStamp('renewal', { kind: 'let_go' })).toBe('LET GO');
    expect(replyStamp('renewal', { kind: 'counter', guarantee: 9000 as never, points: 2.5 }, money)).toBe('OFFERED $90 · 2.5 points');
    expect(replyStamp('refusal', 'pay')).toBe('PAID');
    expect(replyStamp('refusal', 'change_finish')).toBe('FINISH CHANGED');
    expect(replyStamp('refusal', 'threaten')).toBe('LEANED ON');
    expect(replyStamp('refusal', 'call_bluff')).toBe('BLUFF CALLED');
    expect(replyStamp('underpaid', 'raised')).toBe('RAISED');
    expect(replyStamp('prices', 'kept')).toBe('KEPT');
    expect(replyStamp('prices', 'changed')).toBe('PRICE CHANGED');
  });
});

describe('inboxGroups', () => {
  it('waiting letters first in order; the rest after', () => {
    const ls = deskLetters(x({
      renewals: [{ key: 'renewal:k1', name: 'A', answer: { kind: 'accept' }, pending: false }, { key: 'renewal:k2', name: 'B', answer: null, pending: true }],
      refusals: [{ key: 'refusal:r1', name: 'C', answer: null, pending: true }],
    }));
    const g = inboxGroups([{ key: 'm1' }, { key: 'm2' }], ls);
    expect(g.waiting.map((l) => l.key)).toEqual(['renewal:k2', 'refusal:r1']);
    expect(g.earlier.map((l) => l.key)).toEqual(['renewal:k1', 'm1', 'm2']);
  });
});

describe('the belt letter as an invitation (Ringside A04)', () => {
  const o = { window: FIRST_CHAMPION_WINDOW, earned: false, filed: false, town: 'Port Quinlan' };
  const renewal = () => deskLetters(x({ renewals: [{ key: 'renewal:k2', name: 'B', answer: null, pending: true }] }))[0]!;
  it('the belt letter is an invitation, never under Needs your answer', () => {
    const belt = beltLetter({ ...o, week: 10 })!;
    expect(belt.invite).toBe(true);
    expect(belt.waiting).toBe(true);
    const r = renewal();
    const g = inboxGroups([], [r, belt]);
    expect(g.waiting).toEqual([r]);
    expect(g.invites).toEqual([belt]);
    expect(g.earlier).toEqual([]);
  });
  it('a filed belt letter stays under Invitations', () => {
    const belt = beltLetter({ ...o, week: 10, filed: true })!;
    const g = inboxGroups([{ key: 'm1' }], [belt]);
    expect(g.invites).toEqual([belt]);
    expect(g.earlier.map((l) => l.key)).toEqual(['m1']);
  });
  it('letterSeen never unfiles', () => {
    expect(letterSeen(undefined)).toBe('seen');
    expect(letterSeen('new')).toBe('seen');
    expect(letterSeen('seen')).toBe('seen');
    expect(letterSeen('filed')).toBe('filed');
  });
});

describe('emptyDeskLine', () => {
  it('caught up, or no mail yet', () => {
    expect(emptyDeskLine('Saturday, January 5')).toBe("No new mail. You're caught up through Saturday, January 5.");
    expect(emptyDeskLine(null)).toBe('No mail yet.');
  });
});

describe('beltLetter (Promotion Mode, Task 7)', () => {
  const o = { window: FIRST_CHAMPION_WINDOW, earned: false, filed: false, town: 'Port Quinlan' };
  it('week 2: the fixed words and both actions', () => {
    const l = beltLetter({ ...o, week: 2 })!;
    expect(l).toMatchObject({ key: 'belt', kind: 'belt', waiting: true, owed: false, stamp: null });
    expect(l.heading).toBe('A belt for Port Quinlan?');
    expect(l.body).toBe('Stan has sketched a championship. Win The First Champion to bring titles into your next promotion. This promotion stays exactly as it is.');
    expect(l.actions).toEqual([{ id: 'play', label: 'Play The First Champion · 12 weeks' }, { id: 'carry', label: 'Carry on' }]);
    expect(l.paper).toMatchObject({ kind: 'memo', re: 'A belt for Port Quinlan?', paragraphs: [l.body] });
  });
  it('the town is the promotion\'s, not a literal', () => {
    expect(beltLetter({ ...o, week: 2, town: 'Port Alder' })!.heading).toBe('A belt for Port Alder?');
  });
  it('week 1 has no letter; any later week has it', () => {
    expect(beltLetter({ ...o, week: 1 })).toBeNull();
    expect(beltLetter({ ...o, week: 40 })).not.toBeNull();
  });
  it('filed: no longer waiting, same buttons', () => {
    const l = beltLetter({ ...o, week: 5, filed: true })!;
    expect(l.waiting).toBe(false);
    expect(l.stamp).toBe('FILED');
    expect(l.actions!.map((a) => a.id)).toEqual(['play', 'carry']);
  });
  it('earned: the body and the two actions change', () => {
    const l = beltLetter({ ...o, week: 5, earned: true })!;
    expect(l.body).toBe('Earned for your next promotion');
    expect(l.actions).toEqual([{ id: 'again', label: 'Play it again' }, { id: 'new-promotion', label: 'Start a new promotion' }]);
    expect(l.waiting).toBe(false);
  });
  it('no wrestler pronouns in any of its words', () => {
    for (const earned of [false, true]) for (const filed of [false, true]) {
      const l = beltLetter({ ...o, week: 3, earned, filed })!;
      expect(JSON.stringify([l.paper, l.heading, l.body, l.actions, l.stamp])).not.toMatch(/\b(his|her|him|himself)\b/i);
    }
  });
});

it('uses the actual sender on the memo, telephone message and belt invitation', () => {
  const [renewal] = deskLetters(x({ booker: 'Vic Wilder', renewals: [{ key: 'renewal:k1', name: 'Sid Tully', answer: null, pending: true }] }));
  expect(renewal!.paper).toMatchObject({ initial: 'V.' });
  const [phone] = deskLetters(x({ booker: 'Vic Wilder', refusals: [{ key: 'refusal:k1', name: 'Sid Tully', answer: null, pending: true }] }));
  expect(phone!.paper).toMatchObject({ takenBy: 'V.' });
  const l = beltLetter({ booker: 'Otto Drummond', week: FIRST_CHAMPION_WINDOW.introduction, window: FIRST_CHAMPION_WINDOW,
    earned: false, filed: false, town: 'Millbrook' })!;
  expect(l.body).toContain('Otto has sketched');
  expect(l.paper).toMatchObject({ initial: 'O.' });
});

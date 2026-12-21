/**
 * The booker's booking warnings (D126 judgment pass): each rule fires on the booking it describes, by the game's own
 * rules, and a sound card raises none.
 */
import { describe, expect, it } from 'vitest';
import { constantsHash, loadPinnedConstants } from '@payoff/constants';
import { ENGINE_VERSION, RULESET_VERSION, STANDARD_SCENARIO, autoWeek, bookingWarnings, lengthRange, startRoadToDecember, stepWeek, type BookerView, type CheckedBout, type WeekAnswers } from '../src';

const C = loadPinnedConstants();

function viewAt(seed: number, week: number): BookerView {
  let w = startRoadToDecember({ seed, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(C) }, C).world;
  while (w.week < week - 1) w = autoWeek(w, C).world;
  let a: WeekAnswers = {};
  for (let g = 0; g < 10; g++) {
    const s = stepWeek(w, C, a);
    if (s.kind !== 'decision') break;
    if (s.decision.kind === 'cards') return s.decision.view;
    if (s.decision.kind === 'owner') a = { ...a, owner: s.decision.proposal };
    else if (s.decision.kind === 'recovery') a = { ...a, recoveries: { ...a.recoveries, [s.decision.key]: s.decision.proposal } };
  }
  throw new Error('no cards decision');
}

describe('the booker\'s booking warnings', () => {
  const view = viewAt(7, 51);
  const faces = view.roster.filter((r) => r.alignment === 'face'), heels = view.roster.filter((r) => r.alignment === 'heel');
  const fh = (k: number): readonly [string, string] => [faces[k]!.id, heels[k]!.id];

  it('stays quiet on a sound card', () => {
    const bouts: CheckedBout[] = [0, 1, 2].map((k) => ({ wrestlers: fh(k), plannedWinner: faces[k]!.doBusiness >= heels[k]!.doBusiness ? heels[k]!.id : faces[k]!.id, finish: 'dq', minutes: 20 - 3 * k }));
    expect(bookingWarnings(view, 'loop', bouts, C).filter((w) => w.kind !== 'refusal-risk')).toEqual([]);
  });

  it('flags two of a side, a soft blowoff and a short main event', () => {
    const bouts: CheckedBout[] = [
      // On the pair's range (the default) the main event is short below what the pair's work suits.
      { wrestlers: [faces[0]!.id, faces[1]!.id], plannedWinner: faces[0]!.id, finish: 'dq', minutes: Math.min(12, Math.round(lengthRange(faces[0]!.est, faces[1]!.est, 'main').low) - 1), blowoff: true },
      { wrestlers: fh(2), plannedWinner: heels[2]!.id, finish: 'dq', minutes: 18 },
    ];
    const ws = bookingWarnings(view, 'tentpole', bouts, C);
    const kinds = ws.map((w) => w.kind).sort();
    expect(kinds).toEqual(['main-short', 'same-side', 'soft-blowoff']);
    expect(ws.find((w) => w.kind === 'soft-blowoff')!.text).toMatch(/30% of what a clean one would/);
    expect(ws.find((w) => w.kind === 'main-short')!.text).toMatch(/\(\d+ min\) is short for .+ and .+: their work suits \d+–\d+ minutes/);
    // On the slot's ladder (LENGTH_RULE 0) the warning is about the main event running shorter than another bout.
    const ladder = bookingWarnings(view, 'tentpole', bouts, { ...C, LENGTH_RULE: 0 });
    expect(ladder.find((w) => w.kind === 'main-short')!.text).toMatch(/\(\d+ min\) runs shorter than the opener \(18 min\)/);
    // A main event shorter than the semi-main but within the pair's range draws no warning on the range.
    const within = bookingWarnings(view, 'tentpole', [{ ...bouts[0]!, minutes: Math.round(lengthRange(faces[0]!.est, faces[1]!.est, 'main').ideal) }, { ...bouts[1]!, minutes: 30 }], C);
    expect(within.some((w) => w.kind === 'main-short')).toBe(false);
  });

  it('warns, by his record\'s band and never its number, when a wrestler with trouble doing business is booked to lose a big match', () => {
    const risky = view.roster.find((r) => r.doBusiness < C.RELIABILITY_BAND_LOW);
    if (!risky) return;
    const other = view.roster.find((r) => r.id !== risky.id && r.alignment !== risky.alignment)!;
    const bout: CheckedBout = { wrestlers: [risky.id, other.id], plannedWinner: other.id, finish: 'clean', minutes: 20 };
    const warn = bookingWarnings(view, 'big', [bout], C).find((w) => w.kind === 'refusal-risk')!;
    expect(warn.text).toMatch(/record says trouble/);
    expect(warn.text).not.toMatch(/\d/);
    expect(bookingWarnings(view, 'big', [{ ...bout, finish: 'dq' }], C).find((w) => w.kind === 'refusal-risk')!.text).toMatch(/even on a DQ/);
    expect(bookingWarnings(view, 'big', [{ ...bout, plannedWinner: risky.id }], C).map((w) => w.kind)).not.toContain('refusal-risk');
  });
  describe('copy for the card and Why', () => {
    const est = { ...faces[0]!.est, storytelling: 60, physicality: 60, persona: 60 };
    const a = { ...faces[0]!, name: 'Vale', est, doBusiness: 100 };
    const b = { ...heels[0]!, name: 'Red', est, doBusiness: 0, division: 'women' as const };
    const roster = [a, b];
    const bout = { wrestlers: [a.id, b.id], plannedWinner: a.id } as const;

    it('keeps the factor out of the short line and changes sides for two heels', () => {
      const [w] = bookingWarnings(view, 'loop', [{ wrestlers: [heels[0]!.id, heels[1]!.id] }], C);
      expect(w).toEqual({
        kind: 'same-side', index: 0,
        text: 'Two heels in the main event: with nobody to cheer, the crowd holds back (×0.85). Put a face against a heel to give them a side.',
        short: 'Two heels · The crowd holds back', why: 'Same side · ×0.85',
        stan: 'Nobody to cheer. I’d put a face across the ring.',
      });
    });

    it('counts only proposed running feuds of the same side, even after reordering', () => {
      const roster = 'abcdefgh'.split('').map(id => ({ ...a, id }));
      const pairs = new Map(['a|b', 'c|d', 'e|f'].map(key => [key, {
        a: key[0]!, b: key[2]!, estBase: 1, exponent: 1, estHeat: 1, program: { startWeek: 49, weeks: 2 },
      }]));
      const bouts = [['b', 'a'], ['c', 'd'], ['e', 'f'], ['g', 'h']].map(([x, y]) => ({ wrestlers: [x!, y!] as const }));
      const proposed = [bouts[3]!, { wrestlers: ['a', 'b'] as const }];
      const warnings = bookingWarnings({ ...view, roster, pairs }, 'loop', bouts, C, { proposed });
      expect(warnings[0]).toMatchObject({
        short: 'Two faces · The crowd holds back', why: 'Same side · ×0.85',
        stan: 'Nobody to boo. I’d usually put a heel across the ring. I’m keeping this feud on the bill.',
      });
      const ordinary = 'Nobody to boo. I’d put a heel across the ring.';
      expect(warnings.slice(1).map(w => w.stan)).toEqual([ordinary, ordinary, ordinary]);
      const several = bookingWarnings({ ...view, roster, pairs }, 'loop', bouts, C, { proposed: [...proposed, bouts[1]!] });
      const grouped = 'Nobody to boo. I’d usually put a heel across the ring. I’m keeping those feuds on the bill.';
      expect(several.map(w => w.stan)).toEqual([grouped, grouped, ordinary, ordinary]);
      expect(several.map(w => w.text)).toEqual(warnings.map(w => w.text));
    });

    it('uses the pair’s rounded range or the longest other slot under the alternate rule', () => {
      const bouts = [{ ...bout, minutes: 12 }, { minutes: 27 }, { minutes: 20 }];
      const main = (rule: number) => bookingWarnings({ ...view, roster }, 'big', bouts, { ...C, LENGTH_RULE: rule }).find(w => w.kind === 'main-short');
      expect(main(1)).toMatchObject({
        index: 0, short: 'Short main event · Rating suffers', why: 'Booked · 12 min',
        stan: 'I’d give Vale and Red 14–22 minutes. They need time to get the match over.',
      });
      expect(main(0)).toMatchObject({
        index: 0, short: 'Semi runs longer than the main event', why: 'Main event · 12 min. Semi · 27 min',
        stan: 'I’d give the main event about 20 minutes.',
        text: "The main event (12 min) runs shorter than the semi-main (27 min); a main event plays best near 20 (the slot's ladder, LENGTH_RULE 0).",
      });
    });

    it('distinguishes a possible DQ from a booked DQ and respects the loser’s pronouns', () => {
      const risk = (finish: 'clean' | 'dq', division: 'women' | 'men') =>
        bookingWarnings({ ...view, roster: [a, { ...b, division }] }, 'loop', [{ ...bout, finish }], C)[0]!;
      expect(risk('clean', 'women')).toMatchObject({
        short: 'Red may refuse the loss', stan: 'The record says trouble. A DQ asks less of Red. Or put her over.',
      });
      expect(risk('clean', 'men').stan).toContain('Or put him over.');
      expect(risk('dq', 'women')).toMatchObject({
        short: 'Red may refuse even a DQ', stan: 'The record says trouble. A DQ asks less, but I’d put Red over to avoid the argument.',
      });
      expect(risk('dq', 'women').why).toBeUndefined();
    });

    it('does not word a stored winner as a loss or a dirty payoff on a draw', () => {
      const headliner = { who: [b.id], week: view.calendar.week + 1 };
      for (const draft of [{}, { blowoff: true, stip: 'llt' as const }]) {
        const ws = bookingWarnings({ ...view, roster }, 'big', [{ ...bout, finish: 'draw', ...draft }], C, { headliner });
        // A draw has no loser (fix/draw-no-loser): the stored winner raises no loss warning at all.
        expect(ws.map(w => w.kind)).not.toContain('refusal-risk');
        expect(ws.map(w => w.kind)).not.toContain('llt-headliner');
        expect(ws.map(w => w.kind)).not.toContain('soft-blowoff');
        for (const w of ws) expect([w.short, w.why, w.stan]).toEqual([undefined, undefined, undefined]);
      }
    });

    it.each(['nodq', 'cage', 'llt'] as const)('never suggests a DQ under %s', stip => {
      const [w] = bookingWarnings({ ...view, roster }, 'big', [{ ...bout, stip }], C);
      expect(w).toMatchObject({
        short: 'Red may refuse the loss', stan: 'The record says trouble. I’d put Red over.',
        text: "Red's record says trouble about doing business. Booked to lose on a big show, she may refuse; a DQ lowers the stakes, or have her win.",
      });
    });

    it.each([['dq', 'DQ', 30], ['dirty', 'Dirty finish', 60]] as const)('uses the %s payoff before stipulation adjustments', (finish, label, pct) => {
      const ws = bookingWarnings({ ...view, roster }, 'big', [{ ...bout, finish, blowoff: true, stip: 'falls' }], C);
      expect(ws.find(w => w.kind === 'soft-blowoff')).toMatchObject({
        short: `${label} ends the feud · Smaller payoff`, why: `Payoff · ${pct}% of a clean finish`,
        stan: 'That’s the end of the feud either way. I’d give them a clean fall.',
      });
    });

    it('rounds the remaining lift and uses the live stipulation name', () => {
      const ws = bookingWarnings({ ...view, roster, stipFresh: { falls: 0.376 } }, 'big', [{ ...bout, stip: 'falls' }], C);
      expect(ws.find(w => w.kind === 'stale-stip')).toMatchObject({
        short: 'Two out of three falls again · Smaller lift', why: '38% of the usual lift remains',
        stan: 'They’ve seen it lately. I’d give them a different stipulation.',
      });
    });

    it('names the Classic and night on the last week covered by the absence', () => {
      const headliner = { who: [b.id], week: view.calendar.week + 12, classic: 'the Harbor Classic', night: 'Sat. Dec. 20' };
      const ws = bookingWarnings({ ...view, roster }, 'big', [{ ...bout, stip: 'llt' }], C, { headliner });
      expect(ws.find(w => w.kind === 'llt-headliner')).toMatchObject({
        short: 'Loser leaves town · Red would miss the Harbor Classic · Sat. Dec. 20', why: 'Away for 12 weeks',
        stan: 'We need Red for the main event. Put her over or change the stipulation.',
      });
    });
  });

  describe('under the finishes rules (D207)', () => {
    const rules = { ...view, finishes: { version: 1 as const }, stipFresh: { falls: 1, nodq: 1, cage: 0.4, llt: 1 } };
    const bout = (x: Partial<CheckedBout>): CheckedBout => ({ wrestlers: fh(0), plannedWinner: fh(0)[0], finish: 'clean', minutes: 20, blowoff: true, ...x });
    it('warns on a stale stipulation, and not on a fresh one', () => {
      const w = bookingWarnings(rules, 'big', [bout({ stip: 'cage' })], C).find((x) => x.kind === 'stale-stip')!;
      expect(w.index).toBe(0);
      expect(w.text).toMatch(/steel cage ran recently/i);
      expect(bookingWarnings(rules, 'big', [bout({ stip: 'nodq' })], C).map((x) => x.kind)).not.toContain('stale-stip');
      expect(bookingWarnings({ ...rules, stipFresh: { ...rules.stipFresh, falls: 0.2 } }, 'loop', [bout({ stip: 'falls', blowoff: false })], C).map((x) => x.kind)).not.toContain('stale-stip');
      expect(bookingWarnings({ ...rules, stipFresh: { ...rules.stipFresh, falls: 0.2 } }, 'big', [bout({ stip: 'falls', blowoff: false })], C).map((x) => x.kind)).toContain('stale-stip');
    });
    it('warns when loser leaves town would take the planned December headliner away', () => {
      const [w, l] = fh(0);
      const week = rules.calendar.week;
      const llt = bout({ stip: 'llt', plannedWinner: w });
      const near = { headliner: { who: [l, fh(1)[0]] as const, week: week + 6 } };
      const warn = bookingWarnings(rules, 'big', [llt], C, near).find((x) => x.kind === 'llt-headliner')!;
      expect(warn.text).toMatch(/December/);
      // Back in time for it, or not in the headliner's pair, or winning: no warning.
      expect(bookingWarnings(rules, 'big', [llt], C, { headliner: { who: near.headliner.who, week: week + 20 } }).map((x) => x.kind)).not.toContain('llt-headliner');
      expect(bookingWarnings(rules, 'big', [{ ...llt, plannedWinner: l }], C, near).map((x) => x.kind)).not.toContain('llt-headliner');
      expect(bookingWarnings(rules, 'big', [llt], C).map((x) => x.kind)).not.toContain('llt-headliner');
    });
  });
  // A draw keeps whatever winner was stored before the finish changed (a MatchBooking always has one), but the sim gives
  // it no winner and no loser (D150): nobody refuses it, nobody leaves town, and it ends no feud.
  describe('a time-limit draw has no loser', () => {
    const [face, heel] = fh(0);
    const trouble = { ...view, finishes: { version: 1 as const }, roster: view.roster.map((r) => (r.id === heel ? { ...r, doBusiness: C.RELIABILITY_BAND_LOW - 10 } : r)) };
    const drawn: CheckedBout = { wrestlers: [face, heel], plannedWinner: face, finish: 'draw', minutes: 30 };
    const kinds = (v: BookerView, kind: 'loop' | 'big' | 'tentpole', b: CheckedBout, opts = {}) => bookingWarnings(v, kind, [b], C, opts).map((w) => w.kind);
    it('raises no refusal risk for the stored winner\'s opponent, on a big show or the loop main event', () => {
      // The same bout with a clean finish does warn, so the draw is what stops it.
      expect(kinds(trouble, 'big', { ...drawn, finish: 'clean' })).toContain('refusal-risk');
      expect(kinds(trouble, 'big', drawn)).not.toContain('refusal-risk');
      expect(kinds(trouble, 'tentpole', drawn)).not.toContain('refusal-risk');
      expect(kinds(trouble, 'loop', drawn)).not.toContain('refusal-risk');
    });
    it('raises no loser leaves town warning about the December headliner', () => {
      const llt: CheckedBout = { ...drawn, stip: 'llt' };
      const near = { headliner: { who: [heel, fh(1)[0]] as const, week: trouble.calendar.week + 6 } };
      expect(kinds(trouble, 'big', { ...llt, finish: 'clean' }, near)).toContain('llt-headliner');
      expect(kinds(trouble, 'big', llt, near)).not.toContain('llt-headliner');
    });
    it('raises no soft blowoff warning: a draw ends no feud', () => {
      expect(kinds(trouble, 'big', { ...drawn, finish: 'dirty', blowoff: true })).toContain('soft-blowoff');
      expect(kinds(trouble, 'big', { ...drawn, blowoff: true })).not.toContain('soft-blowoff');
    });
  });
});

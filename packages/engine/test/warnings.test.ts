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
});

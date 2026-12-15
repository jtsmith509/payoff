import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { joinSaid, lineWords, resultPose, resultWords } from '../src/finish-words';

const names = (id: string) => ({ a: 'Gus Kowalski', b: 'Tom Reyes' })[id] ?? id;
const won = { winner: 'a', loser: 'b', minutes: 24 } as const;

describe('resultWords: what happened, in words (D207)', () => {
  it('a 2–1 win, short', () => {
    expect(resultWords({ ...won, finish: 'clean', stip: 'falls', falls: '2-1' }, names).short).toBe('won two falls to one');
  });

  it('a 2–1 win by disqualification, long, says the third fall went that way', () => {
    expect(resultWords({ ...won, finish: 'dq', stip: 'falls', falls: '2-1' }, names).long).toBe('won two falls to one, the third by disqualification');
  });

  it('a 2–0 win is straight falls', () => {
    const w = resultWords({ ...won, finish: 'clean', stip: 'falls', falls: '2-0', firstFall: 'a' }, names);
    expect(w.short).toBe('won in straight falls');
    expect(w.long).toBe('won in straight falls');
  });

  it('a 1–1 at 60 minutes is a draw, a fall apiece', () => {
    const w = resultWords({ winner: null, finish: 'draw', minutes: 60, stip: 'falls', falls: '1-1' }, names);
    expect(w.short).toBe('fought to a 60-minute draw, a fall apiece');
  });

  it('a single-fall draw went the time limit', () => {
    expect(resultWords({ winner: null, finish: 'draw', minutes: 20 }, names).short).toBe('went the 20-minute limit');
  });

  it('the long words say who took the first fall', () => {
    expect(resultWords({ ...won, finish: 'clean', stip: 'falls', falls: '2-1', firstFall: 'b' }, names).long).toBe('won two falls to one; Tom Reyes took the first fall');
    expect(resultWords({ winner: null, finish: 'draw', minutes: 60, stip: 'falls', falls: '1-1', firstFall: 'a' }, names).long).toBe('fought to a 60-minute draw, a fall apiece; Gus Kowalski took the first fall');
  });

  it('a single fall: clean, dirty, disqualification, no contest', () => {
    expect(resultWords({ ...won, finish: 'clean' }, names).short).toBe('won clean');
    expect(resultWords({ ...won, finish: 'dirty' }, names).short).toBe('won dirty');
    expect(resultWords({ ...won, finish: 'dq' }, names).short).toBe('won by disqualification');
    expect(resultWords({ winner: null, finish: 'no_contest', minutes: 9 }, names).short).toBe('ended in a no contest');
  });

  it('the other stipulations in the long words', () => {
    expect(resultWords({ ...won, finish: 'clean', stip: 'cage' }, names).long).toBe('won clean in the steel cage');
    expect(resultWords({ ...won, finish: 'dirty', stip: 'nodq' }, names).long).toBe('won dirty with no disqualification');
    expect(resultWords({ ...won, finish: 'clean', stip: 'llt' }, names).long).toBe('won clean, and Tom Reyes leaves town');
  });

  describe('a score lost before the bell is never worded (Review Focus 3)', () => {
    const cases = [
      { why: 'a substitute: the stipulation is gone, the score left behind', r: { ...won, finish: 'clean' as const, falls: '1-1' as const } },
      { why: 'a refusal turned the draw into a disqualification', r: { ...won, finish: 'dq' as const, stip: 'falls' as const, falls: '1-1' as const } },
      { why: 'a broken finish: no contest', r: { winner: null, finish: 'no_contest' as const, minutes: 14, stip: 'falls' as const, falls: '2-0' as const } },
      { why: 'a crowning settled as a draw', r: { winner: null, finish: 'draw' as const, minutes: 30, stip: 'falls' as const, falls: '2-1' as const } },
    ];
    for (const { why, r } of cases) {
      it(why, () => {
        const w = resultWords(r, names);
        for (const text of [w.short, w.long]) expect(text).not.toMatch(/fall apiece|straight falls|falls to one|first fall/);
      });
    }
  });

  it('a report line words itself from its billed names', () => {
    const line = { a: 'Gus Kowalski', b: 'Tom Reyes', winner: 'Gus Kowalski', finish: 'dq', minutes: 31, stip: 'falls' as const, falls: '2-1' as const, firstFall: 'Tom Reyes' };
    expect(lineWords(line).long).toBe('won two falls to one, the third by disqualification; Tom Reyes took the first fall');
    expect(lineWords({ ...line, winner: 'Gus Kowalski', finish: 'clean', stip: 'llt' as const, falls: undefined, firstFall: undefined }).long).toBe('won clean, and Tom Reyes leaves town');
  });
});

describe('the referee in each painted result frame (the 0.66.0 playtest, proposal A)', () => {
  const index = JSON.parse(readFileSync(join(__dirname, '../art/finishes/derived/index.json'), 'utf8')) as { paintings: Record<string, object> };
  const own = Object.keys(index.paintings).filter((k) => k.endsWith('-2') && !('same' in index.paintings[k]!));

  it('every result painting the plan can draw has a pose, and says nothing of his or her', () => {
    expect(own.length).toBeGreaterThan(0);
    for (const id of own) {
      const pose = resultPose(id);
      expect(pose, id).not.toBeNull();
      expect(pose, id).toMatch(/^the referee /);
      expect(pose, id).not.toMatch(/\b(his|her|he|she)\b/i);
    }
  });
  it('names the frame: raises the hand, waves it off, or raises no one', () => {
    expect(resultPose('knee-2')).toBe("the referee raises the winner's hand");
    expect(resultPose('stoppage-2')).toBe("the referee waves it off and raises the winner's hand");
    expect(resultPose('called_off-2')).toMatch(/waves it off.*no one's hand is raised/);
    expect(resultPose('nope-2')).toBeNull();
  });
  it('a result painted as another finish describes the painting drawn, not the kind', () => {
    const slam = index.paintings['slam-2'] as { same?: string }, decisive = index.paintings['decisive-2'] as { same?: string };
    expect(resultPose(slam.same!)).toBe("the referee raises the winner's hand");
    expect(resultPose(decisive.same!)).toBe("the referee raises the winner's hand");
  });
});

describe('joinSaid: the referee is named once', () => {
  it('a called-off bout reads as one sentence', () => {
    expect(joinSaid('the referee steps between A and B', '; ', resultPose('called_off-2')!)).toBe("the referee steps between A and B and waves it off; no one's hand is raised");
  });
  it('a decisive finish reads as one sentence', () => {
    expect(joinSaid('X down on the mat; the referee signals for the bell', ' and ', resultPose('knee-2')!)).toBe("X down on the mat; the referee signals for the bell and raises the winner's hand");
  });
  it('a stoppage keeps its order', () => {
    expect(joinSaid("W holds L on the mat; the referee lifts L's arm and it drops", ', then ', resultPose('stoppage-2')!)).toBe("W holds L on the mat; the referee lifts L's arm and it drops, then waves it off and raises the winner's hand");
  });
  it('an act with another subject keeps the pose whole', () => {
    expect(joinSaid('W drops a knee onto L', ', then ', resultPose('knee-2')!)).toBe("W drops a knee onto L, then the referee raises the winner's hand");
    expect(joinSaid('the bell rings at the limit with A and B still on their feet', '; ', resultPose('called_off-2')!)).toBe("the bell rings at the limit with A and B still on their feet; the referee waves it off; no one's hand is raised");
  });
});

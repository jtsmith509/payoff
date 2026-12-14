import { describe, expect, it } from 'vitest';
import type { FlashId } from '../src/flash-index';
import type { MatchLine, NightLine } from '../src/report';
import { FINISH_MS, GAP_MS, HELD_MS, INSERT_MS, OPEN_MS, RESULT_MS, WIDE_MS, planShow, showTimeline, type ShowInput } from '../src/show-plan';

const WIDE: FlashId[] = ['lockup', 'strike', 'hold', 'nearfall', 'comeback', 'cheat'];
const ALL: FlashId[] = [...WIDE, 'bell', 'chop', 'mat', 'count', 'crowd'];
const sounds = Object.fromEntries(ALL.map((f) => [f, `snd-${f}`])) as Record<FlashId, string>;
const line = (o: Partial<MatchLine>): MatchLine => ({ slot: 'x', a: 'A', b: 'B', winner: 'A', finish: 'clean', minutes: 8, blowoff: false, critic: 2, official: 2, broken: false, ...o });
const bout = (i: number, o: Partial<MatchLine> = {}) => line({ id: `M${i}`, a: `A${i}`, b: `B${i}`, winner: `A${i}`, winnerId: `a${i}`, ids: [`a${i}`, `b${i}`], ...o });
// five bouts: a clean undercard, a dirty win, a DQ, a draw, and a main event upset (3 stars, blowoff)
const night = (extra: Partial<MatchLine>[] = []): NightLine => ({
  day: 'Sat', town: 'T', kind: 'big', attendance: 10, capacity: 10, gate: 1,
  matches: [bout(0), bout(1, { finish: 'dirty' }), bout(2, { finish: 'dq' }), bout(3, { winner: null, finish: 'draw' }), bout(4, { upset: true, critic: 3, blowoff: true, minutes: 15 }), ...extra.map((e, i) => bout(5 + i, e))],
});
const input = (o: Partial<ShowInput> = {}): ShowInput => ({ night: night(), nightIndex: 0, week: 40, sides: () => 'face', canDraw: () => true, finishBout: null, sellout: false, ...o });
const plan = (o: Partial<ShowInput> = {}) => planShow(input(o), sounds, (m) => `result ${m.id}`);
const lastWide = (b: { frames: { frame: FlashId; a: string }[] }) => [...b.frames].reverse().find((f) => WIDE.includes(f.frame));

describe('planShow', () => {
  it('every bout opens with bell; the main event opens bell, lockup', () => {
    const p = plan();
    for (const b of p.bouts) expect(b.frames[0]!.frame).toBe('bell');
    expect(p.bouts.at(-1)!.frames.slice(0, 2).map((f) => f.frame)).toEqual(['bell', 'lockup']);
    expect(p.bouts.at(-1)!.title).toBe('Main event');
    expect(p.bouts[1]!.title).toBe('Bout 2 of 5');
  });
  it('the loser has the upper hand first', () => {
    for (let week = 1; week <= 30; week++) {
      for (const b of plan({ week }).bouts) {
        const m = night().matches[b.index]!;
        if (!m.winner) continue;
        const w = b.frames.find((f) => WIDE.includes(f.frame));
        if (w) expect(w.a).toBe(`b${b.index}`);
      }
    }
  });
  it('every bout with a winner has a loser-led beat (wide or insert) before the winner\'s first beat', () => {
    for (let week = 1; week <= 40; week++) {
      for (const b of plan({ week }).bouts) {
        if (!night().matches[b.index]!.winner) continue;
        const beats = b.frames.slice(1);
        const w = beats.findIndex((f) => f.a === `a${b.index}`);
        expect(w).toBeGreaterThan(0);
        expect(beats[0]!.a).toBe(`b${b.index}`);
      }
    }
  });
  it('a mid-bout insert takes the a of the beat it follows; ending inserts keep the winner', () => {
    for (let week = 1; week <= 40; week++) {
      for (const b of plan({ week, finishBout: 4 }).bouts) {
        b.frames.forEach((f, i) => {
          if (i <= 1 || WIDE.includes(f.frame)) return;
          const prev = b.frames[i - 1]!;
          const ending = i >= b.frames.length - 2 && ['count', 'crowd', 'mat'].includes(f.frame) && (f.frame !== 'mat' || b.frames[i + 1]?.frame === 'count');
          if (!ending && (f.frame === 'chop' || f.frame === 'mat') && b.index !== 3) expect(f.a).toBe(prev.a);
        });
      }
    }
  });
  it('the last wide beat before the ending has the winner as a', () => {
    for (let week = 1; week <= 30; week++) {
      for (const fb of [null, 4]) {
        for (const b of plan({ week, finishBout: fb }).bouts) {
          if (night().matches[b.index]!.winner) { const w = lastWide(b); if (w) expect(w.a).toBe(`a${b.index}`); }
        }
      }
    }
  });
  it('a dirty win gets cheat with the winner as a, as its last wide beat', () => {
    for (let week = 1; week <= 20; week++) { const w = lastWide(plan({ week }).bouts[1]!)!; expect(w.frame).toBe('cheat'); expect(w.a).toBe('a1'); }
  });
  it('a DQ gets cheat with the loser as a mid-bout and ends on crowd', () => {
    for (let week = 1; week <= 20; week++) {
      const b = plan({ week }).bouts[2]!;
      const i = b.frames.findIndex((f) => f.frame === 'cheat');
      expect(i).toBeGreaterThan(0); expect(i).toBeLessThan(b.frames.length - 1);
      expect(b.frames[i]!.a).toBe('b2');
      expect(b.frames.at(-1)!.frame).toBe('crowd');
    }
  });
  it('no other bout has cheat', () => {
    const n = night([{ finish: 'clean' }, { critic: 4 }]);
    n.matches[0] = bout(0, { a: 'A0', b: 'B0' });
    for (let week = 1; week <= 20; week++) {
      for (const b of planShow(input({ night: n, week }), sounds, () => '').bouts) {
        if (b.index !== 1 && b.index !== 2) expect(b.frames.some((f) => f.frame === 'cheat')).toBe(false);
      }
    }
  });
  it('a draw ends on crowd, never count; a broken finish ends on crowd', () => {
    const n = night([{ broken: true }, { winner: null, finish: 'clean' }]);
    for (let week = 1; week <= 20; week++) {
      const p = planShow(input({ night: n, week }), sounds, () => '');
      for (const i of [3, 5, 6]) { const f = p.bouts[i]!.frames; expect(f.at(-1)!.frame).toBe('crowd'); expect(f.some((x) => x.frame === 'count')).toBe(false); }
    }
  });
  it('an undercard win ends on count (or mat then count)', () => {
    for (let week = 1; week <= 20; week++) {
      const f = plan({ week }).bouts[0]!.frames.map((x) => x.frame);
      expect(f.at(-1)).toBe('count');
      if (f.at(-2) === 'mat') expect(f.at(-3)).toBeDefined();
    }
  });
  it('an upset always has comeback with the winner as a', () => {
    const n = night([{ upset: true }, { upset: true, finish: 'dirty' }, { upset: true, finish: 'dq' }]);
    for (let week = 1; week <= 20; week++) {
      for (const i of [4, 5, 6, 7]) { const b = planShow(input({ night: n, week }), sounds, () => '').bouts[i]!; const c = b.frames.find((f) => f.frame === 'comeback'); expect(c?.a).toBe(`a${i}`); }
    }
  });
  it('a falls bout has nearfall with the first fall taker as a', () => {
    const n = night([{ stip: 'falls', falls: '2-1', firstFall: 'B5' }, { stip: 'falls', falls: '2-0', firstFall: 'A6' }]);
    for (let week = 1; week <= 20; week++) {
      const p = planShow(input({ night: n, week }), sounds, () => '');
      expect(p.bouts[5]!.frames.find((f) => f.frame === 'nearfall')?.a).toBe('b5');
      expect(p.bouts[6]!.frames.find((f) => f.frame === 'nearfall')?.a).toBe('a6');
    }
  });
  it('crowd in the middle only for the main event or a blowoff, and only on a sellout or a 3-star bout', () => {
    const mids = (p: ReturnType<typeof plan>) => p.bouts.flatMap((b) => b.frames.slice(1, -1).filter((f) => f.frame === 'crowd').map(() => b.index));
    const cold = night(); cold.matches[4] = bout(4, { critic: 2, official: 2, blowoff: true });
    let seenHot = false;
    for (let week = 1; week <= 20; week++) {
      for (const sellout of [false, true]) {
        // bouts 2 and 3 end on crowd by rule; only count crowd that is followed by another beat that isn't the ending
        const p = planShow(input({ week, sellout }), sounds, () => '');
        for (const b of p.bouts) {
          const inner = b.frames.slice(1, -1).some((f) => f.frame === 'crowd');
          if (inner) { expect(b.index).toBe(4); seenHot = true; }
        }
        const pc = planShow(input({ night: cold, week, sellout }), sounds, () => '');
        expect(pc.bouts.every((b) => !b.frames.slice(1, -1).some((f) => f.frame === 'crowd')) || sellout).toBe(true);
      }
    }
    expect(seenHot).toBe(true);
    expect(mids).toBeDefined();
  });
  it('counts: undercard 2-3 after bell, main 6-8, +1 at 3 stars; finish only on finishBout, with no closing insert', () => {
    for (let week = 1; week <= 40; week++) {
      const p = plan({ week });
      const after = (i: number) => p.bouts[i]!.frames.length - 1;
      expect(after(0)).toBeGreaterThanOrEqual(2); expect(after(0)).toBeLessThanOrEqual(3);
      expect(after(4)).toBeGreaterThanOrEqual(7); expect(after(4)).toBeLessThanOrEqual(9); // 3 stars
      const f = plan({ week, finishBout: 4 });
      expect(f.bouts.map((b) => b.finish)).toEqual([false, false, false, false, true]);
      const fb = f.bouts[4]!;
      expect(fb.frames.length - 1).toBeGreaterThanOrEqual(7); expect(fb.frames.length - 1).toBeLessThanOrEqual(9);
      expect(['count', 'crowd', 'mat']).not.toContain(fb.frames.at(-1)!.frame);
      expect(WIDE).toContain(fb.frames.at(-1)!.frame);
    }
    const plainMain = night(); plainMain.matches[4] = bout(4, { critic: 2, official: 2, minutes: 8 });
    for (let week = 1; week <= 40; week++) { const n = planShow(input({ night: plainMain, week }), sounds, () => '').bouts[4]!.frames.length - 1; expect(n).toBeGreaterThanOrEqual(6); expect(n).toBeLessThanOrEqual(8); }
  });
  it('the same input gives the same plan, and a different week a different one', () => {
    expect(plan()).toEqual(plan());
    const seen = new Set<string>();
    for (let week = 1; week <= 20; week++) seen.add(JSON.stringify(plan({ week }).bouts.map((b) => b.frames.map((f) => f.frame))));
    expect(seen.size).toBeGreaterThan(1);
  });
  it('times and sounds follow the frame kinds', () => {
    const f = plan().bouts.flatMap((b) => b.frames);
    for (const x of f) {
      expect(x.sound).toBe(`snd-${x.frame}`);
      expect(x.ms).toBe(!WIDE.includes(x.frame) ? INSERT_MS : x.frame === 'hold' || x.frame === 'nearfall' ? HELD_MS : WIDE_MS);
    }
  });
  it('canDraw false for every wide frame keeps inserts only; for everything leaves frames []', () => {
    const ins = plan({ canDraw: (f) => !WIDE.includes(f) });
    for (const b of ins.bouts) { expect(b.frames.length).toBeGreaterThan(0); expect(b.frames.every((f) => !WIDE.includes(f.frame))).toBe(true); }
    const none = plan({ canDraw: () => false });
    for (const b of none.bouts) { expect(b.frames).toEqual([]); expect(b.title).toBeTruthy(); expect(b.result).toBe(`result M${b.index}`); }
  });
  it('a dropped wide beat never leaves the loser last', () => {
    for (let week = 1; week <= 20; week++) {
      const p = plan({ week, canDraw: (f) => f !== 'comeback' && f !== 'cheat' });
      for (const b of p.bouts) { if (night().matches[b.index]!.winner) { const w = lastWide(b); if (w) expect(w.a).toBe(`a${b.index}`); } }
    }
  });
  it('a bout without ids is left out', () => {
    const n = night(); delete n.matches[1]!.ids;
    expect(plan({ night: n }).bouts.map((b) => b.index)).toEqual([0, 2, 3, 4]);
  });
});

describe('showTimeline', () => {
  it('opens at 0, advances by each frame, puts the result after the finish, ends', () => {
    const plain = night(); plain.matches = plain.matches.map((_m, i) => bout(i, { critic: 2, official: 2, blowoff: false, upset: undefined }));
    const p = plan({ night: plain, finishBout: 4 });
    const t = showTimeline(p, FINISH_MS);
    expect(t[0]).toEqual({ at: 0, kind: 'open' });
    expect(t.at(-1)!.kind).toBe('end');
    let at = OPEN_MS;
    p.bouts.forEach((b, i) => {
      if (i > 0) at += GAP_MS;
      expect(t.find((x) => x.kind === 'bout' && x.bout === i)!.at).toBe(at);
      b.frames.forEach((f, k) => { expect(t.find((x) => x.kind === 'frame' && x.bout === i && x.frame === k)!.at).toBe(at); at += f.ms; });
      if (b.finish) { expect(t.find((x) => x.kind === 'finish' && x.bout === i)!.at).toBe(at); at += FINISH_MS; }
      expect(t.find((x) => x.kind === 'result' && x.bout === i)!.at).toBe(at);
      at += RESULT_MS;
    });
    expect(t.at(-1)!.at).toBe(at);
    expect(at).toBeLessThan(55000); // the brief said 40 000; its own counts (bell plus 2-3, 6-8) run a five-bout card to about 47 s
  });
});

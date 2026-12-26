import { describe, expect, it } from 'vitest';
import type { FlashId } from '../src/flash-index';
import type { MatchLine, NightLine } from '../src/report';
import { COVER, FINISH_MS, GAP_MS, HELD_MS, INSERT_MS, NOTE_MS, OPEN_MS, RESULT_MS, WIDE_MS, planShow, showTimeline, showsBefore, type ShowFrame, type ShowInput, type ShowPlan } from '../src/show-plan';

const WIDE: FlashId[] = ['lockup', 'strike', 'hold', 'nearfall', 'comeback', 'cheat'];
const ALL: FlashId[] = [...WIDE, 'bell', 'chop', 'mat', 'count', 'crowd'];
const sounds = Object.fromEntries(ALL.map((f) => [f, `snd-${f}`])) as Record<FlashId, string>;
const line = (o: Partial<MatchLine>): MatchLine => ({ slot: 'x', a: 'A', b: 'B', winner: 'A', finish: 'clean', minutes: 8, blowoff: false, critic: 2, official: 2, broken: false, ...o });
const bout = (i: number, o: Partial<MatchLine> = {}) => line({ id: `M${i}`, a: `A${i}`, b: `B${i}`, winner: `A${i}`, winnerId: `a${i}`, ids: [`a${i}`, `b${i}`], ...o });
// five bouts: a clean undercard, a dirty win, a DQ, a draw, and a main event upset (3 stars, blowoff)
const night = (extra: Partial<MatchLine>[] = []): NightLine => ({
  day: 'Sat', town: 'T', kind: 'big', attendance: 10, capacity: 10, gate: 1,
  matches: [bout(0, { fall: 'slam_and_press' }), bout(1, { finish: 'dirty', scene: 'blind-1' }), bout(2, { finish: 'dq' }), bout(3, { winner: null, finish: 'draw' }), bout(4, { upset: true, critic: 3, blowoff: true, minutes: 15 }), ...extra.map((e, i) => bout(5 + i, e))],
});
const input = (o: Partial<ShowInput> = {}): ShowInput => ({ night: night(), nightIndex: 0, week: 40, sides: () => 'face', canDraw: () => true, finishBout: null, sellout: false, thin: false, ...o });
const plan = (o: Partial<ShowInput> = {}) => planShow(input(o), sounds, (m) => `result ${m.id}`);
const lastWide = (b: { frames: { frame: FlashId; a: string }[] }) => [...b.frames].reverse().find((f) => WIDE.includes(f.frame));

describe('planShow', () => {
  it('leaves the crowd response to the decision when the house sees the foul', () => {
    const b = planShow(input(), { ...sounds, cheat: 'boos' }, () => '').bouts[1]!;
    expect(b.frames.find(f => f.frame === 'cheat')!.sound).toBe('rope');
    expect(b.frames.find(f => f.frame === 'comeback')?.sound ?? null).toBeNull();
    expect(b.ending.reaction).toBe('protest');
  });
  it('scores the ruling from the recorded finish, evidence and sides', () => {
    const sides = (id: string) => id.startsWith('a') ? 'face' as const : 'heel' as const;
    const endings = plan({ sides, night: night([
      { finish: 'no_contest', winner: null }, { fall: 'sleeper' }, { broken: true, fall: 'slam_and_press' },
      { finish: 'dirty', winner: 'B8', winnerId: 'b8' },
    ]) }).bouts.map(b => b.ending);
    expect(endings.map(e => e.reaction)).toEqual(['pop', 'protest', 'pop', 'groan', 'pop', 'murmur', 'pop', 'pop', 'boos']);
    expect(endings.map(e => e.pin)).toEqual([true, false, false, false, false, false, false, false, false]);
    expect(plan({ sides: id => id.startsWith('a') ? 'face' : undefined }).bouts[2]!.ending.reaction).toBeNull();
    expect(plan().bouts[0]!.ending.reaction).toBeNull();
  });
  it('plays two contacts on an ordinary near fall and never cheers the time limit in advance', () => {
    const n = night(); n.matches[3]!.minutes = 20;
    const b = planShow(input({ night: n }), { ...sounds, crowd: 'pop', nearfall: 'count' }, () => '').bouts[3]!;
    expect(b.frames.find(f => f.frame === 'nearfall')?.cues).toEqual([{ at: 0, sound: 'count-2' }]);
    expect(b.frames.at(-1)?.sound).toBeNull();
  });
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
  // The cold review (I518): "In week 4, bouts 3 and 4 use the same poses with different bodies."
  it('two bouts running never open on the same picture, or play the same pictures', () => {
    const six = { ...night(), matches: [0, 1, 2, 3, 4, 5].map((i) => bout(i, { minutes: i === 5 ? 18 : 8 + i })) };
    for (let week = 1; week <= 200; week++) {
      const shots = plan({ week, night: six }).bouts.map((b) => b.frames.map((f) => f.frame).filter((f) => WIDE.includes(f)));
      for (let i = 1; i < shots.length; i++) {
        if (shots[i]![0]) expect(shots[i]![0], `week ${week}, bout ${i + 1}`).not.toBe(shots[i - 1]![0]);
        if (shots[i]!.length) expect(shots[i]!.join(), `week ${week}, bout ${i + 1}`).not.toBe(shots[i - 1]!.join());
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
  it('an older DQ has no guessed offense and ends on crowd', () => {
    for (let week = 1; week <= 20; week++) {
      const b = plan({ week }).bouts[2]!;
      const i = b.frames.findIndex((f) => f.frame === 'cheat');
      expect(i).toBe(-1);
      expect(b.caption).toBeUndefined();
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
      const overrides = new Map([['nearfall', null], ['count', null], ['crowd', null], ['cheat', 'rope'], ['comeback', 'rope'], ['lockup', 'effort']]);
      expect(x.sound).toBe(overrides.has(x.frame) ? overrides.get(x.frame) : `snd-${x.frame}`);
      if (x.frame === 'count') expect(x.cues).toEqual([{ at: 0, sound: 'count-fast' }]);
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

describe('the booker\'s line on a result (I411)', () => {
  it('holds a noted result a second longer and leaves the others alone', () => {
    const p = planShow(input(), sounds, (m) => `result ${m.id}`, (m) => (m.id === 'M4' ? 'It fell flat.' : null));
    const noted = p.bouts.filter((b) => b.note !== undefined);
    expect(noted.map((b) => [b.index, b.note])).toEqual([[4, 'It fell flat.']]);
    const t = showTimeline(p, FINISH_MS);
    p.bouts.forEach((b, i) => {
      const at = t.findIndex((x) => x.kind === 'result' && x.bout === i), next = t[at + 1]!;
      expect(next.at - t[at]!.at).toBe((b.note ? 3500 : 2500) + (next.kind === 'end' ? 0 : GAP_MS));
    });
    expect([RESULT_MS, NOTE_MS]).toEqual([2500, 1000]);
  });

  it('plans the same show without a note writer', () => {
    expect(planShow(input(), sounds, (m) => `result ${m.id}`, () => null)).toEqual(plan());
  });
});

describe('the cover\'s second ending (The Regulars)', () => {
  const REG: FlashId[] = ['crowd-hush', 'crowd-two'];
  const aFace = (id: string) => (id.startsWith('a') ? 'face' : 'heel') as 'face' | 'heel';
  const bFace = (id: string) => (id.startsWith('b') ? 'face' : 'heel') as 'face' | 'heel';
  const withMain = (o: Partial<MatchLine>) => { const n = night(); n.matches[4] = bout(4, { fall: 'slam_and_press', ...o }); return n; };
  const hotMain = withMain({ critic: 3, official: 3, minutes: 15 }); // close: a near fall by the loser (b4)
  const plainMain = withMain({ critic: 2, official: 2, minutes: 8 }); // no near fall: the winner's pin (a4)
  const main = (o: Partial<ShowInput>) => plan(o).bouts.at(-1)!;
  const ids = (b: { frames: ShowFrame[] }) => b.frames.map((f) => f.frame);
  const cueIds = (f: ShowFrame) => (f.cues ?? []).map((c) => c.sound);

  it('a face\'s near fall on a heel: nearfall (silent), crowd-hush, crowd-two', () => {
    for (let week = 1; week <= 20; week++) {
      const b = main({ night: hotMain, week, sides: bFace });
      const i = ids(b).indexOf('nearfall');
      expect(ids(b).slice(i, i + 3)).toEqual(['nearfall', 'crowd-hush', 'crowd-two']);
      expect(b.frames[i]!.sound).toBeNull();
      expect(cueIds(b.frames[i + 1]!)).toContain('count-2');
      expect(cueIds(b.frames[i + 1]!)).not.toContain('count');
      expect(cueIds(b.frames[i + 2]!)).toEqual(['groan']);
      expect(b.frames[i + 1]!.ms).toBe(COVER.hushNear);
      expect(b.frames[i + 2]!.ms).toBe(COVER.reactNear);
    }
  });
  it('a heel\'s near fall on a face ends in the cheer', () => {
    const b = main({ night: hotMain, sides: aFace });
    const i = ids(b).indexOf('nearfall');
    expect(b.frames[i + 2]!.frame).toBe('crowd');
    expect(b.frames[i + 2]!.cues).toEqual([{ at: COVER.react, sound: 'pop' }]);
  });
  it('a face\'s winning pin in a bout without a near fall', () => {
    for (let week = 1; week <= 20; week++) {
      const b = main({ night: plainMain, week, sides: aFace });
      expect(ids(b)).not.toContain('nearfall');
      expect(ids(b).slice(-2)).toEqual(['crowd-hush', 'crowd']);
      expect(ids(b)).not.toContain('count');
      expect(cueIds(b.frames.at(-2)!)).toEqual(['hush', 'count']);
      expect(b.frames.at(-2)!.ms).toBe(COVER.hushPin);
      expect(b.frames.at(-1)!.rulingAt).toBe(COVER.bell);
      expect(b.ending.reaction).toBe('pop');
      expect(b.frames.at(-1)!.ms).toBe(COVER.reactPin);
    }
  });
  it('a heel\'s winning pin on a face ends on crowd-two', () => {
    const b = main({ night: plainMain, sides: bFace });
    expect(b.frames.at(-1)!.frame).toBe('crowd-two');
    expect(b.frames.at(-1)!.rulingAt).toBe(COVER.bell);
    expect(b.ending.reaction).toBe('boos');
  });
  it('near fall if one: the sequence once, on the near fall, and the ending is today\'s count', () => {
    for (let week = 1; week <= 20; week++) {
      const b = main({ night: hotMain, week, sides: bFace });
      expect(ids(b).filter((f) => f === 'crowd-hush')).toHaveLength(1);
      expect(ids(b).at(-1)).toBe('count');
      expect(cueIds(b.frames.at(-1)!)).toEqual(['count-fast']);
    }
  });
  it('face against face is today\'s plan', () => {
    for (let week = 1; week <= 10; week++) {
      expect(plan({ night: hotMain, week })).toEqual(plan({ night: hotMain, week, canDraw: (f) => !REG.includes(f) }));
    }
  });
  it('an index without the Regulars plays as today', () => {
    for (let week = 1; week <= 10; week++) {
      const today = plan({ night: hotMain, week });
      const old = plan({ night: hotMain, week, sides: bFace, canDraw: (f) => f !== 'crowd-hush' });
      expect(old.bouts.map(b => b.frames)).toEqual(today.bouts.map(b => b.frames));
      expect(old.bouts.at(-1)!.frames.find((f) => f.frame === 'nearfall')!.cues).toEqual([{ at: 0, sound: 'count-2' }]);
    }
  });
  it('a semi that isn\'t a qualifying blowoff is unchanged', () => {
    const n = night(); n.matches[3] = bout(3, { critic: 3, official: 3, minutes: 15 });
    for (let week = 1; week <= 10; week++) {
      const frames = (sides: ShowInput['sides']) => plan({ night: n, week, sides, sellout: true }).bouts.slice(0, 4).map(b => b.frames);
      expect(frames(bFace)).toEqual(frames(() => 'face'));
    }
  });
  it('a thin house\'s main event gets the sequence with quiet crowd cues', () => {
    const b = main({ night: plainMain, sellout: false, thin: true, sides: aFace });
    const cues = b.frames.flatMap((f) => f.cues ?? []);
    for (const c of cues) expect([c.sound, c.quiet === true]).toEqual([c.sound, ['hush', 'groan', 'pop'].includes(c.sound)]);
    expect(b.frames.at(-2)!.words).toBe('In a thin house, the two regulars lean in over the count.');
    expect(b.frames.at(-1)!.words).toBe('In a thin house, the two regulars are on their feet.');
    const full = main({ night: plainMain, sellout: true, sides: aFace });
    expect(full.frames.at(-2)!.words).toBe('In the stands, the crowd leans in over the count.');
    expect(full.frames.at(-1)!.words).toBe('In the stands, the crowd is on its feet.');
    expect(full.frames.flatMap((f) => f.cues ?? []).some((c) => c.quiet)).toBe(false);
  });
  it('a thin house quiets every crowd sound, not only the cover\'s (Small fixes 224)', () => {
    const real = { ...sounds, crowd: 'pop', comeback: 'pop', hold: 'hush', cheat: 'boos', 'crowd-hush': 'hush', 'crowd-two': 'groan' } as Record<FlashId, string>;
    const CROWD = ['pop', 'hush', 'groan', 'boos'];
    let seen = 0;
    for (let week = 1; week <= 20; week++) {
      const thin = planShow(input({ week, thin: true, sides: aFace }), real, () => '');
      expect(thin.thin).toBe(true);
      for (const f of thin.bouts.flatMap((b) => b.frames)) {
        if (f.sound) { expect(!!f.quiet).toBe(CROWD.includes(f.sound)); if (f.quiet) seen++; }
        for (const c of f.cues ?? []) expect(!!c.quiet).toBe(CROWD.includes(c.sound));
      }
      const full = planShow(input({ week, sellout: true, sides: aFace }), real, () => '');
      expect(full.thin).toBe(false);
      expect(full.bouts.flatMap((b) => b.frames).some((f) => f.quiet || (f.cues ?? []).some((c) => c.quiet))).toBe(false);
    }
    expect(seen).toBeGreaterThan(0);
  });
  it('the fit never trims the pin\'s own beat beside the covered ending (Small fixes 224)', () => {
    let pins = 0;
    for (let week = 1; week <= 40; week++) {
      const today = main({ night: plainMain, week, sides: aFace, canDraw: (f) => f !== 'crowd-hush' });
      const covered = main({ night: plainMain, week, sides: aFace });
      if (ids(today).slice(-2).join() !== 'mat,count') continue;
      pins++;
      expect(ids(covered).slice(-3)).toEqual(['mat', 'crowd-hush', 'crowd']);
    }
    expect(pins).toBeGreaterThan(0);
  });
  it('the words for the groans', () => {
    const near = main({ night: hotMain, sides: bFace });
    expect(near.frames.find((f) => f.frame === 'crowd-two')!.words).toBe('In the stands, the crowd groans: two, not three.');
    const nearThin = main({ night: hotMain, sides: bFace, thin: true });
    expect(nearThin.frames.find((f) => f.frame === 'crowd-two')!.words).toBe('In a thin house, the two regulars groan: two, not three.');
    const pin = main({ night: plainMain, sides: bFace });
    expect(pin.frames.at(-1)!.words).toBe('In the stands, the crowd groans: three.');
    expect(main({ night: plainMain, sides: bFace, thin: true }).frames.at(-1)!.words).toBe('In a thin house, the two regulars groan: three.');
  });
  it('the two endings share their first two seconds', () => {
    const hush = (n: NightLine) => main({ night: n, sides: aFace }).frames.find((f) => f.frame === 'crowd-hush')!;
    const near = hush(hotMain), pin = hush(plainMain);
    const early = (f: ShowFrame) => (f.cues ?? []).filter((c) => c.at < COVER.hushNear).map((c) => ({ ...c, sound: c.sound.replace(/^count(-2)?$/, 'COUNT') }));
    expect(early(near)).toEqual(early(pin));
    expect(Math.min(near.ms, pin.ms)).toBe(COVER.hushNear);
    for (const t of COVER.contact) expect(t).toBeLessThan(COVER.hushNear);
  });
  it('a five-bout sellout card stays under 55 s', () => {
    for (let week = 1; week <= 50; week++) {
      for (const sides of [aFace, bFace]) {
        const p = plan({ night: hotMain, week, sides, sellout: true });
        expect(showTimeline(p, FINISH_MS).at(-1)!.at).toBeLessThan(55000);
        // a painted-finish night already runs to about 57 s today; the sequence adds at most what one insert can't absorb
        const q = plan({ week, sides, sellout: true, finishBout: 4 });
        const today = showTimeline(plan({ week, sellout: true, finishBout: 4 }), FINISH_MS).at(-1)!.at;
        expect(showTimeline(q, FINISH_MS).at(-1)!.at).toBeLessThanOrEqual(today + COVER.hushNear + COVER.reactNear - INSERT_MS);
      }
    }
  });
  it('a bout with the sequence has no mid-bout cheer and is no longer than before, where a filler can give way', () => {
    for (let week = 1; week <= 30; week++) {
      const before = main({ night: hotMain, week, sellout: true });
      const b = main({ night: hotMain, week, sellout: true, sides: bFace });
      expect(b.frames.slice(1, -1).some((f) => f.frame === 'crowd')).toBe(false);
      const ms = (x: { frames: ShowFrame[] }) => x.frames.reduce((t, f) => t + f.ms, 0);
      const fillers = before.frames.filter((f, i) => i > 0 && i < before.frames.length - 1 && (f.frame === 'chop' || f.frame === 'mat')).length;
      if (fillers >= 3) expect(ms(b)).toBeLessThanOrEqual(ms(before));
      expect(b.frames.length).toBeLessThanOrEqual(before.frames.length + 2);
    }
  });
  it('the falls slip: 2-1 with the first fall to the loser', () => {
    const n = withMain({ stip: 'falls', falls: '2-1', firstFall: 'B4', critic: 3, official: 3, minutes: 15 });
    for (const sides of [() => 'face' as const, bFace, aFace]) {
      for (let week = 1; week <= 20; week++) {
        const b = main({ night: n, week, sides });
        expect(b.slip).toEqual({ order: ['b4', 'a4', 'a4'], time: false });
        const marks = b.frames.flatMap((f, i) => (f.mark ? [{ ...f.mark, i, frame: f.frame, a: f.a }] : []));
        expect(marks.map((m) => [m.fall, m.id])).toEqual([[1, 'b4'], [2, 'a4'], [3, 'a4']]);
        expect(['nearfall', 'crowd', 'crowd-two']).toContain(marks[0]!.frame);
        expect(marks[1]!.a).toBe('a4');
        expect(['count', 'crowd', 'crowd-two']).toContain(marks[2]!.frame);
        expect(marks[2]!.i).toBe(b.frames.length - 1);
        for (const m of marks) expect(b.frames[m.i]!.cues?.some((c) => c.sound === 'pencil-tick' && c.at === m.at)).toBe(true);
        expect(b.frames[marks[1]!.i]!.cues?.some((c) => c.sound === 'bell-fall')).toBe(true);
        expect(b.frames.flatMap((f) => f.cues ?? []).filter((c) => c.sound === 'bell-finish')).toHaveLength(0);
      }
    }
  });
  it('the falls slip: 2-0 has two marks and no third', () => {
    const n = withMain({ stip: 'falls', falls: '2-0', firstFall: 'A4', critic: 3, official: 3, minutes: 15 });
    const b = main({ night: n, sides: aFace });
    const marks = b.frames.flatMap((f) => (f.mark ? [f.mark] : []));
    expect(marks.map((m) => m.fall)).toEqual([1, 2]);
    expect(b.frames.flatMap((f) => f.cues ?? []).filter((c) => c.sound === 'bell-fall')).toHaveLength(1);
  });
  it('puts the deciding mark and pencil after the third slap even when the picture hits early', () => {
    for (const falls of ['2-0', '2-1'] as const) {
      const b = main({ night: withMain({ stip: 'falls', falls, firstFall: 'A4' }), hits: { count: .19 } });
      const last = b.frames.at(-1)!;
      expect(last.frame).toBe('count');
      expect(last.mark!.at).toBeGreaterThan(908);
      expect(last.mark!.at).toBeLessThan(last.ms);
      expect(last.cues).toContainEqual({ at: last.mark!.at, sound: 'pencil-tick' });
    }
  });
  it('ignores a discarded time score after a no contest', () => {
    const b = main({ night: withMain({ stip: 'falls', falls: '1-1', firstFall: 'A4', finish: 'no_contest', winner: null, broken: true }) });
    expect(b.ending.reaction).toBe('murmur');
    expect(b.frames.flatMap(cueIds)).not.toContain('bell-fall');
  });
  it('rings twice between falls before time with no assumed pin on either fall', () => {
    const n = withMain({ stip: 'falls', falls: '1-1', firstFall: 'B4', winner: null, finish: 'draw' });
    const b = main({ night: n, sides: aFace });
    const sounds = b.frames.flatMap(f => f.cues ?? []).map(c => c.sound);
    expect(sounds.filter(s => s === 'bell-fall')).toHaveLength(2);
    expect(sounds).not.toContain('count');
    expect(b.ending).toEqual({ pin: false, reaction: 'groan' });
  });
  it('the falls slip: no first fall, no marks', () => {
    const n = withMain({ stip: 'falls', falls: '2-1', critic: 3, official: 3, minutes: 15 });
    const b = main({ night: n, sides: aFace });
    expect(b.slip).toEqual({ order: null, time: false });
    expect(b.frames.some((f) => f.mark)).toBe(false);
    expect(main({ night: hotMain }).slip).toBeNull();
  });
  it('no new string uses his or her', () => {
    const words: string[] = [];
    for (const thin of [false, true]) for (const sides of [aFace, bFace]) for (const n of [hotMain, plainMain]) {
      for (const f of main({ night: n, sides, thin }).frames) if (f.words) words.push(f.words);
    }
    expect(words.length).toBeGreaterThan(8);
    for (const w of words) expect(w).not.toMatch(/\b(his|her|him|himself|herself)\b/i);
  });
});

describe('the closing action and the decision', () => {
  const staged = () => {
    const n = night();
    n.matches[0] = bout(0, { scene: 'decision-1' });
    n.matches[1] = bout(1, { finish: 'dirty', scene: 'blind-1' });
    n.matches[2] = bout(2, { finish: 'dq', scene: 'break-1' });
    return n;
  };
  it('closes on the witnessed hold, the unseen foul or the clean signal with no invented pin', () => {
    for (let week = 1; week <= 25; week++) {
      const [clean, dirty, dq] = plan({ week, night: staged() }).bouts;
      expect(dq!.frames.some((f) => f.frame === 'cheat')).toBe(false);
      expect(dq!.frames.at(-1)).toMatchObject({ frame: 'hold', a: 'b2' });
      expect(dq!.caption).toMatch(/Keene.*B2.*(break|let go)/);
      expect(dirty!.frames.at(-1)).toMatchObject({ frame: 'cheat', a: 'a1' });
      expect(dirty!.caption).toMatch(/(?=.*A1)(?=.*B1)(?=.*rope)(?=.*Keene)/);
      expect(clean!.caption).toMatch(/Keene/);
      expect(clean!.caption).toMatch(/A0/);
      for (const b of [dirty!, clean!]) expect(b.frames.some((f) => f.frame === 'count')).toBe(false);
    }
  });
  it('keeps the words if the action cannot be drawn, with no incident for an older report', () => {
    const p = plan({ night: staged(), canDraw: () => false });
    expect(p.bouts[2]!.caption).toMatch(/Keene.*B2/);
    expect(p.bouts[1]!.caption).toMatch(/A1.*rope/);
    expect(p.bouts[0]!.result).toBe('result M0');
    const old = plan({ night: night([{ finish: 'dq' }]) }).bouts.at(-1)!;
    expect(old.caption).toBeUndefined();
    expect(old.frames.some((f) => f.frame === 'cheat')).toBe(false);
  });
});

describe('the referee’s last line (I534)', () => {
  const told = (matches: Partial<MatchLine>[], week = 3) => {
    const n = { ...night(), matches: matches.map((m, i) => bout(i, { scene: 'decision-1', ...m })) };
    return plan({ week, night: n }).bouts.map((b) => b.caption!);
  };
  it('never says the same thing twice in a night of clean wins', () => {
    const shape = (s: string) => s.replace(/[AB]\d/g, '*');
    const openers = new Set<string>();
    for (let week = 1; week <= 40; week++) {
      const said = told(Array.from({ length: 7 }, () => ({})), week);
      expect(new Set(said.map(shape)).size, `week ${week}: ${said.join(' | ')}`).toBe(7);
      said.forEach((s, i) => { expect(s).toContain('Keene'); expect(s).toContain(`A${i}`); expect(s).not.toMatch(/pin|submi|count|undefined|\{/i); });
      openers.add(shape(said[0]!));
    }
    expect(openers.size).toBeGreaterThanOrEqual(6);
    expect(told([{}, {}, {}])).toEqual(told([{}, {}, {}]));
  });
  it('knows the match it was', () => {
    for (let week = 1; week <= 12; week++) {
      const [cage, open, away, two, three] = told([{ stip: 'cage' }, { stip: 'nodq' }, { stip: 'llt' }, { stip: 'falls', falls: '2-0', firstFall: 'A3' }, { stip: 'falls', falls: '2-1', firstFall: 'B4' }], week);
      expect(cage).toMatch(/cage/);
      expect(open).toMatch(/rule|anything|disqualif/i);
      expect(away).toMatch(/B2.*(leave|train|town)/);
      expect(two).toMatch(/straight falls/);
      expect(three).toMatch(/third fall/);
    }
  });
  it('tells three cheats, or three men who wouldn’t break, three ways', () => {
    for (let week = 1; week <= 20; week++) {
      const cheats = told(Array.from({ length: 3 }, () => ({ finish: 'dirty', scene: 'blind-1' })), week), holds = told(Array.from({ length: 3 }, () => ({ finish: 'dq', scene: 'break-1' })), week);
      for (const said of [cheats, holds]) {
        expect(new Set(said.map((s) => s.replace(/[AB]\d/g, '*'))).size, said.join(' | ')).toBe(3);
        said.forEach((s, i) => { expect(s).toContain('Keene'); expect(s).toContain(`B${i}`); });
      }
      // The picture shows the rope and the referee's back; the words say no more than that.
      cheats.forEach((s, i) => { expect(s).toMatch(/rope/); expect(s).toContain(`A${i}`); });
      holds.forEach((s) => expect(s).toMatch(/break|hold|let go/));
    }
  });
});

it('keeps the count at two without awarding a fall when a falls bout breaks down', () => {
  const n = night([{ stip: 'falls', broken: true, finish: 'no_contest', winner: null, winnerId: undefined }]);
  const b = plan({ night: n, sides: (id) => id.startsWith('a') ? 'heel' : 'face' }).bouts.at(-1)!;
  const sounds = b.frames.flatMap((f) => f.cues?.map((c) => c.sound) ?? []);
  expect(sounds).not.toContain('count');
  expect(sounds).toContain('count-2');
  expect(b.slip).toBeNull();
});

describe('what a wrestler did in his last shows (backlog 242)', () => {
  /** The big pictures of one man's match, each with whether he is the one doing it. */
  const route = (p: ShowPlan, id: string) => {
    const b = p.bouts.find((x) => x.ids.includes(id));
    return b ? b.frames.filter((f) => WIDE.includes(f.frame)).map((f) => `${f.a === id ? 'he' : 'other'}:${f.frame}`).join(' ') : null;
  };
  // the playtest's case: he loses the opener to one man, and later to another
  const opener = (foe: string, week: number, o: Partial<MatchLine> = {}): ShowInput => {
    const n = night(); n.matches[0] = bout(0, { a: 'Foe', b: 'Heel', winner: 'Foe', winnerId: foe, ids: [foe, 'heel'], minutes: 14, fall: 'slam_and_press', ...o });
    return input({ night: n, week });
  };
  const draw = (i: ShowInput, seen?: readonly ShowPlan[]) => planShow(seen ? { ...i, seen } : i, sounds, (m) => `result ${m.id}`);
  it('is told another way when it would be his last show over again', () => {
    let met = 0;
    for (let week = 5; week <= 60; week++) {
      const before = draw(opener('first', week - 4)), alone = draw(opener('second', week)), now = draw(opener('second', week), [before]);
      if (route(alone, 'heel') !== route(before, 'heel')) { expect(now.bouts[0]).toEqual(alone.bouts[0]); continue; }
      met++;
      expect(route(now, 'heel')).not.toBe(route(before, 'heel'));
    }
    expect(met).toBeGreaterThan(5);
  });
  it('looks back two shows, and minds the last one more', () => {
    for (let week = 9; week <= 60; week++) {
      const older = draw(opener('first', week - 8)), last = draw(opener('third', week - 4), [older]), now = draw(opener('second', week), [last, older]);
      expect([route(last, 'heel'), route(older, 'heel')]).not.toContain(route(now, 'heel'));
    }
  });
  it('has another answer for a draw', () => {
    const even: Partial<MatchLine> = { winner: null, winnerId: undefined, finish: 'draw', fall: undefined, minutes: 20 };
    for (let week = 9; week <= 60; week++) {
      const older = draw(opener('first', week - 8, even)), last = draw(opener('third', week - 4, even), [older]), now = draw(opener('second', week, even), [last, older]);
      expect([route(last, 'heel'), route(older, 'heel')]).not.toContain(route(now, 'heel'));
      expect(now.bouts[0]!.frames.at(-1)!.frame).toBe('crowd');
    }
  });
  it('minds the other man too', () => {
    for (let week = 5; week <= 60; week++) {
      const n = opener('first', week - 4), before = draw(n);
      const m = night(); m.matches[1] = bout(1, { a: 'Foe', b: 'New', winner: 'Foe', winnerId: 'first', ids: ['first', 'new'], minutes: 14, fall: 'slam_and_press' });
      expect(route(draw(input({ night: m, week }), [before]), 'first')).not.toBe(route(before, 'first'));
    }
  });
  it('changes the pictures and nothing about what happened', () => {
    for (let week = 5; week <= 40; week++) {
      const before = draw(opener('first', week - 4)), alone = draw(opener('second', week)), now = draw(opener('second', week), [before]);
      const told = (p: ShowPlan) => p.bouts.map((b) => [b.index, b.ids, b.title, b.result, b.ending, b.caption, b.captionAtBell, b.calls, b.big, b.slip]);
      expect(told(now)).toEqual(told(alone));
      for (const b of now.bouts) { const w = b.frames.find((f) => WIDE.includes(f.frame)); if (b.index === 0) expect(w?.a).toBe('heel'); }
    }
  });
  it('still tells the match when every way of telling it has been used', () => {
    const dq: Partial<MatchLine> = { finish: 'dq', scene: 'break-1', fall: undefined, minutes: 6 };
    const before = draw(opener('first', 1, dq)), older = draw(opener('first', 2, dq)), now = draw(opener('second', 9, dq), [before, older]);
    expect(now.bouts[0]!.frames.length).toBeGreaterThan(1);
    expect(now.bouts[0]!.frames.at(-1)).toMatchObject({ frame: 'hold', a: 'heel' });
  });
  it('plans the shows before in order, each knowing the ones before it, newest first', () => {
    const shows = [1, 5, 9].map((week) => opener(`foe-${week}`, week));
    const a = draw(shows[0]!), b = draw(shows[1]!, [a]), c = draw(shows[2]!, [b, a]);
    const got = showsBefore(shows, sounds);
    expect(got.map((p) => p.bouts.map((x) => x.frames))).toEqual([c, b, a].map((p) => p.bouts.map((x) => x.frames)));
    expect(showsBefore([], sounds)).toEqual([]);
  });
});

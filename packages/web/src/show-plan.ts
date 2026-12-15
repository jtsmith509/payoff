// The match show's planner: a night's settled bouts in, a sequence of flashes and a timeline out. Pure: no DOM, and every
// choice comes from a stream keyed by the bout's key, never Math.random. It only reads the report; the result always wins.
import type { FlashId } from './flash-index';
import { winnerIdOf } from './moment';
import type { MatchLine, NightLine } from './report';

export const OPEN_MS = 1000;
export const INSERT_MS = 1200;
export const WIDE_MS = 1600;
export const HELD_MS = 1800;
export const RESULT_MS = 2500; // a result line, read on a phone beside the picture (playtest 0.67.0: 1.5 s was too short); a five-bout card stays under 55 s
export const GAP_MS = 300;
/** The push-in and shake on a frame's hit. */
export const HIT_MS = 120;
/** The first bout has this long to show something drawable before the show gives up. */
export const FIRST_WAIT_MS = 1500;
/** The painted finish's moment (1600) plus its result (1600). */
export const FINISH_MS = 3200;

export interface ShowInput {
  night: NightLine; nightIndex: number; week: number;
  sides: (id: string) => 'face' | 'heel';
  canDraw: (frame: FlashId, a: string, b: string) => boolean;
  finishBout: number | null;
  sellout: boolean;
}
export interface ShowFrame { frame: FlashId; a: string; b: string; ms: number; sound: string | null }
export interface ShowBout { index: number; ids: [string, string]; title: string; frames: ShowFrame[]; finish: boolean; result: string }
export interface ShowPlan { bouts: ShowBout[] }
export type Beat = { at: number; kind: 'open' } | { at: number; kind: 'bout'; bout: number } | { at: number; kind: 'frame'; bout: number; frame: number } | { at: number; kind: 'finish'; bout: number } | { at: number; kind: 'result'; bout: number } | { at: number; kind: 'end' };

const WIDE = new Set<FlashId>(['lockup', 'strike', 'hold', 'nearfall', 'comeback', 'cheat']);
const isWide = (f: FlashId) => WIDE.has(f);
const msOf = (f: FlashId) => (!isWide(f) ? INSERT_MS : f === 'hold' || f === 'nearfall' ? HELD_MS : WIDE_MS);

function fnv1a(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h >>> 0;
}
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface Beat3 { frame: FlashId; a: string; b: string }

/** One bout's frames before the drawable filter. `n` is the count after `bell`, the ending included (a floor applies where the result needs more). */
function storyOf(m: MatchLine, ids: [string, string], tier: 'main' | 'semi' | 'under', finish: boolean, sellout: boolean, rnd: () => number): Beat3[] {
  const stars = m.critic ?? m.official ?? 0;
  const hot = stars >= 3;
  const close = hot || m.minutes > 12;
  const winnerId = m.winner === null ? null : winnerIdOf(m);
  const W = winnerId !== null && ids.includes(winnerId) ? winnerId : null;
  const other = (x: string) => (ids[0] === x ? ids[1] : ids[0]);
  const L = W === null ? ids[1] : other(W);
  const lead = W === null ? ids[0] : L; // who has the upper hand first
  const pin = W !== null && !m.broken && (m.finish === 'clean' || m.finish === 'dirty');
  const dirty = pin && m.finish === 'dirty';
  const dq = W !== null && !m.broken && m.finish === 'dq';
  const falls = m.stip === 'falls' || m.falls !== undefined;
  const take = (r: number, lo: number, hi: number) => lo + Math.floor(r * (hi - lo + 1));
  const n = (tier === 'main' ? take(rnd(), 6, 8) : tier === 'semi' ? take(rnd(), 3, 4) : take(rnd(), 2, 3)) + (hot ? 1 : 0);

  const mk = (frame: FlashId, a: string): Beat3 => ({ frame, a, b: other(a) });
  const matThenCount = rnd() < 0.5;
  const plainShort = tier === 'under' && pin && !dirty && !close && !m.upset && !falls && n === 2;
  if (plainShort) return [{ frame: rnd() < 0.5 ? 'chop' : 'mat', a: L, b: W! }, { frame: 'count', a: W!, b: L }]; // the loser on top first, then the pin

  const wides: Beat3[] = [];
  let ending: FlashId[] = [];
  if (tier === 'main') wides.push(mk('lockup', lead));
  wides.push(dq ? mk('cheat', L) : mk(rnd() < 0.5 ? 'hold' : 'strike', lead));
  if (falls) {
    const first = m.firstFall === undefined ? W : m.firstFall === m.a && m.a !== m.b ? ids[0] : m.firstFall === m.b && m.a !== m.b ? ids[1] : W;
    wides.push(mk('nearfall', first ?? lead));
  } else if (close) wides.push(mk('nearfall', lead));
  let loserEnd = wides.length; // extra loser-phase beats go here, before the winner's turn
  if (W !== null) {
    if (!dirty || m.upset || n >= 4) wides.push(mk('comeback', W));
    if (dirty) wides.push(mk('cheat', W));
  } else wides.push(mk('strike', ids[1]));

  // a pinfall ends on count, or on mat then count when the count has room for both
  ending = finish ? [] : pin ? (matThenCount && wides.length + 2 <= n ? ['mat', 'count'] : ['count']) : ['crowd'];
  const slots = new Map<number, FlashId[]>();
  // Fill to the target. Layout is kept as a list of wides and the inserts cut after them; gap inserts keep wide runs at two.
  const layout = (): Array<{ f: FlashId; w: number | null; from: number }> => {
    const out: Array<{ f: FlashId; w: number | null; from: number }> = [];
    let run = 0;
    wides.forEach((w, i) => {
      out.push({ f: w.frame, w: i, from: i }); run++;
      const more = slots.get(i);
      if (more) { for (const f of more) out.push({ f, w: null, from: i }); run = 0; } else if (run === 2 && i < wides.length - 1) { out.push({ f: i % 2 === 0 ? 'chop' : 'mat', w: null, from: i }); run = 0; }
    });
    return out;
  };
  const size = () => layout().length + ending.length;
  const crowdOk = (tier === 'main' || m.blowoff) && (sellout || hot) && !plainShort;
  if (crowdOk && wides.length >= 2 && size() + 1 <= n) slots.set(Math.floor((wides.length - 1) / 2), ['crowd']);
  for (let guard = 0; guard < 24 && size() < n; guard++) {
    const trial = () => {
      if (rnd() < 0.5 && wides.length >= 2) {
        const i = Math.floor(rnd() * (wides.length - 1));
        if (slots.get(i)?.includes('crowd')) return false;
        const cur = slots.get(i) ?? [];
        const prev = cur.at(-1);
        slots.set(i, [...cur, prev === 'chop' ? 'mat' : 'chop']);
        return true;
      }
      wides.splice(loserEnd, 0, mk(rnd() < 0.5 ? 'strike' : 'hold', lead));
      // slots after the shifted beats move with them
      const moved = new Map<number, FlashId[]>();
      for (const [k, v] of slots) moved.set(k >= loserEnd ? k + 1 : k, v);
      slots.clear(); for (const [k, v] of moved) slots.set(k, v);
      loserEnd++;
      return true;
    };
    const snap = { wides: wides.slice(), slots: new Map(slots), loserEnd };
    trial();
    if (size() > n) { wides.splice(0, wides.length, ...snap.wides); slots.clear(); for (const [k, v] of snap.slots) slots.set(k, v); loserEnd = snap.loserEnd; if (size() + 1 > n) break; }
  }
  const seq = layout().map((x): Beat3 => (x.w !== null ? wides[x.w]! : { frame: x.f, a: wides[x.from]!.a, b: wides[x.from]!.b }));
  const end = ending.map((f): Beat3 => ({ frame: f, a: W ?? ids[0], b: W === null ? ids[1] : L }));
  return [...seq, ...end];
}

export function planShow(input: ShowInput, sounds: Record<FlashId, string>, resultLine: (m: MatchLine) => string): ShowPlan {
  const { night, nightIndex, week } = input;
  const last = night.matches.length - 1;
  const bouts: ShowBout[] = [];
  night.matches.forEach((m, index) => {
    if (!m.ids) return;
    const ids: [string, string] = [m.ids[0], m.ids[1]];
    const finish = input.finishBout === index;
    const tier = index === last || finish ? 'main' : index === last - 1 ? 'semi' : 'under';
    const rnd = mulberry32(fnv1a(`${week}:${nightIndex}:${index}`));
    const story = storyOf(m, ids, tier, finish, input.sellout, rnd);
    const winnerId = m.winner === null ? null : winnerIdOf(m);
    const W = winnerId !== null && ids.includes(winnerId) ? winnerId : null;
    let kept: Beat3[] = [{ frame: 'bell' as FlashId, a: ids[0], b: ids[1] }, ...story].filter((f) => input.canDraw(f.frame, f.a, f.b));
    // Dropping an undrawable beat must not leave the loser's beat last: trim trailing wide beats the winner doesn't hold.
    if (W !== null) {
      for (;;) {
        let i = kept.length - 1;
        while (i >= 0 && !isWide(kept[i]!.frame)) i--;
        if (i < 0 || kept[i]!.a === W) break;
        kept = kept.filter((_, j) => j !== i);
      }
    }
    bouts.push({
      index, ids,
      title: index === last ? 'Main event' : `Bout ${index + 1} of ${night.matches.length}`,
      frames: kept.map((f) => ({ frame: f.frame, a: f.a, b: f.b, ms: msOf(f.frame), sound: sounds[f.frame] ?? null })),
      finish, result: resultLine(m),
    });
  });
  return { bouts };
}

export function showTimeline(plan: ShowPlan, finishMs: number): Beat[] {
  const out: Beat[] = [{ at: 0, kind: 'open' }];
  let t = OPEN_MS;
  plan.bouts.forEach((b, bout) => {
    if (bout > 0) t += GAP_MS;
    out.push({ at: t, kind: 'bout', bout });
    b.frames.forEach((f, frame) => { out.push({ at: t, kind: 'frame', bout, frame }); t += f.ms; });
    if (b.finish) { out.push({ at: t, kind: 'finish', bout }); t += finishMs; }
    out.push({ at: t, kind: 'result', bout });
    t += RESULT_MS;
  });
  out.push({ at: t, kind: 'end' });
  return out;
}

// The match show's planner: a night's settled bouts in, a sequence of flashes and a timeline out. Pure: no DOM, and every
// choice comes from a stream keyed by the bout's key, never Math.random. It only reads the report; the result always wins.
import { fallOrder, isFallsBout } from './fall-slip';
import type { FlashId } from './flash-index';
import { decisionLines, sceneFor } from './official';
import { winnerIdOf } from './moment';
import { callsFor, endingFor, RESPONSE_MS, type Calls, type Ending, type Sides } from './show-cues';
import type { MatchLine, NightLine } from './report';

export const OPEN_MS = 1000;
export const INSERT_MS = 1200;
export const WIDE_MS = 1600;
export const HELD_MS = 1800;
export const RESULT_MS = 2500; // a result line, read on a phone beside the picture (playtest 0.67.0: 1.5 s was too short); a five-bout card stays under 55 s
/** A result with the booker's line under it stays up this much longer (I411). */
export const NOTE_MS = 1000;
export const GAP_MS = 300;
/** The first bout has this long to show something drawable before the show gives up. */
export const FIRST_WAIT_MS = 1500;
/** The painted finish's moment (1600) plus its result (1600). */
export const FINISH_MS = 3200;

/**
 * The cover's second ending (The Regulars): the hush frame's length on a near fall and on a pin that holds, the reaction
 * frame's length for each, the reaction sound's delay into its frame, `bell-finish`'s delay, the slip's pencil mark on
 * the reaction frame (3.45 s from the cue), and the count's first two contacts (shared by both endings).
 */
export const COVER = { hushNear: 1650, hushPin: 1820, reactNear: 1200, reactPin: 1800, react: 60, bell: 200, pencil: 1630, contact: [220, 1020] } as const;
/** A thin house's crowd sounds play at this share of their level. */
export const THIN_GAIN = 0.5;

export interface ShowInput {
  night: NightLine; nightIndex: number; week: number;
  sides: Sides;
  canDraw: (frame: FlashId, a: string, b: string) => boolean;
  finishBout: number | null;
  sellout: boolean;
  /** A light house (`venueState` 'light'): the thin paintings and the quieter crowd. */
  thin: boolean;
  /** Each frame's hit as a share of its length, from the flash index; a slip mark off the cover lands there (0.5 if absent). */
  hits?: Partial<Record<FlashId, number>>;
  /** The shows before this one, newest first: a wrestler's match isn't told the way one of his last two was (I547). */
  seen?: readonly ShowPlan[];
}
/** A sound the timeline plays inside a frame: `at` ms from the frame's start; `quiet` plays it at the thin house's level. */
export interface Cue { at: number; sound: string; quiet?: boolean }
/** A pencil check on the falls slip: the fall, its taker, and `at` ms from the frame's start. */
export interface SlipMark { fall: 1 | 2 | 3; id: string; at: number }
/** When a frame carries `cues`, its own `sound` is null: the timeline plays them. */
export interface ShowFrame { frame: FlashId; a: string; b: string; ms: number; sound: string | null; quiet?: true; cues?: Cue[]; words?: string; mark?: SlipMark; rulingAt?: number }
/** The crowd's own sounds: a thin house plays every one of them at THIN_GAIN, not only the cover's. */
export const CROWD_SOUNDS: ReadonlySet<string> = new Set(['pop', 'hush', 'groan', 'boos', 'protest', 'murmur']);
export interface ShowBout {
  ending: Ending;
  caption?: string;
  captionAtBell?: boolean;
  index: number; ids: [string, string]; title: string; frames: ShowFrame[]; finish: boolean; result: string;
  /** The booker's line under the result, on a match that surprised (I411). */
  note?: string;
  /** What the announcer says over it (backlog 170). */
  calls?: Calls;
  /** The main event, or the match a new champion came out of: the packed hall answers it. */
  big?: true;
  /** A falls bout's slip: the takers in fall order (null when the report can't say) and whether it went to time. */
  slip: { order: string[] | null; time: boolean } | null;
}
export interface ShowPlan { bouts: ShowBout[]; thin?: boolean; soundSeed?: number }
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

/** One bout's frames before the drawable filter. `n` is the count after `bell`, the ending included (a floor applies where the result needs more).
 *  `before` is the wide pictures of the bout just shown: two bouts running don't open on the same one, or turn on the same one (I518).
 *  `turn` asks for the winner's other turn, for a man whose last shows used the comeback (I547). */
function storyOf(m: MatchLine, ids: [string, string], tier: 'main' | 'semi' | 'under', finish: boolean, sellout: boolean, rnd: () => number, pin: boolean, before: readonly FlashId[] = [], turn = false): { beats: Beat3[]; crowdOk: boolean } {
  const stars = m.critic ?? m.official ?? 0;
  const hot = stars >= 3;
  const close = hot || m.minutes > 12;
  const winnerId = m.winner === null ? null : winnerIdOf(m);
  const W = winnerId !== null && ids.includes(winnerId) ? winnerId : null;
  const other = (x: string) => (ids[0] === x ? ids[1] : ids[0]);
  const L = W === null ? ids[1] : other(W);
  const lead = W === null ? ids[0] : L; // who has the upper hand first
  const scene = W !== null && m.scene === sceneFor(m) ? m.scene : undefined;
  const dirty = scene === 'blind-1', dq = scene === 'break-1';
  const falls = m.stip === 'falls' || m.falls !== undefined;
  const take = (r: number, lo: number, hi: number) => lo + Math.floor(r * (hi - lo + 1));
  const n = (tier === 'main' ? take(rnd(), 6, 8) : tier === 'semi' ? take(rnd(), 3, 4) : take(rnd(), 2, 3)) + (hot ? 1 : 0);

  const mk = (frame: FlashId, a: string): Beat3 => ({ frame, a, b: other(a) });
  const matThenCount = rnd() < 0.5;
  const plainShort = tier === 'under' && pin && !dirty && !close && !m.upset && !falls && n === 2;
  if (plainShort) return { beats: [{ frame: rnd() < 0.5 ? 'chop' : 'mat', a: L, b: W! }, { frame: 'count', a: W!, b: L }], crowdOk: false }; // the loser on top first, then the pin

  const wides: Beat3[] = [];
  let ending: FlashId[] = [];
  if (tier === 'main') wides.push(mk('lockup', lead));
  const drawn = dq || rnd() < 0.5 ? 'strike' : 'hold';
  const opening = !dq && tier !== 'main' && before[0] === drawn ? (drawn === 'strike' ? 'hold' : 'strike') : drawn;
  wides.push(mk(opening, lead));
  if (falls) {
    const first = m.firstFall === undefined ? W : m.firstFall === m.a && m.a !== m.b ? ids[0] : m.firstFall === m.b && m.a !== m.b ? ids[1] : W;
    wides.push(mk('nearfall', first ?? lead));
  } else if (close) wides.push(mk('nearfall', lead));
  let loserEnd = wides.length; // extra loser-phase beats go here, before the winner's turn
  if (W !== null) {
    if ((!dirty && !dq) || m.upset || n >= 4) {
      const plain = tier !== 'main' && !m.upset && !dirty && !dq && !falls;
      wides.push(mk(plain && (turn || before.includes('comeback')) ? (opening === 'strike' ? 'hold' : 'strike') : 'comeback', W));
    }
    if (dq) wides.push(mk('hold', L));
    if (dirty) wides.push(mk('cheat', W));
  } else wides.push(mk(turn && opening === 'strike' ? 'hold' : 'strike', ids[1]));

  // a pinfall ends on count, or on mat then count when the count has room for both
  ending = finish || (scene && !pin) ? [] : pin ? (matThenCount && wides.length + 2 <= n ? ['mat', 'count'] : ['count']) : ['crowd'];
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
  return { beats: [...seq, ...end], crowdOk };
}

/** How a match is told from one man's side: its wide pictures, and which of the two is doing each. A match too short for one is its inserts. */
function routeOf(frames: readonly Beat3[], id: string): string {
  const told = frames.filter((f) => f.frame !== 'bell'), wide = told.filter((f) => isWide(f.frame));
  return (wide.length ? wide : told).map((f) => `${f.a === id ? '+' : '-'}${f.frame}`).join(' ');
}
/** The routes of a man's last two matches in the shows before, newest first. */
const lastRoutes = (seen: readonly ShowPlan[], id: string): string[] =>
  seen.flatMap((p) => p.bouts.filter((b) => b.ids.includes(id)).slice(-1).map((b) => routeOf(b.frames, id))).slice(0, 2);
/** How many ways of telling a match are tried before settling for the least repeated. */
const TELLINGS = 16;

interface CoverCtx {
  m: MatchLine; ids: [string, string]; W: string | null; tier: 'main' | 'semi' | 'under'; crowdOk: boolean; finish: boolean;
  input: ShowInput; sounds: Record<FlashId, string>;
}

const WORDS = {
  hush: ['In the stands, the crowd leans in over the count.', 'In a thin house, the two regulars lean in over the count.'],
  groanNear: ['In the stands, the crowd groans: two, not three.', 'In a thin house, the two regulars groan: two, not three.'],
  groanPin: ['In the stands, the crowd groans: three.', 'In a thin house, the two regulars groan: three.'],
  groanFall: ['In the stands, the crowd groans at the bell.', 'In a thin house, the two regulars groan at the bell.'],
  fall: ['In the stands, the crowd leans in.', 'In a thin house, the two regulars lean in.'],
  cheer: ['In the stands, the crowd is on its feet.', 'In a thin house, the two regulars are on their feet.'],
} as const;

/**
 * The post-pass (The Regulars): on a qualifying bout, the crowd watches one cover with a read and answers it, and a falls
 * bout's slip gets its marks. Works on the kept frames, after the drawable filter; a bout without the art, without a
 * qualifying tier or without a read is left exactly as it was.
 */
function coverPass(kept: ShowFrame[], c: CoverCtx): ShowFrame[] {
  const { m, W, input } = c;
  const thin = input.thin;
  const q = (cue: Cue): Cue => (thin ? { ...cue, quiet: true } : cue);
  const words = (w: readonly [string, string]) => w[thin ? 1 : 0];
  const falls = isFallsBout(m);
  let frames = kept.map((f) => ({ ...f }));
  const qualifies = c.tier === 'main' || (m.blowoff && c.crowdOk);
  const read = (a: string, b: string) => input.sides(a) && input.sides(b) && input.sides(a) !== input.sides(b);
  let cover: { i: number; near: boolean; replace: boolean; ends: boolean } | null = null;
  if (qualifies) {
    const nf = frames.findIndex((f) => f.frame === 'nearfall' && read(f.a, f.b));
    const last = frames.length - 1;
    if (nf >= 0) cover = { i: nf, near: !falls || m.broken || !fallOrder(m), replace: false, ends: false };
    else if (last > 0 && frames[last]!.frame === 'count' && !c.finish && read(frames[last]!.a, frames[last]!.b)) cover = { i: last, near: false, replace: true, ends: true };
  }
  let hushAt = -1, reactAt = -1;
  if (cover) {
    const at = frames[cover.i]!;
    const coverer = at.a, covered = at.b;
    const face = input.sides(coverer) === 'face';
    const reaction: FlashId = cover.near === face ? 'crowd-two' : 'crowd';
    if (input.canDraw('crowd-hush', coverer, covered) && input.canDraw(reaction, coverer, covered)) {
      const msOfAll = (fs: ShowFrame[]) => fs.reduce((t, f) => t + f.ms, 0);
      const before = msOfAll(frames);
      const earlyFall = !cover.near && !cover.ends;
      const hush: ShowFrame = {
        frame: 'crowd-hush', a: coverer, b: covered, ms: cover.near ? COVER.hushNear : COVER.hushPin, sound: null,
        cues: [q({ at: 0, sound: 'hush' }), ...(earlyFall ? [] : [{ at: 0, sound: cover.near ? 'count-2' : 'count' }])],
        words: words(earlyFall ? WORDS.fall : WORDS.hush),
      };
      const react: ShowFrame = {
        frame: reaction, a: coverer, b: covered, ms: cover.near ? COVER.reactNear : COVER.reactPin, sound: null,
        ...(cover.ends ? { rulingAt: COVER.bell } : {
          cues: [...(earlyFall ? [{ at: COVER.bell, sound: 'bell-fall' }] : []),
            q({ at: earlyFall ? COVER.bell + RESPONSE_MS : COVER.react, sound: reaction === 'crowd' ? 'pop' : 'groan' })],
        }),
        words: words(reaction === 'crowd' ? WORDS.cheer : cover.near ? WORDS.groanNear : earlyFall ? WORDS.groanFall : WORDS.groanPin),
      };
      const coverFrame = frames[cover.i]!;
      if (cover.replace) frames.splice(cover.i, 1, hush, react);
      else { coverFrame.sound = null; delete coverFrame.quiet; frames.splice(cover.i + 1, 0, hush, react); }
      // one crowd moment per bout: the mid-bout cheer goes
      frames = frames.filter((f, i) => !(f.frame === 'crowd' && f !== react && i < frames.length - 1));
      hushAt = frames.indexOf(hush); reactAt = frames.indexOf(react);
      // fit: gap inserts (a chop or a mat inside the bout, not beside its ending) give way until the bout is no longer than before
      while (msOfAll(frames) > before) {
        let cut = -1;
        // the beat beside the closing ending stays: on a replaced count that is the pin's own mat, before the hush
        const start = cover.replace ? frames.indexOf(hush) - 2 : frames.length - 3;
        for (let i = start; i > 0; i--) {
          const f = frames[i]!;
          if ((f.frame === 'chop' || f.frame === 'mat') && f !== hush && f !== react) { cut = i; break; }
        }
        if (cut < 0) break;
        frames.splice(cut, 1);
      }
      hushAt = frames.indexOf(hush); reactAt = frames.indexOf(react);
    } else cover = null;
  }
  // the falls slip's marks, from the result only
  const order = falls && !m.broken ? fallOrder(m) : null;
  if (order) {
    const hitAt = (f: ShowFrame) => Math.round(f.ms * (input.hits?.[f.frame] ?? 0.5));
    const put = (i: number, fall: 1 | 2 | 3, at: number, bell: boolean) => {
      const f = frames[i]!;
      f.mark = { fall, id: order[fall - 1]!, at };
      const extra: Cue[] = [{ at, sound: 'pencil-tick' }, ...(bell ? [{ at, sound: 'bell-fall' }] : [])];
      if (f.cues) f.cues = [...f.cues, ...extra].sort((x, y) => x.at - y.at);
      else { f.cues = [...(f.sound ? [{ at: hitAt(f), sound: f.sound, ...(f.quiet ? { quiet: true } : {}) }] : []), ...extra].sort((x, y) => x.at - y.at); f.sound = null; delete f.quiet; }
    };
    const onCover = (i: number) => (cover && reactAt >= 0 && (i === hushAt - 1 || i === hushAt || i === reactAt) ? reactAt : -1);
    // fall 1: the first fall's beat (the falls bout's nearfall)
    const nf = frames.findIndex((f) => f.frame === 'nearfall');
    let after = -1;
    if (nf >= 0) {
      const r = onCover(nf);
      if (r >= 0) put(r, 1, COVER.pencil, false); else put(nf, 1, hitAt(frames[nf]!), true);
      after = r >= 0 ? r : nf;
    }
    const decided = m.falls !== '1-1';
    const deciding = decided ? order.length : 0; // 2-0's second fall and 2-1's third decide the bout
    // a fall that only ties it: the taker's first beat after fall 1 (the winner's comeback first), else the next beat
    if (after >= 0 && order.length >= 2 && deciding !== 2) {
      const taker = order[1]!;
      let i = taker === W ? frames.findIndex((f, k) => k > after && f.frame === 'comeback' && f.a === taker) : -1;
      if (i < 0) i = frames.findIndex((f, k) => k > after && f.a === taker);
      if (i < 0 && after + 1 < frames.length) i = after + 1;
      if (i >= 0 && !frames[i]!.mark) put(i, 2, hitAt(frames[i]!), true);
    }
    // the deciding fall: the closing count, or the cover that replaced it; none on a DQ or a painted finish
    if (deciding > 0 && after >= 0) {
      const last = frames.length - 1, f = frames[last]!;
      const fall = deciding as 2 | 3;
      if (last > after && !f.mark) {
        if (cover?.replace && last === reactAt) put(last, fall, COVER.pencil, false);
        // The short count hits at 98, 503 and 908 ms. The picture's own hit is only 228 ms.
        else if (f.frame === 'count') put(last, fall, 1020, false);
      }
    }
  }
  // Ordinary counts must fit inside their own pictures. The Regulars have their own longer sequence.
  frames.forEach((f, i) => {
    const near = f.frame === 'nearfall' && !f.mark && frames[i + 1]?.frame !== 'crowd-hush';
    if (near || f.frame === 'count') f.cues = [{ at: 0, sound: near ? 'count-2' : 'count-fast' }, ...(f.cues ?? [])];
  });
  return frames;
}

export function planShow(input: ShowInput, sounds: Record<FlashId, string>, resultLine: (m: MatchLine) => string, noteLine?: (m: MatchLine) => string | null): ShowPlan {
  const { night, nightIndex, week } = input;
  const last = night.matches.length - 1;
  const bouts: ShowBout[] = [], said = new Set<string>();
  /** What the front row saw at the finish, never in words the night has already used while there are others (I534). */
  const witness = (m: MatchLine, crowd: Ending['reaction'], index: number): string | undefined => {
    const all = decisionLines(m, crowd === 'pop' || crowd === 'boos' ? crowd : null), fresh = all.filter((x) => !said.has(x.id)), from = fresh.length ? fresh : all;
    const line = from[fnv1a(`${week}:${nightIndex}:${index}:hand`) % from.length];
    if (line) said.add(line.id);
    return line?.text;
  };
  night.matches.forEach((m, index) => {
    if (!m.ids) return;
    const ids: [string, string] = [m.ids[0], m.ids[1]];
    const finish = input.finishBout === index;
    const tier = index === last || finish ? 'main' : index === last - 1 ? 'semi' : 'under';
    const winnerId = m.winner === null ? null : winnerIdOf(m);
    const W = winnerId !== null && ids.includes(winnerId) ? winnerId : null;
    const ending = endingFor(m, W, input.sides);
    const tell = (go: number): { kept: Beat3[]; crowdOk: boolean } => {
      const rnd = mulberry32(fnv1a(`${week}:${nightIndex}:${index}${go ? `:${go}` : ''}`));
      const { beats: story, crowdOk } = storyOf(m, ids, tier, finish, input.sellout, rnd, ending.pin, bouts.at(-1)?.frames.map((f) => f.frame).filter(isWide), go % 2 === 1);
      let kept: Beat3[] = [{ frame: 'bell' as FlashId, a: ids[0], b: ids[1] }, ...story].filter((f) => input.canDraw(f.frame, f.a, f.b));
      // The disqualified wrestler holds on at the bell. Protect that picture through trimming.
      const witnessed = m.scene === 'break-1' && m.scene === sceneFor(m) && kept.at(-1)?.frame === 'hold' && kept.at(-1)?.a !== W;
      if (W !== null && !witnessed) {
        for (;;) {
          let i = kept.length - 1;
          while (i >= 0 && !isWide(kept[i]!.frame)) i--;
          if (i < 0 || kept[i]!.a === W) break;
          kept = kept.filter((_, j) => j !== i);
        }
      }
      return { kept, crowdOk };
    };
    // Told the first way that neither man's last two shows used; his last show's way counts for more than the one before it.
    const past = ids.map((id) => ({ id, routes: lastRoutes(input.seen ?? [], id) }));
    const worn = (frames: readonly Beat3[]) => past.reduce((sum, { id, routes }) => { const at = routes.indexOf(routeOf(frames, id)); return sum + (at < 0 ? 0 : 2 - at); }, 0);
    let { kept, crowdOk } = tell(0);
    for (let go = 1, least = worn(kept); least > 0 && go < TELLINGS; go++) {
      const other = tell(go), again = worn(other.kept);
      if (again < least) { ({ kept, crowdOk } = other); least = again; }
    }
    const foul = kept.some(f => f.frame === 'cheat');
    const calls = callsFor(m, index === last);
    const note = noteLine?.(m);
    const plain = kept.map((f): ShowFrame => {
      // Counts start with the picture. A crowd insert alone never decides the house's response.
      const sound = f.frame === 'nearfall' || f.frame === 'count' || f.frame === 'crowd' ? null
        : f.frame === 'lockup' ? 'effort' : f.frame === 'cheat' ? 'rope'
          : f.frame === 'comeback' ? (foul ? null : 'rope') : sounds[f.frame] ?? null;
      return { frame: f.frame, a: f.a, b: f.b, ms: msOf(f.frame), sound, ...(input.thin && sound && CROWD_SOUNDS.has(sound) ? { quiet: true as const } : {}) };
    });
    bouts.push({
      index, ids, ending,
      title: index === last ? 'Main event' : `Bout ${index + 1} of ${night.matches.length}`,
      frames: coverPass(plain, { m, ids, W, tier, crowdOk, finish, input, sounds }),
      finish, result: resultLine(m), ...(note ? { note } : {}), calls, ...(index === last || calls.crowned ? { big: true as const } : {}), caption: witness(m, ending.reaction, index), captionAtBell: m.scene === 'decision-1',
      slip: isFallsBout(m) && !m.broken ? { order: fallOrder(m), time: m.falls === '1-1' } : null,
    });
  });
  return { bouts, thin: input.thin, soundSeed: fnv1a(`${week}:${nightIndex}:sound`) };
}

/** The shows before this one, planned again in order so each knows the ones before it, newest first (I547). Nothing about them is saved. */
export const showsBefore = (shows: readonly ShowInput[], sounds: Record<FlashId, string>): ShowPlan[] =>
  shows.reduce<ShowPlan[]>((seen, show) => [planShow({ ...show, seen }, sounds, () => ''), ...seen], []);

/** How long a bout's result stays up. */
export const resultMs = (b: Pick<ShowBout, 'note'>): number => RESULT_MS + (b.note ? NOTE_MS : 0);

export function showTimeline(plan: ShowPlan, finishMs: number): Beat[] {
  const out: Beat[] = [{ at: 0, kind: 'open' }];
  let t = OPEN_MS;
  plan.bouts.forEach((b, bout) => {
    if (bout > 0) t += GAP_MS;
    out.push({ at: t, kind: 'bout', bout });
    b.frames.forEach((f, frame) => { out.push({ at: t, kind: 'frame', bout, frame }); t += f.ms; });
    if (b.finish) { out.push({ at: t, kind: 'finish', bout }); t += finishMs; }
    out.push({ at: t, kind: 'result', bout });
    t += resultMs(b);
  });
  out.push({ at: t, kind: 'end' });
  return out;
}

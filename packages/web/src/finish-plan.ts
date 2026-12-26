import { withPose, type Pose } from './ringside-poses';
/**
 * The painted finish's plan (pure): from a ring moment's two wrestlers and the shipped index, the files to load and the
 * draw steps for the moment painting and the result painting, or the reason to fall back to the pixel shot. The steps
 * follow the art's composite method: base, react, then each figure whole in `order` (the referee as ink only; a
 * wrestler as ink, skin, trunks, head, over, over-skin, over-trunks), ropes, and the cage last.
 */
import type { FlashHead, FlashIndex } from './flash-index';
import type { House, MomentKind, RingMoment } from './moment';

export interface Rect { x: number; y: number; w: number; h: number }
/** `at`: top-left on the 720 x 432 canvas. */
export interface Layer { file: string; src: Rect; at: [number, number] }
export type Build = 'light' | 'heavy' | 'giant' | 'lean' | 'strong';
export interface FigureBuild {
  ink: Layer; skin?: Layer; trunks?: Layer; over?: Layer; overSkin?: Layer; overTrunks?: Layer; /** This body's own part that lies over both bodies (I512). */ front?: Layer; frontSkin?: Layer;
  tone?: 'a' | 'b';
  head: { chin: [number, number]; crown: [number, number]; rotate: number; shade: number; light: 'left' | 'right' };
}
export interface Painting {
  id: string; hit: number; order: ('a' | 'b' | 'ref')[]; base: Layer; thin?: Layer; react: Layer; ropes: Layer; cage?: Layer;
  ref: Layer; figures: { a: Partial<Record<Build, FigureBuild>>; b: Partial<Record<Build, FigureBuild>> };
}
export interface Head { file: string; src: Rect; chin: [number, number]; crown: [number, number]; skin: string; mask?: string; side?: 'a' | 'b'; /** The skin tone an inked head was painted in. */ tone?: string }
/** Each side has its own drawing. Keep the portrait's skin and mask swatches on either side. */
export const inkHead = (head: Head, { strain, ...ink }: FlashHead, side: 'a' | 'b', straining = false): Head =>
  ({ ...head, ...ink, ...(straining && strain ? { file: strain } : {}), src: ink.src[side], side });
/**
 * Who strains in a drawing (I536): the one in trouble or beaten, who is always `b`, and both in a tie-up or a bout called
 * off. A portrait that smiles would otherwise grin in a chokehold. The man on top keeps his own face.
 */
export const strains = (id: string, side: 'a' | 'b'): boolean => side === 'b' || /^(lockup|called_off)/.test(id);
export interface FinishIndex { version: 1; size: [720, 432]; paintings: Record<string, Painting | { same: string; hit: number }>; heads: Record<string, Head> }

export interface Fighter { id: string; build: Build; head: string /* portrait stem */; trunks: string /* hex */ }
export interface FinishInput { kind: MomentKind; a: Fighter; b: Fighter; house: House; cage: boolean }
export type DrawStep =
  | { op: 'layer'; layer: Layer; fadeAt?: number }
  | { op: 'tint'; layer: Layer; colour: string; skin?: true }
  | { op: 'head'; head: Head; fallback?: Head; inkRotate?: number; place: FigureBuild['head'] };
export interface PaintingPlan { id: string; steps: DrawStep[]; pose?: Pose }
/** The cage every cage match shares. Its file sits with the finishes, whichever picture it is laid over. */
export const cageLayer = (index: FinishIndex): Layer | null =>
  Object.values(index.paintings).map(p => 'cage' in p ? p.cage : undefined).find(x => !!x) ?? null;
export interface FinishFiles {
  files: string[];
  strips: { file: string; fallback: string }[];
}
export type FinishPlan = FinishFiles & { ok: true; moment: PaintingPlan; result: PaintingPlan } | { ok: false; reason: string };

const WOMEN: readonly Build[] = ['lean', 'strong'];
export const isWomen = (b: Build) => WOMEN.includes(b);

type Resolved = { painting: Painting; hit: number };
const resolve = (index: FinishIndex, id: string): Resolved | null => {
  const p = index.paintings[id];
  if (!p) return null;
  if ('same' in p) {
    const s = index.paintings[p.same];
    return s && !('same' in s) ? { painting: s, hit: p.hit } : null;
  }
  return { painting: p, hit: p.hit };
};

interface Dressed { fighter: Fighter; head: Head; trunks: string; strip?: FlashHead }

// The crown already sets the lean. A long inked nape needs less extra turn than a cropped portrait,
// especially on the two standing figures either side of the referee. Keep the original angles on the mat.
function inkTurn(id: string, side: 'a' | 'b', build: Build, rotate: number): number {
  if (id === 'called_off-1') return side === 'b' ? 5 : build === 'giant' ? -6 : -5;
  if (id === 'called_off-2') return side === 'b' ? 6 : -1;
  if (side === 'b') return rotate;
  switch (id) {
    case 'decisive-1': return build === 'giant' ? -7 : -5;
    case 'belt-1': return 0;
    case 'knee-1': return 3;
    case 'slam-1': return build === 'giant' ? 6 : 9;
    default: return rotate;
  }
}

function paint(r: Resolved, input: FinishInput, who: { a: Dressed; b: Dressed }, fade: boolean): PaintingPlan | string {
  const { painting: p } = r;
  const steps: DrawStep[] = [];
  let base = p.base;
  if (input.house === 'light') {
    if (!p.thin) return 'no thin house';
    base = p.thin;
  }
  if (input.cage && !p.cage) return 'no cage';
  steps.push({ op: 'layer', layer: base });
  steps.push(fade ? { op: 'layer', layer: p.react, fadeAt: r.hit } : { op: 'layer', layer: p.react });
  for (const s of p.order) {
    if (s === 'ref') { steps.push({ op: 'layer', layer: p.ref }); continue; }
    const d = who[s];
    const f = p.figures[s][d.fighter.build];
    if (!f) return `no ${s} ${d.fighter.build} in ${p.id}`;
    const tone = who[f.tone ?? s];
    steps.push({ op: 'layer', layer: f.ink });
    if (f.skin) { steps.push({ op: 'layer', layer: f.skin }); steps.push({ op: 'tint', layer: f.skin, colour: d.head.skin, skin: true }); }
    if (f.trunks) { steps.push({ op: 'layer', layer: f.trunks }); steps.push({ op: 'tint', layer: f.trunks, colour: d.trunks }); }
    steps.push({ op: 'head', place: f.head, ...(d.strip
      ? { head: inkHead(d.head, d.strip, s, strains(p.id, s)), inkRotate: inkTurn(p.id, s, d.fighter.build, f.head.rotate), fallback: d.head }
      : { head: d.head }) });
    if (f.over) steps.push({ op: 'layer', layer: f.over });
    if (f.overSkin) { steps.push({ op: 'layer', layer: f.overSkin }); steps.push({ op: 'tint', layer: f.overSkin, colour: tone.head.skin, skin: true }); }
    if (f.overTrunks) { steps.push({ op: 'layer', layer: f.overTrunks }); steps.push({ op: 'tint', layer: f.overTrunks, colour: tone.trunks }); }
  }
  steps.push({ op: 'layer', layer: p.ropes });
  if (input.cage && p.cage) steps.push({ op: 'layer', layer: p.cage });
  return withPose({ id: p.id, steps }, who.a, who.b, input.house === 'light', input.cage ? p.cage : undefined, r.hit * 1000, input.kind + (fade ? '-1' : '-2'));
}

const filesOf = (steps: DrawStep[], into: Set<string>) => {
  for (const s of steps) {
    if (s.op !== 'head') into.add(s.layer.file);
    else if (!s.fallback) into.add(s.head.file);
  }
};

export function planFinish(input: FinishInput, index: FinishIndex, ink?: FlashIndex['heads']): FinishPlan {
  const strips = new Map<string, string>();
  const dress = (f: Fighter): Dressed | string => {
    const head = index.heads[f.head];
    if (!head) return `no head for ${f.head}`;
    const strip = ink?.[f.head];
    return { fighter: f, head, trunks: head.mask ?? f.trunks, ...(strip ? { strip } : {}) };
  };
  const a = dress(input.a);
  if (typeof a === 'string') return { ok: false, reason: a };
  const b = dress(input.b);
  if (typeof b === 'string') return { ok: false, reason: b };
  if (isWomen(input.a.build) !== isWomen(input.b.build)) return { ok: false, reason: 'mixed divisions' };
  const who = { a, b };
  const plans: PaintingPlan[] = [];
  for (const n of [1, 2]) {
    const id = `${input.kind}-${n}`;
    const r = resolve(index, id);
    if (!r) return { ok: false, reason: `no painting ${id}` };
    const plan = paint(r, input, who, n === 1);
    if (typeof plan === 'string') return { ok: false, reason: plan };
    plans.push(plan);
  }
  const files = new Set<string>();
  for (const p of plans) {
    filesOf(p.steps, files);
    for (const s of p.steps) if (s.op === 'head' && s.fallback) strips.set(s.head.file, s.fallback.file);
  }
  return { ok: true, files: [...files], strips: Array.from(strips, ([file, fallback]) => ({ file, fallback })), moment: plans[0]!, result: plans[1]! };
}

/** The two fighters of a moment: winner as `a` (called off: the billed first), or null when either has a drawn face. */
export function fightersOf(m: RingMoment, look: (id: string) => { build: Build; head: string | null; trunks: string }): { a: Fighter; b: Fighter } | null {
  const [ia, ib] = m.winner !== null && m.loser !== null ? [m.winner, m.loser] : [m.ids[0], m.ids[1]];
  const one = (id: string): Fighter | null => {
    const l = look(id);
    return l.head === null ? null : { id, build: l.build, head: l.head, trunks: l.trunks };
  };
  const a = one(ia);
  const b = one(ib);
  return a && b ? { a, b } : null;
}

/** The index the build embedded as `#finish-data`; null when absent or unreadable. */
export function readFinishIndex(doc: { getElementById(id: string): { textContent: string | null } | null } | null): FinishIndex | null {
  try {
    const text = doc?.getElementById('finish-data')?.textContent;
    if (!text) return null;
    const d = JSON.parse(text) as Partial<FinishIndex> | null;
    if (d?.version !== 1 || !d.paintings || !d.heads) return null;
    for (const [key, head] of Object.entries(d.heads)) {
      if (/^[a-f0-9]{8}$/.test(head.file)) head.file = 'head-' + key + '.' + head.file + '.webp';
    }
    return d as FinishIndex;
  } catch {
    return null;
  }
}

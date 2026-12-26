import { withPose } from './ringside-poses';
/**
 * One flash frame for two fighters (the match-show plan, Task 3): the finishes' draw steps, drawn unchanged by
 * `drawPainting`. A wide frame lays base (thin for a thin house), react, then each figure whole in `order` as the
 * painted finish does, the arm one figure lays over both, ropes, and the cage last; an insert lays base then each fighter's part (b first, so the striking a is on top), the women's version for
 * women. `a` is the side on top at that beat.
 * Painted fallback heads live in the finishes' folder (`heads`), all ink in the flashes' (`files`). The cage layer comes
 * from the caller and its file is in neither list, the caller loads it.
 */
import type { FlashFrame, FlashIndex } from './flash-index';
import type { House } from './moment';
import { inkHead, isWomen, strains, type DrawStep, type Fighter, type FinishIndex, type Head, type Layer, type PaintingPlan } from './finish-plan';

export type FlashPlan =
  | { ok: true; plan: PaintingPlan; burst: Layer | null; files: string[]; heads: string[]; ink?: string[]; /** The hit as a fraction of the frame's time. */ hit?: number }
  | { ok: false; reason: string };

interface Dressed { fighter: Fighter; head: Head; trunks: string }

interface FlashOptions {
  thin: boolean; cage: Layer | null;
  ink?: FlashIndex['heads'];
  /** Only an unreadable strip permits a painted substitute. A pending strip is required. */
  failed?: (file: string) => boolean;
}

export function planFlash(frame: FlashFrame, a: Fighter, b: Fighter, heads: FinishIndex['heads'], o: FlashOptions): FlashPlan {
  const dress = (f: Fighter): Dressed | string => {
    const head = heads[f.head];
    return head ? { fighter: f, head, trunks: head.mask ?? f.trunks } : `no head for ${f.head}`;
  };
  const da = dress(a);
  if (typeof da === 'string') return { ok: false, reason: da };
  const db = dress(b);
  if (typeof db === 'string') return { ok: false, reason: db };
  const women = isWomen(a.build);
  if (women !== isWomen(b.build)) return { ok: false, reason: 'mixed divisions' };
  const who = { a: da, b: db };

  const steps: DrawStep[] = [];
  const files = new Set<string>();
  const headFiles = new Set<string>();
  const strips = new Set<string>();
  const layer = (l: Layer) => steps.push({ op: 'layer', layer: l });
  const tinted = (l: Layer | undefined, colour: string, skin = false) => {
    if (!l) return;
    layer(l);
    steps.push({ op: 'tint', layer: l, colour, ...(skin ? { skin: true as const } : {}) });
  };
  layer(o.thin && frame.thin ? frame.thin : frame.base);
  if (frame.kind === 'wide') {
    if (frame.react) layer(frame.react);
    for (const s of frame.order ?? []) {
      if (s === 'ref') { if (frame.ref) layer(frame.ref); continue; }
      const d = who[s];
      const f = frame.figures?.[s][d.fighter.build];
      if (!f) return { ok: false, reason: `no ${s} ${d.fighter.build} in ${frame.id}` };
      const tone = who[f.tone ?? s];
      layer(f.ink);
      tinted(f.skin, d.head.skin, true);
      tinted(f.trunks, d.trunks);
      const ink = o.ink?.[d.fighter.head];
      let head = d.head;
      const drawn = ink && inkHead(d.head, ink, s, strains(frame.id, s));
      if (drawn && !o.failed?.(drawn.file)) {
        head = drawn;
        strips.add(drawn.file);
        files.add(drawn.file);
      } else {
        headFiles.add(head.file);
      }
      steps.push({ op: 'head', head, place: f.head });
      if (f.over) layer(f.over);
      tinted(f.overSkin, tone.head.skin, true);
      tinted(f.overTrunks, tone.trunks);
    }
    // With both bodies down, the arm that lies over the other man's, whole and in its own colour.
    for (const s of ['a', 'b'] as const) {
      const f = frame.figures?.[s][who[s].fighter.build];
      if (!f?.front) continue;
      layer(f.front);
      tinted(f.frontSkin, who[s].head.skin, true);
    }
    if (frame.ropes) layer(frame.ropes);
    if (o.cage) layer(o.cage);
  } else {
    for (const s of ['b', 'a'] as const) {
      const p = frame.parts?.[s];
      const part = women ? (p?.w ?? p) : p;
      if (!part) continue;
      layer(part.ink);
      tinted(part.skin, who[s].head.skin, true);
      tinted(part.trunks, who[s].trunks);
    }
  }

  for (const s of steps) if (s.op !== 'head') files.add(s.layer.file);
  if (o.cage) files.delete(o.cage.file);
  return { ok: true, plan: withPose({ id: frame.id, steps }, da, db, o.thin, o.cage ?? undefined), burst: null, files: [...files], heads: [...headFiles], ink: [...strips], hit: frame.hit };
}

/** The hall before the first bell: the house, and what's laid over it when a sold-out crowd gets to its feet. */
export interface HallPlan { house: PaintingPlan; up: PaintingPlan | null; files: string[] }

/** The same drawn house the matches are fought in, with nobody in the ring yet (I537). `f` is a wide frame: its thin house on a thin night, and its front rows standing for a sellout, behind the ropes. */
export function planHall(f: FlashFrame, state: House): HallPlan {
  const lay = (id: string, ...layers: (Layer | undefined)[]): PaintingPlan => ({ id, steps: layers.flatMap((layer) => (layer ? [{ op: 'layer' as const, layer }] : [])) });
  return { house: lay('hall', state === 'light' ? f.thin ?? f.base : f.base, f.ropes), up: state === 'sellout' && f.react ? lay('hall-up', f.react, f.ropes) : null, files: [f.base.file] };
}

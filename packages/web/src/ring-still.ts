/** One ringside photograph for the booking desk, the bill and the paper (I479). */
import type { FinishType } from '@payoff/engine';
import { h } from './dom';
import { drawPainting } from './finish-draw';
import { finishBase, loadDrawing, loadImages } from './finish-load';
import { cageLayer, planFinish, type Fighter, type FinishIndex, type PaintingPlan } from './finish-plan';
import { flashBase, type FlashIndex } from './flash-index';
import { pictureIn } from './image-load';
import { planFlash } from './flash-plan';

/** A finish, the two locking up before one, or a new champion raising the belt. The rest are moments from the match itself. */
export type RingShot = FinishType | 'lockup' | 'belt' | 'slam' | Moment;
type Moment = 'strike' | 'hold' | 'nearfall' | 'comeback' | 'chop'; // not the mat: that close-up shows nobody's face
const MOMENTS: ReadonlySet<string> = new Set<Moment>(['strike', 'hold', 'nearfall', 'comeback', 'chop']);
/** What the night adds to a result's picture (I494): a cage match's cage, and a poor house's empty rows. */
export interface StillNight { cage?: boolean; thin?: boolean }
type Pair = readonly [Fighter, Fighter];
interface Art { finishes: FinishIndex | null; flashes: FlashIndex | null }
interface Still { view: PaintingPlan; finishes: string[]; flashes: string[] }

const ordered = (pair: Pair, top: string): Pair => pair[0].id === top ? pair : [pair[1], pair[0]];
export const stillKey = (pair: Pair, top: string, shot: RingShot, night: StillNight = {}) => JSON.stringify([shot, !!night.cage, !!night.thin, ...ordered(pair, top)]);

/** Load only this view. The flash bodies and ink strips ship in flashes, the finish bodies in finishes. */
export function planStill({ finishes, flashes }: Art, pair: Pair, top: string, shot: RingShot, night: StillNight = {}): Still | null {
  if (!finishes || !flashes) return null;
  const [a, b] = ordered(pair, top);
  if (shot === 'dirty' || shot === 'lockup' || MOMENTS.has(shot)) {
    const frame = flashes.frames[shot === 'dirty' ? 'cheat' : shot as Moment | 'lockup'];
    if (!frame) return null;
    const cage = night.cage ? cageLayer(finishes) : null;
    const p = planFlash(frame, a, b, finishes.heads, { thin: !!night.thin, cage, ink: flashes.heads });
    return p.ok ? { view: p.plan, finishes: cage ? [...p.heads, cage.file] : p.heads, flashes: p.files } : null;
  }
  const kind = shot === 'belt' ? 'belt' : shot === 'clean' || shot === 'slam' ? 'slam' : shot === 'dq' ? 'decisive' : 'called_off';
  const p = planFinish({ a, b, kind, house: night.thin ? 'light' : 'strong', cage: !!night.cage }, finishes, flashes.heads);
  if (!p.ok) return null;
  const view = shot === 'clean' ? p.result : p.moment;
  const layers = new Set<string>(), strips = new Set<string>();
  for (const step of view.steps) {
    if (step.op !== 'head') layers.add(step.layer.file);
    else (step.fallback ? strips : layers).add(step.head.file);
  }
  return { view, finishes: [...layers], flashes: [...strips] };
}

async function layersFor(p: Still) {
  const base = finishBase(location), flash = flashBase(location);
  const pose = loadDrawing([p.view], base, flash);
  if (pose) return pose;
  const [layers, heads] = await Promise.all([loadImages(p.finishes, base), loadImages(p.flashes, flash)]);
  return new Map([...layers, ...heads]);
}

// Keep the compressed stills rather than dozens of full-size canvas backing stores, and the images already on show.
// The load cache coalesces file requests. Only composition has to wait its turn.
interface Picture { blob: Promise<Blob>; boxes: Set<HTMLElement>; images: Map<HTMLImageElement, HTMLElement> }
const pictures = new Map<string, Picture>();
/** Drawings that couldn't be had this visit: the portraits stand in for them from the first frame. */
const missing = new Set<string>();
let drawing = Promise.resolve();
// One picture's files at a time, and none for a page the player has left: on a slow line, four endings asked for
// together would hold back the one on the next page. A file that hangs gives up its place, not the page's.
let asking = Promise.resolve();
const TURN_MS = 4000;
function inTurn(boxes: Set<HTMLElement>, load: () => Promise<Blob>, skipped: () => void): Promise<Blob> {
  const mine = asking.then(() => {
    if ([...boxes].some(b => b.isConnected)) return load();
    skipped();
    throw new Error('Nobody is looking at this picture');
  });
  asking = Promise.race([mine.then(() => {}, () => {}), asking.then(() => new Promise<void>(resolve => setTimeout(resolve, TURN_MS)))]);
  return mine;
}
const nextFrame = () => new Promise<void>(resolve => requestAnimationFrame(() => setTimeout(resolve, 0)));
async function paint(p: Still): Promise<Blob> {
  const images = await layersFor(p);
  const result = drawing.then(async () => {
    await nextFrame();
    const canvas = document.createElement('canvas');
    canvas.width = 720;
    canvas.height = 432;
    drawPainting(canvas.getContext('2d')!, p.view, images, { react: 1 });
    return new Promise<Blob>((resolve, reject) => canvas.toBlob(blob => {
      canvas.width = 0;
      if (blob) resolve(blob);
      else reject(new Error('No ringside picture'));
    }, 'image/webp', .92));
  });
  drawing = result.then(() => {}, () => {});
  return result;
}

/** The picture for this view, asked for once. Null without its art. */
function pictureOf(pair: Pair, top: string, shot: RingShot, art: () => Art, night: StillNight | undefined, box: HTMLElement): Picture | null {
  const key = stillKey(pair, top, shot, night);
  let picture = pictures.get(key);
  if (!picture) {
    const p = planStill(art(), pair, top, shot, night);
    if (!p) return null;
    const boxes = new Set<HTMLElement>();
    const forget = () => { if (pictures.get(key) === asked) pictures.delete(key); };
    const asked: Picture = { boxes, images: new Map(), blob: inTurn(boxes, () => paint(p), forget) };
    asked.blob.then(() => boxes.clear(), forget);
    picture = asked;
  }
  picture.boxes.add(box);
  pictures.delete(key);
  pictures.set(key, picture);
  if (pictures.size > 64) pictures.delete(pictures.keys().next().value!);
  return picture;
}

/** Make a picture ahead of the page that shows it (I513). */
export function warmStill(pair: Pair, top: string, shot: RingShot, art: () => Art): void {
  if (location.protocol === 'file:' || pair.some(f => !f.head)) return;
  pictureOf(pair, top, shot, art, undefined, document.body)?.blob.catch(() => { /* The page that needs it asks again. */ });
}

async function put(box: HTMLElement, picture: Picture): Promise<void> {
  const blob = await picture.blob;
  picture.boxes.delete(box);
  if (!box.isConnected) return;
  const image = new Image();
  image.alt = '';
  image.dataset.art = box.dataset.shot;
  image.src = URL.createObjectURL(blob);
  try {
    await image.decode();
    if (!box.isConnected) return;
    for (const [old, frame] of picture.images) if (!frame.isConnected) picture.images.delete(old);
    picture.images.set(image, box);
    box.replaceChildren(image);
    if (box.classList.contains('waiting')) pictureIn(image);
    box.classList.remove('waiting');
  } finally { URL.revokeObjectURL(image.src); }
}

/** Images that changed frames in this redraw: a second frame for the same view makes its own. */
const moved = new Set<HTMLImageElement>();
/** A press builds the page again. The image on show moves to the new frame, so it never leaves the screen. */
function takeDrawn(picture: Picture | undefined, box: HTMLElement): boolean {
  for (const [image, from] of picture?.images ?? []) {
    if (moved.has(image)) continue;
    if (!moved.size) void nextFrame().then(() => moved.clear());
    moved.add(image);
    picture!.images.set(image, box);
    box.replaceChildren(image);
    // A frame that stays on the page, beside the new one, gets another copy.
    void nextFrame().then(() => (from.isConnected && !from.firstChild ? put(from, picture!) : undefined)).catch(() => {});
    return true;
  }
  return false;
}

/** How long a plain frame waits for its drawing before the two portraits stand in. */
const STAND_IN_MS = 4000;
/** The drawing, or two portraits where it can't be had, including offline in the single file. No art work during a press. */
export function ringStill(pair: Pair, top: string, shot: RingShot, portrait: (id: string) => Node, art: () => Art, night?: StillNight): HTMLElement {
  const box = h('span', { class: 'ring-still', 'aria-hidden': 'true', 'data-top': top, 'data-shot': shot },
    pair.map(f => h('span', { class: f.id === top || shot === 'draw' || shot === 'lockup' ? '' : 'down' }, portrait(f.id))));
  if (location.protocol === 'file:' || pair.some(f => !f.head)) return box;
  const key = stillKey(pair, top, shot, night);
  if (takeDrawn(pictures.get(key), box)) return box;
  if (!missing.has(key)) box.classList.add('waiting');
  const standIn = () => box.classList.remove('waiting');
  setTimeout(standIn, STAND_IN_MS);
  void nextFrame().then(async () => {
    if (!box.isConnected) return;
    const picture = pictureOf(pair, top, shot, art, night, box);
    if (!picture) { standIn(); return; }
    await put(box, picture);
    missing.delete(key);
  }).catch(() => { if (box.isConnected) missing.add(key); standIn(); });
  return box;
}

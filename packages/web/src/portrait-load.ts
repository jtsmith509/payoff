/// <reference lib="dom" />
import { paintedBust, portraitPainting, type PaintedRef, type PendingPortrait, type PortraitPart } from './art';
import { imageLoader, pictureIn, sceneIn } from './image-load';
import { artBase } from './finish-load';

export function portraitBase(loc: { hostname: string; pathname?: string }): string {
  return artBase(loc, 'portraits');
}

/** A pending bust can borrow a head already in the visit, without requesting another file. */
export function portraitLoader(base: string, repaint: () => void) {
  const load = imageLoader(repaint);
  return (ref: PaintedRef | null, part: PortraitPart): PaintedRef | PendingPortrait | null => {
    if (!ref) return null;
    const picture = load(base + ref[part]);
    if (picture === null) return null;
    if (picture === undefined) {
      if (part === 'bust' && load(base + ref.head, false)) return { pending: true, preview: base + ref.head };
      return { pending: true };
    }
    return { key: ref.key, head: base + ref.head, bust: base + ref.bust };
  };
}

/** Home can use a preview. The television waits for the complete scene. */
type BustView = (url: string | null, waiting: boolean) => HTMLElement;
const bustViews = new WeakMap<HTMLElement, { draw: BustView; preview?: string }>();
export function withBust(id: string | undefined, draw: BustView): HTMLElement {
  const file = id ? paintedBust(id) : null;
  if (!file || typeof file === 'string') return draw(file, false);
  const node = draw(file.preview ?? null, true);
  node.dataset.waitBust = id!;
  bustViews.set(node, { draw, preview: file.preview });
  return node;
}

/** Only touch pictures still on the current screen. Leave controls, scroll containers and the game alone. */
export function repaintPortraits(): void {
  document.querySelectorAll<HTMLElement>('[data-wait-bust]').forEach(node => {
    const id = node.dataset.waitBust!;
    const file = paintedBust(id);
    const view = bustViews.get(node);
    if (!view || (file && typeof file !== 'string' && file.preview === view.preview)) return;
    const next = withBust(id, view.draw);
    node.replaceWith(next);
    if (next.matches('img')) pictureIn(next);
    else sceneIn(next.querySelector('.tv-parlor-art') ?? next, node.querySelector('[data-ground]'));
  });
  document.querySelectorAll<SVGGElement>('g[data-wait-face]').forEach(group => {
    const { waitFace, faceSize, faceStyle, options } = group.dataset;
    const svg = group.ownerSVGElement;
    if (!svg || !waitFace || (faceStyle !== 'face' && faceStyle !== 'heel' && faceStyle !== 'ink')) return;
    const painting = portraitPainting(waitFace, Number(faceSize), faceStyle, JSON.parse(options!));
    if (painting.pending && (!painting.preview || group.querySelector('image'))) return;
    if (painting.key) svg.dataset.portrait = painting.key;
    if (painting.flat && faceStyle === 'ink') svg.setAttribute('viewBox', '12 8 40 40');
    group.outerHTML = painting.body;
    const image = svg.querySelector('image');
    if (image) pictureIn(image);
  });
}

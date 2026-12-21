/// <reference lib="dom" />
import { paintedBust, portraitPainting, type PaintedRef, type PortraitPart } from './art';
import { imageLoader } from './image-load';
import { artBase } from './finish-load';

export function portraitBase(loc: { hostname: string; pathname?: string }): string {
  return artBase(loc, 'portraits');
}

/** One visit, including prefetches. An Image rejects even a 200 HTML fallback from the Worker. */
export function portraitLoader(base: string, repaint: () => void) {
  const load = imageLoader(repaint);
  return (ref: PaintedRef | null, part: PortraitPart): PaintedRef | null => {
    if (!ref || !load(base + ref[part])) return null;
    return { key: ref.key, head: base + ref.head, bust: base + ref.bust };
  };
}

/** Home and the TV set frame a whole bust. Keep their drawing instructions only as long as the node lives. */
type BustView = (url: string | null) => HTMLElement;
const bustViews = new WeakMap<HTMLElement, BustView>();
export function withBust(id: string | undefined, draw: BustView): HTMLElement {
  const url = id ? paintedBust(id) : null;
  const node = draw(url);
  if (id && !url) {
    node.dataset.waitBust = id;
    bustViews.set(node, draw);
  }
  return node;
}

/** Only touch pictures still on the current screen. Leave controls, scroll containers and the game alone. */
export function repaintPortraits(): void {
  document.querySelectorAll<HTMLElement>('[data-wait-bust]').forEach(node => {
    const url = paintedBust(node.dataset.waitBust!);
    const draw = bustViews.get(node);
    if (url && draw) node.replaceWith(draw(url));
  });
  document.querySelectorAll<SVGGElement>('g[data-wait-face]').forEach(group => {
    const { waitFace, faceSize, faceStyle } = group.dataset;
    const svg = group.ownerSVGElement;
    if (!svg || !waitFace || (faceStyle !== 'face' && faceStyle !== 'heel' && faceStyle !== 'ink')) return;
    const painting = portraitPainting(waitFace, Number(faceSize), faceStyle);
    if (!painting) return;
    svg.dataset.portrait = painting.key;
    if (faceStyle === 'ink') {
      svg.setAttribute('viewBox', '0 0 64 64');
      group.innerHTML = painting.body;
      delete group.dataset.waitFace;
    } else {
      svg.innerHTML = painting.body;
    }
  });
}

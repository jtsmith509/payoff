/// <reference lib="dom" />
import { imageLoader } from './image-load';

/** Keep the drawing while any file it needs is pending. Repaint only pictures still on this screen. */
export function sceneLoader(repaintBackgrounds: () => void) {
  const views = new Map<HTMLElement, { draw: () => string; files: string[] }>();
  let waiting: string[] | undefined;
  const load = imageLoader(() => {
    repaintBackgrounds();
    for (const [node, view] of views) {
      if (node.isConnected && view.files.some(url => load(url) === undefined)) continue;
      views.delete(node);
      if (node.isConnected && view.files.some(url => load(url))) node.innerHTML = view.draw();
    }
  });

  function ready(url: string): boolean {
    if (url.startsWith('data:')) return true;
    const image = load(url);
    if (image === undefined) waiting?.push(url);
    return !!image;
  }

  // The drawing asks for the files it actually uses, including the selected variant and visible layers.
  function svg(draw: () => string, cls: string): HTMLElement {
    const node = document.createElement('span');
    node.className = cls;
    const files: string[] = [];
    waiting = files;
    try { node.innerHTML = draw(); } finally { waiting = undefined; }
    if (files.length) views.set(node, { draw, files });
    return node;
  }
  return { ready, svg };
}

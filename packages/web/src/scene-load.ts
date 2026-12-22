/// <reference lib="dom" />
import { imageLoader, sceneIn } from './image-load';

type View = { draw: () => string; files: string[]; extra?: { url: string; image: string } };

/** Repaint a waiting scene once, after its required files settle. A decoration can arrive independently. */
export function sceneLoader(repaintBackgrounds: () => void) {
  const views = new Map<HTMLElement, View>();
  let current: View | undefined;
  const load = imageLoader(() => {
    repaintBackgrounds();
    for (const [node, view] of views) {
      if (!node.isConnected) { views.delete(node); continue; }
      if (view.files.some(url => load(url) === undefined)) continue;
      if (view.files.length) {
        const ground = node.querySelector('[data-ground]');
        render(node, view.draw);
        sceneIn(node, ground);
      } else if (view.extra) {
        const { url, image } = view.extra;
        const ready = load(url);
        if (ready === undefined) continue;
        const slot = node.querySelector('[data-extra]');
        if (slot) slot.outerHTML = ready ? image : '';
        views.delete(node);
      }
    }
  });

  function ready(url: string, extra?: string): boolean | undefined {
    if (url.startsWith('data:')) return true;
    const image = load(url);
    if (image !== undefined) return !!image;
    if (current) {
      if (extra) current.extra = { url, image: extra };
      else current.files.push(url);
    }
    return undefined;
  }

  function render(node: HTMLElement, draw: () => string): void {
    const view: View = { draw, files: [] };
    current = view;
    try { node.innerHTML = draw(); } finally { current = undefined; }
    if (view.files.length || view.extra) views.set(node, view);
    else views.delete(node);
  }

  function svg(draw: () => string, cls: string): HTMLElement {
    const node = document.createElement('span');
    node.className = cls;
    render(node, draw);
    return node;
  }
  return { ready, svg };
}

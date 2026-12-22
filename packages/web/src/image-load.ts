/// <reference lib="dom" />
/** One visit, including prefetches. An Image rejects even a 200 HTML fallback from the Worker. */
export function imageLoader(repaint: () => void) {
  const pending = new Set<string>();
  const settled = new Map<string, HTMLImageElement | null>();
  let queued = false;
  function settle(url: string, image: HTMLImageElement | null) {
    pending.delete(url);
    settled.set(url, image);
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      repaint();
    });
  }
  // undefined while loading, null on failure. Keep the image alive for later draws.
  return (url: string, start = true): HTMLImageElement | null | undefined => {
    if (settled.has(url)) return settled.get(url);
    if (start && !pending.has(url)) {
      pending.add(url);
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => settle(url, img.naturalWidth > 0 ? img : null);
      img.onerror = () => settle(url, null);
      img.src = url;
    }
    return undefined;
  };
}

/** Only called when a waiting picture changes in place. Warm renders never start an animation. */
export function pictureIn(node: Element, ground?: string): void {
  if (document.documentElement.dataset.motion !== 'on') return;
  const options = { id: 'picture-in', duration: 200, easing: 'ease-out' };
  if (ground) {
    // A constant-size inset covers only the CSS background. Keep the frame's own shadows.
    const cover = 'inset 0 0 0 100vmax ';
    node.animate({ boxShadow: [cover + ground, cover + 'transparent'] }, { ...options, composite: 'add' });
  } else {
    node.animate({ opacity: [0, 1] }, options);
  }
}

/** Keep the same ground behind a whole painting until the last frame of its fade. */
export function sceneIn(node: Element, ground: Element | null): void {
  const svg = node.querySelector('svg.painted');
  const colour = ground?.querySelector('rect')?.getAttribute('fill');
  if (svg && colour && document.documentElement.dataset.motion === 'on') {
    node.animate({ backgroundColor: [colour, colour] }, 200);
    pictureIn(svg);
  }
}

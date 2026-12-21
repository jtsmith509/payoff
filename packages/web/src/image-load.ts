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
  return (url: string): HTMLImageElement | null | undefined => {
    if (settled.has(url)) return settled.get(url);
    if (!pending.has(url)) {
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

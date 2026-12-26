/** The bridge (hub step 1, spec §8): DOM nodes built outside Preact, hosted in the Preact tree unchanged. */
import { useLayoutEffect, useRef } from 'preact/hooks';

/**
 * Hosts DOM nodes built outside Preact. They are moved in by a layout effect, which Preact flushes before `render`
 * returns, so the caller can focus and scroll them right after mounting.
 */
export function Legacy({ nodes }: { nodes: readonly Node[] }) {
  const el = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (!el.current) return;
    // Safari loses its place, on the page and in a panel, when the part holding the pressed button is swapped for a new one (I542).
    const places: Array<[Element, number]> = [];
    for (let at = el.current.parentElement; at; at = at.parentElement) if (at.scrollTop) places.push([at, at.scrollTop]);
    el.current.replaceChildren(...nodes);
    for (const [at, top] of places) if (at.scrollTop !== top) at.scrollTo({ top, behavior: 'instant' });
  }, [nodes]);
  return <div ref={el} style={{ display: 'contents' }} />;
}

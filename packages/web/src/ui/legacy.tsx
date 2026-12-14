/** The bridge (hub step 1, spec §8): DOM nodes built outside Preact, hosted in the Preact tree unchanged. */
import { useLayoutEffect, useRef } from 'preact/hooks';

/**
 * Hosts DOM nodes built outside Preact. They are moved in by a layout effect, which Preact flushes before `render`
 * returns, so the caller can focus and scroll them right after mounting.
 */
export function Legacy({ nodes }: { nodes: readonly Node[] }) {
  const el = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => { el.current?.replaceChildren(...nodes); }, [nodes]);
  return <div ref={el} style={{ display: 'contents' }} />;
}

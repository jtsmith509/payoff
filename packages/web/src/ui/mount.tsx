/**
 * The page's Preact root (hub step 1). `render()` in main.ts still builds today's screens as DOM nodes; `mountApp` hands
 * them to a persistent Preact tree, which puts the frame around them on every in-game screen while the screens inside
 * stay as they are.
 */
import { render } from 'preact';
import { useLayoutEffect, useRef } from 'preact/hooks';
import { Frame, type FrameProps } from './Frame';

export type { FrameBrand, FrameProps } from './Frame';

/** The current screen's nodes, built by `render()` each time; in a game (`screen` play or end), the frame's too. */
export type AppProps = { inGame: false; content: readonly Node[] } | (FrameProps & { inGame: true; content: readonly Node[] });

/** The one root, created once and kept for the life of the page: dialogs and the stale-tab screen come and go around it. */
const root = document.createElement('div');
root.id = 'frame-root';
root.style.display = 'contents';

/**
 * Hosts DOM nodes built outside Preact. They are moved in by a layout effect, which Preact flushes before `render`
 * returns, so the caller can focus and scroll them right after mounting.
 */
export function Legacy({ nodes }: { nodes: readonly Node[] }) {
  const el = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => { el.current?.replaceChildren(...nodes); }, [nodes]);
  return <div ref={el} style={{ display: 'contents' }} />;
}

function App(props: AppProps) {
  return props.inGame ? <Frame {...props} /> : <Legacy nodes={props.content} />;
}

/**
 * Mount (or update) the tree in `app`. Everything in `app` except the root goes first: the dialogs the last render
 * appended, or the stale-tab screen. The root is attached again if something replaced it.
 */
export function mountApp(app: HTMLElement, props: AppProps): void {
  for (const child of [...app.childNodes]) if (child !== root) child.remove();
  if (root.parentNode !== app) app.append(root);
  render(<App {...props} />, root);
}

/**
 * The page's Preact root (hub step 1). `render()` in main.ts still builds today's screens as DOM nodes; `mountApp` hands
 * them to a persistent Preact tree, which puts the frame around them on every in-game screen while the screens inside
 * stay as they are.
 */
import { render } from 'preact';
import { Frame, type FrameProps } from './Frame';
import { Legacy } from './legacy';

export type { FrameBrand, FrameProps } from './Frame';
export { Legacy } from './legacy';

/** The current screen's nodes, built by `render()` each time; in a game (`screen` play or end), the frame's too. */
export type AppProps = { inGame: false; content: readonly Node[] } | (FrameProps & { inGame: true; content: readonly Node[] });

/** The one root, created once and kept for the life of the page: dialogs and the stale-tab screen come and go around it. */
const root = document.createElement('div');
root.id = 'frame-root';
root.style.display = 'contents';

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

/// <reference lib="dom" />
/**
 * The Inbox's painted desk (I540). The pictures lie in `desk/` beside the site's page; page.html's `.painted` rules lay
 * them over the drawn desk. Each piece keeps its own flat color underneath, so nothing waits for a picture and nothing
 * moves when one arrives. The single-file copy has no folder and keeps the drawn desk.
 */
import files from '../art/desk/derived/index.json';
import { artBase, prefetch } from './finish-load';

type Piece = keyof typeof files;
const WIDE: readonly Piece[] = ['walnut', 'felt', 'letter', 'coffee', 'tickets', 'phone', 'ashtray'];
const NARROW: readonly Piece[] = ['walnut-narrow', 'felt-narrow', 'letter-narrow'];

/** The files a window this wide shows. */
export const deskFiles = (narrow: boolean): string[] =>
  (Object.keys(files) as Piece[]).filter((k) => !(narrow ? WIDE : NARROW).includes(k)).map((k) => files[k]);

/** Name the pictures for the page's styles. Only the site's own page has them. */
export function paintDesk(root: HTMLElement, loc: Location): void {
  if (!document.querySelector('meta[name="payoff-site"]')) return;
  const base = artBase(loc, 'desk');
  for (const [name, file] of Object.entries(files)) root.style.setProperty(`--dk-${name}`, `url("${base}${file}")`);
  root.classList.add('painted');
}

/** Bring the desk's pictures in while nothing else is happening, so the Inbox opens painted. */
export function warmDesk(): void {
  if (!document.documentElement.classList.contains('painted') || (navigator as { connection?: { saveData?: boolean } }).connection?.saveData) return;
  const load = () => prefetch(deskFiles(matchMedia('(max-width: 760px)').matches), artBase(location, 'desk'));
  if ('requestIdleCallback' in window) window.requestIdleCallback(load, { timeout: 4000 }); else setTimeout(load, 1500);
}

/** A squeezed block of the page as text. If the browser did not finish it in time, use the inflater bundled for saves. */
import { inflateSync, strFromU8 } from 'fflate';
import type { PageBlock } from './preload-page';

export function unpackBlock(block: PageBlock): string {
  if (block.expanded !== undefined) return block.expanded;
  const raw = atob(block.textContent!);
  const data = new Uint8Array(raw.length);
  for (let i = 0; i < data.length; i++) data[i] = raw.charCodeAt(i);
  return strFromU8(inflateSync(data));
}

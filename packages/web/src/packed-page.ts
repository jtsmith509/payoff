/** Restore the sheet and finish index before the game measures the page.
 * If the browser did not finish in time, use the inflater bundled for saves. */
import { inflateSync, strFromU8 } from 'fflate';
import type { PageBlock } from './preload-page';

function unpack(block: PageBlock): string {
  if (block.expanded !== undefined) return block.expanded;
  const raw = atob(block.textContent!);
  const data = new Uint8Array(raw.length);
  for (let i = 0; i < data.length; i++) data[i] = raw.charCodeAt(i);
  return strFromU8(inflateSync(data));
}

const styles = document.getElementById('style-data')!;
const sheet = document.createElement('style');
sheet.textContent = unpack(styles as PageBlock);
document.getElementById('app')!.before(sheet);
styles.remove();

const finish = document.getElementById('finish-data') as PageBlock;
finish.textContent = unpack(finish);
finish.type = 'application/json';
delete finish.expanded;

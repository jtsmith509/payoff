/** Restore the sheet, the finish index and the portrait index before the game measures the page. */
import { unpackBlock } from './packed-block';
import type { PageBlock } from './preload-page';

const styles = document.getElementById('style-data')!;
const sheet = document.createElement('style');
sheet.textContent = unpackBlock(styles as PageBlock);
document.getElementById('app')!.before(sheet);
styles.remove();

for (const id of ['finish-data', 'portrait-data']) {
  const index = document.getElementById(id) as PageBlock;
  index.textContent = unpackBlock(index);
  index.type = 'application/json';
  delete index.expanded;
}

/** Restore the sheet and finish index before the game measures the page. */
import { unpackBlock } from './packed-block';
import type { PageBlock } from './preload-page';

const styles = document.getElementById('style-data')!;
const sheet = document.createElement('style');
sheet.textContent = unpackBlock(styles as PageBlock);
document.getElementById('app')!.before(sheet);
styles.remove();

const finish = document.getElementById('finish-data') as PageBlock;
finish.textContent = unpackBlock(finish);
finish.type = 'application/json';
delete finish.expanded;

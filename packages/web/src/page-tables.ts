/** The long lists the build lifted out of the script (I505; `art/page-tables.ts`), read once, before anything asks for one. */
import { unpackBlock } from './packed-block';
import type { PageBlock } from './preload-page';

const block = document.getElementById('table-data') as PageBlock;
export const TABLES = JSON.parse(unpackBlock(block)) as ReadonlyArray<Record<string, unknown>>;
block.remove();

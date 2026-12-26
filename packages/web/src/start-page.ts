/**
 * The game's code travels squeezed like the page's lists (I538): opened here and run on the spot, before the browser
 * reads any further, so nothing after it can tell the difference.
 */
import { unpackBlock } from './packed-block';
import type { PageBlock } from './preload-page';

const packed = document.getElementById('game-data') as PageBlock, game = document.createElement('script');
game.textContent = unpackBlock(packed);
packed.replaceWith(game);

/** Start expanding the squeezed text blocks while the fonts and game script load.
 * Never delay the game or overwrite a block that the synchronous reader took. */
export type PageBlock = HTMLScriptElement & { expanded?: string };

// The chosen theme goes on before anything is drawn, so a dark room never flashes cream (I468).
try {
  const theme = localStorage.getItem('payoff-theme');
  if (theme === 'Light' || theme === 'Dark') document.documentElement.dataset.theme = theme.toLowerCase();
} catch { /* no storage: the device's own theme */ }

// The loading moment (I526): as the game's own block comes in, its eighths punch the ticket's holes. The page takes the
// ticket away itself when it draws, and that ends this.
const punch = setInterval(() => {
  const ticket = document.getElementById('loading');
  if (!ticket) {
    if (document.readyState !== 'loading') clearInterval(punch);
    return;
  }
  const here = document.getElementById('game-data')?.textContent?.length ?? 0;
  const holes = ticket.querySelectorAll('.ld-holes i');
  holes.forEach((hole, i) => hole.classList.toggle('on', here >= Number(ticket.dataset.size) * (i + 1) / holes.length));
}, 150);

async function prepare(id: string): Promise<void> {
  const block = document.getElementById(id) as PageBlock;
  const decode = (Uint8Array as typeof Uint8Array & { fromBase64?: (s: string) => Uint8Array<ArrayBuffer> }).fromBase64;
  if (!decode || !('DecompressionStream' in window)) return;
  const bytes = decode(block.textContent!);
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  const text = await new Response(stream).text();
  if (block.type === 'text/plain' && block.isConnected) block.expanded = text;
}

for (const id of ['style-data', 'finish-data', 'table-data', 'portrait-data', 'game-data']) {
  void prepare(id).catch(() => { /* Unsupported stream format. The game has its own inflater. */ });
}

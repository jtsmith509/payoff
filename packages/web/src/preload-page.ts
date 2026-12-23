/** Start expanding the two text blocks while the fonts and game script load.
 * Never delay the game or overwrite a block that the synchronous reader took. */
export type PageBlock = HTMLScriptElement & { expanded?: string };

async function prepare(id: string): Promise<void> {
  const block = document.getElementById(id) as PageBlock;
  const decode = (Uint8Array as typeof Uint8Array & { fromBase64?: (s: string) => Uint8Array<ArrayBuffer> }).fromBase64;
  if (!decode || !('DecompressionStream' in window)) return;
  const bytes = decode(block.textContent!);
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  const text = await new Response(stream).text();
  if (block.type === 'text/plain' && block.isConnected) block.expanded = text;
}

for (const id of ['style-data', 'finish-data']) {
  void prepare(id).catch(() => { /* Unsupported stream format. The game has its own inflater. */ });
}

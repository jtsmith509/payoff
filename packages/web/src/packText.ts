/**
 * A promotion's save, stored small (Promotion Mode): its eight seasons are ~2.5 MB as JSON and ~170K characters once deflated.
 * The text is deflated, then the bytes are packed 15 bits to a character into the code units 0x0100–0x80FF, so no lone
 * surrogate, no control character and no NUL is ever stored (Safari and Chromium both keep such a string whole).
 * It starts with a marker that can't begin JSON, so a reader tells packed text from plain; plain text passes through.
 */
import { deflateSync, inflateSync, strFromU8, strToU8 } from 'fflate';

/** What packed text starts with: `~` can't begin a JSON value. Then the byte count, a colon, and the packed characters. */
const MARK = '~z1:';
const BASE = 0x100;

/** The last text packed or unpacked, so a screen that reads the autosave several times, or a read right after a write, inflates nothing. */
let last: { packed: string; text: string } | null = null;

export const isPacked = (s: string): boolean => s.startsWith(MARK);

export function packText(text: string): string {
  // The same text again (a save with nothing new, a backup of what was just written) is the same packed text: no deflate.
  if (last && last.text === text) return last.packed;
  const bytes = deflateSync(strToU8(text), { level: 6 });
  const out: string[] = [];
  let acc = 0, bits = 0;
  const parts: number[] = [];
  const flush = () => { if (parts.length) { out.push(String.fromCharCode(...parts)); parts.length = 0; } };
  for (const b of bytes) {
    acc = (acc << 8) | b; bits += 8;
    while (bits >= 15) { bits -= 15; parts.push(((acc >> bits) & 0x7fff) + BASE); acc &= (1 << bits) - 1; if (parts.length >= 8192) flush(); }
  }
  if (bits > 0) parts.push(((acc << (15 - bits)) & 0x7fff) + BASE);
  flush();
  const packed = `${MARK}${bytes.length}:${out.join('')}`;
  // The next read of this text (a save is read just before and just after it is written) needs no inflate.
  last = { packed, text };
  return packed;
}


/** Packed text as it was; any other text as it is. Throws on damaged packed text. */
export function unpackText(s: string): string {
  if (!isPacked(s)) return s;
  if (last && last.packed === s) return last.text;
  const colon = s.indexOf(':', MARK.length);
  const n = Number(s.slice(MARK.length, colon));
  if (colon < 0 || !Number.isInteger(n) || n < 0) throw new Error('packed text is damaged');
  const bytes = new Uint8Array(n);
  let acc = 0, bits = 0, at = 0;
  for (let i = colon + 1; i < s.length && at < n; i++) {
    acc = (acc << 15) | (s.charCodeAt(i) - BASE); bits += 15;
    while (bits >= 8 && at < n) { bits -= 8; bytes[at++] = (acc >> bits) & 0xff; acc &= (1 << bits) - 1; }
  }
  if (at < n) throw new Error('packed text is damaged');
  const text = strFromU8(inflateSync(bytes));
  last = { packed: s, text };
  return text;
}

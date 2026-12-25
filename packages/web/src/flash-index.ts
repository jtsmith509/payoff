/**
 * The match show's flash art, as the page sees it (the match-show plan, Task 1): the index the build embeds as
 * `#flash-data`, the folder its files ship in, and the list of files one frame can touch. The derived copies come from
 * `art/derive-flashes.ts`; the original painted heads stay with the finishes.
 */
import { unpackText } from './packText';
import type { Build, FigureBuild, Head, Layer, Rect } from './finish-plan';

export type FlashId = 'lockup' | 'strike' | 'hold' | 'nearfall' | 'comeback' | 'cheat' | 'bell' | 'chop' | 'mat' | 'count' | 'crowd' | 'crowd-hush' | 'crowd-two';
/** One fighter's cut-in: ink with its skin and trunks tints, and the women's version. */
export interface InsertPart { ink: Layer; skin?: Layer; trunks?: Layer; w?: { ink: Layer; skin?: Layer; trunks?: Layer } }
export interface FlashFrame {
  id: FlashId; kind: 'wide' | 'insert'; hit: number; sound: string;
  base: Layer; thin?: Layer; react?: Layer; burst?: Layer; ropes?: Layer; ref?: Layer;
  order?: ('a' | 'b' | 'ref')[];
  figures?: { a: Partial<Record<Build, FigureBuild>>; b: Partial<Record<Build, FigureBuild>> };
  parts?: { a?: InsertPart; b?: InsertPart };
}
export type FlashHead = Pick<Head, 'file' | 'chin' | 'crown' | 'tone'> & { src: Record<'a' | 'b', Rect>; /** The same head straining, on the same marks (I536). */ strain?: string };
export interface FlashIndex {
  version: 1; size: [720, 432]; frames: Record<FlashId, FlashFrame>;
  heads?: Record<string, FlashHead>;
}

/** The index the build embedded as `#flash-data`; null when absent or unreadable. */
export function readFlashIndex(doc: { getElementById(id: string): { textContent: string | null } | null } | null): FlashIndex | null {
  try {
    const text = doc?.getElementById('flash-data')?.textContent;
    if (!text) return null;
    const d = JSON.parse(unpackText(text)) as Partial<FlashIndex> | null;
    return d && d.version === 1 && d.frames ? (d as FlashIndex) : null;
  } catch {
    return null;
  }
}

/** The folder, as the finishes': the site root on payoffwrestling.com and for a pinned `/b/<build>/` page, beside the page elsewhere. */
export function flashBase(loc: { hostname: string; pathname?: string }): string {
  return /(^|\.)payoffwrestling\.com$/i.test(loc.hostname) || /^\/b\//.test(loc.pathname ?? '') ? '/flashes/' : 'flashes/';
}

/** Every file a frame can touch, each once. */
export function flashFiles(f: FlashFrame): string[] {
  const files = new Set<string>();
  const add = (l: Layer | undefined) => { if (l) files.add(l.file); };
  for (const l of [f.base, f.thin, f.react, f.burst, f.ropes, f.ref]) add(l);
  for (const side of [f.figures?.a, f.figures?.b]) {
    for (const fig of Object.values(side ?? {})) for (const l of [fig.ink, fig.skin, fig.trunks, fig.over, fig.overSkin, fig.overTrunks, fig.front, fig.frontSkin]) add(l);
  }
  for (const p of [f.parts?.a, f.parts?.b]) {
    for (const part of [p, p?.w]) for (const l of [part?.ink, part?.skin, part?.trunks]) add(l);
  }
  return [...files];
}

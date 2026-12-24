/**
 * Payoff's art (D124): a flat, modern-sim style drawn entirely in code as inline SVG, so the page stays one file.
 *
 * - `icon`: one family, 24-unit grid, 1.8 stroke, round joins. Each icon sits beside its words, never instead of them.
 * - `portraitSvg`: a procedural flat head-and-shoulders portrait, fixed by the wrestler's ID (face shape, skin, hair,
 *   facial hair, brows by side), greying with age, and a mask for a masked identity. Side shows in the singlet colour.
 * - `harborVenueSvg`, `smallHallSvg`: the pixel world's venues (D152, D154).
 * - `bannerSvg`, `mapSvg`, `titleArtSvg`, `venueSvg`, `clippingPhotoSvg`: the larger illustrations.
 *
 * Colours come from CSS variables (see page.html), so the light and dark themes restyle everything. Pure: strings in,
 * strings out; no DOM, so it can be tested directly.
 */

import { HOME_PROMOTION } from '@payoff/engine';
import { letterTiles, railLine, sceneText, tileCentres, type SceneEntry } from './scenes';

// ---- a seeded picker ---------------------------------------------------------------

/** FNV-1a, then a small LCG: a deterministic stream of floats in [0, 1) from any string. */
export function seeded(key: string): () => number {
  let x = 2166136261 >>> 0;
  for (let i = 0; i < key.length; i++) { x ^= key.charCodeAt(i); x = Math.imul(x, 16777619) >>> 0; }
  return () => {
    x = (Math.imul(x ^ (x >>> 15), 2246822507) + 0x6d2b79f5) >>> 0;
    x = Math.imul(x ^ (x >>> 13), 3266489909) >>> 0;
    return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
  };
}
function pickW<T>(r: () => number, items: ReadonlyArray<readonly [T, number]>): T {
  const total = items.reduce((a, [, w]) => a + w, 0);
  let u = r() * total;
  for (const [v, w] of items) { u -= w; if (u < 0) return v; }
  return items[items.length - 1]![0];
}
export const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

// ---- icons ---------------------------------------------------------------------------

const ICONS: Record<string, string> = {
  // Same side (the UI polish pass, spec §7): two alignment marks side by side.
  sides: '<circle cx="7.5" cy="12" r="4.5"/><circle cx="16.5" cy="12" r="4.5"/><path d="M7.5 7.5v9M16.5 7.5v9"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  feuds: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
  inbox: '<path d="M3 13l3-8h12l3 8v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M3 13h5l1 3h6l1-3h5"/>',
  roster: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><circle cx="17" cy="9" r="2.5"/><path d="M16.2 14.2A5 5 0 0 1 21.5 19"/>',
  books: '<path d="M4 4h11a3 3 0 0 1 3 3v13H7a3 3 0 0 1-3-3z"/><path d="M4 17a3 3 0 0 1 3-3h11M8 8h6"/>',
  desk: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M3 12h18"/>',
  files: '<path d="M3 6a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  results: '<path d="M4 20V11M10 20V5M16 20v-7M2 20h20"/>',
  ticket: '<path d="M3 8a2 2 0 0 0 2-2h14a2 2 0 0 0 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 0-2 2H5a2 2 0 0 0-2-2v-2a2 2 0 0 0 0-4z"/><path d="M14 7v2M14 11v2M14 15v2"/>',
  play: '<circle cx="12" cy="12" r="9"/><path d="M10 8.5v7l6-3.5z"/>',
  hand: '<path d="M8 13V5.5a1.5 1.5 0 0 1 3 0V11M11 10V4.5a1.5 1.5 0 0 1 3 0V11M14 10.5V6a1.5 1.5 0 0 1 3 0v7a7 7 0 0 1-7 7h-.5A6.5 6.5 0 0 1 4 15l-1.2-3a1.5 1.5 0 0 1 2.7-1.3L8 13"/>',
  alert: '<path d="M10.3 3.9 2.4 18a2 2 0 0 0 1.7 3h15.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/>',
  home: '<path d="M3 11 12 3l9 8M5 9.5V20h14V9.5"/>',
  cash: '<circle cx="12" cy="12" r="9"/><path d="M15 9.5c-.5-1-1.6-1.5-3-1.5-1.7 0-3 .8-3 2s1.3 1.7 3 2 3 .8 3 2-1.3 2-3 2c-1.4 0-2.5-.5-3-1.5M12 6.5v11"/>',
  seats: '<path d="M6 11V7a3 3 0 0 1 3-3h6a3 3 0 0 1 3 3v4M4 11h16v4H4zM6 15v5M18 15v5"/>',
  trend: '<path d="M3 17l6-6 4 4 8-8M15 7h6v6"/>',
  star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
  flame: '<path d="M12 21c-4 0-6.5-2.7-6.5-6.3 0-3.6 2.7-5.5 3.7-8.7.6 1.8 1.5 2.8 2.6 3.4.3-2.6 1.5-4.8 3.7-6.4-.3 2.9.6 4.7 2 6.3 1.4 1.6 2 3.3 2 5.4 0 3.6-2.5 6.3-7.5 6.3z"/>',
  spark: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M18.4 5.6l-2.8 2.8M8.4 15.6l-2.8 2.8"/>',
  ring: '<path d="M3 8h18M3 12h18M3 16h18M5 5v15M19 5v15"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
  eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  ban: '<circle cx="12" cy="12" r="9"/><path d="M5.6 5.6l12.8 12.8"/>',
  injury: '<path d="M10 4h4v6h6v4h-6v6h-4v-6H4v-4h6z"/>',
  check: '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
  bell: '<path d="M6 9a6 6 0 1 1 12 0c0 6 2.5 7.5 2.5 7.5h-17S6 15 6 9zM10 20a2 2 0 0 0 4 0"/>',
  trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H4v2a3 3 0 0 0 4 3M16 6h4v2a3 3 0 0 1-4 3M12 13v4M8 21h8M9 17h6"/>',
  newspaper: '<path d="M4 5h13v13a2 2 0 0 0 2 2H6a2 2 0 0 1-2-2z"/><path d="M17 9h3v9a2 2 0 0 1-2 2M7 9h7M7 12h7M7 15h4"/>',
  memo: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 12h6M9 16h6"/>',
  phone: '<path d="M5 4h3l2 5-2.5 1.5a11 11 0 0 0 6 6L15 14l5 2v3a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  wand: '<path d="m4 20 11-11M14 4l1 2 2 1-2 1-1 2-1-2-2-1 2-1zM19 11l.7 1.3L21 13l-1.3.7L19 15l-.7-1.3L17 13l1.3-.7z"/>',
  list: '<path d="M9 6h12M9 12h12M9 18h12M3.5 6l1 1 2-2M3.5 12l1 1 2-2M3.5 18l1 1 2-2"/>',
  flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
  shuffle: '<path d="M3 7h3.5c4.5 0 6.5 10 11 10H21M3 17h3.5c1.8 0 3-1.6 4-3.6M13.5 9.6c1-2 2.2-2.6 4-2.6H21M18 4l3 3-3 3M18 14l3 3-3 3"/>',
  pin: '<path d="M12 21s-7-6.5-7-12a7 7 0 0 1 14 0c0 5.5-7 12-7 12z"/><circle cx="12" cy="9" r="2.5"/>',
  forward: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  back: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  tv: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 3l4 4 4-4M17 11v5"/>',
  mask: '<path d="M4 9c0-3 3.6-5 8-5s8 2 8 5v3c0 5-3.6 8-8 8s-8-3-8-8z"/><path d="M7.5 11.5c1-.8 2.4-.8 3.4 0M13.1 11.5c1-.8 2.4-.8 3.4 0"/>',
};
export const ICON_NAMES = Object.keys(ICONS);

/** One icon as SVG markup; decorative (aria-hidden) unless `label` is given. */
export function iconSvg(name: string, size = 16, label?: string): string {
  const body = ICONS[name] ?? ICONS.alert!;
  const a11y = label ? `role="img" aria-label="${esc(label)}"` : 'aria-hidden="true" focusable="false"';
  return `<svg class="ic ic-${name}" viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" ${a11y}>${body}</svg>`;
}

// ---- portraits ------------------------------------------------------------------------

const SKIN: ReadonlyArray<readonly [string, number]> = [['#f3d5b9', 3], ['#e9bd94', 4], ['#d9a274', 3], ['#c4885a', 2], ['#a56b43', 1.5], ['#7b4b2c', 1.2], ['#5c3720', 0.8]];
const HAIR: ReadonlyArray<readonly [string, number]> = [['#231b16', 4], ['#3e2a1e', 4], ['#62432a', 3], ['#8c6136', 1.5], ['#c79b56', 1.2], ['#8a3a1d', 0.8]];
const MASKS = ['#b3262b', '#1f2a44', '#1d5c8f', '#c9a227', '#2f6b4a', '#5b2f7a', '#e8e2d6', '#141414'];
type Hair = 'bald' | 'crew' | 'slick' | 'pompadour' | 'curly' | 'receding' | 'flat';
type Facial = 'none' | 'mustache' | 'handlebar' | 'beard' | 'sideburns' | 'goatee';

/** Mix a hex colour toward black (amount > 0) or white (< 0). */
function shade(hex: string, amount: number): string {
  const n = parseInt(hex.slice(1), 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => Math.round(amount >= 0 ? v * (1 - amount) : v + (255 - v) * -amount));
  return `#${ch.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

export interface PortraitOptions { alignment?: 'face' | 'heel'; masked?: boolean; age?: number }
/** A painted portrait's images (BACKLOG 76): its key, the head (a square) and the bust (3:4), as file names in the index and URLs when drawn. */
export interface PaintedRef { key: string; head: string; bust: string }
export type PortraitPart = 'head' | 'bust';
/** Each drawn portrait gets its own clip ID: a shared one breaks when its first copy sits in a hidden element. */
let clipCount = 0;

/** The parts a wrestler's portrait is drawn from: fixed by his ID, with age and side applied. */
export function portraitParts(id: string, o: PortraitOptions = {}) {
  const r = seeded(`portrait:${id}`);
  const skin = pickW(r, SKIN);
  const shape = pickW(r, [['round', 3], ['square', 3], ['long', 2]] as const);
  let hair = pickW<Hair>(r, [['crew', 3], ['slick', 3], ['pompadour', 2], ['curly', 1.5], ['flat', 2], ['receding', 1.5], ['bald', 1]]);
  let hairColor = pickW(r, HAIR);
  const facial = pickW<Facial>(r, [['none', 5], ['mustache', 2.5], ['handlebar', 0.8], ['beard', 1], ['sideburns', 1.2], ['goatee', 0.6]]);
  const age = o.age ?? 30;
  const grey = r();
  if (age >= 44 || (age >= 37 && grey < 0.35)) hairColor = age >= 48 ? '#d4d4d4' : '#9b9b9b';
  if (age >= 38 && (hair === 'pompadour' || hair === 'curly') && r() < 0.4) hair = 'receding';
  const mask = MASKS[Math.floor(r() * MASKS.length)]!;
  const maskTrim = MASKS[Math.floor(r() * MASKS.length)]!;
  const maskPattern = pickW(r, [['stripe', 2], ['eyes', 2], ['star', 1], ['plain', 1]] as const);
  return { skin, shape, hair, hairColor, facial, mask, maskTrim, maskPattern, alignment: o.alignment ?? 'face', masked: o.masked === true };
}

export interface PendingPortrait { pending: true; preview?: string }
type PaintedSource = (id: string, part: PortraitPart) => PaintedRef | PendingPortrait | null;
let paintedSource: PaintedSource | null = null;
/** A bust inside a scene (the Regulars' set) or the face-off, once the file has loaded. */
export function paintedBust(id: string): string | PendingPortrait | null {
  const ref = paintedSource?.(id, 'bust');
  return ref && 'pending' in ref ? ref : ref?.bust ?? null;
}
export function setPaintedSource(fn: PaintedSource | null): void {
  paintedSource = fn;
}
type SceneReady = (url: string, extra?: string) => boolean | undefined;
let sceneReady: SceneReady | undefined;
let sceneSource: ((id: string) => SceneEntry | null) | null = null;
/** Where painted scenes come from (BACKLOG 76, scenes): the page sets it at load; null draws every scene in pixels. */
export function setSceneSource(fn: ((id: string) => SceneEntry | null) | null, ready?: SceneReady): void {
  sceneReady = ready;
  sceneSource = fn;
}
/** The painted scene `id`, when the page carries it. */
export const sceneOf = (id: string): SceneEntry | null => sceneSource?.(id) ?? null;

/** Preserve the painting's frame and accessible name while required files are in flight. */
export function sceneGround(cls: string, units: readonly [number, number], colour: string, label?: string): string {
  const name = label ? `role="img" aria-label="${esc(label)}"` : 'aria-hidden="true"';
  return `<svg class="${cls}" data-ground viewBox="0 0 ${units.join(' ')}" preserveAspectRatio="none" ${name} focusable="false"><rect width="100%" height="100%" fill="${colour}"/></svg>`;
}

/** Ask for every visible file at once. Undefined means wait, null means the drawing is the last resort. */
function paintedScene(id: string, variant?: string, layers?: string[]): SceneEntry | null | undefined {
  const sc = sceneOf(id);
  if (!sc) return null;
  const base = variant ? sc.variants[variant] ?? sc.base : sc.base;
  if (sceneReady) {
    const files = [sceneReady(base)];
    for (const name of layers ?? Object.keys(sc.layers)) {
      const layer = sc.layers[name];
      if (layer) files.push(sceneReady(layer.href));
    }
    if (files.includes(undefined)) return undefined;
    if (files.includes(false)) return null;
  }
  return base === sc.base ? sc : { ...sc, base };
}
/** Each painted scene's masks and filters get their own IDs, so two copies on one screen never share one. */
let sceneCount = 0;
/** A painted picture, the scene's full size at the origin (a base, a variant or a layer: all share the base's size). */
const sceneImage = (href: string, sc: SceneEntry, cls = '', extra = '') =>
  `<image${cls ? ` class="${cls}"` : ''} href="${href}" x="0" y="0" width="${sc.units[0]}" height="${sc.units[1]}" preserveAspectRatio="none"${extra}/>`;
/** A layer by name, as a picture, or nothing when the scene hasn't got it. */
const sceneLayer = (sc: SceneEntry, name: string, cls = '', extra = '') => { const l = sc.layers[name]; return l ? sceneImage(l.href, sc, cls, extra) : ''; };
/** A sign's words, or nothing when the scene has no such sign. */
const sceneWords = (sc: SceneEntry, name: string, lines: string | readonly string[]) => { const t = sc.text[name]; return t ? sceneText(t, lines) : ''; };
/** One decorative layer can join a painting later. Keep its place in the drawing order. */
function optionalLayer(sc: SceneEntry, name: string, cls: string): string {
  const layer = sc.layers[name];
  if (!layer) return '';
  // A late decoration must not start another opacity transition.
  const late = sceneLayer(sc, name, cls, ' style="opacity:1!important"');
  const ready = sceneReady ? sceneReady(layer.href, late) : true;
  return ready === undefined ? '<g data-extra/>' : ready ? sceneLayer(sc, name, cls) : '';
}

/** The base and its optional overlay share one centred crop. A failed overlay still leaves the base. */
export function newGamePainting(id: string, alt: string, motion: boolean, first: () => boolean): string | null {
  const sc = sceneOf(id);
  if (!sc) return null;
  const base = sceneReady ? sceneReady(sc.base) : true;
  const layer = motion ? Object.keys(sc.layers)[0] : undefined;
  const extra = layer ? optionalLayer(sc, layer, `pv-${layer}`) : '';
  if (base === undefined) return sceneGround('ng-painting', sc.units, '#141a29', alt);
  if (!base) return null;
  const anim = extra && first() ? ' pv-anim' : '';
  return `<svg class="ng-painting painted${anim}" viewBox="0 0 ${sc.units.join(' ')}" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${esc(alt)}">`
    + sceneImage(sc.base, sc) + extra + '</svg>';
}

/** Falling snow over a painted scene (Ruling 3): soft dots in the pixel snow's wrapper, a second copy a frame below. */
function softSnow(r: () => number, w: number, h: number, n = 40): string {
  const flakes = Array.from({ length: n }, () => [r() * w, r() * h, 0.35 + r() * 0.3] as const);
  const set = (dy: number) => flakes.map(([x, y, z]) => `<circle cx="${x.toFixed(1)}" cy="${(y + dy).toFixed(1)}" r="${z.toFixed(2)}"/>`).join('');
  return `<g class="pv-snow-wrap"><g class="pv-snow" fill="#f3ebdd" opacity=".8">${set(0)}${set(h)}</g></g>`;
}
type PortraitStyle = 'face' | 'heel' | 'ink';

/** Keep the wait marker inside the SVG. The newspaper and the banners replace the outer tag. */
export function portraitPainting(id: string, size: number, style: PortraitStyle, o: PortraitOptions) {
  const part = size <= 72 ? 'head' : 'bust';
  const ref = paintedSource?.(id, part);
  if (!ref) return { body: drawnFace(id, o), flat: true };
  const pending = 'pending' in ref;
  const url = pending ? ref.preview : ref[part];
  const image = url ? `<image href="${url}" width="64" height="64"${part === 'head' ? '' : ' preserveAspectRatio="xMidYMin slice"'}/>` : '';
  let body = image || '<rect width="64" height="64" fill="white"/>';
  if (style !== 'ink') {
    const clip = `pc${++clipCount}`, sw = 128 / size;
    body = `<defs><clipPath id="${clip}"><circle cx="32" cy="32" r="32"/></clipPath></defs><g clip-path="url(#${clip})">`
      + `<rect width="64" height="64" fill="var(--pt-bg-${style})"/>${image}</g>`
      + `<circle cx="32" cy="32" r="${(32 - sw / 2).toFixed(3)}" fill="none" stroke="var(--side-${style})" stroke-width="${sw.toFixed(3)}"/>`;
  }
  if (!pending) return { key: ref.key, body };
  // Retain only the options the flat drawing needs if the request fails.
  const opts = JSON.stringify({ alignment: o.alignment, masked: o.masked, age: o.age });
  return { pending, preview: url, body: `<g data-wait-face="${esc(id)}" data-face-size="${size}" data-face-style="${style}" data-options="${esc(opts)}">${body}</g>` };
}

export function portraitSvg(id: string, size = 40, o: PortraitOptions = {}, label?: string): string {
  const style = o.alignment === 'heel' ? 'heel' : 'face';
  const painting = portraitPainting(id, size, style, o);
  const key = painting.key ? ` data-portrait="${esc(painting.key)}"` : '';
  const a11y = label ? `role="img" aria-label="${esc(label)}"` : 'aria-hidden="true" focusable="false"';
  return `<svg class="pt-svg"${key} viewBox="0 0 64 64" width="${size}" height="${size}" ${a11y}>${painting.body}</svg>`;
}

/** Only for an unassigned portrait or a failed file. */
function drawnFace(id: string, o: PortraitOptions): string {
  const p = portraitParts(id, o);
  const sk = p.skin, skD = shade(sk, 0.18), hc = p.hairColor;
  const side = p.alignment === 'heel' ? 'var(--side-heel)' : 'var(--side-face)';
  const bg = p.alignment === 'heel' ? 'var(--pt-bg-heel)' : 'var(--pt-bg-face)';
  const clip = `pc${++clipCount}`;
  const head = p.shape === 'square' ? '<rect x="20" y="13" width="24" height="29" rx="10"/>' : p.shape === 'long' ? '<ellipse cx="32" cy="28" rx="11" ry="15.5"/>' : '<ellipse cx="32" cy="28" rx="12.5" ry="14"/>';
  const heel = p.alignment === 'heel';
  const brows = heel
    ? `<path d="M24.5 23.2 29.5 25M39.5 23.2 34.5 25" stroke="${shade(hc, 0.1)}" stroke-width="2.2" stroke-linecap="round"/>`
    : `<path d="M24.5 23.6h5M34.5 23.6h5" stroke="${shade(hc, 0.1)}" stroke-width="2.2" stroke-linecap="round"/>`;
  const eyes = '<circle cx="27.3" cy="28" r="1.6" fill="#1c1f26"/><circle cx="36.7" cy="28" r="1.6" fill="#1c1f26"/>';
  const nose = `<path d="M32.4 29v4.6h-2" fill="none" stroke="${skD}" stroke-width="1.4" stroke-linecap="round"/>`;
  const mouth = heel ? `<path d="M28.3 38.2q3.7-1.6 7.4 0" fill="none" stroke="${shade(sk, 0.45)}" stroke-width="1.5" stroke-linecap="round"/>` : `<path d="M28.3 37.3q3.7 2.6 7.4 0" fill="none" stroke="${shade(sk, 0.45)}" stroke-width="1.5" stroke-linecap="round"/>`;
  const hairSvg: Record<Hair, string> = {
    bald: `<path d="M24 17q8-5 16 0" fill="none" stroke="${shade(sk, -0.25)}" stroke-width="1.6" stroke-linecap="round" opacity=".7"/>`,
    crew: `<path d="M19.5 23q0-11.5 12.5-11.5T44.5 23q-5.5-5.2-12.5-5.2T19.5 23z" fill="${hc}"/>`,
    flat: `<path d="M19.4 24q-.4-12.6 12.6-12.6T44.6 24q-2.5-7.2-12.6-7.6-10.1.4-12.6 7.6z" fill="${hc}"/><path d="M20 19.5h24" stroke="${shade(hc, 0.2)}" stroke-width="1.2"/>`,
    slick: `<path d="M19 25q-1-15 13-15t13 15q-3-9.6-13-9.6-6.8 0-9.6 4.6z" fill="${hc}"/><path d="M27 12.6q-2.4 3.4-2.6 6.4" stroke="${shade(hc, -0.25)}" stroke-width="1.2" fill="none"/>`,
    pompadour: `<path d="M19 24q-2.5-18 14-18 13.5.5 12 16-4-8.6-12-8.6-8.6 0-14 10.6z" fill="${hc}"/><path d="M26 9.2q6-2.4 12 .8" stroke="${shade(hc, -0.25)}" stroke-width="1.2" fill="none"/>`,
    curly: `<g fill="${hc}"><circle cx="22" cy="19" r="4.2"/><circle cx="27" cy="14.6" r="4.6"/><circle cx="33" cy="13" r="4.8"/><circle cx="39" cy="15" r="4.5"/><circle cx="43" cy="20" r="4"/></g>`,
    receding: `<path d="M19.6 27q-.6-9 3.6-12.6l1.4 8.2zM44.4 27q.6-9-3.6-12.6l-1.4 8.2z" fill="${hc}"/><path d="M27 13.6q5-1.6 10 0" stroke="${hc}" stroke-width="1.6" fill="none" stroke-linecap="round"/>`,
  };
  const facialSvg: Record<Facial, string> = {
    none: '',
    mustache: `<path d="M27 35.2q5-3.4 10 0-2.4.6-5-.6-2.6 1.2-5 .6z" fill="${hc}"/>`,
    handlebar: `<path d="M25.4 34.2q2-2.6 6.6-1.4 4.6-1.2 6.6 1.4l1.2 2.4q-1.8-.8-2.4-1.8-2.8.6-5.4-.4-2.6 1-5.4.4-.6 1-2.4 1.8z" fill="${hc}"/>`,
    beard: `<path d="M20.2 30q.6 13.6 11.8 14 11.2-.4 11.8-14-1.6 8.6-5.4 9.6-3.2-2-6.4-2t-6.4 2q-3.8-1-5.4-9.6z" fill="${hc}"/>`,
    sideburns: `<path d="M20 25h2.4v9H20zM41.6 25H44v9h-2.4z" fill="${hc}"/>`,
    goatee: `<path d="M29.6 39.4q2.4 1.4 4.8 0l-.4 4q-2 1.2-4 0z" fill="${hc}"/>`,
  };
  const maskSvg = () => {
    const m = p.mask, t = p.maskTrim === m ? shade(m, -0.5) : p.maskTrim;
    const deco = p.maskPattern === 'stripe' ? `<path d="M32 13v30" stroke="${t}" stroke-width="3.2"/>`
      : p.maskPattern === 'star' ? `<path d="m32 14.5 1.6 3.3 3.6.5-2.6 2.5.6 3.6-3.2-1.7-3.2 1.7.6-3.6-2.6-2.5 3.6-.5z" fill="${t}"/>`
        : p.maskPattern === 'eyes' ? '' : '';
    const eyeHoles = p.maskPattern === 'eyes'
      ? `<path d="M22.8 27.6q4.4-4.4 8.4 0-4.2 3.6-8.4 0zM32.8 27.6q4.2-4.4 8.4 0-4.2 3.6-8.4 0z" fill="${t}"/>`
      : '<ellipse cx="27.3" cy="28" rx="3.4" ry="2.5" fill="#f4efe6"/><ellipse cx="36.7" cy="28" rx="3.4" ry="2.5" fill="#f4efe6"/>';
    return `<g><path d="M18.5 29q0-18.5 13.5-18.5T45.5 29q0 10.5-5.8 15.5H24.3Q18.5 39.5 18.5 29z" fill="${m}"/>${deco}${eyeHoles}${eyes}<path d="M28.6 37.6q3.4 1.8 6.8 0" fill="none" stroke="${shade(m, -0.55)}" stroke-width="1.6" stroke-linecap="round"/></g>`;
  };
  return `<defs><clipPath id="${clip}"><circle cx="32" cy="32" r="32"/></clipPath></defs><g clip-path="url(#${clip})">`
    + `<rect width="64" height="64" fill="${bg}"/>`
    + `<path d="M5 64q2-14.5 14-18.6 6.4-2.2 13-2.2t13 2.2Q57 49.5 59 64z" fill="${sk}"/>`
    + `<path d="M19.5 64 22 49.4q10 5 20 0L44.5 64z" fill="${side}"/>`
    + `<rect x="27" y="37" width="10" height="9" rx="3" fill="${skD}"/>`
    + `<ellipse cx="19.6" cy="29" rx="2.4" ry="3.4" fill="${skD}"/><ellipse cx="44.4" cy="29" rx="2.4" ry="3.4" fill="${skD}"/>`
    + `<g fill="${sk}">${head}</g>`
    + (p.masked ? maskSvg() : hairSvg[p.hair] + brows + eyes + nose + facialSvg[p.facial] + (p.facial === 'mustache' || p.facial === 'handlebar' ? '' : mouth))
    + '</g>';
}

// ---- event banners ------------------------------------------------------------------

/**
 * A flat arena banner (viewBox 1000×150, drawn to be cropped at the sides on narrow screens): lights, crowd, ropes; with
 * the main event's two portraits facing off in the middle. The loop card gets a plain strip of ropes.
 */
export function bannerSvg(key: string, o: { kind: 'big' | 'tentpole' | 'loop'; a?: { id: string } & PortraitOptions; b?: { id: string } & PortraitOptions }): string {
  const r = seeded(`banner:${key}`);
  const W = 1000, h = o.kind === 'loop' ? 46 : 150;
  const crowd: string[] = [];
  const rows = o.kind === 'loop' ? 1 : 3;
  for (let row = 0; row < rows; row++) {
    const y = o.kind === 'loop' ? 22 : h - 52 + row * 13;
    for (let x = -10 + (row % 2) * 9; x < W + 10; x += 18) crowd.push(`<circle cx="${(x + r() * 4).toFixed(1)}" cy="${(y + r() * 3).toFixed(1)}" r="${(6 + r() * 1.5).toFixed(1)}"/><rect x="${x - 8}" y="${y + 3}" width="16" height="14" rx="5"/>`);
  }
  const beams = o.kind === 'loop' ? '' : [0.14, 0.5, 0.86].map((u, k) => `<path d="M${W * u - 14} 0h28l${(k - 1) * 60 + 70} ${h}H${W * u - 84 + (k - 1) * 60}z" fill="var(--bn-light)" opacity="${k === 1 ? 0.2 : 0.12}"/>`).join('');
  const ropes = [0, 1, 2].map((k) => `<path d="M0 ${h - 30 + k * 8}H${W}" stroke="var(--bn-rope)" stroke-width="2.4"/>`).join('');
  const posts = `<rect x="${W * 0.24}" y="${h - 40}" width="9" height="40" rx="2" fill="var(--bn-post)"/><rect x="${W * 0.76 - 9}" y="${h - 40}" width="9" height="40" rx="2" fill="var(--bn-post)"/>`;
  const one = (s: { id: string } & PortraitOptions) => portraitSvg(s.id, 112, s).replace(/^<svg[^>]*>/, '<svg viewBox="0 0 64 64">');
  const faces = o.a && o.b && o.kind !== 'loop'
    ? `<svg x="${W / 2 - 172}" y="20" width="112" height="112">${one(o.a)}</svg>`
      + `<g transform="translate(${W / 2 + 172} 20) scale(-1 1)"><svg x="0" y="0" width="112" height="112">${one(o.b)}</svg></g>`
      + `<text x="${W / 2}" y="94" text-anchor="middle" font-family="Big Shoulders Display, Arial Narrow, sans-serif" font-weight="800" font-size="44" fill="var(--bn-vs)">VS</text>`
    : '';
  return `<svg class="banner-svg" viewBox="0 0 ${W} ${h}" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">`
    + `<rect width="${W}" height="${h}" fill="var(--bn-bg)"/>${beams}`
    + `<g fill="var(--bn-crowd)">${crowd.join('')}</g>${o.kind === 'loop' ? '' : posts}${ropes}`
    + `<rect y="${h - 6}" width="${W}" height="6" fill="var(--bn-apron)"/>${faces}</svg>`;
}

// ---- the territory map ----------------------------------------------------------------

export interface MapTown { name: string; population: number; day?: string; big?: boolean; tonight?: boolean }

/** The territory's towns on a flat map (viewBox 320×200), sized by population, joined by the loop route in show order. */
export function mapSvg(key: string, towns: readonly MapTown[]): string {
  const r = seeded(`map:${key}`);
  const n = towns.length;
  const pts = towns.map((_, k) => {
    const ang = (-Math.PI / 2) + (2 * Math.PI * k) / Math.max(1, n) + (r() - 0.5) * 0.5;
    const rad = k === 0 ? 18 : 56 + r() * 16;
    return [160 + Math.cos(ang) * rad * 1.25, 100 + Math.sin(ang) * rad * 1.05] as const;
  });
  const maxPop = Math.max(...towns.map((t) => t.population), 1);
  const river = `M-10 ${40 + r() * 40} C 80 ${60 + r() * 60}, 140 ${r() * 80}, 210 ${90 + r() * 50} S 300 ${130 + r() * 40}, 340 ${150 + r() * 40}`;
  const route = pts.map(([x, y], k) => `${k ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ') + ' Z';
  const marks = towns.map((t, k) => {
    const [x, y] = pts[k]!;
    const rad = 5 + 9 * Math.sqrt(t.population / maxPop);
    const lx = x > 160 ? x + rad + 4 : x - rad - 4, anchor = x > 160 ? 'start' : 'end';
    return `<g class="map-town${t.tonight ? ' tonight' : ''}${t.big ? ' big' : ''}">`
      + (t.big ? `<circle cx="${x}" cy="${y}" r="${rad + 5}" fill="none" stroke="var(--accent)" stroke-width="2" stroke-dasharray="3 2"/>` : '')
      + `<circle cx="${x}" cy="${y}" r="${rad}" fill="${t.tonight ? 'var(--accent)' : 'var(--map-town)'}" stroke="var(--surface)" stroke-width="2"/>`
      + `<text x="${lx}" y="${y - 1}" text-anchor="${anchor}" class="map-label">${esc(t.name)}</text>`
      + (t.day ? `<text x="${lx}" y="${y + 11}" text-anchor="${anchor}" class="map-day">${esc(t.day)}</text>` : '')
      + '</g>';
  }).join('');
  return `<svg class="map-svg" viewBox="0 0 320 200" role="img" aria-label="Map of the territory's towns">`
    + `<rect width="320" height="200" rx="6" fill="var(--map-land)"/>`
    + `<path d="${river}" fill="none" stroke="var(--map-water)" stroke-width="7" stroke-linecap="round"/>`
    + `<path d="${route}" fill="none" stroke="var(--map-route)" stroke-width="1.6" stroke-dasharray="4 4"/>${marks}</svg>`;
}

// ---- title, scenario, venue and clipping art -----------------------------------------------

/**
 * Where the title draws its tall painting (the Regulars, spec §3, BACKLOG 92): landscape screens from 4:3 through 16:9
 * (width ÷ height ≤ 1.8), and only where the menu sits on the painting (880px and wider, D222), so a small landscape
 * screen keeps the strip with its menu in view.
 */
export const TALL_TITLE_QUERY = '(orientation: landscape) and (max-aspect-ratio: 9/5) and (min-width: 880px)';

/**
 * The title's backdrop: a lit ring under the lights, flat and quiet behind the wordmark. `'tall'` is the 4:3 painting for
 * screens nearer square (BACKLOG 92), its own 680 × 510 units covered and left-aligned, so the steps and the lights stay
 * and its right 42% is the menu's; without that painting it is the strip.
 */
export function titleArtSvg(variant: 'strip' | 'tall' = 'strip'): string {
  const tall = variant === 'tall' ? paintedScene('title-tall') : null;
  if (tall) {
    // The slice is centred (YMid is 50%); cutting the top 8 units centres it near 53% on 4:3 to 16:9 boxes, the steps kept.
    return `<svg class="title-art painted tall" viewBox="0 8 680 502" preserveAspectRatio="xMinYMid slice" aria-hidden="true" focusable="false">`
      + `<image href="${tall.base}" x="0" y="0" width="680" height="510" preserveAspectRatio="none"/></svg>`;
  }
  const sc = paintedScene('title');
  if (sc) {
    // The whole painting, its right 42% left quiet for the wordmark the title screen lays over it (SCENE-BRIEF; the
    // owner, 2026-12-14: "Go with PAYOFF on the painting"). Sliced from the left, so a phone's narrower box keeps the ring.
    return '<svg class="title-art painted" viewBox="60 200 680 180" preserveAspectRatio="xMinYMid slice" aria-hidden="true" focusable="false">'
      + `<image href="${sc.base}" x="60" y="200" width="680" height="180" preserveAspectRatio="none"/></svg>`;
  }
  const r = seeded('title');
  const crowd: string[] = [];
  for (let row = 0; row < 4; row++) for (let x = -20 + (row % 2) * 11; x < 820; x += 22) crowd.push(`<circle cx="${x + r() * 5}" cy="${300 + row * 16 + r() * 3}" r="${7 + r() * 2}"/><rect x="${x - 9}" y="${304 + row * 16}" width="18" height="16" rx="6"/>`);
  return '<svg class="title-art" viewBox="60 200 680 180" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false">'
    + '<path d="M300 0h40l120 400H180z" fill="var(--ta-light)" opacity=".5"/><path d="M460 0h40l140 400H420z" fill="var(--ta-light)" opacity=".35"/>'
    + `<g fill="var(--ta-crowd)">${crowd.join('')}</g>`
    + '<path d="M150 270h500l60 70H90z" fill="var(--ta-mat)"/><path d="M90 340h620v26H90z" fill="var(--ta-apron)"/>'
    + '<path d="M150 236h500M140 250h520M128 264h544" stroke="var(--ta-rope)" stroke-width="3"/>'
    + '<rect x="144" y="222" width="10" height="56" rx="2" fill="var(--ta-post)"/><rect x="646" y="222" width="10" height="56" rx="2" fill="var(--ta-post)"/>'
    + '</svg>';
}

/** A town's venue by its size (viewBox 40×28): an arena, a hall, an auditorium, or a fairground tent. */
export function venueSvg(capacity: number, label?: string): string {
  const a11y = label ? `role="img" aria-label="${esc(label)}"` : 'aria-hidden="true" focusable="false"';
  const body = capacity >= 3000
    ? '<path d="M3 26V13q17-12 34 0v13z" fill="var(--vn-main)"/><path d="M3 15h34" stroke="var(--vn-trim)" stroke-width="1.5"/><rect x="16" y="18" width="8" height="8" fill="var(--vn-door)"/><path d="M20 2v6M20 2l5 2-5 2" stroke="var(--vn-trim)" stroke-width="1.2" fill="var(--accent)"/>'
    : capacity >= 1800
      ? '<path d="M4 26V12l16-8 16 8v14z" fill="var(--vn-main)"/><rect x="16" y="17" width="8" height="9" fill="var(--vn-door)"/><rect x="8" y="15" width="5" height="4" fill="var(--vn-door)"/><rect x="27" y="15" width="5" height="4" fill="var(--vn-door)"/>'
      : capacity >= 1000
        ? '<rect x="5" y="10" width="30" height="16" fill="var(--vn-main)"/><path d="M3 10h34l-3-4H6z" fill="var(--vn-trim)"/><rect x="17" y="17" width="6" height="9" fill="var(--vn-door)"/>'
        : '<path d="M4 26 20 6l16 20z" fill="var(--vn-main)"/><path d="M20 6v20M12 26l8-20 8 20" stroke="var(--vn-trim)" stroke-width="1.2" fill="none"/><path d="M20 6V1l6 2-6 2" fill="var(--accent)"/>';
  return `<svg class="venue-svg" viewBox="0 0 40 28" width="34" height="24" ${a11y}>${body}</svg>`;
}

/** A newspaper photo of the bout's wrestlers: their portraits in greyscale under a halftone screen (viewBox 200×110). */
export function clippingPhotoSvg(_key: string, subjects: ReadonlyArray<{ id: string } & PortraitOptions>): string {
  const pat = `ht${++clipCount}`;
  const two = subjects.slice(0, 2);
  const faces = two.map((s, k) => `<svg x="${k === 0 ? 26 : 104}" y="10" width="70" height="70" viewBox="0 0 64 64">${portraitSvg(s.id, 70, s).replace(/^<svg[^>]*>|<\/svg>$/g, '')}</svg>`).join('');
  const sc = paintedScene('clipping-apron');
  if (sc === undefined) return sceneGround('clip-photo', [200, 110], '#d9d4c8');
  // painted (BACKLOG 76, scenes batch 4): the apron, the bottom rope and the post, printed in the paper's greys
  const backdrop = sc ? `<g style="filter: grayscale(1) contrast(1.1)"><image href="${sc.base}" x="0" y="0" width="200" height="110" preserveAspectRatio="none"/></g>`
    : '<rect width="200" height="110" fill="#d9d4c8"/><path d="M0 84h200v26H0z" fill="#b9b2a3"/><path d="M0 74h200M0 80h200" stroke="#8d877b" stroke-width="1.6"/>';
  return `<svg class="clip-photo${sc ? ' painted' : ''}" viewBox="0 0 200 110" aria-hidden="true" focusable="false"><defs><pattern id="${pat}" width="3.2" height="3.2" patternUnits="userSpaceOnUse"><circle cx="1.6" cy="1.6" r="0.75" fill="#000"/></pattern></defs>`
    + backdrop
    + `<g filter="grayscale(1)" style="filter: grayscale(1) contrast(1.15)">${faces}</g>`
    + `<rect width="200" height="110" fill="url(#${pat})" opacity=".22"/></svg>`;
}

// ---- the Lamplight Classic's show art (D131 J5) ---------------------------------------------------

export interface PosterInfo {
  /** "PORT QUINLAN WRESTLING" and the crest's initials. */
  promotion: string;
  short: string;
  /** "Port Quinlan", "Lamplight Classic" (the event's name split at the home town). */
  town: string;
  event: string;
  /** "Saturday, December · week 51" and "4,000 seats". */
  date: string;
  hall: string;
  /** The main event's names, set in type; absent until it's booked. */
  main?: readonly [string, string];
  /** On the result: who won, how, and the rating. */
  result?: { line: string; stars: string };
}

/** The Lamplight Classic's colours (D151): cream type and the skyline, aged gold for the bands and rules, on oxblood. */
const P_INK = '#f1e6cf', P_RED = '#c6a15b', P_PAPER = '#582a33';

/** Port Quinlan's skyline and harbour, flat, in two colours, across `w` at baseline `y`. */
function skyline(w: number, y: number, scale: number): string {
  const r = seeded('harbor-skyline');
  let x = 0, out = '';
  while (x < w) {
    const bw = (18 + r() * 34) * scale, bh = (20 + r() * 70) * scale;
    out += `<rect x="${x.toFixed(1)}" y="${(y - bh).toFixed(1)}" width="${bw.toFixed(1)}" height="${bh.toFixed(1)}"/>`;
    if (r() < 0.25) out += `<rect x="${(x + bw * 0.4).toFixed(1)}" y="${(y - bh - 14 * scale).toFixed(1)}" width="${(3 * scale).toFixed(1)}" height="${(14 * scale).toFixed(1)}"/>`;
    x += bw + r() * 3 * scale;
  }
  // a lighthouse and a harbour crane
  const lx = w * 0.82;
  out += `<path d="M${lx - 9 * scale} ${y}L${lx - 5 * scale} ${y - 70 * scale}h${10 * scale}L${lx + 9 * scale} ${y}z"/><rect x="${lx - 8 * scale}" y="${y - 82 * scale}" width="${16 * scale}" height="${12 * scale}"/>`;
  const cx = w * 0.12;
  out += `<path d="M${cx} ${y}v${-90 * scale}h${70 * scale}v${5 * scale}h${-64 * scale}v${85 * scale}z"/><path d="M${cx + 60 * scale} ${y - 85 * scale}v${30 * scale}" stroke="${P_INK}" stroke-width="${1.5 * scale}"/>`;
  return `<g fill="${P_INK}">${out}</g>`;
}
/** Water lines under the skyline. */
const water = (w: number, y: number, scale: number) => `<g stroke="${P_RED}" stroke-width="${2 * scale}" opacity=".85">${[0, 1, 2].map((k) => `<path d="M0 ${y + (6 + k * 7) * scale}h${w}" stroke-dasharray="${(18 + k * 6) * scale} ${(8 + k * 3) * scale}"/>`).join('')}</g>`;
/** Halftone dots for newsprint. */
const halftone = (id: string) => `<defs><pattern id="${id}" width="7" height="7" patternUnits="userSpaceOnUse"><circle cx="3.5" cy="3.5" r=".9" fill="${P_INK}" opacity=".10"/></pattern></defs>`;
const F = 'font-family="Big Shoulders Display, Arial Narrow, sans-serif" font-weight="800"';

/**
 * The foot of the Classic's deluxe bill (Show File slice 3): Port Quinlan's skyline and harbour in cream and gold, on the
 * sheet's own oxblood (viewBox 600×104). Decoration: the bill above it carries every fact.
 */
export function classicSkylineSvg(): string {
  const sc = paintedScene('classic-skyline');
  if (sc === undefined) return sceneGround('sf-skyline', [600, 104], P_PAPER);
  // painted (BACKLOG 76, scenes batch 4): the letterpress skyline, cream and brass on alpha, at the strip's own size
  if (sc) return `<svg class="sf-skyline painted" viewBox="0 0 600 104" preserveAspectRatio="xMidYMax meet" aria-hidden="true" focusable="false"><image href="${sc.base}" x="0" y="0" width="600" height="104" preserveAspectRatio="none"/></svg>`;
  return `<svg class="sf-skyline" viewBox="0 0 600 104" preserveAspectRatio="xMidYMax meet" aria-hidden="true" focusable="false">${skyline(600, 78, 0.72)}${water(600, 78, 0.72)}</svg>`;
}
let sheetCount = 0;
/** The painted skyline (600 × 104 units) set `h` high with its foot at `bottom`, centred between `x0` and `x1`. */
function paintedSkyline(href: string, x0: number, x1: number, bottom: number, h: number): string {
  const w = Math.min(x1 - x0, (h * 600) / 104), hh = (w * 104) / 600;
  return `<image class="poster-skyline" href="${href}" x="${+(x0 + (x1 - x0 - w) / 2).toFixed(2)}" y="${+(bottom - hh).toFixed(2)}" width="${+w.toFixed(2)}" height="${+hh.toFixed(2)}" preserveAspectRatio="none"/>`;
}

/**
 * The Lamplight Classic's poster (D131 J5, D151): a two-colour letterpress fight poster in cream and aged gold on oxblood, the
 * main event set in type, Port Quinlan's skyline and harbour, no faces. `wide` for the booking screen's header, `tall`
 * for the result (with a RESULT stamp when `result` is given), `tile` for a calendar cell.
 */
/**
 * Keep a line inside its column (Codex, I141): when the text would run past `maxW` at this size (estimated from the
 * condensed face's average capital width), it's set to exactly that width instead.
 */
const fit = (text: string, size: number, maxW: number): string => (text.length * size * 0.62 > maxW ? ` textLength="${maxW}" lengthAdjust="spacingAndGlyphs"` : '');
export function classicPosterSvg(p: PosterInfo, variant: 'wide' | 'tall' | 'tile'): string {
  if (variant === 'tile') {
    return `<svg viewBox="0 0 60 44" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false"><rect width="60" height="44" fill="${P_INK}"/><rect y="30" width="60" height="14" fill="${P_RED}"/>`
      + `<g fill="${P_PAPER}" opacity=".9">${[6, 14, 22, 30, 38, 46, 54].map((x, k) => `<rect x="${x}" y="${22 - (k % 3) * 4}" width="5" height="${8 + (k % 3) * 4}"/>`).join('')}</g>`
      + `<text x="30" y="16" text-anchor="middle" ${F} font-size="11" fill="${P_PAPER}" letter-spacing="1">${esc(p.short)}</text></svg>`;
  }
  const tall = variant === 'tall';
  const W = tall ? 600 : 1000, H = tall ? 800 : 300;
  const id = `ht-${variant}`;
  // painted (BACKLOG 76, scenes batch 4): the letterpress sheet as the paper, the painted skyline at the foot
  const sheet = paintedScene('classic-sheet'), sky = paintedScene('classic-skyline');
  const label = `${p.town} ${p.event} poster${p.main ? `: ${p.main[0]} vs ${p.main[1]}` : ''}${p.result ? `. Result: ${p.result.line}` : ''}`;
  if (sheet === undefined || sky === undefined) return sceneGround('poster-svg', [W, H], P_PAPER, label);
  const sid = `cs-${variant}-${++sheetCount}`;
  const paper = sheet
    ? `<defs><pattern id="${sid}" width="256" height="256" patternUnits="userSpaceOnUse"><image href="${sheet.base}" x="0" y="0" width="256" height="256" preserveAspectRatio="none"/></pattern></defs><rect width="${W}" height="${H}" fill="url(#${sid})"/>`
    : `${halftone(id)}<rect width="${W}" height="${H}" fill="${P_PAPER}"/><rect width="${W}" height="${H}" fill="url(#${id})"/>`;
  let s = `<svg class="poster-svg${sheet ? ' painted' : ''}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}" focusable="false">${paper}`
    + (sheet && !tall ? `<rect width="${W}" height="${H}" fill="${P_PAPER}" opacity=".25"/>` : '')
    + `<rect x="8" y="8" width="${W - 16}" height="${H - 16}" fill="none" stroke="${P_INK}" stroke-width="3"/><rect x="14" y="14" width="${W - 28}" height="${H - 28}" fill="none" stroke="${P_RED}" stroke-width="1.2"/>`;
  if (tall) {
    s += `<rect x="14" y="14" width="${W - 28}" height="44" fill="${P_RED}"/>`
      + `<text x="${W / 2}" y="44" text-anchor="middle" ${F} font-size="22" fill="${P_PAPER}" letter-spacing="5">${esc(p.promotion.toUpperCase())} PRESENTS</text>`
      + `<text x="${W / 2}" y="128" text-anchor="middle" ${F} font-size="64" fill="${P_INK}" letter-spacing="3"${fit(p.town, 64, W - 120)}>${esc(p.town.toUpperCase())}</text>`
      + `<text x="${W / 2}" y="232" text-anchor="middle" ${F} font-size="124" fill="${P_RED}" letter-spacing="1"${fit(p.event.split(' ')[0]!, 124, W - 120)}>${esc(p.event.split(' ')[0]!.toUpperCase())}</text>`
      + `<text x="${W / 2}" y="330" text-anchor="middle" ${F} font-size="124" fill="${P_INK}" letter-spacing="1"${fit(p.event.split(' ').slice(1).join(' '), 124, W - 120)}>${esc(p.event.split(' ').slice(1).join(' ').toUpperCase())}</text>`
      + `<path d="M60 356H${W - 60}" stroke="${P_INK}" stroke-width="2"/><path d="M60 362H${W - 60}" stroke="${P_RED}" stroke-width="1"/>`
      + `<text x="${W / 2}" y="394" text-anchor="middle" ${F} font-size="24" fill="${P_INK}" letter-spacing="4">${esc(p.date.toUpperCase())}</text>`;
    if (p.main) {
      s += `<text x="${W / 2}" y="440" text-anchor="middle" ${F} font-size="20" fill="${P_RED}" letter-spacing="6">MAIN EVENT</text>`
        + `<text x="${W / 2}" y="492" text-anchor="middle" ${F} font-size="${p.main[0].length > 18 ? 40 : 50}" fill="${P_INK}"${fit(p.main[0], p.main[0].length > 18 ? 40 : 50, W - 120)}>${esc(p.main[0].toUpperCase())}</text>`
        + `<text x="${W / 2}" y="530" text-anchor="middle" ${F} font-size="28" fill="${P_RED}" letter-spacing="4">— VS —</text>`
        + `<text x="${W / 2}" y="580" text-anchor="middle" ${F} font-size="${p.main[1].length > 18 ? 40 : 50}" fill="${P_INK}"${fit(p.main[1], p.main[1].length > 18 ? 40 : 50, W - 120)}>${esc(p.main[1].toUpperCase())}</text>`;
    }
    s += `<text x="${W / 2}" y="618" text-anchor="middle" ${F} font-size="18" fill="${P_INK}" letter-spacing="5">${esc(p.hall.toUpperCase())}</text>`
      + (sky ? paintedSkyline(sky.base, 14, W - 14, H - 14, 100) : skyline(W - 28, H - 70, 1).replace('<g ', '<g transform="translate(14 0)" ') + water(W, H - 70, 1));
    if (p.result) {
      // The stamp sits over the hall line and the skyline, below the bill, so the names stay readable.
      s += `<g transform="rotate(-6 ${W / 2} 676)"><rect x="${W / 2 - 230}" y="612" width="460" height="128" fill="${P_PAPER}" fill-opacity=".95" stroke="${P_RED}" stroke-width="6"/>`
        + `<rect x="${W / 2 - 222}" y="620" width="444" height="112" fill="none" stroke="${P_RED}" stroke-width="1.5"/>`
        + `<text x="${W / 2}" y="668" text-anchor="middle" ${F} font-size="44" fill="${P_RED}" letter-spacing="12">RESULT</text>`
        + `<text x="${W / 2}" y="698" text-anchor="middle" ${F} font-size="${p.result.line.length > 36 ? 18 : 22}" fill="${P_INK}">${esc(p.result.line.toUpperCase())}</text>`
        + `<text x="${W / 2}" y="724" text-anchor="middle" ${F} font-size="20" fill="${P_RED}" letter-spacing="2">${esc(p.result.stars.toUpperCase())}</text></g>`;
    }
  } else {
    s += sky ? paintedSkyline(sky.base, 44, W - 14, H - 14, 96)
      : skyline(W - 74, H - 48, 0.62).replace('<g ', '<g transform="translate(44 0)" ') + water(W, H - 48, 0.6);
    // Keep the house initials on the spine. A custom promotion signs its own bill.
    const name = p.promotion.toUpperCase();
    const imprint = `${name === HOME_PROMOTION.toUpperCase() ? p.short : name} PRESENTS`;
    s += `<rect x="14" y="14" width="30" height="${H - 28}" fill="${P_PAPER}" stroke="${P_RED}" stroke-width="1.2"/>`
      + `<path d="M68 75H556 M602 68H940 M602 182H940" stroke="${P_RED}" stroke-width="1.5"/>`
      + `<text transform="translate(35 ${H / 2}) rotate(-90)" text-anchor="middle" ${F} font-size="16" fill="${P_INK}" letter-spacing="4"${imprint.length > 16 ? ' textLength="240" lengthAdjust="spacingAndGlyphs"' : ''}>${esc(imprint)}</text>`
      // Two columns that never meet (Codex, I141): the title block on the left, the main event on the right.
      + `<text class="poster-title" x="68" y="65" ${F} font-size="34" fill="${P_INK}" letter-spacing="3"${fit(p.town, 34, 488)}>${esc(p.town.toUpperCase())}</text>`
      + `<text class="poster-title" x="66" y="150" ${F} font-size="84" fill="${P_INK}" letter-spacing="1"${fit(p.event, 84, 490)}>${esc(p.event.toUpperCase())}</text>`
      + `<text class="poster-title" x="68" y="186" ${F} font-size="20" fill="${P_INK}" letter-spacing="4"${fit(`${p.date} · ${p.hall}`, 20, 488)}>${esc(`${p.date} · ${p.hall}`.toUpperCase())}</text>`;
    if (p.main) {
      s += `<text class="poster-main" x="${W - 60}" y="62" text-anchor="end" ${F} font-size="16" fill="${P_INK}" letter-spacing="5">MAIN EVENT</text>`
        + `<text class="poster-main" x="${W - 60}" y="104" text-anchor="end" ${F} font-size="36" fill="${P_INK}"${fit(p.main[0], 36, 340)}>${esc(p.main[0].toUpperCase())}</text>`
        + `<text class="poster-main" x="${W - 60}" y="134" text-anchor="end" ${F} font-size="22" fill="${P_INK}" letter-spacing="3">VS</text>`
        + `<text class="poster-main" x="${W - 60}" y="170" text-anchor="end" ${F} font-size="36" fill="${P_INK}"${fit(p.main[1], 36, 340)}>${esc(p.main[1].toUpperCase())}</text>`;
    } else {
      s += `<text x="${W - 60}" y="120" text-anchor="end" ${F} font-size="24" fill="${P_INK}" letter-spacing="4">MAIN EVENT TO BE ANNOUNCED</text>`;
    }
  }
  return `${s}</svg>`;
}

// ---- Port Quinlan on a Saturday night (D152): the world in pixels --------------------------------------------------

/**
 * A 3×5 pixel font for signs in the pixel world (D152): capitals, digits and a little punctuation. Each glyph is five
 * rows of three bits, top row first.
 */
const GLYPHS: Record<string, string> = {
  A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111',
  F: '111100110100100', G: '011100101101011', H: '101101111101101', I: '111010010010111', J: '001001001101010',
  K: '101101110101101', L: '100100100100111', M: '101111111101101', N: '110101101101101', O: '010101101101010',
  P: '110101110100100', Q: '010101101110011', R: '110101110101101', S: '011100010001110', T: '111010010010010',
  U: '101101101101111', V: '101101101101010', W: '101101111111101', X: '101101010101101', Y: '101101010010010',
  Z: '111001010100111', 0: '111101101101111', 1: '010110010010111', 2: '110001010100111', 3: '110001010001110',
  4: '101101111001001', 5: '111100110001110', 6: '011100111101111', 7: '111001010010010', 8: '111101111101111',
  9: '111101111001110', '-': '000000111000000', '.': '000000000000010', "'": '010010000000000', '!': '010010010000010',
  '&': '010101010101011', ' ': '000000000000000',
};
/** Width in pixels of `text` in the pixel font (3 a glyph, 1 between). */
export const pixelWidth = (text: string): number => Math.max(0, text.length * 4 - 1);
/** `text` in the pixel font, its top-left at (x, y), as runs of 1-pixel-high rects (unknown characters are blanks). */
export function pixelText(text: string, x: number, y: number, fill: string): string {
  let out = '';
  [...text.toUpperCase()].forEach((ch, k) => {
    const g = GLYPHS[ch] ?? GLYPHS[' ']!;
    for (let row = 0; row < 5; row++) {
      let col = 0;
      while (col < 3) {
        if (g[row * 3 + col] !== '1') { col++; continue; }
        let run = 1;
        while (col + run < 3 && g[row * 3 + col + run] === '1') run++;
        out += `<rect x="${x + k * 4 + col}" y="${y + row}" width="${run}" height="1"/>`;
        col += run;
      }
    }
  });
  return `<g fill="${fill}">${out}</g>`;
}
/**
 * The Classic's sign lettering (D154): taller 5×7 capitals, hand-drawn for the two words New Game's marquee carries,
 * set two pixels apart. Each glyph is seven rows of five bits, top row first. Only these letters are drawn.
 */
const SIGN_GLYPHS: Record<string, string> = {
  A: '01110100011000111111100011000110001', C: '01110100011000010000100001000101110', G: '01110100011000010111100011000101110',
  H: '10001100011000111111100011000110001', I: '01110001000010000100001000010001110', L: '10000100001000010000100001000011111',
  M: '10001110111010110101100011000110001', P: '11110100011000111110100001000010000', S: '01110100011000001110000011000101110',
  T: '11111001000010000100001000010000100',
};
/** Width in pixels of `text` in the sign lettering (5 a glyph, 2 between). */
export const signWidth = (text: string): number => Math.max(0, text.length * 7 - 2);
/** Whether every letter of `text` has a sign glyph. */
export const signLetters = (text: string): boolean => [...text.toUpperCase()].every((ch) => ch in SIGN_GLYPHS);
/** `text` in the sign lettering, its top-left at (x, y), as runs of 1-pixel-high rects. */
function signText(text: string, x: number, y: number, fill: string): string {
  let out = '';
  [...text.toUpperCase()].forEach((ch, k) => {
    const g = SIGN_GLYPHS[ch];
    if (!g) return;
    for (let row = 0; row < 7; row++) {
      let col = 0;
      while (col < 5) {
        if (g[row * 5 + col] !== '1') { col++; continue; }
        let run = 1;
        while (col + run < 5 && g[row * 5 + col + run] === '1') run++;
        out += `<rect x="${x + k * 7 + col}" y="${y + row}" width="${run}" height="1"/>`;
        col += run;
      }
    }
  });
  return `<g fill="${fill}">${out}</g>`;
}
/** A marquee's name for a wrestler: the last word of the ring name, without its quotes, in capitals ("STEADY" SAM CALDER → CALDER). */
export const marqueeName = (name: string): string => (name.replace(/["“”]/g, '').trim().split(/\s+/).at(-1) ?? name).toUpperCase();

/** How a Saturday night at the Port Quinlan arena looks: the promise before it, or the crowd it drew against the hall. */
export type VenueState = 'before' | 'light' | 'strong' | 'sellout';
/**
 * The crowd's state from the hall's own capacity (D152): a sellout only on the actual result, a strong crowd from two
 * thirds full, a light one below. A packed small hall and a packed big one look the same.
 */
export const STRONG_HOUSE = 2 / 3;
export function venueState(attendance: number, capacity: number): Exclude<VenueState, 'before'> {
  if (capacity > 0 && attendance >= capacity) return 'sellout';
  return capacity > 0 && attendance / capacity >= STRONG_HOUSE ? 'strong' : 'light';
}
/** How many people stand outside, by the state and the share of the hall filled: more as the night goes better. */
export function venueCrowd(state: VenueState, fill: number): number {
  const f = Math.max(0, Math.min(1, fill));
  switch (state) {
    case 'before': return 3;
    case 'light': return 3 + Math.round(f * 10);
    case 'strong': return 14 + Math.round((f - STRONG_HOUSE) * 36);
    case 'sellout': return 44;
  }
}

/** The night's palette: the pixel world keeps its own colours in both themes, as the newsprint does. */
const PV = {
  sky: ['#141a29', '#19203a', '#1f2742'], star: '#c9d3e6', far: '#10151f', street: '#24262d', walk: '#3d3e46', curb: '#585a63',
  brick: '#7a3a2e', mortar: '#5b2a22', trim: '#c69a5c', cornice: '#9c4b3c', sign: '#2a1d18', signLit: '#ffd27a',
  marquee: '#1d1915', panel: '#efe4cb', panelInk: '#2a1d18', bulb: '#ffcf6b', door: '#3a2318', glass: '#c79a55', lobby: '#ffd99c',
  booth: '#2f4a5c', boothTrim: '#c69a5c', boothWin: '#ffe3a3', placard: '#b8322a', placardInk: '#fff4e0', lamp: '#ffe9b0', pole: '#3b3d45',
  coats: ['#16161d', '#2a2838', '#3a2626', '#1f2b33', '#33302a'], hat: '#0d0d12', skin: '#b98a6b', hair: '#3a2418',
};

/** A pixel person, 3 wide and 7 tall, standing on (x, base): a hat and coat, or hair and a coat. */
function pixelPerson(x: number, base: number, r: () => number, cls = ''): string {
  const coat = PV.coats[Math.floor(r() * PV.coats.length)]!;
  const hat = r() < 0.7;
  const top = base - 7;
  const head = hat
    ? `<rect x="${x + 1}" y="${top}" width="1" height="1" fill="${PV.hat}"/><rect x="${x}" y="${top + 1}" width="3" height="1" fill="${PV.hat}"/>`
    : `<rect x="${x}" y="${top + 1}" width="3" height="1" fill="${PV.hair}"/>`;
  return `<g${cls ? ` class="${cls}"` : ''}>${head}<rect x="${x + 1}" y="${top + 2}" width="1" height="1" fill="${PV.skin}"/>`
    + `<rect x="${x}" y="${top + 3}" width="3" height="3" fill="${coat}"/><rect x="${x}" y="${top + 6}" width="1" height="1" fill="${coat}"/><rect x="${x + 2}" y="${top + 6}" width="1" height="1" fill="${coat}"/></g>`;
}

export interface VenueSceneInfo {
  /** Seeds where the people stand, so the same night always looks the same. */
  key: string;
  state: VenueState;
  /** Attendance over capacity, 0 to 1 (ignored before the show). */
  fill: number;
  /** The marquee's two lines: who's presenting, and the main event (or "MAIN EVENT TBA"). */
  top: string;
  bill: string;
  /** What a screen reader hears. */
  label: string;
  /** The scene's width in pixels (default 160): a wider frame runs the sky and the street on to the right, for a title to sit over (D154). */
  width?: number;
  /** Snow falling, and lying on the ledges (D154: December). */
  snow?: boolean;
  /**
   * A taller marquee with the two lines in the sign lettering (D154: LAMPLIGHT / CLASSIC on New Game), for lines of
   * nine letters or fewer that it can draw; the ARENA sign shortens to make room. Otherwise the 3×5 font as usual.
   */
  sign?: boolean;
}

/**
 * Snow over a `w`×`h` frame, with a second copy of the same flakes a frame below it: the page drops the flakes into
 * place from a little above (D154), and the copy fills the bottom of the frame while they fall.
 */
function pixelSnow(r: () => number, w: number, h: number, n: number): string {
  const flakes = Array.from({ length: n }, () => [Math.floor(r() * w), Math.floor(r() * h), r() < 0.08 ? 2 : 1] as const);
  const set = (dy: number) => flakes.map(([x, y, z]) => `<rect x="${x}" y="${y + dy}" width="${z}" height="${z}"/>`).join('');
  return `<g class="pv-snow-wrap"><g class="pv-snow" fill="#eef2f8" opacity=".85">${set(0)}${set(h)}</g></g>`;
}

/** A small print needs larger lettering. Enlarge the boards with their type on narrow hall cards.
 * Keep one set of live words and the same frame while the window is resized or the picture arrives. */
const hallType = '<style>@media(max-width:680px){.venue-scene .hall-view{transform:var(--view)}.venue-scene .hall-sign{transform:var(--sign)}'
  + '.hall-scene .civic-front{transform:translate(-32px,-3.6px) scale(1.08)}'
  + '.venue-scene .hall-sign rect{opacity:1}.venue-scene .hall-sign text{transform:scaleX(var(--stretch))}}</style>';
/**
 * On a phone a hall fills its frame (I504): the picture is drawn 1.45 times the size from `x`, `y`, so the painted sign
 * can be read with the building round it. Every other width shows the whole street.
 */
const HALL_ZOOM = 1.45;
const hallView = (x: number, y: number, inside: string) =>
  `${hallType}<g class="hall-view" style="--view:translate(${(-x * HALL_ZOOM).toFixed(2)}px,${(-y * HALL_ZOOM).toFixed(2)}px) scale(${HALL_ZOOM})">${inside}</g>`;
function hallSign(sc: SceneEntry, name: string, words: string | readonly string[], width: number, height: number, dx = 0, dy = 0, deskTransform = ''): string {
  const t = sc.text[name];
  if (!t) return '';
  const [x, y, w, h] = t.box;
  const transform = `translate(${dx}px,${dy}px) scale(${width / w},${height / h})`;
  // A two-line board grows more in height than in width. Keep the letters from narrowing with it.
  const stretch = Math.min(2, (height / h) / (width / w));
  // The phone rule replaces this transform when it draws its own larger board.
  const offset = deskTransform ? ` transform="${deskTransform}"` : '';
  return `<g transform="translate(${x + w / 2} ${y + h / 2})"><g class="hall-sign"${offset} style="--sign:${transform};--stretch:${stretch}">`
    + `<rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" fill="${t.ground}" stroke="#64442a" stroke-width=".5" opacity="0"/>`
    + sceneText({ ...t, box: [-w / 2, -h / 2, w, h] }, words) + '</g></g>';
}

/**
 * The Port Quinlan arena before the show, painted (BACKLOG 76, scenes): the same frame and crop as the pixels (the
 * building in the left 160 units), the snow variant in December, the marquee's bulbs and two walkers as layers the page
 * animates as before, and the bill hung on the marquee's rails (I504; ARENA down the blade is painted). Every state
 * draws the same painting: the game shows only the night before.
 */
function paintedVenue(sc: SceneEntry, v: VenueSceneInfo): string {
  const W = v.width ?? 160;
  let s = `<svg class="venue-scene vs-${v.state} painted" viewBox="0 0 ${W} 90" preserveAspectRatio="xMinYMax slice" role="img" aria-label="${esc(v.label)}">`;
  const over = sc.text['marquee-1'], bill = sc.text['marquee-2'];
  const street = sceneImage(sc.base, sc)
    + sceneLayer(sc, 'bulbs', 'pv-bulbs', ' transform="translate(1.5 6) scale(.98 .82)"') + sceneLayer(sc, 'walker-1', 'pv-walk') + sceneLayer(sc, 'walker-2', 'pv-walk')
    + (over ? railLine(over, v.top) : '') + (bill ? railLine(bill, v.bill) : '');
  s += W === 280 ? hallView(0, 8.5, street) : street;
  if (v.snow) s += softSnow(seeded(`venue-snow:${v.key}`), W, 90);
  return `${s}</svg>`;
}

/**
 * The Port Quinlan arena on a Saturday night (D152), in pixels (viewBox 160×90, drawn at whole pixels): a narrow brick
 * front, a tall vertical sign, the marquee with the bill, and a ticket booth set off to the left. Always the same angle, so
 * it's recognisable at thumbnail size. The state changes the street: before the show the lights are on and the window's
 * ready; a light crowd leaves stretches of empty sidewalk; a strong one queues at the booth and the doors open on a warm
 * lobby; a sellout hangs SOLD OUT on the booth with a line down the block. The marquee's bulbs and two walkers carry the
 * `pv-bulbs` and `pv-walk` classes for a half-second reveal (the page animates them; the last frame is the still).
 */
export function harborVenueSvg(v: VenueSceneInfo): string {
  const sc = paintedScene('harbor-venue', v.snow ? 'snow' : undefined);
  if (sc === undefined) return sceneGround(`venue-scene vs-${v.state}`, [v.width ?? 160, 90], '#202539', v.label);
  if (sc && (v.width ?? 160) <= sc.units[0]) return paintedVenue(sc, v);
  return drawnVenueSvg(v);
}

/** Also used on New Game when the selected painting is unavailable. */
export function drawnVenueSvg(v: VenueSceneInfo): string {
  const r = seeded(`venue:${v.key}`);
  const open = v.state === 'strong' || v.state === 'sellout';
  const W = v.width ?? 160;
  let s = `<svg class="venue-scene vs-${v.state}" viewBox="0 0 ${W} 90" preserveAspectRatio="xMinYMax slice" shape-rendering="crispEdges" role="img" aria-label="${esc(v.label)}">`;
  // sky in bands, a few stars, the city behind
  s += `<rect width="${W}" height="90" fill="${PV.sky[0]}"/><rect y="22" width="${W}" height="20" fill="${PV.sky[1]}"/><rect y="42" width="${W}" height="30" fill="${PV.sky[2]}"/>`;
  for (let k = 0; k < Math.round((14 * W) / 160); k++) s += `<rect x="${Math.floor(r() * W)}" y="${Math.floor(r() * 30)}" width="1" height="1" fill="${PV.star}" opacity="${(0.4 + r() * 0.6).toFixed(2)}"/>`;
  let fx = 0;
  while (fx < W) { const w = 6 + Math.floor(r() * 10), hgt = 10 + Math.floor(r() * 22); if (fx + w < 40 || fx > 124) s += `<rect x="${fx}" y="${72 - hgt}" width="${w}" height="${hgt}" fill="${PV.far}"/>`; fx += w + 1; }
  // street and sidewalk
  s += `<rect y="72" width="${W}" height="10" fill="${PV.walk}"/><rect y="81" width="${W}" height="1" fill="${PV.curb}"/><rect y="82" width="${W}" height="8" fill="${PV.street}"/>`;
  for (let x = 4; x < W; x += 16) s += `<rect x="${x}" y="85" width="7" height="1" fill="${PV.curb}" opacity=".5"/>`;
  // the brick front: narrow and tall, with a cornice and two upper windows
  s += `<rect x="54" y="14" width="52" height="58" fill="${PV.brick}"/>`;
  for (let y = 17; y < 72; y += 3) {
    s += `<rect x="54" y="${y}" width="52" height="1" fill="${PV.mortar}"/>`;
    for (let x = 54 + ((y / 3) % 2 ? 2 : 5); x < 106; x += 7) s += `<rect x="${x}" y="${y - 2}" width="1" height="2" fill="${PV.mortar}"/>`;
  }
  s += `<rect x="52" y="11" width="56" height="3" fill="${PV.cornice}"/><rect x="52" y="10" width="56" height="1" fill="${PV.trim}"/><rect x="62" y="8" width="36" height="2" fill="${PV.cornice}"/>`;
  s += `<rect x="62" y="20" width="10" height="12" fill="${PV.door}"/><rect x="63" y="21" width="8" height="10" fill="${PV.glass}" opacity=".55"/><rect x="88" y="20" width="10" height="12" fill="${PV.door}"/><rect x="89" y="21" width="8" height="10" fill="${PV.glass}" opacity=".55"/>`;
  // the tall vertical sign at the front's right edge: ARENA, lit
  // A taller marquee in the sign lettering (D154) when both lines can be drawn in it; the vertical sign shortens above it.
  const big = v.sign === true && [v.top, v.bill].every((t) => signLetters(t) && signWidth(t) <= 62);
  const signH = big ? 31 : 40;
  s += `<rect x="104" y="4" width="11" height="${signH}" fill="${PV.sign}"/><rect x="104" y="4" width="11" height="1" fill="${PV.trim}"/><rect x="104" y="${3 + signH}" width="11" height="1" fill="${PV.trim}"/>`;
  [...'ARENA'].forEach((ch, k) => { s += pixelText(ch, 108, big ? 5 + k * 6 : 9 + k * 7, PV.signLit); });
  // the doors under the marquee: closed and lit before and on a light night, open on the lobby when the crowd's in
  if (open) {
    s += `<rect x="70" y="59" width="20" height="13" fill="${PV.lobby}"/><rect x="68" y="59" width="2" height="13" fill="${PV.door}"/><rect x="90" y="59" width="2" height="13" fill="${PV.door}"/>`;
    s += `<path d="M66 72h28l10 9H56z" fill="${PV.lobby}" opacity=".18" shape-rendering="auto"/>`;
  } else {
    s += `<rect x="68" y="59" width="24" height="13" fill="${PV.door}"/><rect x="79" y="59" width="2" height="13" fill="${PV.mortar}"/>`;
    s += `<rect x="70" y="61" width="8" height="5" fill="${PV.glass}"/><rect x="82" y="61" width="8" height="5" fill="${PV.glass}"/>`;
  }
  // the marquee: a cream panel with the bill in two lines, bulbs along both edges
  const mqTop = big ? 35 : 42;
  s += `<rect x="46" y="${mqTop}" width="70" height="${59 - mqTop}" fill="${PV.marquee}"/><rect x="48" y="${mqTop + 2}" width="66" height="${57 - mqTop - 2}" fill="${PV.panel}"/>`;
  if (big) {
    const sign = (t: string, y: number) => signText(t, 48 + Math.floor((66 - signWidth(t)) / 2), y, PV.panelInk);
    s += sign(v.top, 39) + sign(v.bill, 48);
  } else {
    const line = (t: string, y: number) => { const tt = pixelWidth(t) <= 64 ? t : t.slice(0, 16); return pixelText(tt, 48 + Math.floor((66 - pixelWidth(tt)) / 2), y, PV.panelInk); };
    s += line(v.top, 45) + line(v.bill, 51);
  }
  let bulbs = '';
  for (let x = 47; x < 116; x += 3) bulbs += `<rect x="${x}" y="${mqTop}" width="1" height="1"/><rect x="${x}" y="58" width="1" height="1"/>`;
  s += `<g class="pv-bulbs" fill="${PV.bulb}">${bulbs}</g>`;
  // the ticket booth, set off to the left of the doors: a kiosk with BOX on its front and a lit window
  s += `<rect x="28" y="50" width="16" height="22" fill="${PV.booth}"/><rect x="27" y="48" width="18" height="2" fill="${PV.boothTrim}"/>`;
  s += pixelText('BOX', 30, 52, PV.signLit) + `<rect x="31" y="59" width="10" height="6" fill="${PV.boothWin}"/><rect x="29" y="66" width="14" height="1" fill="${PV.boothTrim}"/>`;
  if (v.state === 'sellout') s += `<rect x="20" y="60" width="35" height="9" fill="${PV.placard}"/><rect x="20" y="60" width="35" height="1" fill="${PV.placardInk}" opacity=".5"/>` + pixelText('SOLD OUT', 22, 62, PV.placardInk);
  // a street lamp on the right
  s += `<rect x="138" y="44" width="1" height="28" fill="${PV.pole}"/><rect x="136" y="42" width="5" height="2" fill="${PV.pole}"/><rect x="137" y="44" width="3" height="1" fill="${PV.lamp}"/>`;
  s += `<path d="M131 72h15l4 9h-23z" fill="${PV.lamp}" opacity=".10" shape-rendering="auto"/>`;
  // the people
  const n = venueCrowd(v.state, v.fill);
  const spots: number[] = [];
  if (v.state === 'light' || v.state === 'before') {
    // small groups with sidewalk between them
    const groups = [[36, 40], [96, 100, 104], [10, 14], [124, 128], [60], [146, 150], [22], [112, 116], [2], [154], [80], [132], [70]];
    for (const g of groups) for (const x of g) spots.push(x);
  } else {
    // a queue at the booth running left, then the doors, then the block to the right
    for (let x = 26; x >= 0; x -= 4) spots.push(x);
    for (const x of [72, 76, 82, 86]) spots.push(x);
    for (let x = 96; x < 160; x += 4) spots.push(x);
    for (let x = 28; x >= 2; x -= 4) spots.push(x + 1);
    for (let x = 98; x < 158; x += 4) spots.push(x);
  }
  let people = '';
  spots.slice(0, n).forEach((x, k) => {
    const row = v.state === 'sellout' && k >= 27 ? 1 : 0;
    const walker = v.state === 'before' && k < 2;
    people += pixelPerson(x + (row ? 2 : 0), 79 - row * 3, r, walker ? 'pv-walk' : '');
  });
  s += `<g class="pv-people">${people}</g>`;
  if (v.snow) {
    // snow lying on the cornice, the marquee, the booth's roof and along the curb, then falling over it all
    s += `<g fill="#eef2f8"><rect x="52" y="9" width="56" height="1"/><rect x="62" y="7" width="36" height="1"/><rect x="46" y="${mqTop - 1}" width="70" height="1"/><rect x="27" y="47" width="18" height="1"/><rect x="104" y="3" width="11" height="1"/>`
      + `<rect y="80" width="${W}" height="1" opacity=".6"/></g>` + pixelSnow(r, W, 90, Math.round(W * 0.28));
  }
  return `${s}</svg>`;
}

/** The arena inside (D167 slice 1): a dark house, the ring lit, red seats that read as empty at a glance. */
const AI = {
  dark: '#070910', wall: '#121726', truss: '#2a2f3d', can: '#454b5b', lamp: '#ffe9b0', floor: '#181c29',
  riser: '#202536', riserHi: '#2e3448', aisle: '#2a3043', rail: '#5a6072', seat: '#6a2d2e', seatTop: '#8a3d37', seatLeg: '#3c1c1e',
  mat: '#ddd5c3', matShade: '#c3baa5', apron: '#24406a', apronHi: '#3a5f92', post: '#c9ccd3', ropes: ['#c0392f', '#ece7dc', '#3569a8'],
  skin: ['#ecc39d', '#d9a274', '#c4885a', '#a56b43', '#7b4b2c'], hair: ['#231b16', '#3e2a1e', '#62432a', '#8c6136'], hat: '#0f0f15',
  coats: ['#3b4c66', '#5d4b3b', '#6f6757', '#33433a', '#4d3240', '#7d6c53', '#3a4253', '#62606c', '#8d7d63', '#46586f', '#2b2b33', '#6b4a3a'],
  flash: '#fffbe8',
};
/**
 * One of the crowd in a seat (D167): a hat or a tuft of hair, a face and a coat, 3 pixels wide, standing on `base`. With
 * `arms`, both arms up in a group of that class (the page shows them when the house reacts).
 */
function crowdPerson(r: () => number, x: number, base: number, arms?: string): string {
  const coat = AI.coats[Math.floor(r() * AI.coats.length)]!, skin = AI.skin[Math.floor(r() * AI.skin.length)]!;
  const hat = r() < 0.45;
  const top = hat ? `<rect x="${x}" y="${base - 5}" width="3" height="1" fill="${AI.hat}"/>` : `<rect x="${x + 1}" y="${base - 5}" width="1" height="1" fill="${AI.hair[Math.floor(r() * AI.hair.length)]!}"/>`;
  const raised = !arms ? '' : `<g class="${arms}"><rect x="${x - 1}" y="${base - 6}" width="1" height="2" fill="${skin}"/><rect x="${x + 3}" y="${base - 6}" width="1" height="2" fill="${skin}"/></g>`;
  return `${top}<rect x="${x + 1}" y="${base - 4}" width="1" height="1" fill="${skin}"/><rect x="${x}" y="${base - 3}" width="3" height="2" fill="${coat}"/>${raised}`;
}
/** One seat in the house: where it is, and when it fills (a lower rank fills first). */
interface ArenaSeat { x: number; base: number; rank: number; group: number }
/**
 * Every seat the interior draws, in a fixed layout, ranked in the order a house fills: ringside first, then the side
 * stand from its front row back, then the far stand from the floor up, the back rows last. Each seat's rank is jittered
 * by the night's seed, and a few seats in every section are no-shows until late, so a good house still shows gaps.
 */
function arenaSeats(r: () => number): ArenaSeat[] {
  const seats: ArenaSeat[] = [];
  const add = (x: number, base: number, rank: number, group: number) => seats.push({ x, base, rank: rank + r() * 30 + (r() < 0.06 ? 90 : 0), group });
  // Ringside: the floor rows in front of the ring, then the short rows at its sides.
  [72, 77, 82, 87].forEach((base, k) => { for (let x = 58; x <= 194; x += 4) add(x, base, k * 6, 0); });
  [46, 52, 58].forEach((base, k) => { for (let x = 58; x <= 80; x += 4) add(x, base, 6 + k * 6, 0); for (let x = 178; x <= 194; x += 4) add(x, base, 6 + k * 6, 0); });
  // The side stand on the left, its front row (nearest the ring) first.
  for (let k = 0; k < 8; k++) for (let x = 3; x <= 47; x += 4) add(x, 44 + 6 * k, 60 + k * 12, 1);
  // The far stand across the ring, from the floor up: its top three rows are the back rows.
  for (let k = 0; k < 5; k++) for (let x = 3; x <= 195; x += 4) if (!(x >= 62 && x < 70) && !(x >= 130 && x < 138)) add(x, 33 - 5 * k, 150 + k * 18, k < 2 ? 2 : 3);
  return seats;
}
export interface ArenaInsideInfo {
  /** Seeds the seats and the faces, so the same night always draws the same house. */
  key: string;
  /** Paid attendance and the hall's capacity: the house drawn is this share of the seats. */
  attendance: number;
  capacity: number;
  /** What a screen reader hears. */
  label: string;
  /** The belt on a table at ringside (D168): a vacant championship's crowning night. */
  belt?: boolean;
}
/**
 * The Port Quinlan arena from inside on the night (D167 slice 1), in pixels (viewBox 200×90): one fixed shot from the
 * back corner, the ring lit in the middle, ringside rows in front of it, a raked side stand on the left and the far stand
 * across the back. The house filled is the night's attendance over the hall's capacity, seat for seat in a stable order
 * (ringside, the side stand front to back, the far stand from the floor up), so a light house leaves the back rows red
 * and empty and a sellout fills every seat, puts a standing row along the back rail and gets the biggest reaction.
 * Illustrative: the game doesn't track who sat where. The reveal's parts carry classes for the page to animate once
 * (`ai-dim` the house lights, `ai-ring` the ring lights, `ai-g0`…`ai-g3` and `ai-sro` the sections filling,
 * `ai-cheer` and `ai-flash` the reaction); the last frame is the still.
 */
/** The night's house: its seats and which of them are filled, from the night's seed (the stream goes on for the faces). */
function arenaHouse(v: ArenaInsideInfo) {
  const r = seeded(`inside:${v.key}`);
  const fill = v.capacity > 0 ? Math.max(0, Math.min(1, v.attendance / v.capacity)) : 0;
  const state = venueState(v.attendance, v.capacity);
  const seats = arenaSeats(r);
  const order = seats.map((s, i) => [i, s.rank] as const).sort((a, b) => a[1] - b[1]);
  const filled = new Set(order.slice(0, state === 'sellout' ? seats.length : Math.min(seats.length - 1, Math.round(fill * seats.length))).map(([i]) => i));
  return { r, state, seats, filled };
}
/**
 * Each section's filled share of its seats on the night (BACKLOG 76, scenes), from the same seats and order the pixel
 * interior draws: ringside (group 0), the side stand (1) and the far stand (2 and 3). A sellout stands a row along the
 * back rail; a strong house or a sellout cheers.
 */
export function sectionShares(v: ArenaInsideInfo): { ringside: number; side: number; far: number; sro: boolean; cheer: boolean } {
  const { state, seats, filled } = arenaHouse(v);
  const share = (groups: number[]) => {
    const ids = seats.map((s, i) => [s, i] as const).filter(([s]) => groups.includes(s.group));
    return ids.filter(([, i]) => filled.has(i)).length / ids.length;
  };
  return { ringside: share([0]), side: share([1]), far: share([2, 3]), sro: state === 'sellout', cheer: state === 'sellout' || state === 'strong' };
}
export function arenaInsideSvg(v: ArenaInsideInfo): string {
  const shares = sectionShares(v);
  const layers = ['ringlight'];
  for (const [name, visible] of Object.entries(shares)) if (visible && name !== 'cheer') layers.push(name);
  if (v.belt) layers.push('belt');
  const sc = paintedScene('arena-inside', undefined, layers);
  const house = sceneOf('arena-inside');
  const cheers = house && shares.cheer ? optionalLayer(house, 'cheer', 'ai-cheer') : '';
  if (sc === undefined) return sceneGround('venue-scene arena-inside', house!.units, AI.wall, v.label);
  if (sc) return paintedArena(sc, v, shares, cheers);
  const { r, state, seats, filled } = arenaHouse(v);
  let s = `<svg class="venue-scene arena-inside ai-${state}" viewBox="0 0 200 90" preserveAspectRatio="xMidYMid slice" shape-rendering="crispEdges" role="img" aria-label="${esc(v.label)}">`;
  // the hall: dark walls, the back rail, the floor
  s += `<rect width="200" height="90" fill="${AI.wall}"/><rect width="200" height="7" fill="${AI.dark}"/><rect y="34" width="200" height="56" fill="${AI.floor}"/>`;
  // the stands' risers, drawn before the seats: the far stand's five rows and its two aisles, the side stand's eight
  for (let k = 0; k < 5; k++) { const b = 33 - 5 * k; s += `<rect y="${b - 5}" width="200" height="5" fill="${AI.riser}"/><rect y="${b}" width="200" height="1" fill="${AI.riserHi}"/>`; }
  s += `<rect x="63" y="8" width="6" height="26" fill="${AI.aisle}"/><rect x="131" y="8" width="6" height="26" fill="${AI.aisle}"/>`;
  for (let k = 0; k < 8; k++) { const b = 44 + 6 * k; s += `<rect x="1" y="${b - 5}" width="51" height="6" fill="${AI.riser}"/><rect x="1" y="${b}" width="51" height="1" fill="${AI.riserHi}"/>`; }
  s += `<rect x="52" y="36" width="1" height="54" fill="${AI.rail}"/><rect x="0" y="7" width="200" height="1" fill="${AI.rail}"/><rect x="56" y="66" width="144" height="1" fill="${AI.rail}"/>`;
  // the seats: an empty seat is a red block; a filled one, a head and a coat
  const person = (x: number, base: number, cheer: boolean) => crowdPerson(r, x, base, cheer ? 'ai-cheer' : undefined);
  const groups: string[] = ['', '', '', ''];
  let empty = '', flashes = '';
  const cheerOdds = state === 'sellout' ? 0.12 : state === 'strong' ? 0.03 : 0;
  seats.forEach((seat, i) => {
    empty += `<rect x="${seat.x}" y="${seat.base - 1}" width="3" height="1" fill="${AI.seatLeg}"/>`;
    if (!filled.has(i)) { empty += `<rect x="${seat.x}" y="${seat.base - 3}" width="3" height="1" fill="${AI.seat}"/><rect x="${seat.x}" y="${seat.base - 2}" width="3" height="1" fill="${AI.seatTop}"/>`; return; }
    groups[seat.group] += person(seat.x, seat.base, r() < cheerOdds);
    if (state === 'sellout' && r() < 0.025) flashes += `<rect x="${seat.x + 1}" y="${seat.base - 6}" width="1" height="1"/>`;
  });
  s += `<g class="ai-seats">${empty}</g>`;
  s += groups.map((g, k) => `<g class="ai-g${k}">${g}</g>`).join('');
  // a sellout stands along the back rail, behind the last row
  if (state === 'sellout') {
    let sro = '';
    for (let x = 1; x <= 197; x += 4) if (r() < 0.85) sro += person(x, 7, r() < 0.2);
    s += `<g class="ai-sro">${sro}</g><rect y="7" width="200" height="1" fill="${AI.rail}"/>`;
  }
  // the ring: a lit mat in perspective, the apron, four posts and three ropes a side
  s += `<path d="M96 42H160L170 58H86Z" fill="${AI.mat}"/><path d="M90 52H166L170 58H86Z" fill="${AI.matShade}"/>`;
  s += `<rect x="86" y="58" width="85" height="6" fill="${AI.apron}"/><rect x="86" y="58" width="85" height="1" fill="${AI.apronHi}"/>`;
  AI.ropes.forEach((c, j) => {
    s += `<rect x="96" y="${35 + 2 * j}" width="64" height="1" fill="${c}"/><rect x="86" y="${51 + 2 * j}" width="85" height="1" fill="${c}"/>`;
    for (let t = 0; t <= 10; t++) s += `<rect x="${95 - t}" y="${35 + 2 * j + Math.round(t * 1.6)}" width="1" height="1" fill="${c}"/><rect x="${160 + t}" y="${35 + 2 * j + Math.round(t * 1.6)}" width="1" height="1" fill="${c}"/>`;
  });
  s += [[95, 34], [159, 34], [85, 50], [169, 50]].map(([x, y]) => `<rect x="${x}" y="${y}" width="2" height="8" fill="${AI.post}"/>`).join('');
  // the belt on a draped table at ringside, on a crowning night (D168)
  if (v.belt) s += '<g class="ai-belt"><rect x="176" y="60" width="14" height="1" fill="#6b4c35"/><rect x="176" y="61" width="14" height="4" fill="#7a1f24"/><rect x="177" y="65" width="1" height="1" fill="#3a2a1f"/><rect x="188" y="65" width="1" height="1" fill="#3a2a1f"/>'
    + '<rect x="178" y="58" width="10" height="2" fill="#1c1612"/><rect x="181" y="57" width="4" height="3" fill="#d8b45a"/><rect x="182" y="57" width="2" height="1" fill="#f4dc94"/><rect x="179" y="58" width="1" height="1" fill="#d8b45a"/><rect x="186" y="58" width="1" height="1" fill="#d8b45a"/></g>';
  // the lighting truss over the ring, and the light it throws (the ring lights come up first in the reveal)
  s += `<rect x="78" y="2" width="104" height="1" fill="${AI.truss}"/>` + [98, 114, 130, 146, 162].map((x) => `<rect x="${x}" y="3" width="3" height="2" fill="${AI.can}"/>`).join('');
  s += `<g class="ai-ring">${[98, 114, 130, 146, 162].map((x) => `<rect x="${x + 1}" y="5" width="1" height="1" fill="${AI.lamp}"/>`).join('')}<path d="M92 5H170L176 64H80Z" fill="${AI.lamp}" opacity=".07" shape-rendering="auto"/></g>`;
  if (flashes) s += `<g class="ai-flash" fill="${AI.flash}">${flashes}</g>`;
  // the house lights, down at the start of the reveal and gone in the still
  s += `<rect class="ai-dim" width="200" height="90" fill="${AI.dark}" opacity="0"/>`;
  return `${s}</svg>`;
}

/**
 * The arena from inside, painted (BACKLOG 76, scenes): the empty house as the base, each section's crowd a layer shown
 * to its share of the night's seats (`sectionShares`), behind a soft-edged mask that opens ringside from the centre
 * outward, the side stand from the ring side back and the far stand from the floor up. A sellout stands a row along the
 * back rail; a strong house or a sellout cheers; the belt sits at ringside on a crowning night. The reveal's classes are
 * the pixel interior's (`ai-dim`, `ai-ring`, `ai-g0`, `ai-g1`, `ai-g3`, `ai-sro`, `ai-cheer`, `ai-flash`, `ai-belt`).
 */
function paintedArena(sc: SceneEntry, v: ArenaInsideInfo, sh: ReturnType<typeof sectionShares>, cheers: string): string {
  const [W, H] = sc.units;
  const state = venueState(v.attendance, v.capacity), n = ++sceneCount, pad = 4;
  let defs = `<filter id="sf${n}" filterUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><feGaussianBlur stdDeviation="2"/></filter>`;
  const section = (name: string, cls: string, share: number, from: 'centre' | 'right' | 'bottom') => {
    const layer = sc.layers[name];
    if (!layer || share <= 0) return '';
    const img = sceneImage(layer.href, sc);
    if (share >= 1) return `<g class="${cls}" data-share="1.00">${img}</g>`;
    const [x, y, w, h] = layer.bounds;
    const open = from === 'centre' ? [x + (w * (1 - share)) / 2, y - pad, w * share, h + 2 * pad]
      : from === 'right' ? [x + w * (1 - share), y - pad, w * share + pad, h + 2 * pad]
        : [x - pad, y + h * (1 - share), w + 2 * pad, h * share + pad];
    const id = `sm${n}-${name}`;
    defs += `<mask id="${id}" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><rect x="${open[0]!.toFixed(2)}" y="${open[1]!.toFixed(2)}" width="${open[2]!.toFixed(2)}" height="${open[3]!.toFixed(2)}" fill="#fff" filter="url(#sf${n})"/></mask>`;
    return `<g class="${cls}" data-share="${share.toFixed(2)}" mask="url(#${id})">${img}</g>`;
  };
  let body = sceneImage(sc.base, sc) + sceneLayer(sc, 'ringlight', 'ai-ring');
  body += section('far', 'ai-g3', sh.far, 'bottom') + section('side', 'ai-g1', sh.side, 'right') + section('ringside', 'ai-g0', sh.ringside, 'centre');
  if (sh.sro) body += sceneLayer(sc, 'sro', 'ai-sro');
  body += cheers;
  if (v.belt) body += sceneLayer(sc, 'belt', 'ai-belt');
  if (state === 'sellout') {
    const r = seeded(`inside-flash:${v.key}`), spots = [sc.layers.ringside?.bounds, sc.layers.far?.bounds].filter((b) => b !== undefined);
    let flashes = '';
    for (let k = 0; k < 8 && spots.length; k++) { const [x, y, w, h] = spots[k % spots.length]!; flashes += `<circle cx="${(x + r() * w).toFixed(1)}" cy="${(y + r() * h * 0.6).toFixed(1)}" r=".7"/>`; }
    body += `<g class="ai-flash" fill="${AI.flash}">${flashes}</g>`;
  }
  body += `<rect class="ai-dim" width="${W}" height="${H}" fill="${AI.dark}" opacity="0"/>`;
  return `<svg class="venue-scene arena-inside ai-${state} painted" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${esc(v.label)}"><defs>${defs}</defs>${body}</svg>`;
}

/** The road between towns (D167 slice 2): night highway, hills, the troupe's car and a green route sign. */
const RD = {
  sky: ['#10141f', '#151b2b', '#1b2336'], star: '#c9d3e6', moon: '#efe6cf', hillFar: '#1a2130', hill: '#141a26', town: '#ffd99c',
  road: '#22242b', shoulder: '#4a4c55', dash: '#d8c48a', post: '#6b7079', sign: '#1f5c3a', signEdge: '#e8efe9', signInk: '#f2f5f0',
  car: '#7a2b2b', carHi: '#a54540', glass: '#9fb4c8', tyre: '#0b0b0e', chrome: '#c9ccd3', beam: '#ffe9b0', tail: '#ff5a4a', snow: '#eef2f8',
};
export interface RoadSceneInfo {
  /** Home shows the first stop, keeping the sign above any portraits. Only the week turn drives in. */
  home?: 'open' | 'pair';
  /** Seeds the stars and the hills, so the same week draws the same road. */
  key: string;
  /** The route sign's two lines, in capitals the pixel font draws: the day, and the town. */
  day: string;
  town: string;
  /** The hall, the painted sign's third line (Ringside A06); the pixel sign keeps its two lines. */
  hall?: string;
  /** What a screen reader hears. */
  label: string;
  /** Snow on the ground and falling (December). */
  snow?: boolean;
}
/**
 * The road to the week's first stop (D167 slice 2), in pixels (viewBox 200×48): a night highway under hills, a far town
 * lit on the horizon, the promotion's car driving in from the left with its lights on, and a green route sign naming the
 * day and the town. The car carries `rd-car` and its beam `rd-beam` for a short drive-in (the page animates them once;
 * the still has the car pulled up by the sign).
 */
export function roadSceneSvg(v: RoadSceneInfo): string {
  const sc = paintedScene('road', v.snow ? 'snow' : undefined, v.home ? [] : undefined);
  if (v.home) {
    // Keep the route visible on the navy ground even when the painting is slow or unavailable.
    const route = sceneOf('road')?.text.route;
    const words = route ? sceneText(route, `${v.day} · ${v.town}`) : '';
    const image = sc ? sceneImage(sc.base, sc) : '';
    // When the portraits fill the panel, frame the town behind them and take the sign from the same painting.
    const pair = v.home === 'pair';
    const town = pair ? `<svg viewBox="0 0 120 48" preserveAspectRatio="xMaxYMid slice" aria-hidden="true">${image}</svg>` : '';
    const crop = pair ? '120.5 5.5 68.5 18' : '0 0 194.25 48';
    return town + `<svg viewBox="${crop}" preserveAspectRatio="xMaxYMid slice" role="img" aria-label="${esc(v.label)}">`
      + image + words + '</svg>';
  }
  if (sc === undefined) return sceneGround('venue-scene road-scene', sceneOf('road')!.units, '#10192b', v.label);
  if (sc) {
    // painted (BACKLOG 76, scenes): the car and its beam drive in together, as the pixels' `rd-car` group does
    return `<svg class="venue-scene road-scene painted" viewBox="0 0 ${sc.units[0]} ${sc.units[1]}" preserveAspectRatio="xMaxYMid slice" role="img" aria-label="${esc(v.label)}">`
      + sceneImage(sc.base, sc)
      + `<g class="rd-car">${sceneLayer(sc, 'beam', 'rd-beam')}${sceneLayer(sc, 'car')}</g>`
      + `${sceneWords(sc, 'route', v.hall ? [v.day, v.town, v.hall] : [v.day, v.town])}</svg>`;
  }
  const r = seeded(`road:${v.key}`);
  const W = 200, H = 48;
  let s = `<svg class="venue-scene road-scene" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMaxYMid slice" shape-rendering="crispEdges" role="img" aria-label="${esc(v.label)}">`;
  s += `<rect width="${W}" height="${H}" fill="${RD.sky[0]}"/><rect y="12" width="${W}" height="10" fill="${RD.sky[1]}"/><rect y="22" width="${W}" height="10" fill="${RD.sky[2]}"/>`;
  for (let k = 0; k < 18; k++) s += `<rect x="${Math.floor(r() * W)}" y="${Math.floor(r() * 20)}" width="1" height="1" fill="${RD.star}" opacity="${(0.35 + r() * 0.65).toFixed(2)}"/>`;
  s += `<rect x="24" y="5" width="4" height="4" fill="${RD.moon}"/><rect x="23" y="6" width="1" height="2" fill="${RD.moon}"/><rect x="28" y="6" width="1" height="2" fill="${RD.moon}"/><rect x="25" y="5" width="2" height="1" fill="${RD.sky[0]}"/>`;
  // two ridges of hills, the far one paler, and a small town lit on the horizon ahead
  let far = '', near = '';
  for (let x = 0, y = 24; x < W; x += 2) { y = Math.max(19, Math.min(27, y + Math.round((r() - 0.5) * 3))); far += `<rect x="${x}" y="${y}" width="2" height="${32 - y}" fill="${RD.hillFar}"/>`; }
  for (let x = 0, y = 28; x < W; x += 2) { y = Math.max(25, Math.min(31, y + Math.round((r() - 0.5) * 3))); near += `<rect x="${x}" y="${y}" width="2" height="${33 - y}" fill="${RD.hill}"/>`; }
  s += far;
  for (let k = 0; k < 9; k++) s += `<rect x="${172 + Math.floor(r() * 22)}" y="${24 + Math.floor(r() * 5)}" width="1" height="1" fill="${RD.town}" opacity="${(0.5 + r() * 0.5).toFixed(2)}"/>`;
  s += near;
  // the road: shoulder, asphalt, a dashed centre line
  s += `<rect y="32" width="${W}" height="1" fill="${RD.shoulder}"/><rect y="33" width="${W}" height="15" fill="${RD.road}"/><rect y="47" width="${W}" height="1" fill="${RD.shoulder}"/>`;
  for (let x = 2; x < W; x += 12) s += `<rect x="${x}" y="40" width="6" height="1" fill="${RD.dash}" opacity=".8"/>`;
  if (v.snow) s += `<rect y="31" width="${W}" height="2" fill="${RD.snow}" opacity=".7"/>`;
  // the route sign on two posts: the day, then the town, in the pixel font
  const fit = (t: string) => { let u = t.toUpperCase(); while (u.length && pixelWidth(u) > 56) u = u.slice(0, -1); return u; };
  const day = fit(v.day), town = fit(v.town), sw = Math.max(pixelWidth(day), pixelWidth(town)) + 8, sx = 186 - sw;
  s += `<rect x="${sx + 4}" y="20" width="1" height="13" fill="${RD.post}"/><rect x="${sx + sw - 5}" y="20" width="1" height="13" fill="${RD.post}"/>`;
  s += `<rect x="${sx}" y="4" width="${sw}" height="17" fill="${RD.signEdge}"/><rect x="${sx + 1}" y="5" width="${sw - 2}" height="15" fill="${RD.sign}"/>`;
  s += pixelText(day, sx + Math.floor((sw - pixelWidth(day)) / 2), 7, RD.signInk) + pixelText(town, sx + Math.floor((sw - pixelWidth(town)) / 2), 13, RD.signInk);
  // the car, a two-tone sedan heading right, its beam on the road ahead
  const cx = 96, cy = 36;
  const car = `<g class="rd-car"><path class="rd-beam" d="M${cx + 20} ${cy + 3}L${cx + 46} ${cy}V${cy + 9}Z" fill="${RD.beam}" opacity=".18" shape-rendering="auto"/>`
    + `<rect x="${cx + 4}" y="${cy - 3}" width="9" height="3" fill="${RD.car}"/><rect x="${cx + 5}" y="${cy - 2}" width="3" height="2" fill="${RD.glass}"/><rect x="${cx + 9}" y="${cy - 2}" width="3" height="2" fill="${RD.glass}"/>`
    + `<rect x="${cx}" y="${cy}" width="20" height="4" fill="${RD.carHi}"/><rect x="${cx}" y="${cy + 3}" width="20" height="1" fill="${RD.chrome}"/>`
    + `<rect x="${cx + 19}" y="${cy + 1}" width="1" height="1" fill="${RD.beam}"/><rect x="${cx}" y="${cy + 1}" width="1" height="1" fill="${RD.tail}"/>`
    + `<rect x="${cx + 3}" y="${cy + 4}" width="3" height="2" fill="${RD.tyre}"/><rect x="${cx + 14}" y="${cy + 4}" width="3" height="2" fill="${RD.tyre}"/></g>`;
  s += car;
  if (v.snow) s += pixelSnow(r, W, H, 40);
  return `${s}</svg>`;
}

/** One side of the marquee's main event: the name as billed, and the name that went up in its place (if it changed). */
export interface MarqueeSide { was: string; now?: string }
export interface MarqueeSwapInfo {
  /** Seeds the brickwork's stars and the crate's letters. */
  key: string;
  /** The marquee's top line ("PQW WRESTLING"), and the main event's two sides, left and right of VS. */
  top: string;
  left: MarqueeSide;
  right: MarqueeSide;
  /** What a screen reader hears. */
  label: string;
}
/**
 * The marquee substitution (D167 slice 3), a close-up of the Port Quinlan marquee in pixels (viewBox 150×60): the main
 * event as it stands after a change of bill, with a ladder against the marquee and the billed name's letters down in a
 * crate on the sidewalk. Each side of VS is set from the middle outward, so a change on one side never moves the other.
 * For the reveal, the page animates `mq-old` (the billed letters, coming down), `mq-hand` (an arm with a letter, from
 * below), `mq-new` (each new letter going up in turn, `--i` its order) and `mq-crate`; the still is the last frame.
 */
export function marqueeSwapSvg(v: MarqueeSwapInfo): string {
  const change = v.left.now !== undefined || v.right.now !== undefined;
  const sc = paintedScene('marquee-close', undefined, change ? undefined : []);
  if (sc === undefined) return sceneGround('venue-scene marquee-swap', sceneOf('marquee-close')!.units, PV.brick, v.label);
  if (sc) return paintedMarquee(sc, v);
  const r = seeded(`marquee:${v.key}`);
  const W = 150, H = 60;
  const fit = (t: string) => { let u = t.toUpperCase(); while (u.length && pixelWidth(u) > 55) u = u.slice(0, -1); return u; };
  let s = `<svg class="venue-scene marquee-swap" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" shape-rendering="crispEdges" role="img" aria-label="${esc(v.label)}">`;
  // the brick front behind the marquee, the sidewalk below
  s += `<rect width="${W}" height="${H}" fill="${PV.brick}"/>`;
  for (let y = 3; y < 50; y += 3) {
    s += `<rect y="${y}" width="${W}" height="1" fill="${PV.mortar}"/>`;
    for (let x = (y / 3) % 2 ? 2 : 5; x < W; x += 7) s += `<rect x="${x}" y="${y - 2}" width="1" height="2" fill="${PV.mortar}"/>`;
  }
  s += `<rect x="58" y="38" width="34" height="12" fill="${PV.lobby}"/><rect x="56" y="38" width="2" height="12" fill="${PV.door}"/><rect x="92" y="38" width="2" height="12" fill="${PV.door}"/>`;
  s += `<rect y="50" width="${W}" height="8" fill="${PV.walk}"/><rect y="58" width="${W}" height="2" fill="${PV.curb}"/>`;
  // the marquee: dark frame, cream panel, bulbs on both edges
  s += `<rect x="8" y="5" width="134" height="31" fill="${PV.marquee}"/><rect x="10" y="7" width="130" height="27" fill="${PV.panel}"/>`;
  let bulbs = '';
  for (let x = 9; x < 142; x += 3) bulbs += `<rect x="${x}" y="5" width="1" height="1"/><rect x="${x}" y="35" width="1" height="1"/>`;
  s += `<g class="mq-bulbs" fill="${PV.bulb}">${bulbs}</g>`;
  const top = fit(v.top);
  s += pixelText(top, 10 + Math.floor((130 - pixelWidth(top)) / 2), 11, PV.panelInk);
  s += `<rect x="20" y="18" width="110" height="1" fill="${PV.panelInk}" opacity=".25"/>`;
  // the main event: VS in the middle, the left name set right to it, the right name set left from it
  const line = 23, vsX = 72;
  s += pixelText('VS', vsX, line, PV.panelInk);
  const at = (name: string, side: 'left' | 'right') => (side === 'left' ? vsX - 5 - pixelWidth(name) : vsX + 11);
  let old = '', fresh = '', order = 0, count = 0;
  const changed: Array<{ side: 'left' | 'right'; was: string }> = [];
  for (const side of ['left', 'right'] as const) {
    const m = v[side], was = fit(m.was), now = m.now !== undefined ? fit(m.now) : null;
    if (now === null) { s += pixelText(was, at(was, side), line, PV.panelInk); continue; }
    changed.push({ side, was });
    old += pixelText(was, at(was, side), line, PV.panelInk);
    const x0 = at(now, side);
    [...now].forEach((ch, k) => { fresh += `<g class="mq-new" style="--i:${order++}">${pixelText(ch, x0 + 4 * k, line, PV.panelInk)}</g>`; });
    count = order;
  }
  s += `<g class="mq-old" opacity="0">${old}</g><g class="mq-fresh" style="--n:${Math.max(1, count)}">${fresh}</g>`;
  // a ladder against the marquee on the changed side, and the billed letters down in a crate at its foot
  const first = changed[0];
  if (first) {
    const lx = first.side === 'left' ? 14 : 130;
    s += `<g fill="${PV.trim}"><rect x="${lx}" y="35" width="1" height="21"/><rect x="${lx + 5}" y="35" width="1" height="21"/>`;
    for (let y = 38; y < 56; y += 4) s += `<rect x="${lx + 1}" y="${y}" width="4" height="1"/>`;
    s += `</g>`;
    const cx = first.side === 'left' ? 24 : 102, letters = [...first.was.replace(/[^A-Z0-9]/g, '')].slice(0, 4);
    let crate = '';
    letters.forEach((ch, k) => {
      const y = 46 + Math.floor(r() * 3);
      crate += `<rect x="${cx + 2 + k * 6}" y="${y}" width="5" height="7" fill="${PV.panel}"/>` + pixelText(ch, cx + 3 + k * 6, y + 1, PV.panelInk);
    });
    crate += `<rect x="${cx}" y="51" width="26" height="6" fill="${PV.door}"/><rect x="${cx}" y="51" width="26" height="1" fill="${PV.glass}"/><rect x="${cx + 3}" y="53" width="20" height="1" fill="${PV.mortar}"/>`;
    s += `<g class="mq-crate">${crate}</g>`;
    // the arm that does it, from below the marquee, a blank letter in hand, moving along the name as it goes up
    // (seen only while it moves; `--w` is how far it travels)
    const m = v[first.side], now = m.now !== undefined ? fit(m.now) : '';
    const hx = at(now, first.side), travel = Math.max(0, (now.length - 1) * 4);
    s += `<g class="mq-hand" opacity="0" style="--w:${travel}px"><rect x="${hx}" y="34" width="4" height="${H - 34}" fill="${PV.coats[3]}"/><rect x="${hx}" y="31" width="4" height="3" fill="${PV.skin}"/>`
      + `<rect x="${hx - 1}" y="${line + 6}" width="5" height="3" fill="${PV.panel}"/></g>`;
  }
  return `${s}</svg>`;
}

/**
 * The marquee close-up, painted (BACKLOG 76, scenes): the top line and the main event in letter tiles, as a real
 * marquee's letters, both names in one tile width; a changed name's old letters (`mq-old`) and new ones (`mq-new`, one
 * at a time by `--i`), and on the first changed side the ladder, the crate (`mq-crate`) and the arm (`mq-hand`), moved
 * so its hand starts at the new name's first letter and travels `--w` along it.
 */
function paintedMarquee(sc: SceneEntry, v: MarqueeSwapInfo): string {
  const [W, H] = sc.units;
  let s = `<svg class="venue-scene marquee-swap painted" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${esc(v.label)}">`;
  s += sceneImage(sc.base, sc);
  const top = sc.text.top, boxes = { left: sc.text['name-left'], right: sc.text['name-right'] };
  if (top) s += letterTiles(top, v.top, 'middle');
  const L = boxes.left, R = boxes.right;
  if (!L || !R) return `${s}</svg>`;
  const gap = L.box[0] + L.box[2];
  s += letterTiles({ ...L, box: [gap, L.box[1], R.box[0] - gap, L.box[3]] }, 'VS', 'middle');
  const count = Math.max(...[v.left.was, v.left.now ?? '', v.right.was, v.right.now ?? ''].map((n) => [...n].length));
  const align = { left: 'end', right: 'start' } as const;
  let old = '', fresh = '', order = 0;
  const changed: Array<'left' | 'right'> = [];
  for (const side of ['left', 'right'] as const) {
    const m = v[side], box = boxes[side]!;
    if (m.now === undefined) { s += letterTiles(box, m.was, align[side], undefined, { from: 0, count }); continue; }
    changed.push(side);
    old += letterTiles(box, m.was, align[side], undefined, { from: 0, count });
    fresh += letterTiles(box, m.now, align[side], () => 'mq-new', { from: order, count });
    order += [...m.now].length;
  }
  const first = changed[0];
  if (!first) return `${s}</svg>`;
  s += `<g class="mq-old" opacity="0">${old}</g><g class="mq-fresh" style="--n:${Math.max(1, order)}">${fresh}</g>`;
  s += sceneLayer(sc, 'ladder') + sceneLayer(sc, 'crate', 'mq-crate');
  const arm = sc.layers.arm;
  if (arm) {
    const { slot, xs } = tileCentres(boxes[first]!, v[first].now!.toUpperCase(), align[first], count);
    const dx = (xs[0] ?? 0) - (arm.bounds[0] + arm.bounds[2] / 2);
    s += `<g transform="translate(${dx.toFixed(2)} 0)">${sceneImage(arm.href, sc, 'mq-hand', ` opacity="0" style="--w:${(Math.max(0, xs.length - 1) * slot).toFixed(2)}px"`)}</g>`;
  }
  return `${s}</svg>`;
}

/** The small hall's palette (D154): a cold dusk in steel and slate, one window lit. */
const SH = {
  sky: ['#26344a', '#2f3f57', '#3b4d66'], star: '#c9d3e6', far: '#1d2735', ground: '#4b5563', road: '#323944', curb: '#6b7480',
  block: '#8a939e', mortar: '#717a86', roof: '#545e6b', trim: '#b9c3ce', board: '#e3e8ee', boardInk: '#26303c',
  stripeA: '#d3dae2', stripeB: '#4d6884', door: '#27313d', dark: '#36424f', lit: '#ffe3a3', pole: '#2a313b', snow: '#eef2f8',
};

/**
 * An empty small-town hall at dusk (D154), for the sandbox: a squat cinder-block hall with a striped awning, CIVIC HALL
 * over the door, one window lit and a letter board out front saying OPENING NIGHT. Nobody's there yet. Cooler and plainer
 * than the Port Quinlan arena, and drawn in the same pixels, so it can be a second venue later.
 */
export function smallHallSvg(v: { key: string; label: string; width?: number; snow?: boolean; drawnOnly?: boolean }): string {
  const W = v.width ?? 160;
  const sc = !v.drawnOnly && paintedScene('small-hall', v.snow ? 'snow' : undefined);
  if (sc === undefined) return sceneGround('venue-scene hall-scene', [W, 90], '#141a29', v.label);
  if (sc && W <= sc.units[0]) {
    // On phones crop the left edge too, so both live signs stay on their boards and clear of the title.
    const board = v.snow ? 'translate(0 .25) scale(1 .9)' : '';
    return `<svg class="venue-scene hall-scene painted" viewBox="0 0 ${W} 90" preserveAspectRatio="xMinYMax slice" role="img" aria-label="${esc(v.label)}">`
      + hallType + '<g class="civic-front">' + sceneImage(sc.base, sc)
      + hallSign(sc, 'sign', 'CIVIC HALL', 42, 8) + hallSign(sc, 'letter-board', ['OPENING', 'NIGHT'], 32, 15, 0, 0, board) + '</g>'
      + `${v.snow ? softSnow(seeded(`hall-snow:${v.key}`), W, 90) : ''}</svg>`;
  }
  const r = seeded(`hall:${v.key}`);
  let s = `<svg class="venue-scene hall-scene" viewBox="0 0 ${W} 90" preserveAspectRatio="xMinYMax slice" shape-rendering="crispEdges" role="img" aria-label="${esc(v.label)}">`;
  s += `<rect width="${W}" height="90" fill="${SH.sky[0]}"/><rect y="26" width="${W}" height="20" fill="${SH.sky[1]}"/><rect y="46" width="${W}" height="26" fill="${SH.sky[2]}"/>`;
  for (let k = 0; k < Math.round((8 * W) / 160); k++) s += `<rect x="${Math.floor(r() * W)}" y="${Math.floor(r() * 24)}" width="1" height="1" fill="${SH.star}" opacity="${(0.3 + r() * 0.4).toFixed(2)}"/>`;
  // low hills and a stand of firs behind the town
  let fx = 0;
  while (fx < W) { const w = 10 + Math.floor(r() * 18), hgt = 4 + Math.floor(r() * 8); s += `<rect x="${fx}" y="${72 - hgt}" width="${w}" height="${hgt}" fill="${SH.far}"/>`; fx += w; }
  for (const x of [8, 14, 22, 128, 134]) { const t = 10 + Math.floor(r() * 8); for (let k = 0; k < t; k += 2) s += `<rect x="${x + 3 - Math.floor(k / 3)}" y="${72 - t + k}" width="${1 + 2 * Math.floor(k / 3)}" height="2" fill="${SH.far}"/>`; }
  // the lot and the road
  s += `<rect y="72" width="${W}" height="10" fill="${SH.ground}"/><rect y="81" width="${W}" height="1" fill="${SH.curb}"/><rect y="82" width="${W}" height="8" fill="${SH.road}"/>`;
  // the hall: cinder block, a flat roof with a lip
  s += `<rect x="40" y="34" width="78" height="38" fill="${SH.block}"/>`;
  for (let y = 37; y < 72; y += 3) {
    s += `<rect x="40" y="${y}" width="78" height="1" fill="${SH.mortar}"/>`;
    for (let x = 40 + ((y / 3) % 2 ? 3 : 7); x < 118; x += 8) s += `<rect x="${x}" y="${y - 2}" width="1" height="2" fill="${SH.mortar}"/>`;
  }
  s += `<rect x="38" y="31" width="82" height="3" fill="${SH.roof}"/><rect x="38" y="31" width="82" height="1" fill="${SH.trim}"/>`;
  // the sign over the door
  s += `<rect x="58" y="37" width="44" height="9" fill="${SH.board}"/><rect x="58" y="45" width="44" height="1" fill="${SH.mortar}"/>` + pixelText('CIVIC HALL', 60, 39, SH.boardInk);
  // the striped awning, the door under it
  for (let x = 64; x < 96; x += 4) s += `<rect x="${x}" y="48" width="2" height="4" fill="${SH.stripeA}"/><rect x="${x + 2}" y="48" width="2" height="4" fill="${SH.stripeB}"/>`;
  s += `<rect x="63" y="52" width="34" height="1" fill="${SH.pole}" opacity=".5"/>`;
  s += `<rect x="73" y="55" width="14" height="17" fill="${SH.door}"/><rect x="79" y="55" width="1" height="17" fill="${SH.mortar}"/><rect x="75" y="58" width="3" height="4" fill="${SH.dark}"/><rect x="81" y="58" width="3" height="4" fill="${SH.dark}"/>`;
  // two windows: one dark, one lit (someone's in the office)
  s += `<rect x="45" y="52" width="13" height="10" fill="${SH.dark}"/><rect x="51" y="52" width="1" height="10" fill="${SH.mortar}"/><rect x="44" y="62" width="15" height="1" fill="${SH.trim}"/>`;
  s += `<rect x="101" y="52" width="13" height="10" fill="${SH.lit}"/><rect x="107" y="52" width="1" height="10" fill="${SH.mortar}"/><rect x="100" y="62" width="15" height="1" fill="${SH.trim}"/>`;
  s += `<path d="M100 72h15l6 9H96z" fill="${SH.lit}" opacity=".12" shape-rendering="auto"/>`;
  // the letter board out front
  s += `<rect x="124" y="56" width="31" height="13" fill="${SH.board}"/><rect x="124" y="56" width="31" height="1" fill="${SH.trim}"/>`
    + pixelText('OPENING', 126, 57, SH.boardInk) + pixelText('NIGHT', 130, 63, SH.boardInk)
    + `<rect x="127" y="69" width="1" height="4" fill="${SH.pole}"/><rect x="151" y="69" width="1" height="4" fill="${SH.pole}"/>`;
  // a utility pole and its wire
  s += `<rect x="28" y="20" width="2" height="52" fill="${SH.pole}"/><rect x="24" y="22" width="10" height="1" fill="${SH.pole}"/><path d="M33 22.5Q90 30 ${W} 21" stroke="${SH.pole}" stroke-width=".6" fill="none" shape-rendering="auto"/>`;
  if (v.snow) {
    s += `<g fill="${SH.snow}"><rect x="38" y="30" width="82" height="1"/><rect x="42" y="29" width="74" height="1"/><rect x="58" y="36" width="44" height="1"/><rect x="63" y="47" width="34" height="1"/><rect x="124" y="55" width="31" height="1"/>`
      + `<rect x="44" y="51" width="15" height="1"/><rect x="100" y="51" width="15" height="1"/><rect y="72" width="${W}" height="1"/><rect y="80" width="${W}" height="1" opacity=".6"/></g>` + pixelSnow(r, W, 90, Math.round(W * 0.24));
  }
  return `${s}</svg>`;
}

/**
 * A portrait in two inks (D152): a tighter crop on the face, its tones mapped from `dark` to `light`, for the show
 * bill (the promotion's ink on cream) and the paper. `size` is the drawn width and height.
 */
export function inkPortraitSvg(id: string, size: number, o: PortraitOptions, dark: string, light: string): string {
  const fid = `ink${++clipCount}`;
  const rgb = (hex: string) => [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255).toFixed(3));
  const [d, l] = [rgb(dark), rgb(light)];
  const painting = portraitPainting(id, size, 'ink', o);
  const key = painting.key ? `data-portrait="${esc(painting.key)}" ` : '';
  const box = painting.flat ? 'viewBox="12 8 40 40"' : `${key}viewBox="0 0 64 64"`;
  return `<svg class="ink-portrait" ${box} width="${size}" height="${size}" aria-hidden="true" focusable="false"><defs><filter id="${fid}" color-interpolation-filters="sRGB">`
    + '<feColorMatrix type="saturate" values="0"/>'
    + `<feComponentTransfer><feFuncR type="table" tableValues="${d[0]} ${l[0]}"/><feFuncG type="table" tableValues="${d[1]} ${l[1]}"/><feFuncB type="table" tableValues="${d[2]} ${l[2]}"/></feComponentTransfer></filter></defs>`
    + `<g filter="url(#${fid})">${painting.body}</g></svg>`;
}

/** The champion's photograph's tones (D167): a sepia studio print in a walnut frame on a cream mat. */
const CH = {
  wire: '#6b6f78', nail: '#3a3d44', frame: '#3b2416', frameHi: '#5a3a25', frameLo: '#26170e', mat: '#efe6d2', matLine: '#d9ccb2',
  ink: '#3a2a1c', paper: '#e8d6b4', studio: '#cdb48c', strap: '#2a1f16', plate: '#d9c08a', plateHi: '#f0dca8', plateEdge: '#6b5235',
  brass: '#b8954a', brassHi: '#d8b86a', brassLo: '#8a6c30',
};
/**
 * The new champion's photograph for the office wall (D167 slice 3): a sepia studio portrait with the belt over the
 * shoulder, matted in a walnut frame that hangs on a wire from a nail (viewBox 100×134). The same picture each time for
 * the same reign, so the wall, the lineage and the Show File agree. For the reveal the page swings `ch-frame` on its
 * nail and fires `ch-flash` once; the still hangs level.
 */
export function championPhotoSvg(id: string, o: PortraitOptions, label: string, plate = ''): string {
  const frame = paintedScene('champion-frame');
  if (frame === undefined) return sceneGround('champion-photo', sceneOf('champion-frame')!.units, CH.mat, label);
  if (frame) return paintedChampionPhoto(frame, id, o, label, plate);
  const portrait = inkPortraitSvg(id, 72, o, CH.ink, CH.paper).replace('<svg class="ink-portrait"', '<svg x="14" y="22"');
  let s = `<svg class="champion-photo" viewBox="0 0 100 134" role="img" aria-label="${esc(label)}">`;
  // the nail and the picture wire
  s += `<g class="ch-frame"><path d="M24 22 50 4 76 22" fill="none" stroke="${CH.wire}" stroke-width=".8"/>`;
  // the frame, bevelled, and the mat
  s += `<rect x="4" y="12" width="92" height="118" fill="${CH.frame}"/><path d="M4 12h92l-4 4H8v110l-4 4z" fill="${CH.frameHi}"/><path d="M96 12v118H4l4-4h84V16z" fill="${CH.frameLo}"/>`;
  s += `<rect x="9" y="17" width="82" height="108" fill="${CH.mat}"/><rect x="13" y="21" width="74" height="84" fill="none" stroke="${CH.matLine}" stroke-width="1"/>`;
  // the print: the studio backdrop, the portrait, the belt across his shoulder and chest
  s += `<rect x="14" y="22" width="72" height="82" fill="${CH.studio}"/><path d="M14 22h72v30q-36-14-72 0z" fill="${CH.paper}" opacity=".35"/>`;
  s += portrait;
  s += `<rect x="14" y="94" width="72" height="10" fill="${CH.ink}" opacity=".85"/>`;
  s += `<path d="M18 104 26 84q24-8 48 0l8 20z" fill="${CH.ink}" opacity=".25"/>`;
  s += `<path d="M14 88q36-10 72 0v7q-36-10-72 0z" fill="${CH.strap}"/>`;
  s += `<ellipse cx="50" cy="88" rx="13" ry="8.5" fill="${CH.plateEdge}"/><ellipse cx="50" cy="87.6" rx="11.4" ry="7.2" fill="${CH.plate}"/><ellipse cx="50" cy="86.6" rx="7" ry="4" fill="${CH.plateHi}"/>`;
  s += `<circle cx="34" cy="87" r="2.4" fill="${CH.plateEdge}"/><circle cx="34" cy="86.6" r="1.8" fill="${CH.plate}"/><circle cx="66" cy="87" r="2.4" fill="${CH.plateEdge}"/><circle cx="66" cy="86.6" r="1.8" fill="${CH.plate}"/>`;
  // a gloss across the print, and the flash the photographer's bulb leaves on the first look
  s += `<path d="M14 22h26L14 60z" fill="#fff" opacity=".12"/><rect class="ch-flash" x="14" y="22" width="72" height="82" fill="#fffbe8" opacity="0"/>`;
  // the brass name plate on the mat
  s += `<rect x="30" y="110" width="40" height="9" fill="${CH.brassLo}"/><rect x="30.5" y="110.5" width="39" height="8" fill="${CH.brass}"/><path d="M31 111h38" stroke="${CH.brassHi}" stroke-width=".8"/>`;
  s += `<path d="M36 114.5h28M40 116.6h20" stroke="${CH.brassLo}" stroke-width=".7"/>`;
  s += `</g><circle cx="50" cy="4" r="1.8" fill="${CH.nail}"/></svg>`;
  return s;
}

/**
 * The painted champion's photograph (BACKLOG 76, scenes batch 4): the sepia portrait filling the frame's window,
 * cropped at the sides, the belt across the print, the frame over both and the champion's name engraved on the brass
 * plate. The painting is cut to the frame (the drawn frame's box, 4, 12, 92 × 118, which the painting keeps) and to
 * the nail's head, and the wire is drawn between them: so the painting's own wallpaper never shows, every frame hangs
 * on the one papered wall whatever its size, and the frame swings from the nail on the first look as the drawn one does.
 */
let frameN = 0;
function paintedChampionPhoto(sc: SceneEntry, id: string, o: PortraitOptions, label: string, plate: string): string {
  const [x, y, w, h] = sc.window ?? [20, 24, 60, 80];
  const n = ++frameN;
  const portrait = inkPortraitSvg(id, 72, o, CH.ink, CH.paper)
    .replace(/^<svg class="ink-portrait" (.*?) width="72" height="72"/, `<svg class="ink-portrait" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="xMidYMin slice" $1`);
  return `<svg class="champion-photo painted" viewBox="0 0 ${sc.units[0]} ${sc.units[1]}" role="img" aria-label="${esc(label)}">`
    + `<defs><clipPath id="cf${n}"><rect x="4" y="12" width="92" height="118"/></clipPath><clipPath id="cn${n}"><circle cx="50" cy="3.85" r="1.9"/></clipPath></defs>`
    + `<g class="ch-frame"><path class="ch-wire" d="M12.7 12.4 50 4.6 87.3 12.4" fill="none" stroke="#43473b" stroke-width=".6"/>`
    + `<g style="filter: drop-shadow(0 1px 1.2px rgba(0, 0, 0, .45))">`
    + `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${CH.studio}"/>${portrait}${sceneLayer(sc, 'belt')}`
    + `<rect class="ch-flash" x="${x}" y="${y}" width="${w}" height="${h}" fill="#fffbe8" opacity="0"/>`
    + `<g clip-path="url(#cf${n})">${sceneImage(sc.base, sc)}</g></g>${plate ? sceneWords(sc, 'plate', plate) : ''}</g>`
    + `<g clip-path="url(#cn${n})">${sceneImage(sc.base, sc)}</g></svg>`;
}

/**
 * The place on the office wall where the first champion's photograph will hang (D168), the photograph's size (viewBox
 * 100×134) so it sits where the frame will: a nail, and a patch of wallpaper a shade paler than the rest. Once the belt
 * is announced it hangs from the nail by its strap, the plate at the bottom of the loop, waiting for its first champion.
 */
export function wallPlaceSvg(belt: boolean, label: string): string {
  const sc = paintedScene('wall-bare', belt ? 'belt' : undefined);
  if (sc === undefined) return sceneGround('wall-place', sceneOf('wall-bare')!.units, CH.mat, label);
  // painted (BACKLOG 76, scenes batch 4): the wallpaper, the nail and the paler patch; the belt hangs in its variant
  if (sc) return `<svg class="wall-place painted" viewBox="0 0 ${sc.units[0]} ${sc.units[1]}" role="img" aria-label="${esc(label)}">${sceneImage(sc.base, sc)}</svg>`;
  let s = `<svg class="wall-place" viewBox="0 0 100 134" role="img" aria-label="${esc(label)}">`;
  s += `<rect x="4" y="12" width="92" height="118" fill="#fff" opacity=".07"/><rect x="4.5" y="12.5" width="91" height="117" fill="none" stroke="#000" stroke-opacity=".1"/>`;
  if (belt) {
    const loop = 'M50 6C16 30 14 86 50 100C86 86 84 30 50 6';
    s += `<path d="${loop}" fill="none" stroke="${CH.strap}" stroke-width="9"/><path d="${loop}" fill="none" stroke="${CH.frameHi}" stroke-width=".6" stroke-dasharray="1.6 1.4" opacity=".9"/>`;
    for (const [x, y] of [[24, 62], [76, 62]] as const) s += `<circle cx="${x}" cy="${y}" r="5.2" fill="${CH.plateEdge}"/><circle cx="${x}" cy="${y - 0.4}" r="4.2" fill="${CH.plate}"/><circle cx="${x - 1}" cy="${y - 1.4}" r="1.6" fill="${CH.plateHi}"/>`;
    s += `<ellipse cx="50" cy="99" rx="21" ry="15" fill="${CH.plateEdge}"/><ellipse cx="50" cy="98.4" rx="19" ry="13.2" fill="${CH.plate}"/><ellipse cx="50" cy="97" rx="12" ry="7.4" fill="${CH.plateHi}"/>`;
    // the plate's crown, embossed
    s += `<path d="M42 100v-6l4 3 4-5 4 5 4-3v6z" fill="${CH.brass}" stroke="${CH.plateEdge}" stroke-width=".6"/><rect x="42" y="100.6" width="16" height="2" fill="${CH.plateEdge}"/>`;
  }
  s += `<circle cx="50" cy="4" r="1.8" fill="${CH.nail}"/></svg>`;
  return s;
}

/**
 * The Courier's photograph of a bout (D152): the two wrestlers face to face under the ring lights, in the paper's dark
 * ink on newsprint with a halftone screen (viewBox 240×140). The second faces the first.
 */
export function courierPhotoSvg(subjects: ReadonlyArray<{ id: string } & PortraitOptions>, label: string): string {
  const pat = `cp${++clipCount}`;
  const INK = '#24211d', PAPER = '#d8c9ab';
  const [a, b] = subjects;
  const face = (s: { id: string } & PortraitOptions, x: number, flip: boolean) => {
    const svg = inkPortraitSvg(s.id, 104, s, INK, PAPER).replace('<svg class="ink-portrait"', `<svg x="${flip ? 0 : x}" y="20"`);
    return flip ? `<g transform="translate(${x + 104} 0) scale(-1 1)">${svg}</g>` : svg;
  };
  const sc = paintedScene('courier-ring');
  if (sc === undefined) return sceneGround('courier-photo', [240, 140], INK, label);
  // painted (BACKLOG 76, scenes): the ring photograph replaces the drawn backdrop, the lights and the ropes
  const backdrop = sc ? `<image href="${sc.base}" x="0" y="0" width="240" height="140" preserveAspectRatio="xMidYMid slice"/>`
    : `<rect width="240" height="140" fill="${INK}"/><path d="M70 0h30l40 140H40zM150 0h20l50 140h-60z" fill="${PAPER}" opacity=".16"/>`
      + `<path d="M0 108h240M0 116h240M0 124h240" stroke="${PAPER}" stroke-width="2" opacity=".55"/>`;
  return `<svg class="courier-photo${sc ? ' painted' : ''}" viewBox="0 0 240 140" role="img" aria-label="${esc(label)}"><defs><pattern id="${pat}" width="3" height="3" patternUnits="userSpaceOnUse"><circle cx="1.5" cy="1.5" r=".7" fill="${INK}"/></pattern></defs>`
    + backdrop
    + (a ? face(a, 10, false) : '') + (b ? face(b, 126, true) : '')
    + `<rect width="240" height="140" fill="url(#${pat})" opacity=".18"/><rect x=".5" y=".5" width="239" height="139" fill="none" stroke="${INK}"/></svg>`;
}

// ---- the circuit's buildings (D161 world cards) ------------------------------------

/** The buildings' dusk (D161): the small hall's sky and street, and each building's own materials. */
const BD = {
  brick: '#7d4a3a', brickLo: '#5e3529', stone: '#a59c8c', stoneLo: '#7f776a', tin: '#8b98a6', tinLo: '#6a7684', tinHi: '#b5c0cb',
  clap: '#c9c2b2', clapLo: '#a39c8c', white: '#e4e0d4', whiteLo: '#bdb8aa', shingle: '#4a3a32', red: '#9c3b30', blue: '#2f4a6e',
  smoke: '#9aa5b4', lamp: '#ffe3a3',
};
/** The sky, the far hills and firs, the lot and the road behind every building but Port Quinlan's (as the small hall's). */
function duskStreet(r: () => number, W: number): string {
  let s = `<rect width="${W}" height="90" fill="${SH.sky[0]}"/><rect y="26" width="${W}" height="20" fill="${SH.sky[1]}"/><rect y="46" width="${W}" height="26" fill="${SH.sky[2]}"/>`;
  for (let k = 0; k < Math.round((8 * W) / 160); k++) s += `<rect x="${Math.floor(r() * W)}" y="${Math.floor(r() * 24)}" width="1" height="1" fill="${SH.star}" opacity="${(0.3 + r() * 0.4).toFixed(2)}"/>`;
  let fx = 0;
  while (fx < W) { const w = 10 + Math.floor(r() * 18), hgt = 4 + Math.floor(r() * 8); s += `<rect x="${fx}" y="${72 - hgt}" width="${w}" height="${hgt}" fill="${SH.far}"/>`; fx += w; }
  return s + `<rect y="72" width="${W}" height="10" fill="${SH.ground}"/><rect y="81" width="${W}" height="1" fill="${SH.curb}"/><rect y="82" width="${W}" height="8" fill="${SH.road}"/>`;
}
/** A lit or dark window `w`×`h` with a mullion and a sill. */
const win = (x: number, y: number, w: number, h: number, lit: boolean) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${lit ? SH.lit : SH.dark}"/><rect x="${x + Math.floor(w / 2)}" y="${y}" width="1" height="${h}" fill="${SH.mortar}"/><rect x="${x - 1}" y="${y + h}" width="${w + 2}" height="1" fill="${SH.trim}"/>`;
/** A board with a line or two of the pixel font, centred. */
function board(x: number, y: number, w: number, lines: readonly string[], fill: string, ink: string): string {
  let s = `<rect x="${x}" y="${y}" width="${w}" height="${lines.length * 6 + 3}" fill="${fill}"/>`;
  lines.forEach((t, k) => { s += pixelText(t, x + Math.floor((w - pixelWidth(t)) / 2), y + 2 + k * 6, ink); });
  return s;
}

/** The circuit's painted buildings (BACKLOG 76, scenes): each town's scene, signs and all (I504), and where a phone's closer view of it starts. */
const PAINTED_BUILDINGS: Readonly<Record<string, { scene: string; from: readonly [number, number] }>> = {
  'T-B': { scene: 'bld-millbrook-armory', from: [48, 6] },
  'T-C': { scene: 'bld-fairview-arena', from: [74, 14] },
  'T-D': { scene: 'bld-cedar-falls-legion', from: [56, 9] },
  'T-E': { scene: 'bld-lone-pine-grange', from: [36, 6] },
};
/**
 * One of the circuit's buildings at dusk (D161 world cards), in the pixel world's frame (viewBox 160×90): each a
 * different silhouette and one detail to remember. The Millbrook Armory's crenellated towers and its drill-hall arch;
 * the Fairview Sports Arena's Quonset roof and its roller-skating board; the Cedar Falls Legion Hall's long low siding
 * and the flag out front; the Lone Pine Grange Hall's gable and the wood stove's smoke. Port Quinlan's arena has its own
 * scene (`harborVenueSvg`); any other town gets the small hall.
 */
export function buildingSvg(townId: string, label: string, width = 160): string {
  const W = Math.max(160, width), dx = Math.floor((W - 160) / 2), r = seeded(`building:${townId}`);
  if (!['T-B', 'T-C', 'T-D', 'T-E'].includes(townId)) return smallHallSvg({ key: townId, label, width: W });
  const painted = PAINTED_BUILDINGS[townId];
  const sc = painted ? paintedScene(painted.scene) : null;
  if (sc === undefined) return sceneGround(`venue-scene building-scene b-${townId}`, [W, 90], '#202539', label);
  if (sc && painted) {
    // painted (BACKLOG 76, scenes): the building centred in the frame, its signs painted with it (I504)
    return `<svg class="venue-scene building-scene b-${townId} painted" viewBox="0 0 ${W} 90" preserveAspectRatio="xMidYMax meet" role="img" aria-label="${esc(label)}">`
      + `<g transform="translate(${(W - sc.units[0]) / 2} 0)">${hallView(...painted.from, sceneImage(sc.base, sc))}</g></svg>`;
  }
  let s = `<svg class="venue-scene building-scene b-${townId}" viewBox="0 0 ${W} 90" preserveAspectRatio="xMidYMax meet" shape-rendering="crispEdges" role="img" aria-label="${esc(label)}">` + duskStreet(r, W) + `<g transform="translate(${dx} 0)">`;
  const course = (x: number, y0: number, w: number, y1: number, fill: string, line: string, step: number, bond: number) => {
    let t = `<rect x="${x}" y="${y0}" width="${w}" height="${y1 - y0}" fill="${fill}"/>`;
    for (let y = y0 + step; y < y1; y += step) {
      t += `<rect x="${x}" y="${y}" width="${w}" height="1" fill="${line}"/>`;
      if (bond) for (let xx = x + ((y / step) % 2 ? 2 : bond / 2 + 2); xx < x + w; xx += bond) t += `<rect x="${xx}" y="${y - step + 1}" width="1" height="${step - 1}" fill="${line}"/>`;
    }
    return t;
  };
  if (townId === 'T-B') {
    // The Millbrook Armory: a brick drill hall between two squat towers, crenellated, a round-arched door under ARMORY.
    s += course(46, 30, 68, 72, BD.brick, BD.brickLo, 3, 8);
    for (const tx of [32, 112]) {
      s += course(tx, 22, 16, 72, BD.brick, BD.brickLo, 3, 8);
      for (let x = tx; x < tx + 16; x += 4) s += `<rect x="${x}" y="19" width="2" height="3" fill="${BD.brick}"/>`;
      s += `<rect x="${tx}" y="22" width="16" height="1" fill="${BD.stone}"/>`;
      for (const y of [30, 44, 58]) s += `<rect x="${tx + 7}" y="${y}" width="2" height="6" fill="${SH.dark}"/>`;
    }
    for (let x = 46; x < 114; x += 4) s += `<rect x="${x}" y="27" width="2" height="3" fill="${BD.brick}"/>`;
    s += `<rect x="46" y="30" width="68" height="1" fill="${BD.stone}"/><rect x="46" y="36" width="68" height="2" fill="${BD.stone}"/>`;
    s += board(62, 39, 36, ['ARMORY'], BD.stone, SH.boardInk);
    // the arch: a stepped half-round over the double door, lamplight inside
    s += `<rect x="70" y="56" width="20" height="16" fill="${BD.stoneLo}"/><rect x="72" y="52" width="16" height="4" fill="${BD.stoneLo}"/><rect x="75" y="50" width="10" height="2" fill="${BD.stoneLo}"/>`;
    s += `<rect x="72" y="57" width="16" height="15" fill="${SH.door}"/><rect x="74" y="54" width="12" height="3" fill="${SH.door}"/><rect x="77" y="52" width="6" height="2" fill="${SH.door}"/><rect x="79" y="54" width="2" height="18" fill="${SH.lit}" opacity=".7"/>`;
    s += win(52, 52, 10, 9, true) + win(98, 52, 10, 9, false);
    // a flag on the right tower's pole
    s += `<rect x="123" y="8" width="1" height="11" fill="${SH.pole}"/><rect x="124" y="8" width="7" height="2" fill="${BD.red}"/><rect x="124" y="10" width="7" height="2" fill="${BD.white}"/><rect x="124" y="8" width="3" height="2" fill="${BD.blue}"/>`;
  } else if (townId === 'T-C') {
    // The Fairview Sports Arena: a Quonset hut, corrugated tin in a half-round, a plank front and the skating board.
    const cx = 80, rad = 44, base = 72;
    for (let x = cx - rad; x < cx + rad; x++) {
      const dy = Math.round(Math.sqrt(rad * rad - (x + 0.5 - cx) ** 2) * 0.82);
      s += `<rect x="${x}" y="${base - dy}" width="1" height="${dy}" fill="${(x - cx + rad) % 4 === 0 ? BD.tinLo : (x - cx + rad) % 4 === 1 ? BD.tinHi : BD.tin}"/>`;
    }
    s += `<rect x="52" y="44" width="56" height="28" fill="${BD.clap}"/>`;
    for (let y = 47; y < 72; y += 3) s += `<rect x="52" y="${y}" width="56" height="1" fill="${BD.clapLo}"/>`;
    s += board(56, 46, 48, ['SPORTS', 'ARENA'], SH.board, SH.boardInk);
    s += `<rect x="70" y="60" width="20" height="12" fill="${SH.door}"/><rect x="79" y="60" width="2" height="12" fill="${SH.mortar}"/>` + win(56, 61, 9, 7, true) + win(95, 61, 9, 7, false);
    // the ticket window's lamp, and the letter board out front: roller skating on the off nights
    s += `<rect x="66" y="58" width="2" height="1" fill="${BD.lamp}"/><path d="M60 72h22l6 9H54z" fill="${SH.lit}" opacity=".1" shape-rendering="auto"/>`;
    s += board(126, 52, 31, ['SKATING', 'SUN 2PM'], SH.board, SH.boardInk) + `<rect x="129" y="67" width="1" height="5" fill="${SH.pole}"/><rect x="153" y="67" width="1" height="5" fill="${SH.pole}"/>`;
  } else if (townId === 'T-D') {
    // The Cedar Falls Legion Hall: long and low under a flat roof, clapboard, the flag on its pole by the walk.
    s += `<rect x="30" y="44" width="100" height="28" fill="${BD.clap}"/>`;
    for (let y = 47; y < 72; y += 3) s += `<rect x="30" y="${y}" width="100" height="1" fill="${BD.clapLo}"/>`;
    s += `<rect x="28" y="41" width="104" height="3" fill="${BD.shingle}"/><rect x="28" y="41" width="104" height="1" fill="${SH.trim}"/>`;
    s += board(56, 46, 48, ['LEGION HALL'], BD.blue, SH.board);
    s += win(35, 55, 9, 8, true) + win(48, 55, 9, 8, true) + win(103, 55, 9, 8, false) + win(116, 55, 9, 8, true);
    s += `<rect x="72" y="56" width="16" height="16" fill="${SH.door}"/><rect x="79" y="56" width="2" height="16" fill="${SH.mortar}"/><rect x="70" y="54" width="20" height="2" fill="${BD.shingle}"/><rect x="79" y="53" width="2" height="1" fill="${BD.lamp}"/>`;
    s += `<path d="M70 72h20l5 9H65z" fill="${SH.lit}" opacity=".12" shape-rendering="auto"/>`;
    s += `<rect x="14" y="20" width="1" height="52" fill="${BD.whiteLo}"/><rect x="13" y="19" width="3" height="1" fill="${SH.trim}"/>`;
    for (let k = 0; k < 7; k++) s += `<rect x="15" y="${21 + k}" width="11" height="1" fill="${k % 2 ? BD.white : BD.red}"/>`;
    s += `<rect x="15" y="21" width="5" height="4" fill="${BD.blue}"/><rect x="11" y="71" width="7" height="1" fill="${SH.curb}"/>`;
  } else {
    // The Lone Pine Grange Hall: a timber gable on a fieldstone footing, GRANGE in the peak, smoke from the stove pipe.
    s += `<rect x="52" y="44" width="56" height="28" fill="${BD.white}"/>`;
    for (let x = 52; x < 108; x += 4) s += `<rect x="${x}" y="44" width="1" height="28" fill="${BD.whiteLo}"/>`;
    for (let k = 0; k <= 22; k++) s += `<rect x="${80 - k - 1}" y="${21 + k}" width="${2 * k + 2}" height="1" fill="${BD.white}"/>`;
    for (let k = 0; k <= 24; k++) { s += `<rect x="${79 - k - 1}" y="${20 + k}" width="2" height="1" fill="${BD.shingle}"/><rect x="${81 + k - 1}" y="${20 + k}" width="2" height="1" fill="${BD.shingle}"/>`; }
    s += board(66, 32, 28, ['GRANGE'], BD.red, SH.board);
    s += `<rect x="52" y="68" width="56" height="4" fill="${BD.stoneLo}"/>`;
    for (let x = 53; x < 108; x += 5) s += `<rect x="${x}" y="69" width="3" height="2" fill="${BD.stone}"/>`;
    s += `<rect x="74" y="50" width="12" height="18" fill="${SH.door}"/><rect x="79" y="50" width="2" height="18" fill="${SH.mortar}"/><rect x="72" y="66" width="16" height="2" fill="${BD.stoneLo}"/>`;
    s += `<rect x="88" y="52" width="2" height="2" fill="${BD.lamp}"/>` + win(57, 50, 9, 10, true) + win(94, 50, 9, 10, false);
    // the stove pipe and its smoke drifting off
    s += `<rect x="96" y="28" width="3" height="10" fill="${SH.pole}"/>`;
    for (let k = 0; k < 6; k++) s += `<rect x="${97 + k * 3 + Math.floor(r() * 2)}" y="${25 - k * 3}" width="${2 + (k > 2 ? 1 : 0)}" height="2" fill="${BD.smoke}" opacity="${(0.55 - k * 0.07).toFixed(2)}"/>`;
    // a pickup in the lot
    s += `<rect x="118" y="66" width="22" height="5" fill="${BD.red}"/><rect x="118" y="61" width="9" height="5" fill="${BD.red}"/><rect x="119" y="62" width="6" height="3" fill="${SH.dark}"/><rect x="120" y="71" width="4" height="2" fill="${SH.pole}"/><rect x="134" y="71" width="4" height="2" fill="${SH.pole}"/>`;
  }
  // the utility pole and its wire, at the frame's right
  const px = W - 8;
  s += `</g><rect x="${px}" y="18" width="2" height="54" fill="${SH.pole}"/><rect x="${px - 4}" y="20" width="10" height="1" fill="${SH.pole}"/><path d="M0 26Q${Math.round(W / 2)} 34 ${px + 1} 20.5" stroke="${SH.pole}" stroke-width=".6" fill="none" shape-rendering="auto"/>`;
  return `${s}</svg>`;
}

/** An empty wire letter tray on the desk (audit pass 2): the Inbox with nothing in it. Decorative. */
export function trayArt(): string {
  return '<svg viewBox="0 0 160 72" width="160" height="72" aria-hidden="true" focusable="false">'
    + '<path d="M14 30 L30 62 H130 L146 30" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round"/>'
    + '<path d="M30 62 L36 68 H124 L130 62" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" opacity=".6"/>'
    + '<g stroke="currentColor" stroke-width="1.4" opacity=".45">'
    + [42, 58, 74, 90, 106, 122].map((x) => `<line x1="${x - 8}" y1="34" x2="${x - 2}" y2="60"/>`).join('')
    + '</g><line x1="8" y1="30" x2="152" y2="30" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>';
}

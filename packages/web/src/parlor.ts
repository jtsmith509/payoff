/**
 * The couple at home (the Regulars, spec §2): on the results of a promotion's first broadcast, or of the first interview
 * in a slot that hadn't carried one, a couple watch the set in their parlor. The tube shows the guest's portrait, or the
 * station's card. Sparing by design, so they stay a recognition, not wallpaper.
 */
import type { WeekReport } from './report';
import type { SceneEntry } from './scenes';

export type ParlorWhy = 'first-broadcast' | 'first-interview';

/** Whether this week's results show the couple at home, why, and who is in the tube (the interviewee's billed name). */
export function parlorFor(reports: readonly Pick<WeekReport, 'week' | 'tv'>[], week: number): { why: ParlorWhy; station: string; guest: string | null } | null {
  const now = reports.find((r) => r.week === week);
  const ep = now?.tv?.episode;
  if (!now?.tv || !ep) return null;
  const earlier = reports.filter((r) => r.week < week && r.tv?.episode);
  const guest = ep.interview?.name ?? null;
  if (!earlier.length) return { why: 'first-broadcast', station: now.tv.station, guest };
  const slot = now.tv.slot ?? '';
  if (guest && !earlier.some((r) => r.tv!.episode!.interview && (r.tv!.slot ?? '') === slot)) return { why: 'first-interview', station: now.tv.station, guest };
  return null;
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
let tubes = 0;

/**
 * The parlor scene with the receiver over it (`art/regulars/graphics/receiver.svg`, drawn at 1920 × 1152 and scaled to the
 * scene's units, its tube on the scene's window): the guest's portrait filling the tube, or the station's card with the
 * station's name as its one line. The portrait is a data URI or the page's own picture, never a remote one.
 */
export function parlorSvg(o: { scene: SceneEntry; station: string; portrait: string | null }): string {
  const [w, h] = o.scene.units;
  const id = `tube-${++tubes}`, k = w / 1920;
  // Scaled to fit the tube: a long name (a network's) is drawn narrower rather than run off the glass.
  const size = o.station.length <= 12 ? 54 : Math.max(26, Math.round(54 * 12 / o.station.length));
  const fit = o.station.length * size * 0.66 > 500 ? ' textLength="500" lengthAdjust="spacingAndGlyphs"' : '';
  const card = '<g fill="#1f272e" text-anchor="middle" font-family="Arial,sans-serif" font-weight="bold">'
    + `<text x="955" y="301" font-size="${size}" letter-spacing="4"${fit}>${esc(o.station)}</text>`
    + '<path d="M700 405H839M1072 405H1210M745 436H839M1072 436H1165" stroke="#1f272e" stroke-width="6"/>'
    + '<circle cx="955" cy="418" r="95" fill="none" stroke="#1f272e" stroke-width="7"/></g>';
  const guest = o.portrait ? `<image class="tv-guest" href="${esc(o.portrait)}" x="675" y="196" width="560" height="444" preserveAspectRatio="xMidYMid slice"/>` : card;
  return `<svg class="tv-parlor${o.scene.base ? ' painted' : ''}" viewBox="0 0 ${w} ${h}" aria-hidden="true" focusable="false">`
    + (o.scene.base ? `<image href="${esc(o.scene.base)}" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="none"/>`
      : `<rect width="${w}" height="${h}" fill="#293339"/>`)
    + `<g transform="scale(${k})"><defs>`
    + `<clipPath id="${id}"><path d="M956 207C1050 207 1149 214 1182 237Q1211 254 1220 312Q1230 366 1230 427Q1230 533 1203 572C1179 614 1109 629 955 629C808 629 739 613 712 572Q681 530 681 408Q681 300 708 259C737 215 837 207 956 207Z"/></clipPath>`
    + `<radialGradient id="${id}-ph"><stop stop-color="#fdf6e4"/><stop offset=".82" stop-color="#ebdfc5"/><stop offset="1" stop-color="#c1b69d"/></radialGradient>`
    + `<pattern id="${id}-rs" patternUnits="userSpaceOnUse" width="2" height="4"><path d="M0 0H2" stroke="#293339" opacity=".18" stroke-width="1.2"/></pattern></defs>`
    + `<g clip-path="url(#${id})"><path d="M670 195H1245V640H670Z" fill="url(#${id}-ph)"/>${guest}<path d="M670 195H1245V640H670Z" fill="url(#${id}-rs)"/></g></g></svg>`;
}

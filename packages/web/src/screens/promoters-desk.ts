/**
 * The promoter's desk, drawn (I521, backlog 219): each piece of mail as the thing it is, before it's opened; the pen marks
 * that answer it; and a paper on its way to the spike. Where a piece lies and what it's called are in inbox-desk.ts.
 */
import type { Paper } from '@payoff/media';
import { h, type Child } from '../dom';
import { captionOf, dueWords, lookOf, pieceName, postmarkOf, shortDate, type Look, type Placed } from '../inbox-desk';
import { board as page } from './board-page';

const svg = (markup: string, cls: string) => { const s = page.raw(markup, cls); s.setAttribute('aria-hidden', 'true'); return s; };
const PEN = {
  tick: '<svg viewBox="0 0 30 30"><path d="M4 16c3 2 6 6 7 9C14 15 19 7 28 2"/></svg>',
  cross: '<svg viewBox="0 0 30 30"><path d="M5 5c7 6 13 13 20 20M25 4C18 11 11 18 4 26"/></svg>',
  ring: '<svg viewBox="0 0 200 60" preserveAspectRatio="none"><path d="M30 12C80-2 168 2 188 22s-30 34-92 35S4 48 8 28 60 6 120 5"/></svg>',
};
const SIGNED = '<svg viewBox="0 0 120 30"><path d="M4 22c6-14 10-17 12-12s-4 14 2 9 8-15 12-13-3 13 3 10 6-9 9-8 1 7 5 6 5-6 8-6 0 6 4 5 7-8 11-7-1 8 5 6c5-2 9-7 14-8 4 0 2 5 8 3s9-5 14-5"/></svg>';
/** The string round a bundle, over the edges and tied in a bow: its shade under its own color. */
const KNOT = 'M2 99c90-5 246 5 336 0M268 2c-3 62 4 132 0 192M268 99c-30-31-54-23-51-8s32 17 51 8c20-32 50-30 50-12s-31 20-50 12c-6 17-17 27-30 37M268 99c8 19 17 28 31 34';
const STRING = `<svg viewBox="0 0 340 196"><path class="u" d="${KNOT}"/><path class="o" d="${KNOT}"/></svg>`;
/** A mark made with the pen: a tick, a cross, or the red ring round a choice. */
export const pen = (k: keyof typeof PEN): HTMLElement => svg(PEN[k], `ib-pen ${k}`);

const lines = (n: number) => Array.from({ length: n }, () => h('u'));
const words = (tag: string, cls: string, ...x: Child[]) => h(tag, { class: cls }, ...x);
/** The post office's mark, struck across the stamp. */
function postmark(p: Paper): HTMLElement | null {
  const m = postmarkOf(p);
  if (!m) return null;
  const mark = svg('<svg viewBox="0 0 170 74"><g><circle cx="37" cy="37" r="33"/><circle cx="37" cy="37" r="21"/><path d="M74 16q12-7 24 0t24 0 24 0 22 0M74 28q12-7 24 0t24 0 24 0 22 0M74 40q12-7 24 0t24 0 24 0 22 0M74 52q12-7 24 0t24 0 24 0 22 0"/></g><path id="ib-ring" d="M12 37a25 25 0 1 1 50 0" fill="none"/><text class="town"><textPath href="#ib-ring" startOffset="50%" text-anchor="middle"></textPath></text><text x="37" y="35" text-anchor="middle"></text><text x="37" y="47" text-anchor="middle"></text></svg>', 'ib-mark');
  const t = mark.querySelectorAll('text');
  mark.querySelector('textPath')!.textContent = m.town.toUpperCase();
  t[1]!.textContent = m.day; t[2]!.textContent = m.year;
  return mark;
}
/** What the wrestler signs and is billed as, for the front of a contract. */
export interface Party { legal: string; billed: string; office: string; from: string }

/** The widest word of a headline, in ems of the paper's bold face: a capital takes about .72, anything else .58. */
const widest = (text: string): number => Math.max(1, ...text.split(/\s+/).map((w) => [...w].reduce((n, c) => n + (c >= 'A' && c <= 'Z' ? .72 : .58), 0)));

/** The thing itself, as it lies there closed. */
function drawn(look: Look, p: Paper, party?: Party): Child {
  if (look === 'tied') return h('span', { class: 'ib-tied' }, h('i', { class: 'ib-env by-hand' }), h('i', { class: 'ib-env by-hand' }), drawn('hand', p), svg(STRING, 'ib-string'));
  if (look === 'contract') return h('span', { class: 'ib-deal' }, h('i', { class: 'ib-clip' }), words('span', 'ib-tag hand', `This week. ${party?.from.charAt(0) ?? ''}.`), h('b', {}, 'Agreement'),
    h('em', {}, party?.office, h('br'), 'and', h('br'), party ? party.legal === party.billed ? party.legal : `${party.legal}, “${party.billed}”` : ''));
  switch (p.kind) {
    case 'letter': return look === 'hand' ? h('span', { class: 'ib-env by-hand' }, h('i', { class: 'ib-flap' }), words('span', 'hand to', 'The Boss'), words('span', 'hand by', 'by hand'))
      : h('span', { class: 'ib-env' }, h('i', { class: 'ib-flap' }), h('span', { class: 'ib-corner' }, h('b', {}, p.letterhead.name), p.letterhead.sub, h('br'), p.letterhead.address.split(' · ')[0]),
        h('span', { class: 'ib-addr' }, p.inside.flatMap((x, k) => (k ? [h('br'), x] : [x]))), h('span', { class: 'ib-stamp3' }, h('b', {}, '3¢')), postmark(p));
    case 'memo': return h('span', { class: 'ib-memo' }, h('i', { class: 'ib-pin' }), h('b', {}, 'Memo'), h('em', {}, `RE: ${p.re}`), lines(3), words('span', 'hand s-in', p.initial));
    case 'slip': return h('span', { class: 'ib-pink' }, h('b', {}, 'While you were out'), words('span', 'hand', p.caller), h('em', {}, p.boxes.includes('called') ? '☒ Called to see you' : '☒ Telephoned'), lines(2));
    case 'wire': return h('span', { class: 'ib-wire' }, h('b', {}, 'Telegram'), h('i', {}, `=${p.to}=`), h('i', {}, p.strips[0]));
    case 'clipping': return h('span', { class: 'ib-news' }, h('b', { style: `--em: ${widest(p.headline).toFixed(2)}` }, p.headline), lines(4));
  }
}
/** A piece on the desk: the thing, its caption, and by when an answer is wanted. A button, named in full. */
export function deskPiece(x: Placed, o: { id: string; controls: string; party?: Party; onclick: () => void; onkeydown: (e: KeyboardEvent) => void }): HTMLElement {
  const look = lookOf(x), due = dueWords(x.letter), [title, by] = captionOf(x);
  return h('button', { class: `ib-piece k-${look}`, id: o.id, 'aria-controls': o.controls, 'aria-label': pieceName(x), onclick: o.onclick, onkeydown: o.onkeydown },
    h('span', { class: 'ib-obj', 'aria-hidden': 'true' }, drawn(look, x.paper, o.party)),
    h('span', { class: 'ib-cap', 'aria-hidden': 'true' }, h('b', {}, title), h('span', {}, `${by} · ${shortDate(x.paper.date)}`), due ? h('em', { class: due === 'This week' ? 'hot' : undefined }, due) : null));
}
/** One of the things a paper offers, picked with the pen: radio buttons, moved through with the arrow keys. */
export function penChoice<T extends string>(label: string, cls: string, options: ReadonlyArray<{ value: T; id: string; body: Child; suggested?: boolean }>, mark: 'cross' | 'ring', picked: T | null, onpick: (v: T) => void): HTMLElement {
  const box = h('div', { class: cls, role: 'radiogroup', 'aria-label': label });
  const draw = (at: T | null, focus: boolean) => {
    for (const [k, o] of options.entries()) {
      const b = box.querySelector<HTMLElement>(`#${o.id}`)!, on = o.value === at;
      b.setAttribute('aria-checked', String(on));
      b.tabIndex = on || (at === null && k === 0) ? 0 : -1;
      b.querySelector('.ib-pen')?.remove();
      if (on) (b.querySelector('.ib-box') ?? b).append(pen(mark));
      if (on && focus) b.focus({ preventScroll: true });
    }
  };
  const go = (v: T) => { draw(v, true); onpick(v); };
  box.append(...options.map((o, k) => h('button', { type: 'button', role: 'radio', class: `ib-pick${o.suggested ? ' suggested' : ''}`, id: o.id, onclick: () => go(o.value), onkeydown: (e: KeyboardEvent) => {
    const to = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? k + 1 : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? k - 1 : null;
    if (to === null) return;
    e.preventDefault();
    go(options[(to + options.length) % options.length]!.value);
  } }, mark === 'cross' ? h('i', { class: 'ib-box' }) : null, o.body)));
  draw(picked, false);
  return box;
}
/**
 * The answered paper on its way: a copy that is signed, torn or carried to the spike while the answer is already in. It
 * holds nothing up, takes no focus and no taps, and never appears where motion is reduced.
 */
export function sendOff(paper: HTMLElement | null, how: 'sent' | 'signed' | 'torn'): void {
  if (!paper || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const r = paper.getBoundingClientRect(), copy = paper.cloneNode(true) as HTMLElement;
  if (!r.width) return;
  const was = paper.querySelectorAll('input');
  copy.querySelectorAll('input').forEach((x, k) => { x.value = was[k]!.value; });
  for (const x of [copy, ...copy.querySelectorAll('[id], [name], [aria-label]')]) for (const a of ['id', 'name', 'aria-label', 'for']) x.removeAttribute(a);
  if (how === 'signed') copy.querySelector('.ib-sign')?.replaceChildren(svg(SIGNED, 'ib-signed'));
  const ghost = h('div', { class: `ib-ghost ${how}`, 'aria-hidden': 'true', inert: true, style: `left:${r.left}px;top:${r.top}px;width:${r.width}px` }, copy);
  document.querySelectorAll('.ib-ghost').forEach((x) => { x.remove(); });
  document.body.append(ghost);
  setTimeout(() => ghost.remove(), how === 'signed' ? 1200 : 700);
}

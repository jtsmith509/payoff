import { h } from './dom';
import type { HeatWords } from './pair-heat';

export interface Face {
  id: string; name: string; group: string; side: string; style: string; age?: number;
  power: number; ring: string; talk: string; look: string; feud: string | null;
  unavailable?: string; change?: () => void;
  match?: { stars?: string; heat: HeatWords | null; why?: string; warning: string | null; choice?: string };
}
interface Wall {
  people: Face[]; first?: string; second?: string;
  head: (id: string) => Node; bust: (id: string) => Node;
  pick: (id: string) => void; book: (a: string, b: string) => void; reset: () => void;
  wear: (a: string, b: string) => string | null; file: (a: string, b: string) => { link: HTMLElement; card: HTMLElement } | null;
  motion: boolean;
}

export function faceGroups<T extends Pick<Face, 'group' | 'power'>>(people: T[]): [string, T[]][] {
  const groups = new Map<string, T[]>();
  for (const p of people) {
    if (!groups.has(p.group)) groups.set(p.group, []);
    groups.get(p.group)!.push(p);
  }
  return [...groups].map(([name, rows]) => [name, rows.sort((a, b) => b.power - a.power)]);
}

/** Consecutive buttons in reading order. A division always starts on a new row. */
export function moveFace(at: number, key: string, columns: number, sizes: number[]): number | null {
  const total = sizes.reduce((n, size) => n + size, 0);
  if (key === 'ArrowLeft') return Math.max(0, at - 1);
  if (key === 'ArrowRight') return Math.min(total - 1, at + 1);
  if (key !== 'ArrowUp' && key !== 'ArrowDown') return null;
  const rows: number[] = [];
  let start = 0;
  for (const size of sizes) {
    for (let i = 0; i < size; i += columns) rows.push(start + i);
    start += size;
  }
  rows.push(total);
  const row = rows.findIndex(i => i > at) - 1;
  const next = row + (key === 'ArrowUp' ? -1 : 1);
  if (next < 0 || next >= rows.length - 1) return at;
  return Math.min(rows[next]! + at - rows[row]!, rows[next + 1]! - 1);
}

export function corner(p: Face | undefined, side: 'left' | 'right', bust: Wall['bust']) {
  const stat = (label: string, value: string | number) => h('div', { class: 'ww-stat' }, label, h('b', {}, value));
  return h('div', { class: `ww-corner ww-${side}` }, p ? [
    h('div', { class: 'ww-bust', 'aria-hidden': 'true' }, bust(p.id)),
    h('div', { class: 'ww-info' }, h('strong', {}, p.name),
      h('div', {}, [p.side, p.style, p.age].filter(Boolean).join(' · ')),
      stat('Drawing Power', Math.round(p.power)), stat('Ring', p.ring), stat('Talk', p.talk), stat('Look', p.look),
      h('div', { class: 'ww-feud' }, p.feud ?? 'No running feud')),
  ] : h('strong', { class: 'ww-empty' }, side === 'left' ? 'Pick a wrestler' : 'Opponent'));
}

/** The week's change beside a heat grade, on a face, a matchup and the face-off. */
export const heatMark = ({ change }: HeatWords) => change
  && h('span', { class: `heat-by${change.good === null ? '' : change.good ? ' good' : ' bad'}` }, ` ${change.text}`);

/** A preview lives only here. The parent owns the kept wrestler and the booked pair. One press picks the first wrestler, and the booker's opponent for him stands across the ring at once (I511). */
export function wrestlerWall(w: Wall): HTMLElement {
  const groups = faceGroups(w.people);
  const first = w.people.find(p => p.id === w.first);
  const best = first && w.people.find(p => p.match?.choice);
  let preview = w.people.find(p => p.id === w.second) ?? best;
  const buttons: HTMLElement[] = [];
  const corners = h('div', { class: 'ww-ring', 'aria-live': 'polite', 'aria-atomic': 'true' });
  const heading = h('strong', { id: 'wall-heading' });
  const show = () => {
    const p = preview, m = p?.match;
    const action = (id: string, label: string, onclick: () => void) => h('button', { type: 'button', id, onclick }, label);
    heading.textContent = first ? p ? 'Or try another opponent' : 'Pick an opponent' : 'Pick a wrestler';
    corners.replaceChildren(corner(first ?? p, 'left', w.bust),
      h('div', { class: 'ww-versus' },
        h('strong', { class: 'ww-vs', 'aria-hidden': 'true' }, 'VS'),
        p?.unavailable ? [h('b', { id: 'wall-unavailable' }, p.unavailable),
          p.change && action('wall-change', 'Change that bout', p.change)]
          : first && p && m ? [
            m.choice && h('div', { id: 'wall-choice', class: 'ww-choice' }, `${m.choice}’s pick`),
            m.stars && h('strong', { id: 'wall-stars' }, m.stars),
            m.heat && h('div', { id: 'wall-heat', title: 'The booker’s estimate after the week, with a clean finish' }, 'Heat ',
              h('b', {}, m.heat.line, heatMark(m.heat))),
            m.why && h('div', {}, m.why),
            ((wear) => wear && h('div', { class: 'mu-wear' }, wear))(w.wear(first.id, p.id)),
            ((file) => file && [file.link, file.card])(w.file(first.id, p.id)),
            m.warning && h('b', { id: 'wall-warning' }, m.warning),
            action('wall-book', 'Book this match', () => w.book(first.id, p.id)),
          ] : h('span', {}, first ? 'Choose an opponent to compare.' : 'Choose a face to see the stats.'),
        (first || p) && h('button', { type: 'button', id: 'wall-reset', class: 'link', onclick: w.reset }, 'Start over')),
      corner(first ? p : undefined, 'right', w.bust));
    for (const el of buttons) el.setAttribute('aria-pressed', String(el.dataset.held === 'true' || el.id === `wall-face-${p?.id}`));
  };
  const focusAt = (el: HTMLElement) => {
    for (const button of buttons) button.tabIndex = button === el ? 0 : -1;
  };
  const tile = (p: Face) => {
    const held = p === first, m = p.match;
    const label = [p.name, p.side, `Drawing Power ${Math.round(p.power)}`, p.unavailable, held && 'Picked',
      m?.stars, m?.heat?.tile && [`Heat ${m.heat.tile}`, m.heat.change?.said].filter(Boolean).join(', '), m?.choice && `${m.choice}’s pick`, m?.warning].filter(Boolean).join(', ');
    const el = h('button', { class: 'ww-face', type: 'button', value: p.id, id: `wall-face-${p.id}`,
      'aria-label': label, 'data-name': p.name, 'data-reason': p.unavailable, 'data-held': held && 'true',
      onfocus: () => focusAt(el),
      onclick: (e: MouseEvent) => {
        if (!first && !p.unavailable) { w.pick(p.id); return; }
        focusAt(el);
        preview = held ? best : p; // his own face brings the booker's opponent back
        show();
        const action = corners.querySelector<HTMLElement>('#wall-book, #wall-change');
        if (!e.detail && action) action.focus({ preventScroll: true });
        corners.scrollIntoView({ block: 'nearest', behavior: e.detail && w.motion ? 'smooth' : 'instant' });
      } },
    h('span', { class: 'ww-head', 'aria-hidden': 'true' }, w.head(p.id),
      (p.unavailable || !first || held || m?.stars) && h('span', { class: 'ww-mark' }, p.unavailable ?? m?.stars ?? Math.round(p.power)),
      m?.warning && h('span', { class: 'ww-flag' }, '!')),
    m?.heat?.tile && h('span', { class: 'ww-heat' }, `Heat ${m.heat.tile}`, heatMark(m.heat)),
    m?.choice && h('span', { class: 'ww-choice' }, m.choice),
    h('span', { class: 'ww-name' }, p.name));
    buttons.push(el);
    return el;
  };
  const grid = h('div', { role: 'toolbar', 'aria-labelledby': 'wall-heading',
    onkeydown: (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      const columns = getComputedStyle(el.parentElement!).gridTemplateColumns.split(' ').length;
      const next = moveFace(buttons.indexOf(el), e.key, columns, groups.map(([, rows]) => rows.length));
      if (next !== null) { e.preventDefault(); buttons[next]?.focus(); }
    } }, groups.map(([name, rows]) => [
      name && h('h4', {}, name),
      h('div', { class: 'ww-grid' }, rows.map(tile)),
    ]));
  const initial = buttons.find(el => el.id === `wall-face-${w.second ?? w.first}`) ?? buttons[0];
  if (initial) focusAt(initial);
  show();
  return h('div', { id: 'wrestler-wall', tabindex: -1, 'data-first': w.first, 'data-second': w.second },
    corners, h('div', { class: 'ww-heading' }, heading, h('span', {}, 'Strongest names first')), grid);
}

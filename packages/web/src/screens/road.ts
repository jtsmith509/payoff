/** The painted road and the controls shared by its stops (I527). Coordinates on the
 * 1280 × 798 drawing are independent of the date, the town's taste and the house. */
import type { Town } from '@payoff/engine';
import files from '../../art/halls/derived/route.json';
import buildings from '../../art/halls/manifest.json';
import { h, type Child } from '../dom';
import type { NightLine } from '../report';
import { dollars } from './formatters';
import { signedDollars } from '../week-money';

const plates: Record<string, string> = files, names: Record<string, string> = buildings;
const picture = (key: string) => 'halls/' + plates[key];
export function hallPicture(id: string, inside = false) {
  const file = names[id];
  if (!file) return null;
  // Until the image actually arrives the small navigation buttons show their stop numbers.
  const img = h('img', { alt: '', hidden: true, onload: () => { img.hidden = false; }, src: picture((inside ? 'h-' : 'm-') + file) });
  return img;
}
export const countPaid = (n: number) => n.toLocaleString('en-US');
export const takings = (visits: { n: NightLine }[]) => visits.length && visits.every(x => x.n.money)
  ? visits.reduce((s, x) => s + x.n.money!.net, 0) : null;
export function houseLine(n?: NightLine): Child {
  if (!n) return null;
  const full = n.attendance >= n.capacity, share = n.attendance / Math.max(1, n.capacity);
  return [h('i', { class: 'road-fill', 'aria-hidden': 'true' }, h('i', { style: `width:${Math.min(100, share * 100)}%${full ? ';background:#23573f' : ''}` })),
    h('span', {}, full ? 'Sold out, ' + countPaid(n.attendance)
      : (Math.round(share * 10) === 5 ? 'Half full, ' : '') + countPaid(n.attendance) + ' of ' + countPaid(n.capacity))];
}

export interface RoadStop {
  town: Town; day: string; night: string; date: string; taste: string | null;
  visits: { n: NightLine }[];
}
const positions = [
  // pin, picture, left edge and top of the label. The Saturday market is off the weekday loop.
  [625, 324, 525, 180, 225, 497, 353], [990, 372, 885, 228, 232, 980, 396],
  [792, 603, 812, 470, 230, 812, 619], [419, 561, 172, 424, 230, 174, 578],
  [346, 254, 205, 96, 228, 123, 281], [965, 140, 0, 0, 0, 716, 56],
] as const;
const road = 'M625 324 C720 318 850 372 990 372 C905 430 835 415 800 470 S735 550 792 603 C725 618 700 530 625 560 S485 612 419 561 C430 480 402 400 372 330 S352 285 346 254';
const offset = (n: number) => (n / 12.8).toFixed(2) + 'cqw';

/** The car follows the red road, including when the date beside it takes focus. */
function driver(layer: HTMLElement, motion: boolean) {
  const path = layer.querySelector('path')!, car = layer.querySelector('image')!;
  let frame = 0, at = 0;
  const distances = new Map<number, number>();
  return (i: number) => {
    if (i >= 5) return;
    if (!distances.has(i)) {
      const [x, y] = positions[i]!, length = path.getTotalLength();
      let best = Infinity;
      for (let d = 0; d <= length; d += 4) {
        const p = path.getPointAtLength(d), distance = (p.x - x) ** 2 + (p.y - y) ** 2;
        if (distance < best) { best = distance; distances.set(i, d); }
      }
    }
    const start = performance.now(), from = at, delta = distances.get(i)! - from;
    cancelAnimationFrame(frame);
    function drive(t: number) {
      if (!layer.isConnected) return;
      const k = motion ? Math.min(1, Math.max(0, t - start) / (300 + Math.abs(delta))) : 1;
      const p = path.getPointAtLength(at = from + delta * k * k * (3 - 2 * k));
      const left = path.getPointAtLength(Math.max(0, at - 3)).x > p.x;
      car.setAttribute('transform', `translate(${p.x} ${p.y - 14}) scale(${left !== (delta < 0) ? -1 : 1} 1)`);
      if (k < 1) frame = requestAnimationFrame(drive);
    }
    frame = requestAnimationFrame(drive);
  };
}
export interface RoadView { figures?: boolean; lens?: 'house' | 'money' | 'like' }
export function roadMap(stops: RoadStop[], title: string, dates: string, motion: boolean, open: (id: string, origin: string) => void, list: HTMLElement, view: RoadView) {
  const layer = h('div', { 'aria-hidden': 'true', class: 'road-layer' });
  layer.innerHTML = `<svg viewBox="0 0 1280 798"><path d="${road}" fill="none" stroke="#fdf3d8" stroke-width="15" stroke-linecap="round"/><path d="${road}" fill="none" stroke="#b1312a" stroke-width="8.5" stroke-linecap="round"/>
    ${stops.length > 5 ? '<path d="M640 318 Q850 240 965 140" fill="none" stroke="#fdf3d8" stroke-width="6" stroke-dasharray="4 12"/>' : ''}
    </svg><svg viewBox="0 0 1280 798"><image href="${picture('car')}" x="-46" y="-40" width="92" height="47" transform="translate(625 310)"/></svg>`;
  const drive = driver(layer, motion);
  const hit = (id: string, i: number) => ({ id, onclick: () => open(stops[i]!.town.id, id), onpointerenter: () => drive(i), onfocus: () => drive(i) });
  type Lens = NonNullable<RoadView['lens']>;
  const key = (k: Lens, caption: string) => h('button', { id: 'road-' + k, 'aria-pressed': String(k === 'house'), onclick: () => show(k) }, caption);
  const keys = h('div', { class: 'road-keys', role: 'group', 'aria-label': 'Show me' },
    key('house', 'Last houses'), key('money', 'What each town makes'), stops.some(s => s.taste) ? key('like', 'What they like') : null);
  const labels = stops.map(() => h('span', { class: 'road-stat' }));
  const rows = stops.map(() => h('span', { class: 'road-stat' }));
  function show(k: Lens) {
    view.lens = k;
    for (const b of keys.children) b.setAttribute('aria-pressed', String(b.id === 'road-' + k));
    stops.forEach(({ visits, taste }, i) => {
      const net = takings(visits);
      const value = () => h('span', {}, k === 'like' ? taste : k === 'money' ? (net === null ? null : [
        h('b', { class: net < 0 ? 'loss' : 'profit' }, signedDollars(net) + ' total'),
        `${net < 0 ? 'Loses' : 'Makes'} ${dollars(Math.abs(net) / visits.length)} a night`]) : houseLine(visits[0]?.n));
      labels[i]!.replaceChildren(value());
      rows[i]!.replaceChildren(value());
    });
  }
  show(view.lens === 'like' && !keys.querySelector('#road-like') ? 'house' : view.lens ?? 'house');
  const map = h('div', { class: 'road-map', style: `background-image:url(${picture('air')})` }, layer,
    stops.map(({ town: t, night }, i) => {
      const [x, y, bx, by, bw, l, top] = positions[i]!;
      const place = (a: number, b: number) => `left:${offset(a - l)};top:${offset(b - top)}`;
      return h('button', { ...hit('circuit-' + t.id + '-venue', i), style: `left:${offset(l)};top:${offset(top)}` },
        h('span', { class: 'road-bld', style: place(bx, by) + ';width:' + offset(bw) }, hallPicture(t.id)),
        h('span', { class: 'road-pin', 'aria-hidden': 'true', style: place(x, y) }, i + 1),
        h('span', { class: 'road-plate' }, h('small', {}, night), h('b', {}, t.name), labels[i]));
    }));
  const datesList = h('div', { class: 'road-dates' }, h('b', {}, 'This week’s road'),
    stops.map(({ town: t, day, date }, i) => h('button', hit('date-' + t.id, i), h('b', {}, day), t.name, h('small', {}, date), rows[i])));
  const toggle = h('button', { id: 'road-list', 'aria-controls': list.id, onclick: () => {
    display(!!list.hidden);
    (list.hidden ? map : list).scrollIntoView({ block: 'nearest' });
  } });
  function display(showList: boolean) {
    view.figures = showList;
    list.hidden = !showList;
    map.hidden = keys.hidden = showList;
    toggle.textContent = showList ? 'Show the map' : 'Show the list';
    toggle.setAttribute('aria-expanded', String(showList));
  }
  display(!!view.figures);
  return h('div', { class: 'wc-sheet road-layout', id: 'circuit-card' }, map, list,
    h('section', { class: 'road-side' }, h('h3', { id: 'dialog-title', tabindex: -1 }, title),
      h('p', { class: 'wc-tagline', id: 'circuit-route' }, dates, h('br', {}), 'Press a town to go inside.'), keys, toggle, datesList));
}

/** Previous/next always follow the five regular halls, even when Monday is dark. */
export function hallNav(room: HTMLElement, towns: readonly Town[], current: Town, go: (id: string) => void) {
  const i = towns.indexOf(current), count = towns.length;
  const advance = (d: number) => towns[i < 0 ? (d > 0 ? 0 : count - 1) : (i + d + count) % count]!;
  const arrow = (d: number) => {
    const t = advance(d);
    return h('button', { id: d > 0 ? 'go-next' : 'go-prev', onclick: () => go(t.id) },
      h('span', { 'aria-hidden': 'true' }, d > 0 ? '›' : '‹'), h('span', {}, h('b', {}, t.name), h('small', {}, ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'][towns.indexOf(t)])));
  };
  let start: Touch | null = null;
  room.addEventListener('touchstart', e => { start = e.touches.length === 1 ? e.touches[0]! : null; }, { passive: true });
  room.addEventListener('touchcancel', () => { start = null; });
  room.addEventListener('touchend', e => {
    if (!start) return;
    const end = e.changedTouches[0]!, dx = end.clientX - start.clientX, dy = end.clientY - start.clientY;
    start = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > 2 * Math.abs(dy)) go(advance(dx < 0 ? 1 : -1).id);
  });
  return h('nav', { class: 'road-nav', 'aria-label': 'The circuit' }, arrow(-1),
    h('div', { class: 'road-stops' }, towns.map((t, j) => h('button', {
      'data-town': t.id, 'aria-current': i === j ? 'true' : null, 'aria-label': t.name, onclick: () => go(t.id),
    }, hallPicture(t.id), h('span', {}, t.name), h('small', {}, j + 1)))), arrow(1));
}

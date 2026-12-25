/**
 * The Office in pictures (I519, backlog 211): where a dollar went, each hall with its crowd, what the road leaves at each
 * price, and the files of the wrestlers the booker is asking about. These draw what they're given; the page works it out.
 */
import { h, type Child } from '../dom';
import { artBase } from '../finish-load';
import { fileName, type FileWords } from '../office-files';
import { crowdFigures, roadPrices, weeksWords, type DollarCut, type KeptAsk, type PieceKey } from '../office-picture';
import { board as page } from './board-page';
import { dollars, price } from './formatters';
import { phoneNow } from './table';

/** `**` marks what's set in bold. */
export const said = (text: string): Child[] => text.split('**').map((x, i) => (i % 2 ? h('b', {}, x) : x));
const drawn = (markup: string, cls: string): HTMLElement => { const s = h('span', { class: cls }); s.innerHTML = markup; return s; };

const WHERE: Readonly<Record<PieceKey, string>> = { pay: 'to the wrestlers', halls: 'to the halls', rest: 'trucks, staff and the office', december: 'for December’s show', kept: 'kept' };
/** One dollar that came in, as a ticket cut up by where it went. What came from the bank is striped. */
export function moneyCut(cut: DollarCut): HTMLElement {
  const whole = 100 + cut.over, wide = (cents: number) => `width:${((100 * cents) / whole).toFixed(2)}%`, even = Math.abs(cut.net) < 50;
  const spent = cut.pieces.filter((x) => x.key !== 'kept').map((x) => `${x.cents} cents ${WHERE[x.key]}`).join(', ');
  return h('header', { class: 'of-money', id: 'office-money' },
    h('div', {}, h('h3', {}, weeksWords(cut.weeks)),
      h('p', { id: 'office-net', class: even ? '' : cut.net < 0 ? 'lost' : 'kept' }, even ? 'Broke even' : `${cut.net < 0 ? 'Lost' : 'Kept'} ${dollars(Math.abs(cut.net))} a week`)),
    h('div', { class: 'of-cut', id: 'office-cut', role: 'img', 'aria-label': `Of every dollar that came in: ${spent}. ${cut.over ? `${cut.over} cents came from the bank` : `${cut.kept} cents kept`}.` },
      h('span', { class: 'of-brace', style: wide(100) }, h('i', {}, 'Every dollar that came in')),
      cut.over ? h('span', { class: 'of-brace bank', style: wide(cut.over) }, h('i', {}, `${cut.over}¢ from the bank`)) : null,
      h('span', { class: 'of-ticket-cut' }, cut.pieces.map((x) => h('span', { class: `of-piece ${x.key}`, style: wide(x.cents), 'data-cents': x.cents }, h('b', {}, `${x.cents}¢`), h('i', {}, WHERE[x.key]))),
        cut.over ? h('span', { class: 'of-bank', style: wide(cut.over) }) : null)));
}

/** One small figure, in a cell twelve by sixteen. */
const figure = (x: number, y: number) => `M${x + 1.9} ${y + 3.4}a3.1 3.1 0 1 0 6.2 0a3.1 3.1 0 1 0-6.2 0M${x} ${y + 14}v-3.4q0-3.1 3-3.1h4q3 0 3 3.1v3.4z`;
type Crowd = ReturnType<typeof crowdFigures>;
/** A crowd: `rows` deep and as wide as the hall is big, or `cols` across. The words under it carry the numbers. */
export function crowdOf(c: Crowd, lay: { rows: number } | { cols: number }, cls = ''): HTMLElement {
  const deep = 'rows' in lay, n = deep ? lay.rows : lay.cols, other = Math.ceil(c.all / n), [cols, rows] = deep ? [other, n] : [n, other];
  const run = (from: number, to: number, kind: string) => (to > from ? `<path class="${kind}" d="${Array.from({ length: to - from }, (_, i) => { const k = from + i; return deep ? figure(12 * Math.floor(k / n), 16 * (k % n)) : figure(12 * (k % n), 16 * Math.floor(k / n)); }).join('')}"/>` : '');
  const w = 12 * cols - 2, tall = 16 * rows - 2;
  return drawn(`<svg viewBox="0 0 ${w} ${tall}" width="${w}" height="${tall}" aria-hidden="true" focusable="false">${run(0, c.sure, 'sure')}${run(c.sure, c.may, 'may')}${run(c.may, c.all, 'empty')}</svg>`, `of-crowd ${cls}`.trim());
}
export interface HallView {
  readonly id: string; readonly name: string; readonly capacity: number; readonly low: number; readonly high: number;
  readonly words: readonly [string, string]; readonly picture: string | null;
}
/** Halls that wouldn't load, this visit: the copy played from disk carries no pictures. They're asked for once and left out. */
const missing = new Set<string>();
const hallPicture = (file: string | null): HTMLElement | null => {
  if (!file || missing.has(file)) return null;
  const img = h('img', { src: artBase(location, 'halls') + file, alt: '', onerror: () => { missing.add(file); img.remove(); } });
  return img;
};
export function hallCard(v: HallView): HTMLElement {
  const c = crowdFigures(v.capacity, v.low, v.high);
  return h('div', { class: 'of-hall', 'data-town': v.id, 'data-low': v.low, 'data-high': v.high, 'data-capacity': v.capacity },
    h('span', { class: 'of-building' }, hallPicture(v.picture)), crowdOf(c, { rows: 5 }), h('b', {}, v.name), h('span', { class: 'of-seats' }, v.words[0], ' ', h('br'), v.words[1]));
}
/** Saturday's hall and its crowd, forty across, or twenty on a phone. */
export function saturdayHall(v: HallView): HTMLElement {
  const c = crowdFigures(v.capacity, v.low, v.high);
  return h('div', { class: 'of-big', 'data-town': v.id, 'data-low': v.low, 'data-high': v.high, 'data-capacity': v.capacity }, h('span', { class: 'of-building' }, hallPicture(v.picture)),
    h('span', {}, crowdOf(c, { cols: 40 }, 'wide'), crowdOf(c, { cols: 20 }, 'thin')));
}
/** What the figures mean, beside the heading. */
export const crowdKey = (keys: readonly (readonly ['sure' | 'may' | 'empty', string])[]): HTMLElement => h('span', { class: 'of-key' }, keys.map(([kind, words]) => h('span', {},
  crowdOf({ all: 1, sure: kind === 'sure' ? 1 : 0, may: kind === 'empty' ? 0 : 1 }, { rows: 1 }), words)));

/** What the road leaves at nine prices: press one to charge it. The booker's face stands on his. `more` is the details beside the sentence. */
export function roadColumns(rows: readonly { price: number; leaves: number }[], chosen: number, his: number | null, face: () => Child, pick: (price: number) => void, more: Child): HTMLElement {
  const r = roadPrices(rows), here = r.rows.find((x) => x.price === chosen), best = r.rows.reduce((a, x) => (x.leaves > a.leaves ? x : a));
  return h('div', { class: 'of-each', id: 'price-leaves' },
    h('p', { id: 'price-flat' }, said(r.flat ? `**From ${price(r.flat.from)} to ${price(r.flat.to)} the road leaves you about the same.** What changes is how many people come.`
      : `**The road leaves you the most at ${price(best.price)}**, once the wrestlers have their share of the gate.`)),
    here ? h('p', { class: 'of-phone' }, said(`At ${price(chosen)} it leaves you **${dollars(here.leaves)}**.`)) : null, more,
    // Nine columns are too narrow to press on a phone: there they're a picture, and the buttons above set the price.
    h('div', { class: 'of-cols', role: 'group', 'aria-label': 'What the road leaves at each price' }, r.rows.map((x) => {
      const drawn = [h('span', { class: 'of-col' }, h('i', { style: `height:${(100 * x.height).toFixed(1)}%` }), x.price === his ? h('span', { class: 'of-his' }, face()) : null), h('s', {}, price(x.price))];
      return phoneNow() ? h('span', { class: x.price === chosen ? 'on' : '', 'data-leaves': Math.round(x.leaves), 'aria-hidden': 'true' }, drawn) : h('button', { type: 'button', id: `price-at-${x.price}`, 'aria-pressed': String(x.price === chosen),
        'aria-label': `${price(x.price)} leaves about ${dollars(x.leaves)}`, 'data-leaves': Math.round(x.leaves), onclick: () => pick(x.price) }, h('span', {}, dollars(x.leaves)), drawn);
    })));
}

export interface OfficeFile {
  readonly id: string; readonly words: FileWords; readonly kind: KeptAsk['kind'] | null; readonly state: 'open' | 'done' | 'kept'; readonly small: boolean;
  /** What he costs and brings in, in cents. */ readonly bars: readonly (readonly [string, number])[] | null;
  /** The line that takes the file's place after a no. */ readonly dropped: string;
}
export interface FileActions { choose(id: string, kind: KeptAsk['kind']): void; answerNo(id: string, kind: KeptAsk['kind']): void; open(id: string, back: string): void }
/** One line with a face on it: what's settled, or what can wait. */
export const slimLine = (o: { id: string; who: string; text: string; link: string; linkId: string; onclick: () => void }): HTMLElement => h('div', { class: 'of-one', id: o.id, 'data-who': o.who },
  h('span', { class: 'of-face', 'aria-hidden': 'true' }, page.bustOf(o.who)), h('p', {}, said(o.text)), h('button', { type: 'button', class: 'link tap44', id: o.linkId, 'aria-describedby': o.id, onclick: o.onclick }, o.link));
/** The page redraws at every press: a stamp comes down only when the page on screen didn't have it yet. */
export const freshly = (id: string, state: string): string => { const was = document.getElementById(id)?.dataset.state; return was !== undefined && was !== state ? ' fresh' : ''; };
/** The end of "pick of the 14 looking for work" is left off where a phone's tab has no room for it. */
const tabWords = (tab: string): Child[] => { const m = /^(.*pick of the \d+)( looking for work)$/.exec(tab); return m ? [m[1]!, h('span', {}, m[2]!)] : [tab]; };
/** A wrestler's manila file, with what the booker would do about him and the buttons to do it. */
export function fileCard(f: OfficeFile, act: FileActions): HTMLElement {
  const at = (x: string) => `office-${x}-${f.id}`, kind = f.kind, w = f.words, name = at('name');
  if (f.state === 'kept' && kind) return slimLine({ id: at('kept'), who: f.id, text: f.dropped, link: 'Undo', linkId: at('undo'), onclick: () => act.answerNo(f.id, kind) });
  const done = f.state === 'done', most = Math.max(1, ...(f.bars ?? []).map(([, x]) => x));
  const button = (id: string, cls: string, words: string, onclick: () => void) => h('button', { type: 'button', id: at(id), class: cls, 'aria-describedby': name, onclick }, words);
  return h('article', { class: `of-file${f.small ? ' small' : ''}${kind === 'hire' ? ' in' : ''}`, id: at('file'), 'aria-labelledby': name, 'data-kind': kind ?? 'terms', 'data-state': f.state },
    h('p', { class: 'of-tab' }, ...tabWords(w.tab)), h('i', { class: 'of-clip', 'aria-hidden': 'true' }), h('span', { class: 'of-pic', 'aria-hidden': 'true' }, page.bustOf(f.id)),
    done ? h('p', { class: `of-stamp${freshly(at('file'), 'done')}` }, w.done) : null,
    h('h4', { id: name }, fileName(page.nameOf(f.id))), h('p', { class: 'of-who' }, w.who),
    f.bars && !f.small ? h('dl', { class: 'of-bars' }, f.bars.map(([label, cents], i) => h('div', {}, h('dt', {}, label), h('dd', {}, h('i', { class: i ? 'in' : '', style: `width:${((100 * cents) / most).toFixed(1)}%` }), h('span', { class: 'num' }, dollars(cents), h('small', {}, ' a week')))))) : null,
    h('p', { class: 'of-why' }, said(w.why)), done ? h('p', { class: 'of-but' }, h('b', {}, w.after)) : w.but ? h('p', { class: 'of-but' }, said(w.but)) : null,
    h('div', { class: 'of-acts' }, kind && done ? button('undo', '', 'Undo', () => act.choose(f.id, kind)) : null,
      kind && !done && w.act ? button('do', 'do', w.act, () => act.choose(f.id, kind)) : null,
      kind && !done && w.no ? button('no', '', w.no, () => act.answerNo(f.id, kind)) : null,
      button('open', 'plain', `${page.pro(f.id).His} file`, () => act.open(f.id, at('open')))));
}

/** How much of each gate dollar is promised to the wrestlers, against the most that can be: the owner's own cap (I525), or the game's limit. */
export function promisedBar(points: number, limit: number, cap: number | null = null): HTMLElement {
  const most = Math.min(limit, cap ?? limit), left = most - points, cents = (x: number) => Math.floor(x + 1e-6);
  return h('div', { class: `of-promised${left < 0 ? ' over' : ''}`, id: 'office-promised', 'data-points': points },
    h('p', {}, h('b', {}, `${Math.round(points)}¢ of each gate dollar is promised to them.`), left < 0 ? ` That’s ${Math.ceil(-left)}¢ ${most < limit ? 'over your cap' : 'more than you can promise'}.` : most < limit && !cents(left) ? ' That’s all your cap allows.' : ` You can promise ${cents(left)}¢ more${most < limit ? ' under your cap' : ''}.`),
    h('div', { class: 'of-scale', 'aria-hidden': 'true' }, h('i', { style: `width:${Math.min(100, points)}%` }), h('u', { style: `width:${Math.max(0, left)}%` }), h('s', { style: `left:${most}%` })),
    h('p', { class: 'of-ends', 'aria-hidden': 'true' }, h('span', {}, 'promised'), h('span', {}, `${most < limit ? 'your cap' : 'the most you can promise'}: ${most}¢`)));
}

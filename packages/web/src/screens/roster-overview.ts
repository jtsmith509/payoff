import { bandIndex, calendarWeek, type OwnerRosterEntry, type World } from '@payoff/engine';
import { dateLong, dateShort, MONTH_NAMES, saturdayOf } from '../civil';
import { h, type Child } from '../dom';
import { potentialText } from '../potential';
import { board } from './board-page';
import { powerCell, type RosterRow } from './board-rows';
import { Cap, dollars, grade, listNames } from './formatters';
import { missing, skills, tier } from './roster-shape';
import type { SimCol } from './table';

const letter = (text: string) => h('span', { class: 'roster-grade', 'data-grade': text[0] }, text.replace('-', '−'));
export const coloredGrade = (v: number) => letter(grade(v));
export function gradeKey() {
  return h('span', { class: 'grade-key note' }, 'Strongest', [...'ABCDF'].map(letter), 'Weakest');
}
export function gradeWords(text: string): Child {
  return text.split(/\b([ABCDF][+−-]?)(?= |$)/).map((word, i) => i % 2 ? letter(word) : word);
}

/** The same columns and sort rules as the other views, in the order of the approved Booking table. */
export function bookingColumns(cols: SimCol<RosterRow>[], rows: RosterRow[]): SimCol<RosterRow>[] {
  const high = Math.max(1, ...rows.map(x => x.r.starPower));
  const byKey = (key: string) => cols.find(c => c.key === key)!;
  return [
    { ...byKey('star'), cls: 'r num drawing-power', cell: ({ r }) => h('span', { class: 'dp-meter' }, powerCell(r),
      h('i', { style: `width:${100 * r.starPower / high}%` })) },
    ...['ring', 'talk', 'look'].map(byKey),
    { key: 'age', label: 'Age', cls: 'r num', sort: (a, b) => (a.r.age ?? 0) - (b.r.age ?? 0), cell: ({ r }) => r.age ?? '—' },
    { key: 'outlook', label: 'Where they’re headed', cls: 'outlook', cell: ({ r }) => {
      const p = board.potentialFor(r.id, board.game?.world, r);
      if (!p) return '—';
      const read = potentialText(p, board.level(), board.divOfId(r.id));
      return p.past || p.near || p.word === 'at his peak' ? Cap(p.word.replace(' his ', ` ${board.pro(r.id).his} `))
        : 'Could reach ' + read.grade.split(' to ').at(-1)!.replace('-', '−');
    } },
    ...cols.filter(c => !['star', 'ring', 'talk', 'look'].includes(c.key)),
  ];
}

function leaders(rows: RosterRow[]) {
  return h('div', { class: 'grade-leaders note' }, Object.entries(skills).map(([title, k]) => {
    const band = (x: RosterRow) => bandIndex(x.r.est[k]);
    const high = Math.max(...rows.map(band));
    const best = rows.filter(x => band(x) === high);
    return h('span', {}, h('b', {}, title), ' ', coloredGrade(best[0]!.r.est[k]), ' ', listNames(best.map(x => x.name)));
  }));
}

function dealDate(week: number) {
  const date = saturdayOf(week);
  return date.getUTCFullYear() === saturdayOf(board.game!.world.week + 1).getUTCFullYear() ? dateShort(date) : dateLong(date);
}

function dealYear(ranked: RosterRow[]) {
  const deals = ranked.filter(x => x.r.deal).sort((a, b) => a.r.deal!.endsWeek - b.r.deal!.endsWeek);
  if (!deals.length) return null;
  const now = board.game!.world.week + 1, first = deals[0]!.r.deal!.endsWeek;
  const start = Math.min(now, first), end = Math.max(start + 51, deals.at(-1)!.r.deal!.endsWeek);
  const next = deals.filter(x => x.r.deal!.endsWeek === first);
  const due = listNames(next.map(x => x.name)) + (next.length === 1 ? ' comes' : ' come') + ' up for renewal on ' + dealDate(first);
  const big = deals.find(x => ranked.indexOf(x) < 3 && calendarWeek(x.r.deal!.endsWeek).isBigShowWeek);
  const note = calendarWeek(first).isBigShowWeek ? ', the day of a big show' : big ? `, and ${big.name} on a big show date, ${dealDate(big.r.deal!.endsWeek)}` : '';
  const summary = due + note + '.';
  const caption = h('span', { id: 'next-deal', 'aria-live': 'polite' }, summary);
  const count = Math.min(3, ranked.length);
  const months = [];
  for (let w = start; w <= end; w++) {
    const m = saturdayOf(w).getUTCMonth();
    // A short first month would put two labels on top of each other.
    if (w === start ? m === saturdayOf(w + 2).getUTCMonth() : m !== saturdayOf(w - 1).getUTCMonth()) {
      const name = MONTH_NAMES[m]!;
      months.push(h('span', { style: `grid-column:${w - start + 1}`, title: name }, name[0], h('span', {}, name.slice(1, 3))));
    }
  }
  return h('section', { class: 'deal-year' },
    h('div', { class: 'deal-title' }, h('h3', {}, 'Whose deal is up, and when'), h('i'), h('span', { class: 'note' },
      `${ranked.length} wrestlers, ${dollars(deals.reduce((n, x) => n + x.r.deal!.guarantee, 0))} a week in guarantees`)),
    h('div', { class: 'deal-rail', style: `--weeks:${end - start + 1}` },
      h('div', { class: 'deal-months' }, months),
      h('div', { class: 'deal-dates' }, deals.map(x => {
        const w = x.r.deal!.endsWeek, star = ranked.indexOf(x) < 3;
        const title = `${x.name}, ${dateLong(saturdayOf(w))}${calendarWeek(w).isBigShowWeek ? ', big show' : ''}`;
        return h('button', { class: 'deal-head' + (star ? ' gold' : ''), title, 'aria-label': title, style: `--week:${w - start + 1}`,
          onfocus: () => { caption.textContent = title; }, onclick: () => { caption.textContent = title; }, onblur: () => { caption.textContent = summary; } }, board.face(x.r.id, star ? 44 : 36));
      }))),
    h('p', { class: 'note' }, `Gold rings mark your ${count === 3 ? 'three biggest draws' : 'top draws'}. `, caption));
}

function shape(rows: RosterRow[], division?: string) {
  return h('div', { class: 'roster-shape' },
    h('b', {}, division), h('span', { class: 'note' }, 'Heels'), h('span', { class: 'note' }, 'Faces'),
    ['On top', 'Middle', 'Early'].map((label, i) => [
      h('b', {}, label),
      ['heel', 'face'].map(side => {
        const group = rows.filter(({ r }) => tier(r.starPower) === i && r.alignment === side);
        return h('div', { class: 'shape-cell', 'aria-label': `${label}, ${side}s, ${group.length}`, role: 'group' },
          group.map(x => h('span', { role: 'img', 'aria-label': x.name, title: x.name, 'data-member': x.r.id }, board.face(x.r.id, 32))));
      }),
    ]));
}

function comparison(picks: RosterRow[], clear: () => void) {
  const line = (label: string, value: (r: OwnerRosterEntry) => number | undefined, show: (r: OwnerRosterEntry) => Child, low = false) => {
    const numbers = picks.map(x => value(x.r));
    const best = numbers.every(n => n !== undefined) ? (low ? Math.min : Math.max)(...numbers) : undefined;
    const winner = best !== undefined && numbers.indexOf(best) === numbers.lastIndexOf(best) ? numbers.indexOf(best) : -1;
    return [h('dt', {}, label), h('dd', {}, picks.map(({ r, name }, i) => h('span', {
      class: i === winner ? 'best' : '', title: name, 'aria-label': i === winner ? name + ', best' : name,
    }, show(r))))];
  };
  return h('section', { class: 'roster-compare-grid', style: `--picks:${picks.length}` },
    h('h3', { id: 'talent-panel-title', tabindex: -1 }, 'Side by side'),
    h('div', { class: 'compare-heads' }, picks.map(x => h('div', {}, h('div', { class: 'compare-photo' }, board.bustOf(x.r.id)), h('b', {}, x.name)))),
    h('dl', {}, line('Drawing Power', r => Math.round(r.starPower), r => h('b', {}, Math.round(r.starPower))),
      Object.entries(skills).map(([label, key]) => line(label, r => bandIndex(r.est[key]), r => coloredGrade(r.est[key]))),
      line('Age', r => r.age, r => r.age ?? '—', true),
      line('Weekly guarantee', r => r.deal && Math.round(r.deal.guarantee / 100), r => r.deal ? dollars(r.deal.guarantee) : '—', true),
      line('Deal ends', r => r.deal?.endsWeek, r => r.deal ? dealDate(r.deal.endsWeek) : '—')),
    h('button', { class: 'secondary', id: 'compare-clear', onclick: clear }, 'Put them back'));
}

// A local selection for this week's roster. No changes to the save, the draft or the remembered sort.
const selections = new WeakMap<World, string[]>();
export function rosterOverview(rows: RosterRow[]) {
  const world = board.game!.world;
  const ranked = [...rows].sort((a, b) => Math.round(b.r.starPower) - Math.round(a.r.starPower));
  const picks = (selections.get(world) ?? []).flatMap(id => rows.filter(x => x.r.id === id));
  const ids = picks.map(x => x.r.id);
  const change = (next: string[], id: string) => {
    const focus = 'compare-' + id;
    const top = document.getElementById(focus)?.getBoundingClientRect().top;
    selections.set(world, next);
    board.talentSelected = null;
    board.talentOpen = false;
    board.focusAfter = focus;
    board.render();
    const tick = document.getElementById(focus);
    if (top !== undefined && tick && top > 0 && top < innerHeight) window.scrollBy(0, tick.getBoundingClientRect().top - top);
    if (!tick) document.getElementById('roster-board-search')?.focus();
  };
  const tick = ({ r, name }: RosterRow) => {
    const on = ids.includes(r.id);
    return h('label', { class: 'roster-tick', title: 'Compare ' + name },
      h('input', { type: 'checkbox', id: 'compare-' + r.id, 'aria-label': 'Compare ' + name, checked: on, disabled: !on && ids.length === 3,
        onchange: () => change(on ? ids.filter(id => id !== r.id) : [...ids, r.id], r.id) }));
  };
  function panel() {
    const gaps = missing(ranked.map(x => x.r), id => ranked.find(x => x.r.id === id)!.name);
    return h('div', { class: 'roster-overview' }, picks.length > 1 ? comparison(picks, () => change([], ids[0]!)) : [
      h('section', {}, h('h3', { id: 'talent-panel-title', tabindex: -1 }, 'The shape of it'),
        board.mixedGame() ? (['men', 'women'] as const).map(d => shape(ranked.filter(x => board.divOfId(x.r.id) === d), Cap(d))) : shape(ranked)),
      gaps.length ? h('section', { class: 'roster-gaps' }, h('h3', {}, 'What’s missing'), h('ul', {}, gaps.map(x => h('li', {}, x)))) : null,
      h('p', { class: 'note' }, 'Press a name to open the file. Tick two or three to set them side by side.'),
    ]);
  }
  /** Without room beside the list, all of this goes under it, and the comparison gets a shortcut that stays in view. */
  function narrow() {
    const content = panel();
    const title = content.querySelector<HTMLElement>('h3')!;
    title.id = 'roster-overview-title';
    return { below: h('div', { class: 'roster-narrow' }, rows.length ? leaders(rows) : null, content),
      jump: picks.length > 1 ? h('button', { class: 'compare-jump secondary', onclick: () => {
        title.focus({ preventScroll: true });
        title.scrollIntoView({ block: 'start' });
      } }, `↓ Side by side (${picks.length})`) : null };
  }
  return { tick, panel, narrow, top: (wide: boolean) => [dealYear(ranked), h('div', { class: 'roster-key' }, gradeKey(), wide && rows.length ? leaders(rows) : null)] };
}

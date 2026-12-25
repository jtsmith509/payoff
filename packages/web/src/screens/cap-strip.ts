/** The points promised, against the owner's own cap and the game's limit (I525), with the cap's own control: on the draft and on the Roster. */
import { h, type Child } from '../dom';
import { capNow, capSaid, startingCap, type CapInput } from '../points-cap';
import { pointsText } from './formatters';

/** Set the cap, or take it off with null; `focus` is where the page goes back to. */
export type SetCap = (points: number | null, focus: string) => void;

/** The other way out of a promise the cap stopped: raise it to the next whole point that carries it, or take it off. */
export function capWay(raiseTo: number | null, limit: number, set: SetCap, focus: string, id = 'cap-raise'): HTMLElement | null {
  if (raiseTo === null) return null;
  const off = raiseTo >= limit;
  return h('button', { type: 'button', class: 'link', id, onclick: () => set(off ? null : raiseTo, focus) }, off ? 'Take your cap off' : `Raise your cap to ${raiseTo}`);
}

export function capStrip(i: CapInput, o: { floor: number; set: SetCap; free?: readonly { week: number; points: number; deals: number }[]; weekNo?: (week: number) => string }): HTMLElement {
  const n = capNow(i), floor = Math.min(o.floor, i.limit - 1), top = i.limit - 1, over = n.left < 0;
  const kept = Math.min(i.now, i.after), whole = (x: number) => Math.min(top, Math.max(floor, Math.round(x)));
  const to = (x: number, focus: string) => { if (Number.isFinite(x) && whole(x) !== i.cap) o.set(whole(x), focus); };
  const step = (id: string, label: string, sign: string, d: number) => h('button', { type: 'button', class: 'cap-step', id, 'aria-label': label, disabled: d < 0 ? i.cap! <= floor : i.cap! >= top, onclick: () => to(i.cap! + d, id) }, sign);
  const free = (o.free ?? []).map((x, k): Child => [k ? ' · ' : null, h('span', { class: 'unit num' }, `${pointsText(x.points)} in week ${o.weekNo?.(x.week) ?? x.week}`)]);
  return h('section', { class: `cap-strip${n.stopped ? ' over' : i.cap === null ? ' off' : ''}`, id: 'points-cap', 'aria-labelledby': 'cap-title' },
    h('p', { class: 'cap-line' }, h('b', { class: 'num', id: 'cap-title' }, `${pointsText(i.now)} points promised`),
      n.week ? h('span', { class: 'num', id: 'cap-week' }, ` · ${pointsText(Math.abs(n.week))} ${n.week > 0 ? 'more' : 'fewer'} with this week’s changes`) : null,
      ' · ', h('span', { class: `num${n.stopped ? ' error' : over ? ' warn' : ''}`, id: 'cap-left' }, capSaid(i, n))),
    h('div', { class: 'cap-bar', 'aria-hidden': 'true' }, h('i', { style: `width:${Math.min(100, kept)}%` }), n.week > 0 ? h('u', { style: `width:${Math.min(100 - kept, n.week)}%` }) : null,
      i.cap !== null ? h('s', { class: 'mine', style: `left:${i.cap}%` }) : null, h('s', { style: `left:${i.limit}%` })),
    h('div', { class: 'cap-set' }, i.cap === null
      ? [h('button', { type: 'button', class: 'link', id: 'cap-on', onclick: () => o.set(startingCap(i.after, floor, i.limit), 'cap-value') }, 'Set a cap on points'), h('span', { class: 'note' }, `The game stops at ${i.limit}.`)]
      : [h('label', { for: 'cap-value' }, 'Your cap'), h('span', { class: 'cap-steps' }, step('cap-less', 'Lower your cap by a point', '−', -1),
          h('input', { type: 'number', id: 'cap-value', class: 'num', min: floor, max: top, step: 1, value: String(i.cap), inputmode: 'numeric', 'aria-describedby': 'cap-left',
            onchange: (e: Event) => { const f = e.target as HTMLInputElement; if (f.value.trim() === '' || !Number.isFinite(Number(f.value)) || whole(Number(f.value)) === i.cap) f.value = String(i.cap); else to(Number(f.value), 'cap-value'); } }),
          step('cap-more', 'Raise your cap by a point', '+', 1)),
        h('span', { class: 'cap-unit' }, 'points'), h('button', { type: 'button', class: 'link', id: 'cap-off', onclick: () => o.set(null, 'cap-on') }, 'Take it off')]),
    free.length ? h('p', { class: 'note', id: 'cap-free' }, 'Coming free as deals end: ', free) : null);
}

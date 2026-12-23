/** One measure on a line (I439): what it is, where it stands, the range the office expects and, once it's happened, where it landed. */
import { h } from './dom';

export interface RangeBar {
  readonly label: string;
  readonly note?: string;
  readonly scale: readonly [number, number];
  /** Where it stands without any of this: no change, or the number to beat. */
  readonly zero: number;
  /** A second mark: a hall's seats. */
  readonly mark?: number;
  readonly range?: readonly [number, number];
  readonly got?: number;
  readonly value: string;
  /** The one the choice is for, drawn large. */
  readonly main?: boolean;
}

/** The least a range is drawn, as a share of the line: one with nothing in it still shows. */
const LEAST = 1.5;

/** Where everything sits along the line, 0 to 100. Whatever is off the scale stops at its end. */
export function barSpots(b: Pick<RangeBar, 'label' | 'scale' | 'zero' | 'mark' | 'range' | 'got' | 'value'>): { zero: number; mark?: number; low?: number; width?: number; got?: number } {
  const [from, to] = b.scale, at = (x: number) => Math.min(100, Math.max(0, ((x - from) / (to - from)) * 100));
  const band = b.range ? { low: Math.min(at(b.range[0]), 100 - LEAST), width: Math.max(LEAST, at(b.range[1]) - at(b.range[0])) } : {};
  return { zero: at(b.zero), ...(b.mark !== undefined ? { mark: at(b.mark) } : {}), ...band, ...(b.got !== undefined ? { got: at(b.got) } : {}) };
}

/** The line itself is a picture of the words beside it, so it's hidden from a screen reader. */
export function rangeBar(b: RangeBar): HTMLElement {
  const s = barSpots(b), pc = (x: number) => `${Number(x.toFixed(2))}%`;
  return h('div', { class: `rb${b.main ? ' main' : ''}${s.low === undefined && s.got === undefined ? ' still' : ''}` },
    h('div', { class: 'rb-name' }, b.label, b.note ? h('small', {}, b.note) : null),
    h('div', { class: 'rb-line', 'aria-hidden': 'true' },
      h('i', { class: 'rb-zero', style: `left: ${pc(s.zero)}` }),
      s.mark !== undefined ? h('i', { class: 'rb-mark', style: `left: ${pc(s.mark)}` }) : null,
      s.low !== undefined ? h('i', { class: 'rb-range', style: `left: ${pc(s.low)}; width: ${pc(s.width!)}` }) : null,
      s.got !== undefined ? h('i', { class: 'rb-got', style: `left: ${pc(s.got)}` }) : null),
    h('div', { class: 'rb-value num' }, b.value));
}

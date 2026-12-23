import type { Constants } from '@payoff/constants';
import { cardMinutes, type Card, type MatchBooking } from '@payoff/engine';
import { h } from './dom';
import { orderRows, toDraft } from './promos';
import { displayRows } from './running-order';

interface BillPrint {
  title: string;
  lines: string[];
  price: string;
  owned: readonly string[] | null;
  name: (id: string) => string;
  face: (id: string) => HTMLElement;
  billing: (m: MatchBooking) => string;
  result: (m: MatchBooking) => string;
  change: () => void;
  poster?: () => void;
}

/** Credit the bouts in the receipt, including ones the player locked exactly as suggested. */
export function cardCredit(card: Card, owned: readonly string[] | null): string {
  if (!owned || !card.matches.length) return 'You approved this card.';
  const mine = card.matches.filter(m => owned.includes(m.id));
  if (!mine.length) return 'The booker’s card, as you approved it.';
  if (mine.length === card.matches.length) return 'You booked every match.';
  if (mine.length === 1 && mine[0] === card.matches.at(-1)) return 'You booked the main event. The booker did the rest.';
  return `You booked ${mine.length} ${mine.length === 1 ? 'match' : 'matches'}. The booker did the rest.`;
}

/** Print the submitted bookings. No predictions, proposals or results from the simulated night. */
export function approvedCard(card: Card, c: Constants, print: BillPrint): HTMLElement {
  const road = card.kind === 'loop', which = road ? 'loop' : 'big';
  const main = card.matches.at(-1), segments = card.segments ?? [];
  const rows = displayRows(orderRows(card.matches, segments.map(toDraft)));
  const match = (m: MatchBooking, top: boolean): HTMLElement => {
    const [a, b] = m.wrestlers, billing = print.billing(m);
    const result = h('span', { class: 'ab-result' }, print.result(m));
    const minutes = h('span', { class: 'ab-minutes' }, `${m.minutes} min`);
    const names = [h('span', {}, print.name(a)), h('em', {}, ' vs '), h('span', {}, print.name(b))];
    const attrs = { 'data-bout': m.id };
    return top ? h('section', { ...attrs, class: 'ab-main' },
      h('p', { class: 'ab-slot' }, 'Main event', billing && ` · ${billing}`),
      h('div', { class: 'sf-pair' }, print.face(a), h('h4', { class: 'sf-names' }, names), print.face(b)),
      h('p', {}, result, ' · ', minutes))
      : h('li', attrs, h('span', { class: 'ab-names' }, names, billing && h('small', {}, billing)), result, minutes);
  };
  return h('div', { class: 'ab-column' },
    h('article', { class: 'sf-sheet sf-poster approved-bill', id: `approved-${which}`, 'aria-labelledby': `ab-${which}-title` },
      h('header', {}, h('h3', { id: `ab-${which}-title` }, print.title), print.lines.map(line => h('p', {}, line)),
        h('span', { class: 'ab-stamp' }, 'Approved')),
      main ? match(main, true) : h('p', {}, 'Card cancelled'),
      h('ul', {}, rows.map(({ row }) => {
        if (row.kind === 'bout') return row.id === main?.id ? null : match(card.matches[row.slot]!, false);
        const speaker = segments.find(s => s.id === row.id)!;
        return h('li', { 'data-promo': row.id }, h('span', { class: 'ab-names' }, `Promo · ${print.name(speaker.wrestlerId)}`),
          h('span', { class: 'ab-minutes' }, `${c.PROMO_MINUTES} min`));
      })),
      h('footer', {}, `${cardMinutes(card, c)} minutes${road ? ' a night' : ''} · Tickets ${print.price}`)),
    h('p', { class: 'note' }, cardCredit(card, print.owned)),
    h('div', { class: 'row' },
      h('button', { id: `change-${which}`, onclick: print.change }, road ? 'Change the road card' : 'Change Saturday'),
      print.poster && h('button', { class: 'link', id: 'approved-poster', onclick: print.poster }, 'See the poster')));
}

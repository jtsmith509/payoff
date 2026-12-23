/**
 * The broadcast desk (I439): what to put on television this week, and what for. The set shows what would go out; under
 * it is one offer for each reason to be on, with its people and what the office expects; beside it are the five things a
 * broadcast can move. One button puts it on the air.
 */
import { AIR, type AirChoice, type AirOffer, type AirOption, type AirReason, type AirWhy, type FinishType, type Town } from '@payoff/engine';
import type { Constants } from '@payoff/constants';
import { aboutText, adviceText, alsoText, doingText, hatesText, movedText, oddsText, offerTitle, rangeText, signed, unitText } from '../air-words';
import { h, type Child } from '../dom';
import { rangeBar, type RangeBar } from '../range-bar';
import type { Difficulty } from '../save';
import { crowdFrom } from '../town-tastes';

// ---- what's on the desk ------------------------------------------------------------

/** What the player is looking at: one offer, and the names chosen for each. */
export interface AirDraft { readonly on: AirReason; readonly names: Readonly<Partial<Record<AirReason, string>>> }

/** Where the desk opens: the match the player marked for television if it's offered, else the booker's pick. */
export function airStart(proposal: AirChoice, offers: readonly AirOffer[] = [], marked?: string): AirDraft {
  if (marked !== undefined) for (const o of offers) {
    const x = o.options.find((q) => q.form === 'match' && q.matchId === marked);
    if (x) return { on: o.reason, names: { [o.reason]: x.id } };
  }
  return { on: proposal.reason, names: { [proposal.reason]: proposal.option } };
}

/** An offer's names as the draft has them, or the booker's own when those aren't offered any more. */
export function optionOf(o: AirOffer, proposal: AirChoice, d: AirDraft): AirOption {
  const by = (id: string | undefined) => o.options.find((x) => x.id === id);
  return by(d.names[o.reason]) ?? (o.reason === proposal.reason ? by(proposal.option) : undefined) ?? o.options[0]!;
}
export function deskAir(offers: readonly AirOffer[], proposal: AirChoice, d: AirDraft): { offer: AirOffer; option: AirOption } {
  const offer = offers.find((o) => o.reason === d.on) ?? offers.find((o) => o.reason === proposal.reason) ?? offers[0]!;
  return { offer, option: optionOf(offer, proposal, d) };
}
export function chosenAir(offers: readonly AirOffer[], proposal: AirChoice, d: AirDraft): AirChoice {
  const { offer, option } = deskAir(offers, proposal, d);
  return { reason: offer.reason, option: option.id };
}

// ---- the five measures -------------------------------------------------------------

export interface AirRowsInput {
  readonly level: Difficulty;
  readonly station: string;
  readonly need: number;
  /** Where a feud's heat and a wrestler's Star Power stand now, as the rest of the page shows them. */
  readonly now: { readonly heat: (names: readonly string[]) => string | null; readonly power: (id: string) => number | null };
  /** The town "Win over a town" is for: `usual` is what it draws on an ordinary night. */
  readonly town?: Pick<Town, 'name' | 'popularity' | 'population'> & { readonly usual: number };
  readonly nameOf: (id: string) => string;
  readonly c: Constants;
}

/** Each line's ends, wide enough for the best and the worst a broadcast can do. */
const SCALE = { audience: [AIR.SIZES.audience.flop[0] - 8, AIR.SIZES.audience.fire[1]], heat: [-0.35, 0.35], power: [-22, 72], want: [-0.3, 0.3] } as const;
const NO_CHANGE = 'No change';

/** What this offer would do to each of the five, the one it's for first in the eye. Champion sees what each is, and no numbers. */
export function airRows(o: AirOffer, x: AirOption, i: AirRowsInput): RangeBar[] {
  const hard = i.level === 'hard';
  /** A measure's row. `shown` is the range in what it's told in. */
  const row = (main: boolean, label: string, note: string | null, scale: readonly [number, number], zero: number, range: readonly [number, number] | undefined, value: string | null, mark?: number): RangeBar => ({
    label, ...(note ? { note } : {}), scale, zero, ...(mark !== undefined ? { mark } : {}), main,
    ...(range && !hard ? { range } : {}), value: !range ? NO_CHANGE : hard ? (main ? 'What it’s for' : 'It could change') : value!,
  });
  const own = x.read.range, { heat: alsoHeat, power: alsoPower, want: alsoWant } = x.also;
  const heat = o.reason === 'feud' ? own : alsoHeat, power = o.reason === 'star' ? own : alsoPower;
  const rows = [row(o.reason === 'audience', 'Audience', `${i.station} wants ${i.need.toFixed(1)}`, SCALE.audience, i.need, x.read.audience, rangeText('audience', x.read.audience, i.level))];

  const starNow = o.reason === 'star' ? i.now.power(x.names[0]!) : null;
  rows.push(row(o.reason === 'star', 'Star Power', starNow !== null ? `${i.nameOf(x.names[0]!)}, now ${starNow}` : power ? 'The winner' : null, SCALE.power, 0, power, power ? rangeText('power', power, i.level) : null));
  const heatNow = heat ? i.now.heat(x.names) : null;
  rows.push(row(o.reason === 'feud', 'Feud heat', heatNow ? `Now ${heatNow}` : null, SCALE.heat, 0, heat, heat ? rangeText('heat', heat, i.level) : null));

  if (o.reason === 'show' && o.show) {
    // People, against the seats: past the mark there's nowhere to put them.
    const { wanted, seats } = o.show, people = [Math.round(wanted * (1 + own[0])), Math.round(wanted * (1 + own[1]))] as const;
    rows.push(row(true, 'People who want in', `${wanted.toLocaleString('en-US')} now, ${seats.toLocaleString('en-US')} seats`, [0, 1.06 * Math.max(seats, people[1])], wanted, people, rangeText('want', [people[0] - wanted, people[1] - wanted], i.level), seats));
  } else {
    const pct = (v: number) => `${signed(v * 100)}%`;
    rows.push(row(false, 'Tickets', alsoWant ? 'To see them again this week' : null, SCALE.want, 0, alsoWant, alsoWant ? (pct(alsoWant[0]) === pct(alsoWant[1]) ? pct(alsoWant[0]) : `${pct(alsoWant[0])} to ${pct(alsoWant[1])}`) : null));
  }

  const t = o.reason === 'town' ? i.town : undefined, people = (by: number) => crowdFrom(t!, t!.usual, by, i.c);
  const crowd = t ? ([people(own[0]), people(own[1])] as const) : undefined;
  rows.push(row(o.reason === 'town', t ? t.name : 'Towns', t ? unitText('town') : null, t ? [people(AIR.SIZES.popularity.flop[0] * 1.4), people(AIR.SIZES.popularity.fire[1] * 1.15)] : [-1, 1], 0, crowd, crowd ? rangeText('popularity', crowd, i.level) : null));
  return rows;
}

// ---- the screen --------------------------------------------------------------------

export interface BroadcastDeskContext extends AirRowsInput {
  readonly offers: readonly AirOffer[];
  readonly proposal: AirChoice;
  readonly why: AirWhy;
  readonly draft: AirDraft;
  readonly week: number;
  /** "Channel 6 · Live Tuesday from Millbrook", and the station's count so far. */
  readonly head: Child;
  readonly status: Child;
  readonly townName: (id: string) => string;
  readonly tasteKnown: (townId: string) => boolean;
  /** The match's finish as it's booked. */
  readonly finishOf: (matchId: string | null) => FinishType | null;
  readonly bust: (id: string) => Node;
  /** The parlor's picture, as a style value. */
  readonly room: string;
  readonly booker: { readonly face: Child; readonly name: string };
  /** Said when the last pick can't go on with the cards as they are now. */
  readonly notice: string;
  readonly icon: Child;
  readonly set: (d: AirDraft) => void;
  readonly air: (choice: AirChoice) => void;
}

/** One letter to a reason: its colour on the card, the bar and the set. */
const TINT: Readonly<Record<AirReason, string>> = { audience: 'ad-a', feud: 'ad-b', star: 'ad-c', show: 'ad-d', town: 'ad-e' };

export function broadcastDesk(i: BroadcastDeskContext): HTMLElement {
  const { offer, option } = deskAir(i.offers, i.proposal, i.draft), hard = i.level === 'hard';
  const townOf = (o: AirOffer) => (o.townId !== undefined && i.tasteKnown(o.townId) ? i.townName(o.townId) : null);
  const winner = (x: AirOption) => { const f = i.finishOf(x.matchId); return x.form === 'match' && f !== 'dq' && f !== 'draw'; };

  /** What the open offer is for and why it stands where it does: beside the set on a wide screen, on its card on a phone. */
  const story = (o: AirOffer, x: AirOption, also: boolean) => [
    h('p', { class: 'ad-about' }, aboutText(o, x, { winner: winner(x), week: i.week, townName: i.townName, nameOf: i.nameOf })),
    ((lines) => (lines.length ? h('ul', { class: 'ad-moved' }, lines.map((t) => h('li', {}, t))) : null))([...movedText(x, i.nameOf, i.level, townOf(o)), hatesText(x, i.townName, i.tasteKnown)].filter((t): t is string => t !== null)),
    also ? ((t) => (t ? h('p', { class: 'ad-also' }, t) : null))(alsoText(o.reason, x, i.level)) : null];

  const faces = (ids: readonly string[]) => ids.map((id) => h('span', {}, i.bust(id)));
  const cue = offer.reason === 'show' ? `${offer.show!.day === 'Sat' ? 'Saturday' : 'This week'}, ${i.townName(offer.show!.townId)}` : offer.reason === 'town' ? `For ${i.townName(offer.townId!)}`
    : option.why.some((w) => w.fact === 'first') ? 'First time on television' : 'Tonight';
  const [a, b] = option.names.map(i.nameOf), billed = option.form === 'interview' ? a! : option.form === 'challenge' ? `${a} calls out ${b}` : option.form === 'brawl' ? `${a} and ${b}` : `${a} vs ${b}`;

  const card = (o: AirOffer) => {
    const x = optionOf(o, i.proposal, i.draft), on = o.reason === offer.reason, at = o.options.indexOf(x);
    const range = airRows(o, x, i).find((r) => r.main)!;
    return h('div', { class: `ad-offer ${TINT[o.reason]}${on ? ' on' : ''}`, id: `air-${o.reason}` },
      h('h4', {}, h('button', { type: 'button', id: `air-pick-${o.reason}`, 'aria-pressed': String(on), onclick: () => i.set({ ...i.draft, on: o.reason }) }, offerTitle(o, i.townName))),
      h('div', { class: `ad-faces${x.names.length > 1 ? ' two' : ''}`, 'aria-hidden': 'true' }, faces(x.names)),
      o.reason === i.proposal.reason && x.id === i.proposal.option ? h('p', { class: 'ad-his' }, h('span', { class: 'badge' }, 'Booker’s pick')) : null,
      h('p', { class: 'ad-who' }, doingText(x, i.finishOf(x.matchId), i.nameOf)),
      on && o.options.length > 1 ? h('button', { type: 'button', class: 'link ad-swap', id: `air-swap-${o.reason}`, onclick: () => i.set({ on: o.reason, names: { ...i.draft.names, [o.reason]: o.options[(at + 1) % o.options.length]!.id } }) },
        'Swap names', h('span', { class: 'visually-hidden' }, `, ${at + 1} of ${o.options.length}`)) : null,
      h('div', { class: 'ad-main' }, h('span', {}, hard ? 'What it’s for' : unitText(o.reason)), h('b', { class: 'num' }, hard ? unitText(o.reason) : range.value)),
      hard ? null : h('p', { class: 'ad-odds' }, oddsText(x.read.chances.flop, o.reason)),
      on ? h('div', { class: 'ad-story on-card' }, story(o, x, true)) : null);
  };

  return h('div', { class: `stack ad ${TINT[offer.reason]}`, id: 'broadcast' },
    h('p', { class: 'lead', id: 'broadcast-head' }, i.head), i.status,
    i.notice ? h('p', { class: 'note', id: 'broadcast-notice', role: 'status' }, i.notice) : null,
    h('blockquote', { class: 'advice', id: 'broadcast-advice' }, i.booker.face, h('p', {}, `“${adviceText(i.why, i.nameOf, i.townName, i.level)}”`), h('p', { class: 'note' }, `${i.booker.name}, your booker`)),
    h('div', { class: 'ad-top' },
      h('div', { class: 'ad-room', role: 'img', 'aria-label': `On the set at home: ${cue}, ${billed}`, id: 'broadcast-set' },
        h('div', { class: 'ad-picture', style: `background-image: ${i.room}` },
          h('div', { class: `ad-tube${option.names.length > 1 ? ' two' : ''}` }, faces(option.names), h('div', { class: 'ad-caption' }, h('small', {}, cue), billed)))),
      h('div', { class: 'ad-does', id: 'broadcast-does', 'aria-live': 'polite' },
        h('h4', {}, hard ? 'What it could change' : 'What it should do'),
        h('div', { class: 'ad-story' }, story(offer, option, false)),
        h('div', { class: 'ad-rows' }, airRows(offer, option, i).map(rangeBar)))),
    h('div', { class: 'ad-offers', style: `--n: ${i.offers.length}`, id: 'broadcast-offers', role: 'group', 'aria-label': 'What to put on the air' }, i.offers.map(card)),
    h('div', { class: 'ad-go' }, h('button', { type: 'button', class: 'primary', id: 'broadcast-air', onclick: () => i.air(chosenAir(i.offers, i.proposal, i.draft)) }, i.icon, 'Put it on the air')));
}


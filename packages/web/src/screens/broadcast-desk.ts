/**
 * The broadcast desk (I439): what to put on television this week, and what for. The set shows what would go out; under
 * it is one offer for each reason to be on, with its people and what the office expects; beside it are the five things a
 * broadcast can move. One button puts it on the air.
 */
import { AIR, type AirChoice, type AirForm, type AirOffer, type AirOption, type AirReason, type AirWhy, type EpisodeOffer, type FinishType, type Town } from '@payoff/engine';
import type { Constants } from '@payoff/constants';
import { aboutText, adviceText, alsoText, doingText, hatesText, movedText, oddsText, offerTitle, rangeText, signed, unitText, type MomentWords } from '../air-words';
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
  const own = x.read.range, { heat: alsoHeat, power: alsoPower, want: alsoWant, saturday } = x.also;
  const heat = o.reason === 'feud' ? own : alsoHeat, power = o.reason === 'star' ? own : alsoPower;
  const rows = [row(o.reason === 'audience', 'Audience', `${i.station} wants ${i.need.toFixed(1)}`, SCALE.audience, i.need, x.read.audience, rangeText('audience', x.read.audience, i.level))];

  const starNow = o.reason === 'star' ? i.now.power(x.names[0]!) : null;
  rows.push(row(o.reason === 'star', 'Star Power', starNow !== null ? `${i.nameOf(x.names[0]!)}, now ${starNow}` : power ? 'The winner' : null, SCALE.power, 0, power, power ? rangeText('power', power, i.level) : null));
  const heatNow = heat ? i.now.heat(x.names) : null;
  rows.push(row(o.reason === 'feud', 'Feud heat', heatNow ? `Now ${heatNow}` : null, SCALE.heat, 0, heat, heat ? rangeText('heat', heat, i.level) : null));

  if (o.reason === 'show' && o.show) {
    // People, against the seats: past the mark there's nowhere to put them.
    const { wanted, seats } = o.show, people = [Math.round(wanted * (1 + own[0])), Math.round(wanted * (1 + own[1]))] as const;
    rows.push(row(true, 'People who want in', `${wanted.toLocaleString('en-US')} now, ${seats.toLocaleString('en-US')} seats`, showScale(wanted, seats, people[1]), wanted, people, rangeText('want', [people[0] - wanted, people[1] - wanted], i.level), seats));
  } else {
    const pct = (v: number) => `${signed(v * 100)}%`;
    const moved = alsoWant ?? saturday, when = alsoWant ? (o.reason === 'feud' ? 'To see them on Saturday' : 'To see them again this week') : saturday ? 'To see them at the next big Saturday' : null;
    rows.push(row(false, 'Tickets', when, SCALE.want, 0, moved, moved ? (pct(moved[0]) === pct(moved[1]) ? pct(moved[0]) : `${pct(moved[0])} to ${pct(moved[1])}`) : null));
  }

  const t = o.reason === 'town' ? i.town : undefined, people = (by: number) => crowdFrom(t!, t!.usual, by, i.c);
  const crowd = t ? ([people(own[0]), people(own[1])] as const) : undefined;
  rows.push(row(o.reason === 'town', t ? t.name : 'Towns', t ? unitText('town') : null, t ? townScale(people) : [-1, 1], 0, crowd, crowd ? rangeText('popularity', crowd, i.level) : null));
  return rows;
}

/** The ends of a show's line: from a little under who'd come anyway to a little past the last seat. */
const showScale = (wanted: number, seats: number, most: number): readonly [number, number] => [0.8 * Math.min(wanted, seats), 1.04 * Math.max(seats, most)];
/** The ends of a town's line, in people a night. */
const townScale = (people: (by: number) => number): readonly [number, number] => [people(AIR.SIZES.popularity.flop[0] * 1.4), people(AIR.SIZES.popularity.fire[1] * 1.15)];

export interface GotRowsInput extends Pick<AirRowsInput, 'level' | 'station' | 'need' | 'town' | 'nameOf' | 'c'> {
  /** The station's figure for the night. */
  readonly audience: number;
}

/** What a broadcast did: the thing it was for, first and large, with what was hoped for; then whatever else moved. */
export function gotRows(o: EpisodeOffer, i: GotRowsInput): RangeBar[] {
  const hard = i.level === 'hard', { did } = o, own = o.reason;
  const row = (main: boolean, label: string, note: string | null, scale: readonly [number, number], zero: number, got: number, value: string, hoped?: readonly [number, number], mark?: number): RangeBar => ({
    label, ...(note ? { note } : {}), scale, zero, ...(mark !== undefined ? { mark } : {}), main, ...(hoped && !hard ? { range: hoped } : {}), got, value });
  /** The office's guess is Jobber's and Veteran's; so is the number behind a word. */
  const hoped = (text: string | null, name?: string) => [name, hard || text === null ? null : `${name ? 'hoped' : 'Hoped'} for ${text}`].filter(Boolean).join(' · ') || null;
  const word = (r: RangeBar, by: number, up: string, down: string): RangeBar => { if (!hard) return r; const { got: _g, ...rest } = r; return { ...rest, value: by > 0 ? up : by < 0 ? down : NO_CHANGE }; };
  const main: RangeBar[] = [], rest: RangeBar[] = [], put = (r: RangeBar) => { (r.main ? main : rest).push(r); };

  put(row(own === 'audience', 'Audience', own === 'audience' ? hoped(rangeText('audience', o.hoped, i.level)) : `${i.station} wants ${i.need.toFixed(1)}`, SCALE.audience, i.need, i.audience, i.audience.toFixed(1), own === 'audience' ? o.hoped : undefined));
  const power = did.power ?? 0;
  if (own === 'star') put(row(true, 'Star Power', hoped(rangeText('power', o.hoped, i.level), i.nameOf(o.names[0]!)), SCALE.power, 0, power, signed(power), o.hoped));
  else if (signed(power) !== '0') put(row(false, 'Star Power', o.form === 'match' ? 'The winner' : null, SCALE.power, 0, power, signed(power)));
  const heat = did.heat ?? 0;
  if (own === 'feud' || signed(heat, 2) !== '0') put(word(row(own === 'feud', 'Feud heat', own === 'feud' ? hoped(rangeText('heat', o.hoped, i.level)) : null, SCALE.heat, 0, heat, signed(heat, 2), own === 'feud' ? o.hoped : undefined), heat, 'Hotter', 'Cooler'));
  if (own === 'show' && o.show) {
    const { wanted, seats } = o.show, people = (by: number) => Math.round(wanted * (1 + by)), got = people(did.want ?? 0), ends = [people(o.hoped[0]), people(o.hoped[1])] as const;
    put(row(true, 'People who want in', hoped(rangeText('want', [ends[0] - wanted, ends[1] - wanted], i.level)), showScale(wanted, seats, Math.max(ends[1], got)), wanted, got, signed(got - wanted), ends, seats));
  } else if (o.tickets?.count) {
    const most = Math.max(100, Math.abs(o.tickets.count));
    put(row(false, 'Tickets', `${o.tickets.cents < 0 ? '−' : '+'}$${Math.round(Math.abs(o.tickets.cents) / 100).toLocaleString('en-US')} the rest of the week`, [-most, most], 0, o.tickets.count, signed(o.tickets.count)));
  }
  if (own === 'town' && i.town) {
    const t = i.town, people = (by: number) => crowdFrom(t, t.usual, by, i.c), by = did.popularity ?? 0;
    put(word(row(true, t.name, hoped(rangeText('popularity', [people(o.hoped[0]), people(o.hoped[1])], i.level), unitText('town')), townScale(people), 0, people(by), signed(people(by)), [people(o.hoped[0]), people(o.hoped[1])]), by, 'Warmer', 'Colder'));
  }
  return [...main, ...rest];
}

/** One letter to a reason: its colour on the card, the bar and the set. */
const TINT: Readonly<Record<AirReason, string>> = { audience: 'ad-a', feud: 'ad-b', star: 'ad-c', show: 'ad-d', town: 'ad-e' };

// ---- the set -----------------------------------------------------------------------

/** A faces' worth of the painted parlor: whoever is on, the caption under them and, afterwards, how it went. */
function tvSet(i: { id: string; names: readonly string[]; cue: string; billed: string; room: string; bust: (id: string) => Node; stamp?: { readonly text: string; readonly miss: boolean } }): HTMLElement {
  return h('div', { class: 'ad-room', role: 'img', 'aria-label': `On the set at home: ${i.cue}, ${i.billed}${i.stamp ? `. ${i.stamp.text}` : ''}`, id: i.id },
    h('div', { class: 'ad-picture', style: `background-image: ${i.room}` },
      h('div', { class: `ad-tube${i.names.length > 1 ? ' two' : ''}` }, i.names.map((id) => h('span', {}, i.bust(id))), h('div', { class: 'ad-caption' }, h('small', {}, i.cue), i.billed))),
    i.stamp ? h('b', { class: `ad-stamp${i.stamp.miss ? ' miss' : ''}`, 'aria-hidden': 'true' }, i.stamp.text) : null);
}
const cueOf = (o: { reason: AirReason; show?: { day: string; townId: string }; townId?: string }, first: boolean, townName: (id: string) => string): string =>
  o.reason === 'show' ? `${o.show!.day === 'Sat' ? 'Saturday' : 'This week'}, ${townName(o.show!.townId)}` : o.reason === 'town' ? `For ${townName(o.townId!)}` : first ? 'First time on television' : 'Tonight';
function billedAs(form: AirForm, names: readonly string[], nameOf: (id: string) => string): string {
  const [a, b] = names.map(nameOf);
  return form === 'interview' ? a! : form === 'challenge' ? `${a} calls out ${b}` : form === 'brawl' ? `${a} and ${b}` : `${a} vs ${b}`;
}

// ---- the live moment ---------------------------------------------------------------

/** The show has stopped, and somebody has to say something (I439): the set, what's happening on it, and two answers. */
export function broadcastMoment(i: {
  readonly offer: AirOffer; readonly option: AirOption; readonly words: MomentWords; readonly lean: string; readonly head: Child; readonly room: string;
  readonly nameOf: (id: string) => string; readonly townName: (id: string) => string; readonly bust: (id: string) => Node; readonly answer: (x: 'bold' | 'safe') => void;
}): HTMLElement {
  const { offer, option, words } = i, choice = (which: 'bold' | 'safe') => h('button', { type: 'button', class: 'ad-answer', id: `moment-${which}`, onclick: () => i.answer(which) }, h('b', {}, words[which][0]), ' ', h('span', {}, words[which][1]));
  return h('div', { class: `stack ad ${TINT[offer.reason]}`, id: 'broadcast' }, h('p', { class: 'lead', id: 'broadcast-head' }, i.head),
    h('div', { class: 'ad-top ad-asks' },
      tvSet({ id: 'broadcast-set', names: option.names, cue: cueOf(offer, false, i.townName), billed: billedAs(option.form, option.names, i.nameOf), room: i.room, bust: i.bust }),
      h('div', { class: 'ad-moment', id: 'moment' }, h('p', { class: 'ad-live' }, 'Live'), h('h4', { id: 'moment-head' }, words.head), h('p', {}, words.text), h('p', { class: 'note', id: 'moment-lean' }, i.lean), choice('bold'), choice('safe'))));
}

// ---- what it did -------------------------------------------------------------------

/** The week's broadcast, first in its results (I439): how it went, what it was for against what was hoped, the station's word, and the rest small. */
export function broadcastResult(i: GotRowsInput & {
  readonly offer: EpisodeOffer; readonly head: Child; readonly who: string; readonly stamp: string; readonly station: string; readonly said: string;
  /** Tickets, a town won over, or an earlier broadcast's Saturday: a line each. */
  readonly lines: readonly string[]; readonly townName: (id: string) => string; readonly room: string; readonly bust: (id: string) => Node;
}): HTMLElement {
  const { offer: o } = i;
  return h('section', { class: `panel stack ad ${TINT[o.reason]}`, id: 'air-result', 'aria-labelledby': 'air-result-title' }, h('p', { class: 'lead', id: 'air-result-head' }, i.head),
    h('div', { class: 'ad-top' },
      tvSet({ id: 'air-result-set', names: o.names, cue: cueOf(o, false, i.townName), billed: billedAs(o.form, o.names, i.nameOf), room: i.room, bust: i.bust, stamp: { text: i.stamp, miss: o.result === 'flop' } }),
      h('div', { class: 'ad-does ad-did' }, h('h3', { id: 'air-result-title' }, offerTitle(o, i.townName)), h('p', { class: 'ad-who', id: 'air-result-who' }, i.who),
        h('blockquote', { class: 'ad-said', id: 'air-result-said' }, h('p', {}, `“${i.said}”`), h('p', { class: 'note' }, i.station)),
        h('div', { class: 'ad-rows', id: 'air-result-rows' }, gotRows(o, i).map(rangeBar)),
        i.lines.map((t) => h('p', { class: 'note ad-line' }, t)))));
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
  readonly help: Child;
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
  const cue = cueOf(offer, option.why.some((w) => w.fact === 'first'), i.townName), billed = billedAs(option.form, option.names, i.nameOf);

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
    h('div', { class: 'screen-head' }, h('p', { class: 'lead', id: 'broadcast-head' }, i.head), i.help), i.status,
    i.notice ? h('p', { class: 'note', id: 'broadcast-notice', role: 'status' }, i.notice) : null,
    h('blockquote', { class: 'advice', id: 'broadcast-advice' }, i.booker.face, h('p', {}, `“${adviceText(i.why, i.nameOf, i.townName, i.level)}”`), h('p', { class: 'note' }, `${i.booker.name}, your booker`)),
    h('div', { class: 'ad-top' },
      tvSet({ id: 'broadcast-set', names: option.names, cue, billed, room: i.room, bust: i.bust }),
      h('div', { class: 'ad-does', id: 'broadcast-does', 'aria-live': 'polite' },
        h('h4', {}, hard ? 'What it could change' : 'What it should do'),
        h('div', { class: 'ad-story' }, story(offer, option, false)),
        h('div', { class: 'ad-rows' }, airRows(offer, option, i).map(rangeBar)))),
    h('div', { class: 'ad-offers', style: `--n: ${i.offers.length}`, id: 'broadcast-offers', role: 'group', 'aria-label': 'What to put on the air' }, i.offers.map(card)),
    h('div', { class: 'ad-go' }, h('button', { type: 'button', class: 'primary', id: 'broadcast-air', onclick: () => i.air(chosenAir(i.offers, i.proposal, i.draft)) }, i.icon, 'Put it on the air')));
}


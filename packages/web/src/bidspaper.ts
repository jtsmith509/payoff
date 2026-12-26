/**
 * The Television Bids on paper (D197, docs/TV-BIDS-PLAN.md step 4): the networks' letters as the office files them, the
 * Saturday listings clipping with the show among the evening's programmes, and the accountant's report on what the deal
 * paid. Pure, so it can be tested on its own; the page supplies names and dates.
 */
import { offerTerms, type BidsState, type NetworkOffer, type OfferId, type Television } from '@payoff/engine';
import { letterFrom, type LetterPaper } from '@payoff/media';

/** A letter in the Inbox, as the station letters are (I257): which week it came, its masthead, headline and body. */
export interface BidsLetter { readonly id: string; readonly week: number; readonly channel: 'tv_letter'; readonly masthead: string; readonly headline: string; readonly body: string; /** The letter as it came (Parking lot 73). */ readonly paper: LetterPaper }

/** What the letters need from the page: a Saturday's date in words, a town's name, a counter term's words, Channel 6. */
export interface LetterContext {
  /** "Saturday, October 11". */
  readonly saturday: (week: number) => string;
  readonly town: (id: string) => string;
  readonly term: (offer: OfferId, term: string) => string;
  /** The local station's name, "Channel 6". */
  readonly local: string;
  /** A week's Monday in words, the date a letter bears: "October 6, 1952". */
  readonly monday: (week: number) => string;
  /** The local station's call letters, for its letterhead and its manager's name. */
  readonly localCall: string;
  /** The promotion as a letter addresses it. */
  readonly to: { readonly name: string; readonly building: string; readonly town: string };
  /** Every name in the world, so a made-up signer never matches one. */
  readonly taken: ReadonlySet<string>;
}

/** A letter from a network (or, `local`, from Channel 6), on its letterhead, signed by its man. */
function letter(ctx: LetterContext, o: { id: string; week: number; from: string; local?: boolean; subject: string; paragraphs: string[] }): BidsLetter {
  const paper = letterFrom({
    seed: o.local ? `station:${ctx.localCall || ctx.local}` : `network:${o.from}`, org: o.from, sub: o.local ? (ctx.localCall ? `${ctx.localCall}-TV` : 'Television') : 'Program Department',
    town: o.local ? ctx.to.town : 'New York', signerTitle: o.local ? 'Station Manager' : 'Vice President, Programs', to: ctx.to,
    date: ctx.monday(o.week), subject: o.subject, paragraphs: o.paragraphs, taken: ctx.taken,
  });
  return { id: o.id, week: o.week, channel: 'tv_letter', masthead: o.from, headline: o.subject, body: o.paragraphs.join('\n\n'), paper };
}

const dollars = (cents: number) => `$${Math.round(Math.abs(cents) / 100).toLocaleString('en-US')}`;
const Cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);
const list = (xs: readonly string[]) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`);
const COUNT = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
const count = (n: number) => COUNT[n] ?? String(n);

/** An offer's stations as a letter names them: the towns they serve, or how many beyond them. */
function stationWords(o: Pick<NetworkOffer, 'stations'>): string {
  const served = o.stations.filter((s) => Object.keys(s.reach).length > 0).map((s) => `${s.callSign} ${s.name}`);
  const others = o.stations.length - served.length;
  return others > 0 ? `${served.join(', ')} and ${count(others)} more stations in cities where you have never run` : list(served);
}

/** The slot as a letter offers it: "an hour, Saturday 7:00–8:00 p.m., for two bouts and an interview". */
const slotWords = (o: Pick<NetworkOffer, 'slot'>) =>
  `${o.slot.minutes >= 60 ? 'a full hour' : 'a half-hour'}, ${o.slot.label}, for ${o.slot.bouts === 2 ? 'two bouts and an interview' : 'one bout and an interview'}`;

/** A network's offer letter (week of the letters), from its terms as written. */
export function offerLetter(bids: BidsState, id: OfferId, ctx: LetterContext): BidsLetter {
  const o = bids.offers.find((x) => x.id === id)!;
  const Name = Cap(o.name);
  const terms = o.counters.map((c) => c.label);
  return letter(ctx, { id: `bids-offer-${id}`, week: bids.letters, from: Name, subject: 'Your Saturday program', paragraphs: [
    `We have followed your wrestling on ${ctx.local} with interest, and we should like to carry it. We propose ${slotWords(o)}, on our ${count(o.stations.length)} stations: ${stationWords(o)}.`,
    `Our first broadcast would be the Saturday after you sign. We guarantee ${o.weeks} weeks at ${dollars(o.fee)} a week; the production stays with your office, at about ${dollars(o.production)} a week.`
      + (terms.length ? ` We are prepared to discuss one point (${terms.join(', or ')}) if your audience holds up while you consider.` : ''),
    `We must have your answer by ${ctx.saturday(bids.deadline)}.`,
  ] });
}

/** The network's answer to the office's counter (the week after it went out), once it has been answered. */
export function counterLetter(bids: BidsState, ctx: LetterContext): BidsLetter | null {
  const c = bids.counter;
  if (!c || c.agreed === undefined) return null;
  const o = bids.offers.find((x) => x.id === c.offer)!, Name = Cap(o.name), term = ctx.term(c.offer, c.term);
  const record = `${ctx.local}'s audience since our letter has averaged ${(c.score ?? 0).toFixed(2)}, against the ${c.bar.toFixed(2)} we looked for`;
  return letter(ctx, { id: 'bids-counter', week: c.week + 1, from: Name, subject: c.agreed ? 'Your request is agreed' : 'Your request', paragraphs: c.agreed
    ? [`Your audience has held: ${record}. We agree to ${term}; the rest of our letter stands as written.`, `We await your answer by ${ctx.saturday(bids.deadline)}.`]
    : [`We have considered your request for ${term}: ${record}, and we cannot agree to it.`, `Our offer stands as written until ${ctx.saturday(bids.deadline)}.`] });
}

/**
 * The letters that follow the office's answer (the week after it): the chosen network's welcome, the other's regrets,
 * and Channel 6's word, whether it keeps the show or loses it.
 */
export function choiceLetters(bids: BidsState, ctx: LetterContext): BidsLetter[] {
  const ch = bids.chosen;
  if (!ch) return [];
  const wk = ch.week + 1, out: BidsLetter[] = [];
  const taken = ch.offer !== 'local' ? offerTerms(bids, ch.offer) : null;
  // The welcome first, then the regrets.
  for (const o of [...bids.offers].sort((a, b) => Number(b.id === taken?.id) - Number(a.id === taken?.id))) {
    const Name = Cap(o.name);
    if (taken && o.id === taken.id) {
      out.push(letter(ctx, { id: `bids-welcome-${o.id}`, week: wk, from: Name, subject: 'Welcome to the network', paragraphs: [
        `We are delighted. Our first broadcast is ${ctx.saturday(wk)}, at ${taken.slot.label.replace(/^Saturday /, '')}, on ${stationWords(taken)}. Our ${taken.weeks} weeks are guaranteed through ${ctx.saturday(ch.week + taken.weeks)}, at ${dollars(taken.fee)} a week.`,
        `Our crew will be at the opening night of your week's card each week.`] }));
    } else {
      const went = taken ? taken.name : ctx.local;
      out.push(letter(ctx, { id: `bids-regret-${o.id}`, week: wk, from: Name, subject: 'With our regrets', paragraphs: [
        `${ch.answered ? 'Thank you for your answer.' : `We did not hear from you by ${ctx.saturday(bids.deadline)}, and our offer has lapsed.`} We are sorry not to be carrying your program, and we wish you well with ${went}.`,
        'Should circumstances change, our door is open.'] }));
    }
  }
  out.push(taken
    ? letter(ctx, { id: 'bids-local', week: wk, from: ctx.local, local: true, subject: 'Our thanks', paragraphs: [`We understand. Last week's broadcast was our last, and we are proud to have put your boys on the air first.`, `We wish you every success with ${taken.name}.`] })
    : letter(ctx, { id: 'bids-local', week: wk, from: ctx.local, local: true, subject: 'We are glad to keep you', paragraphs: [`We are glad you are staying with us. Your Saturday program carries on as renewed, and our crew will be at the opening night of your week's card as usual.`] }));
  return out;
}

/** Every bids letter the office has received by `week` (inclusive), newest first. */
export function bidsLetters(bids: BidsState, week: number, ctx: LetterContext): BidsLetter[] {
  const all = [...(bids.letters <= week ? bids.offers.map((o) => offerLetter(bids, o.id, ctx)) : []), ...[counterLetter(bids, ctx)].filter((x): x is BidsLetter => !!x), ...choiceLetters(bids, ctx)];
  return all.filter((l) => l.week <= week).sort((a, b) => b.week - a.week);
}

/** One row of a Saturday's listings: its time, the programme, and whether it's the office's show. */
export interface ListingRow { readonly start: number; readonly time: string; readonly title: string; readonly note?: string; readonly ours?: true }

/**
 * The evening's other programmes on a station's Saturday (fictional, after the period's patterns): minutes from midnight
 * and length. The office's show takes its slot and pushes out what it overlaps.
 */
const EVENING: ReadonlyArray<readonly [number, number, string]> = [
  [18 * 60, 15, 'News and Weather'], [18 * 60 + 15, 15, 'The Sports Desk'], [18 * 60 + 30, 30, 'Polka Party'],
  [19 * 60, 30, 'Hometown Quiz'], [19 * 60 + 30, 30, 'Saddle and Spur'], [20 * 60, 60, 'Saturday Night Revue'],
  [21 * 60, 30, 'Fireside Mystery'], [21 * 60 + 30, 30, 'Dance Band Remote'], [22 * 60, 60, 'Saturday Feature Film'],
  [23 * 60, 15, 'Late News'], [23 * 60 + 15, 15, 'Weather and Sports Final'], [23 * 60 + 30, 15, 'Sermonette and Sign-off'],
];
/** A local station's wrestling slot (Channel 6's telecast, D166): Saturday evening's half-hour at 6:30. */
export const LOCAL_SLOT = { start: 18 * 60 + 30, minutes: 30 } as const;

/** "Saturday 7:00–8:00 p.m." → its start in minutes from midnight, or null. */
export function slotStart(label: string): number | null {
  const m = /(\d{1,2}):(\d{2})/.exec(label);
  if (!m) return null;
  const hr = Number(m[1]) % 12 + (/p\.m\./.test(label) ? 12 : 0);
  return hr * 60 + Number(m[2]);
}
const clock = (min: number) => `${((Math.floor(min / 60) + 11) % 12) + 1}:${String(min % 60).padStart(2, '0')}`;

/** The evening's listings with the office's show in its slot. */
export function listings(slot: { start: number; minutes: number }, ours: { title: string; note: string }): ListingRow[] {
  const end = slot.start + slot.minutes;
  const rows: ListingRow[] = EVENING.filter(([s, len]) => s + len <= slot.start || s >= end).map(([s, , title]) => ({ start: s, time: clock(s), title }));
  rows.push({ start: slot.start, time: clock(slot.start), title: ours.title, note: ours.note, ours: true });
  return rows.sort((a, b) => a.start - b.start);
}

/** One line of the accountant's report: money in positive, out negative; `note` for the words beside it. */
export interface ReportRow { readonly key: string; readonly label: string; readonly cents: number }

/** A deal's broadcasts in the run (from the letters through the Classic) and what they paid and cost. */
function dealWeeks(tv: Television | undefined, from: number, to: number): { n: number; fees: number; production: number } {
  const eps = (tv?.episodes ?? []).filter((e) => e.week >= from && e.week <= to);
  const fee = tv ? (tv.network || tv.status === 'renewed' ? tv.fee : tv.pilotFee) : 0;
  return { n: eps.length, fees: eps.length * fee, production: eps.length * (tv?.production ?? 0) };
}

/**
 * The accountant's report on the deal (D197 paper): what television paid the office over the run, deal by deal (Channel 6
 * until the switch, then the network), the guaranteed weeks still owed after the Classic, and the total.
 */
export function accountantRows(x: { bids: BidsState; tv: Television | undefined; after: { weeks: number; net: number }; local: string; dealName?: string }): ReportRow[] {
  const { bids } = x, rows: ReportRow[] = [];
  const network = x.tv?.network ? x.tv : undefined;
  const local = network ? bids.left : x.tv;
  const c6 = dealWeeks(local, bids.letters, bids.endWeek);
  const broadcasts = (n: number) => `${n} broadcast${n === 1 ? '' : 's'}`;
  if (c6.n) rows.push({ key: 'local-fees', label: `${x.local}'s fees, ${broadcasts(c6.n)}`, cents: c6.fees }, { key: 'local-production', label: `Production for ${x.local}`, cents: -c6.production });
  if (network) {
    const nw = dealWeeks(network, bids.letters, bids.endWeek), Name = Cap(x.dealName ?? network.network!.name);
    rows.push({ key: 'network-fees', label: `${Name}'s fees, ${broadcasts(nw.n)}`, cents: nw.fees }, { key: 'network-production', label: `Production for ${Name.replace(/^The /, 'the ')}`, cents: -nw.production });
  }
  if (x.after.weeks) rows.push({ key: 'after', label: `Guaranteed after the Classic: ${x.after.weeks} week${x.after.weeks === 1 ? '' : 's'} still to come`, cents: x.after.net });
  rows.push({ key: 'net', label: 'What television brought the office', cents: rows.reduce((s, r) => s + r.cents, 0) });
  return rows;
}

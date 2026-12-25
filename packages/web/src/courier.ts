/** The paper uses only the facts a reader could have known that week. */
import { dayName, MONTH_NAMES, nightDate } from './civil';
import { type ReturnReason, isMaskedRingName, type EpisodeOffer, type Weekday } from '@payoff/engine';
import type { AirSay } from './air-words';
import { venueOf } from './bill';
import { STORIES, type RoadStory } from './road-stories';
import { pickIndex } from '@payoff/media';
import { lineWords } from './finish-words';
import type { Difficulty } from './save';
import type { BillChange } from './bill';
import type { MatchLine, NightLine, TitleChange, WeekReport } from './report';
import { titleBout } from './moment';

const count = (n: number) => n.toLocaleString('en-US');
const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
const DAY_WORDS: Record<string, string> = { Mon: 'Monday', Tue: 'Tuesday', Wed: 'Wednesday', Thu: 'Thursday', Fri: 'Friday' };
const words = ['no', 'one', 'two', 'three', 'four', 'five'];
const short = (name: string) => /^The /.test(name) ? name : name.split(' ').at(-1) || name;

export function business(nights: readonly NightLine[], net: number): string {
  const paid = nights.reduce((a, n) => a + n.attendance, 0);
  const gate = nights.reduce((a, n) => a + n.gate, 0);
  const dollars = (n: number) => Math.abs(n) < 100 && n !== 0 ? (Math.abs(n) / 100).toFixed(2) : count(Math.round(Math.abs(n) / 100));
  return `${count(paid)} paid · $${dollars(gate)} gate · ${net < 0 ? '−' : '+'}$${dollars(net)} net`;
}

/** The paper gets the public cause, never the booker's valuation or the booking plan. */
export function returnHeadline(week: number, pair: string, why: Exclude<ReturnReason, { kind: 'settled' }>, who: string): string {
  const issue = why.kind === 'turn' ? [`${who} changed sides`, `${who} switched sides`, `${who} crossed the aisle`]
    : why.kind === 'title' ? [`${who} came in with the belt`, `${who} arrived as champion`, `${who} brought the title along`]
    : why.finish === 'draw' ? ['The last one was a draw', 'Nobody won the last one', 'The last meeting ended even']
    : why.finish === 'dq' ? ['A disqualification decided the last one', 'The last one ended on a foul', 'A foul settled the last meeting']
    : why.finish === 'dirty' ? ['The last win came dirty', 'The last winner cheated', 'There was trickery last time']
    : ['The last one went without a decision', 'There was no decision last time', 'The last meeting settled nothing'];
  const again = [`${pair} meet again`, `${pair} are back`, `${pair} get another night`];
  return `${issue[week % 3]}. ${again[(week + Math.floor(week / 3)) % 3]}`;
}

/** A change of bill proves a substitution or a missing match, but never its cause. */
export function majorNews(r: Pick<WeekReport, 'champ' | 'title' | 'cancelled' | 'injured' | 'returnNews'>, change: BillChange | null): string | null {
  const first = otherNews(r, change);
  return first && r.returnNews ? `${first} · ${r.returnNews}` : first ?? r.returnNews ?? null;
}

function otherNews(r: Pick<WeekReport, 'champ' | 'title' | 'cancelled' | 'injured'>, change: BillChange | null): string | null {
  if (r.champ) return r.champ.kind === 'new' ? `${r.champ.name} is champion` : `${r.champ.title} vacant`;
  // Before 0.19.2 only the title lines were saved.
  const crowned = (r.title ?? []).map(t => /^(.+?) (?:won the vacant|beat .+ and won)/.exec(t)?.[1]).find(Boolean);
  if (crowned) return `${crowned} is champion`;
  const sat = r.cancelled.find(c => c.startsWith('Sat'));
  if (sat) return `Saturday show off in ${sat.replace(/^Sat · /, '')}`;
  if (r.injured) return injuryNews(r.injured);
  if (change) return `${change.was[0]}–${change.was[1]} off the bill`;
  return null;
}

const injuryNews = (name: string) => `${name} injured in the ring`;

/** The match a headline is about, when a new champion or an injury leads the paper (I490). */
export interface NewsBout { n: NightLine; m: MatchLine; change?: Pick<TitleChange, 'from' | 'title'> }
type NewsWeek = Pick<WeekReport, 'week' | 'nights' | 'champ' | 'title' | 'titleChanges' | 'cancelled' | 'injured'>;
export function newsBout(r: NewsWeek): NewsBout | null {
  if (r.champ?.kind === 'new') {
    for (const n of r.nights.toReversed()) {
      const hit = titleBout(r, n);
      if (hit && hit.bout.winner === r.champ.name) return { n, m: hit.bout, change: hit.change };
    }
    return null;
  }
  // Someone hurt badly enough to print was out for the rest of the week, so their last match is where it happened.
  if (!r.injured || otherNews(r, null) !== injuryNews(r.injured)) return null;
  const n = r.nights.findLast(x => x.matches.some(m => m.a === r.injured || m.b === r.injured));
  return n ? { n, m: n.matches.findLast(m => m.a === r.injured || m.b === r.injured)! } : null;
}
/** That match in a sentence, or null when the main event's own sentence already tells it. */
export function newsLine(r: NewsWeek, { n, m, change }: NewsBout): string | null {
  const day = dayName(nightDate(r.week, n.day as Weekday)), where = `in ${n.town} on ${day}`;
  if (!change) {
    const missed = r.nights.indexOf(n) < r.nights.length - 1;
    return `${r.injured} was hurt against ${m.a === r.injured ? m.b : m.a} ${where}${missed ? ' and missed the rest of the week' : ''}.`;
  }
  if (n.kind !== 'loop' && m === n.matches.at(-1)) return null;
  return `${m.winner} beat ${m.winner === m.a ? m.b : m.a} for the ${change.from === null ? 'vacant ' : ''}${change.title} ${n.kind === 'loop' ? where : `on ${day}’s undercard`}.`;
}

/** A town turning on the promotion (I418), as the paper has it. */
export const turnNews = (town: string, turn: 'hot' | 'cold', promotion: string): string => (turn === 'hot'
  ? `There's no hotter ticket in ${town} than ${promotion}.` : `${town} has lost its taste for ${promotion}.`);

/** A broadcast everybody's talking about (I439): who it was, and where they saw it. */
export function airNews(o: EpisodeOffer, station: string, i: AirSay): string | null {
  if (o.result !== 'fire') return null;
  const who = o.names.map(i.nameOf).join(' and '), star = o.names[0]!;
  switch (o.reason) {
    case 'audience': return `Nobody was answering the door. They were all watching ${who} on ${station}.`;
    case 'feud': return `Everybody has picked a side since ${who} were on ${station}.`;
    case 'star': return `Everybody’s talking about ${i.nameOf(star)}, and most of them only met ${i.pro(star).him} on ${station}.`;
    case 'show': return `There was a line at the box office the morning after ${who} were on ${station}.`;
    case 'town': return `${i.townName(o.townId!)} is still talking about ${who} on ${station}.`;
  }
}

/** A repeated match ID can stand for several different pairings after a substitution. */
export function samePair(a: MatchLine, b: MatchLine): boolean {
  const flip = a.a === b.b && a.b === b.a;
  if (!flip && (a.a !== b.a || a.b !== b.b)) return false;
  return !a.ids || !b.ids || (a.ids[0] === b.ids[flip ? 1 : 0] && a.ids[1] === b.ids[flip ? 0 : 1]);
}

export function sameResult(a: MatchLine, b: MatchLine): boolean {
  if (a.winner !== b.winner || a.finish !== b.finish || a.stip !== b.stip || a.falls !== b.falls || a.broken || b.broken) return false;
  if (a.winnerId && b.winnerId && a.winnerId !== b.winnerId) return false;
  return samePair(a, b);
}

export function seriesOf(loop: readonly NightLine[]): { main: MatchLine; critic: string | null } | null {
  const first = loop[0], main = first?.matches.at(-1);
  if (!first || !main || loop.length < 2 || main.slot !== 'main') return null;
  const start = days.indexOf(first.day);
  if (start < 0) return null;
  let stars = 0, rated = 0;
  for (const [i, night] of loop.entries()) {
    const m = night.matches.at(-1);
    if (night.kind !== 'loop' || night.day !== days[start + i] || !m || m.slot !== 'main' || !sameResult(main, m)) return null;
    if (m.critic !== null) { stars += m.critic; rated++; }
  }
  const avg = rated ? Math.round(stars / rated * 4) / 4 : null;
  return { main, critic: avg === null ? null : `Critic · ${avg} star${avg === 1 ? '' : 's'}${rated > 1 ? ' on average' : ''}` };
}

const bestHouse = (xs: readonly NightLine[]) => xs.reduce<NightLine | null>((b, n) => !b || n.attendance > b.attendance ? n : b, null);
const fullHouse = (n: NightLine) => n.capacity > 0 && n.attendance === n.capacity;
const criticOf = (n: NightLine) => n.matches.at(-1)!.critic;
function standout(loop: readonly NightLine[]): NightLine | null {
  const rated = loop.filter(n => criticOf(n) !== null);
  if (rated.length < 2) return null;
  const avg = rated.reduce((a, n) => a + criticOf(n)!, 0) / rated.length;
  const top = rated.reduce((b, n) => criticOf(n)! > criticOf(b)! ? n : b);
  return criticOf(top)! >= avg + 0.5 ? top : null;
}

/** Rest two towns if possible. A distinction still has to hold across the whole week. */
export function storyNight(loop: readonly NightLine[], recent: readonly string[] = []): NightLine | null {
  if (!seriesOf(loop)) return null;
  let pool = loop.filter(n => !recent.includes(n.town));
  if (!pool.length) pool = loop.filter(n => n.town !== recent.at(-1));
  if (!pool.length) pool = [...loop];
  const star = standout(loop);
  return bestHouse(pool.filter(fullHouse)) ?? (star && pool.includes(star) ? star : bestHouse(pool));
}

export interface RoadEdition { town: string; form: string; repeat: boolean }
export type Editions = Record<number, RoadEdition>;

/** A saved edition selects only an existing town and a line from the paper's own list. */
export function readEditions(raw: unknown): Editions {
  if (!raw || typeof raw !== 'object') return {};
  return Object.fromEntries(Object.entries(raw).filter(([week, x]) => /^\d+$/.test(week) && x &&
    typeof x.town === 'string' && typeof x.form === 'string' && typeof x.repeat === 'boolean'));
}

/** Compare the selected stop with all five results, including the towns resting this week. */
function trueFacts(night: NightLine, loop: readonly NightLine[], previous: readonly NightLine[]) {
  const m = night.matches.at(-1)!;
  const facts = new Set<RoadStory['fact']>();
  const rest = loop.filter(n => n !== night);
  if (fullHouse(night)) facts.add('sold');
  // The week's biggest crowd is no boast in a week the whole road drew less (I516).
  const before = previous.filter(n => n.kind === 'loop');
  if (night.attendance < night.capacity && rest.every(n => n.attendance < night.attendance) && !(before.length === loop.length && paidOn(loop) < paidOn(before))) facts.add('biggest');
  if (night.attendance * 2 < night.capacity) facts.add('thin');
  const rating = m.critic;
  if (rating !== null && rest.every(n => {
    const other = criticOf(n);
    return other !== null && other < rating;
  })) facts.add('best');
  if (!facts.size) facts.add('ordinary');
  // A name alone could be a different person. Require the same two IDs and an unambiguous record.
  const meetings = previous.flatMap(n => n.matches).filter(x => m.ids && x.ids && samePair(x, m));
  if (meetings.some(x => x.slot === 'main')) facts.add('main');
  if (meetings.length && m.winner && m.winnerId && meetings.every(x => !x.broken && x.winner && x.winnerId)) {
    if (meetings.every(x => x.winnerId === m.winnerId && x.winner === m.winner)) facts.add('repeat');
    if (meetings.every(x => x.winnerId !== m.winnerId && x.winner === (m.winner === m.a ? m.b : m.a))) facts.add('revenge');
  }
  return facts;
}

/** Share this reader across the parts of one item, in print order. Names are
 * literal copy, including quotation marks. A surname belongs to the whole bill. */
export function mentions(card: readonly string[]) {
  const names = [...new Set(card.filter(Boolean))].sort((a, b) => b.length - a.length);
  const seen = new Set<string>();
  const pattern = names.map(n => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
  const re = new RegExp('(?<![\\p{L}\\d])(?:' + pattern + ')(?![\\p{L}\\d])', 'gu');
  return (text: string) => !names.length ? text : text.replace(re, (name: string, pos: number) => {
    if (!seen.has(name)) { seen.add(name); return name; }
    const surname = (n: string) => n.split(' ').at(-1)!;
    const title = /^Professor /.test(name) ? 'Professor' : /^The .+ /.test(name) ? surname(name) : '';
    if (names.some(n => n !== name && (surname(n) === surname(name) ||
        (title === 'Professor' && /^Professor /.test(n))))) return name;
    if (title) return (!pos || /[.!?]\s+$/.test(text.slice(0, pos)) ? 'The ' : 'the ') + title;
    return short(name);
  });
}

export const onBill = (n: NightLine) => n.matches.flatMap(m => [m.a, m.b]);

export function printStory(story: RoadStory, night: NightLine, earlier = '', legacy = false) {
  const { a, b, winner, minutes } = night.matches.at(-1)!;
  const loser = winner === a ? b : a;
  const byline = (name: string) => isMaskedRingName(name) ? name : short(name);
  const words: Record<string, string> = {
    A: a, B: b, Winner: winner ?? '', Loser: loser, W: legacy ? byline(winner ?? '') : winner ?? '', L: legacy ? byline(loser) : loser,
    Town: night.town, Hall: venueOf(night.townId ?? '', night.town).name, Day: DAY_WORDS[night.day] ?? night.day,
    Crowd: count(night.attendance), Minutes: String(minutes),
  };
  const fill = (s: string) => s.replace(/\{(\w+)\}/g, (token, key: string) => words[key] ?? token);
  const read = legacy ? (s: string) => s : mentions(onBill(night));
  return { headline: read(fill(story.headline)), lead: read(earlier + fill(story.lead)) };
}

/** What the week itself says, ahead of any one stop's story (I516): a town's first full house, or a road that emptied in every town. */
export interface RoadNews { form: 'first-full' | 'down'; town: string }
const paidOn = (nights: readonly NightLine[]) => nights.reduce((a, n) => a + n.attendance, 0);
const DOWN = 0.8;
export function roadNews(loop: readonly NightLine[], week: number, reports: readonly BackIssue[]): RoadNews | null {
  const past = reports.filter(r => r.week < week);
  if (!past.length || !seriesOf(loop)) return null;
  const first = loop.filter(n => n.townId && fullHouse(n) && !past.some(r => r.nights.some(x => x.townId === n.townId && fullHouse(x)))
    && past.some(r => r.nights.some(x => x.townId === n.townId)));
  const hall = first.reduce<NightLine | null>((b, n) => !b || n.capacity > b.capacity ? n : b, null);
  if (hall) return { form: 'first-full', town: hall.town };
  const last = past.at(-1)!, before = last.nights.filter(n => n.kind === 'loop');
  const was = (n: NightLine) => before.find(x => !!n.townId && x.townId === n.townId);
  if (last.week !== week - 1 || loop.some(n => !((x) => x && x.attendance > n.attendance)(was(n))) || paidOn(loop) > DOWN * paidOn(before)) return null;
  const most = loop.reduce((b, n) => was(n)!.attendance - n.attendance > was(b)!.attendance - b.attendance ? n : b);
  return { form: 'down', town: most.town };
}

/** That story, from the results themselves: the counts are the news, and the result is told once. */
function newsStory(form: RoadNews['form'], night: NightLine, clause: string, week: number, reports: readonly BackIssue[]): { headline: string; lead: string } | null {
  const hall = venueOf(night.townId ?? '', night.town).name, day = DAY_WORDS[night.day] ?? night.day, n = count(night.attendance);
  const past = reports.filter(r => r.week < week).flatMap(r => r.nights.filter(x => x.kind === 'loop' && x.townId === night.townId).map(x => ({ week: r.week, night: x })));
  if (form === 'first-full') {
    const start = past[0];
    if (!start) return null;
    const when = `${start.week === 1 ? 'The first week' : `In ${MONTH_NAMES[nightDate(start.week, start.night.day as Parameters<typeof nightDate>[1]).getUTCMonth()]}`} there were ${count(start.night.attendance)}`;
    // The second town to fill, and the third, are told as that.
    const full = new Set(reports.filter(r => r.week < week).flatMap(r => r.nights.filter(x => x.townId !== night.townId && fullHouse(x)).map(x => x.town)));
    if (full.size > 1) return { headline: `${night.town} is the latest to sell out`, lead: `${hall} was full on ${day}, all ${n} seats. ${when}${start.night.attendance * 2 < start.night.capacity ? ', and you could pick your row' : ''}. They saw ${clause}.` };
    return { headline: full.size ? `Now ${night.town} sells out too` : `Not a seat left in ${night.town}`,
      lead: `Every seat in ${hall} was sold on ${day}, all ${n}${full.size ? `, which until now only ${[...full][0]} had managed` : ''}. ${when}. They saw ${clause}.` };
  }
  const last = past.at(-1);
  if (!last || last.week !== week - 1) return null;
  return { headline: `${night.town} stays home`, lead: `Last ${day} ${count(last.night.attendance)} people came to ${hall}. This ${day} there were ${n}, and every other town on the road was down too. The ones who came saw ${clause}.` };
}

/** Omit history only when reconstructing an older edition. Plain headlines stay true after the first stop too. */
export function chooseEdition(nights: readonly NightLine[], week: number, history?: readonly RoadEdition[], previous?: Pick<WeekReport, 'week' | 'nights'>, resting = history, seed?: number, reports: readonly BackIssue[] = []): RoadEdition | null {
  const night = storyNight(nights, history?.slice(-2).map(x => x.town));
  if (!night) return null;
  const news = history && roadNews(nights, week, reports);
  if (news && !(news.form === 'down' && history.at(-1)?.form === 'down')) return { ...news, repeat: false };
  const finish = night.matches.at(-1)!.finish, again = night !== nights[0];
  // The clean finish uses “too much for” both at the first stop and later. It is one wording.
  const forms = [0, 1, finish === 'clean' ? 0 : 2, 3].map(i => `${finish}/${i}`);
  const offset = pickIndex(`${week}/${night.day}`, 2);
  if (!history) return { town: night.town, form: forms[(again ? 2 : 0) + offset]!, repeat: true };
  const used = history.map(x => x.form);
  if (night.townId) {
    const recent = history.slice(-2).map(e => e.town);
    const printed = new Set(resting?.map(e => e.form));
    const prior = previous?.week === week - 1 ? previous.nights : [];
    // First choice stays the newsworthy stop. Before reusing a column, check the
    // other rested towns against their own results, including the week's superlatives.
    // The last two papers' claims rest too (I516): "the best main event in any town" three weeks running is a form. A full house is news every time.
    const claimed = new Set<string | undefined>(history.slice(-2).map(e => e.form.startsWith('story/') ? STORIES[Number(e.form.slice(6)) - 1]?.fact : undefined).filter(f => f !== 'sold'));
    const stops = [night, ...nights.filter(n => n !== night && n.townId && !recent.includes(n.town))];
    for (const [stop, rested] of [...stops.map(s => [s, true] as const), ...stops.map(s => [s, false] as const)]) {
      const facts = trueFacts(stop, nights, prior);
      const eligible = STORIES.flatMap((story, i) => !story.retired && story.finish === finish && facts.has(story.fact) && !(rested && claimed.has(story.fact)) ? [`story/${i + 1}`] : []);
      const fresh = eligible.filter(form => !printed.has(form));
      if (!fresh.length) continue;
      const form = seed !== undefined ? fresh[pickIndex(`${seed}/${week}/${stop.townId}`, fresh.length)]!
        : fresh.reduce((a, b) => used.lastIndexOf(b) < used.lastIndexOf(a) ? b : a);
      return { town: stop.town, form, repeat: false };
    }
    // All eligible openings are resting. File a plain account.
  }
  const options = [...new Set(forms.slice(0, again ? 4 : 2))];
  // Break ties with the same seeded choice as before. Never use "again" at the first stop.
  if (offset) options.reverse();
  const form = options.reduce((a, b) => used.lastIndexOf(b) < used.lastIndexOf(a) ? b : a);
  return { town: night.town, form, repeat: history.length % 3 === 2 && !history.slice(-2).some(x => x.repeat) };
}

type BackIssue = Pick<WeekReport, 'week' | 'nights'>;

/** The same wrestler took a shortcut or was thrown out in a previous road main event.
 * Use stable identities and the date of that appearance, never a later result. */
function earlierOffense(m: MatchLine, week: number, reports: readonly BackIssue[]): string {
  const culprit = (x: MatchLine) => {
    if (!x.ids || !x.winner || x.broken || x.finish !== m.finish) return;
    const first = x.winner === x.a;
    const index = first === (x.finish === 'dirty') ? 0 : 1;
    return { id: x.ids[index], name: index === 0 ? x.a : x.b };
  };
  const who = (m.finish === 'dirty' || m.finish === 'dq') && culprit(m);
  if (!who) return '';
  for (let k = reports.length - 1; k >= 0; k--) {
    const r = reports[k]!;
    if (r.week >= week) continue;
    const night = r.nights.find(n => n.kind === 'loop' && n.matches.length && culprit(n.matches.at(-1)!)?.id === who.id);
    if (!night) continue;
    const d = nightDate(r.week, night.day as Parameters<typeof nightDate>[1]);
    const when = MONTH_NAMES[d.getUTCMonth()] + ' ' + d.getUTCDate();
    return who.name + (m.finish === 'dirty' ? ' got away with it' : ' got thrown out') + ' again, as on ' + when + '. ';
  }
  return '';
}

/** Reprint a choice against that week's public facts, even when the report has been packed for the archive. */
export function loopLead(nights: readonly NightLine[], week: number, printed?: RoadEdition, reports: readonly BackIssue[] = [], legacy = !printed): { headline: string; lead: string } | null {
  const s = seriesOf(nights), edition = printed ?? chooseEdition(nights, week);
  if (!s || !edition) return null;
  const night = nights.find(n => n.town === edition.town) ?? storyNight(nights)!;
  const { a, b, winner, finish } = s.main;
  if (winner === null && finish !== 'draw') return null;
  if (winner !== null && winner !== a && winner !== b) return null;
  if (edition.form.startsWith('story/')) {
    const story = STORIES[Number(edition.form.slice(6)) - 1];
    if (story?.finish === finish && night.town === edition.town) {
      return printStory(story, night, earlierOffense(night.matches.at(-1)!, week, reports), legacy);
    }
  }
  const loser = winner === a ? b : a;
  if (edition.form === 'first-full' || edition.form === 'down') {
    const clause = finish === 'draw' ? `${a} and ${b} go to a draw` : finish === 'dq' ? `${winner} beat ${loser} by disqualification` : finish === 'dirty' ? `${winner} steal one from ${loser}` : `${winner} beat ${loser}`;
    const story = newsStory(edition.form, night, clause, week, reports);
    if (story) { const read = mentions(onBill(night)); return { headline: read(story.headline), lead: read(story.lead) }; }
  }
  const T = night.town;
  const bill = legacy ? short : (name: string) => name;
  const W = winner === null ? '' : bill(winner), L = bill(loser);
  const variants = finish === 'draw'
    ? [`No winner in ${T}`, `${bill(a)} and ${bill(b)} level in ${T}`, `No winner again in ${T}`, `${bill(a)} and ${bill(b)} still level in ${T}`]
    : finish === 'dq'
      ? [`${L} thrown out in ${T}`, `${T} sees ${L} disqualified`, `${L} thrown out again in ${T}`, `${T} sees ${L} disqualified again`]
      : finish === 'dirty'
        ? [`${W} steals one in ${T}`, `${W} gets away with it in ${T}`, `${W} steals another in ${T}`, `${W} gets away with it again in ${T}`]
        : [`${W} too much for ${L} in ${T}`, `${W} beats ${L} in ${T}`, `${W} too much for ${L} in ${T}`, `${W} still too much for ${L} in ${T}`];
  const index = Number(edition.form.split('/')[1]);
  const headline = variants[night === nights[0] ? index % 2 : index] ?? variants[0]!;
  const clause = finish === 'draw' ? `${a} and ${b} fight to a draw` : finish === 'dq' ? `${winner} win on a disqualification`
    : finish === 'dirty' ? `${winner} get away with one over ${loser}` : `${winner} beat ${loser}`;
  const n = count(night.attendance), day = DAY_WORDS[night.day] ?? night.day;
  const sold = fullHouse(night);
  const biggest = bestHouse(nights);
  // A small hall can sell out while a bigger one draws more: only the week's biggest crowd is its best house.
  const opener = sold ? `${n} filled the hall in ${T} on ${day}, ${night === biggest ? 'the best house of the week' : 'a full house'}, to see ${clause}.`
    : night !== biggest && standout(nights) === night
      ? `In ${T} on ${day}, the week's best main event: ${n} saw ${clause}.`
      : night === biggest ? `${n} came out in ${T} on ${day}, the biggest crowd of the week, to see ${clause}.`
        : `${n} came out in ${T} on ${day} to see ${clause}.`;
  const thin = nights.filter(x => x !== night && x.capacity > 0 && x.attendance * 3 < x.capacity && x.attendance < night.attendance)
    .reduce<NightLine | null>((m, x) => !m || x.attendance < m.attendance ? x : m, null);
  const contrast = thin ? ` Only ${count(thin.attendance)} turned up in ${thin.town}.` : '';
  const repeat = edition.repeat ? ` It ended the same way ${nights.length === 2 ? 'both nights' : 'at every stop on the loop'}.` : '';
  const read = legacy ? (s: string) => s : mentions(onBill(night));
  return { headline: read(headline), lead: read(opener + repeat + contrast) };
}

/** How a result repeated over the week reads (BACKLOG 127): '' for one night, else the week, both nights or each night it ran. */
export function repeatSpan(runs: number, loopNights: number): string {
  if (runs < 2) return '';
  if (runs !== loopNights) return 'each night it ran';
  return runs === 2 ? 'both nights' : 'all week';
}

type Run = { n: NightLine; m: MatchLine };

/** The result that stood, even when the finish broke or a substitute took the spot. */
function decision(m: MatchLine): string {
  let result: string;
  if (m.winner === null) {
    result = m.finish === 'draw' ? `Time-limit draw · ${m.minutes} min${!m.broken && m.falls === '1-1' ? ' · a fall apiece' : ''}` : 'No contest';
  } else {
    const method = m.finish === 'dq' ? 'by DQ' : m.finish;
    const falls = !m.broken && m.stip === 'falls' && m.falls && m.falls !== '1-1';
    result = falls ? `${m.winner} ${lineWords(m).short}${m.finish === 'clean' ? '' : ' · ' + method}` : `${m.winner} won ${method}`;
  }
  return m.broken ? result + ' · Broken finish' : result;
}

/** A road entry opens exactly these nights. Without a bill ID keep each result with its own date. */
export function boutGroups(nights: readonly NightLine[]) {
  const groups: Run[][] = [];
  for (const n of nights) for (const m of n.matches) {
    const group = n.kind === 'loop' && m.id ? groups.find(g => {
      const first = g[0]!;
      return first.n.kind === 'loop' && first.m.id === m.id && samePair(first.m, m);
    }) : undefined;
    if (group) group.push({ n, m });
    else groups.push([{ n, m }]);
  }
  // A replacement first seen later in the week still belongs beside the original bout.
  const order = ['opener', 'fifth', 'fourth', 'third', 'semi', 'main'];
  const position = (runs: Run[]) => runs[0]!.n.kind === 'loop' ? order.indexOf(runs[0]!.m.slot) : order.length;
  groups.sort((a, b) => position(a) - position(b));
  const loopNights = nights.filter(n => n.kind === 'loop').length;
  return groups.map(runs => {
    const counts = new Map<string, number>();
    const rated: Run[] = [];
    for (const run of runs) {
      const text = decision(run.m);
      counts.set(text, (counts.get(text) ?? 0) + 1);
      if (run.m.critic !== null) rated.push(run);
    }
    // One result every night is told as the week (BACKLOG 127), not counted; mixed results still name each.
    const span = repeatSpan(runs.length, runs[0]!.n.kind === 'loop' ? loopNights : 0);
    const outcomes = [...counts].map(([text, count]) => {
      if (counts.size === 1 && span) return text.includes(' · ') ? `${span[0]!.toUpperCase()}${span.slice(1)} · ${text}` : `${text} ${span}`;
      if (count === 1) return text;
      const times = words[count] ?? String(count);
      if (text.includes(' · ')) return `${times[0]!.toUpperCase()}${times.slice(1)} nights · ${text}`;
      return text + (count === 2 ? ' twice' : ` ${times} times`);
    });
    const stars = rated.map(x => x.m.critic!);
    const avg = rated.length ? Math.round(stars.reduce((a, x) => a + x, 0) * 4 / rated.length) / 4 : null;
    const top = rated.reduce<Run | null>((b, x) => !b || x.m.critic! > b.m.critic! ? x : b, null);
    const partial = rated.length && rated.length < runs.length ? ` (${rated.length} of ${runs.length} rated)` : '';
    const grade = !top ? 'unrated' : rated.length === 1 ? `${stars[0]}★`
      : stars.every(x => x === stars[0]) ? (partial ? `${stars[0]}★ average` : `${stars[0]}★ ${!span || span === 'all week' ? 'every night' : span}`)
        : `${avg}★ average${top.m.critic! > avg! ? `, best ${top.m.critic}★ in ${top.n.town}` : ''}`;
    return { runs, decision: outcomes.join(' · '), critic: `Critic · ${grade}${partial}` };
  });
}

/** Never use a later week's estimates. Hard hears the call in words, as in the lead. */
export function weeklyLine(week: MatchLine['weekly'], level: Difficulty, reached: string | null = null): string | null {
  if (!week) return null;
  let trend = week.ended ? 'Feud settled.' : '';
  if (!week.ended && week.heat) {
    const [from, to] = week.heat;
    const delta = to - from;
    trend = level === 'hard' ? `Heat ${delta > 0.05 ? 'rose' : delta < -0.05 ? 'fell' : 'held steady'} this week.`
      : `Heat this week ${from.toFixed(2)} → ${to.toFixed(2)}${reached ? `, ${reached}` : ''}`;
  }
  return [trend, week.note, week.rematch].filter(Boolean).join(trend.endsWith('.') ? ' ' : ' · ') || null;
}

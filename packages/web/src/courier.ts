/** The paper uses only the facts a reader could have known that week. */
import { dayName, nightDate } from './civil';
import type { ReturnReason, EpisodeOffer, Weekday } from '@payoff/engine';
import type { AirSay } from './air-words';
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

/** Share this reader across the parts of one item, in print order. Names are
 * literal copy, including quotation marks. A surname belongs to the whole bill. */
export function mentions(card: readonly string[], inSentence = false) {
  const names = [...new Set(card.filter(Boolean))].sort((a, b) => b.length - a.length);
  const seen = new Set<string>();
  const pattern = names.map(n => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
  const re = new RegExp('(?<![\\p{L}\\d])(?:' + pattern + ')(?![\\p{L}\\d])', 'gu');
  return (text: string) => !names.length ? text : text.replace(re, (name: string, pos: number) => {
    const starts = !pos || /[.!?]\s+$/.test(text.slice(0, pos));
    // "Dolan beat the Falcon", and "The Falcon beat Dolan".
    const placed = (n: string) => inSentence && !starts ? n.replace(/^The /, 'the ') : n;
    if (!seen.has(name)) { seen.add(name); return placed(name); }
    const surname = (n: string) => n.split(' ').at(-1)!;
    const title = /^Professor /.test(name) ? 'Professor' : /^The .+ /.test(name) ? surname(name) : '';
    if (names.some(n => n !== name && (surname(n) === surname(name) ||
        (title === 'Professor' && /^Professor /.test(n))))) return placed(name);
    if (title) return (starts ? 'The ' : 'the ') + title;
    return placed(short(name));
  });
}

export const onBill = (n: NightLine) => n.matches.flatMap(m => [m.a, m.b]);

/** A week without a story of its own (I522) gets a plain account of one town's night. */
export interface RoadEdition { town: string; form: string; repeat: boolean }
/** The town and the wording for that account. Omit history only when reconstructing an older edition. Plain headlines stay true after the first stop too. */
export function chooseEdition(nights: readonly NightLine[], week: number, history?: readonly RoadEdition[]): RoadEdition | null {
  const night = storyNight(nights, history?.slice(-2).map(x => x.town));
  if (!night) return null;
  const finish = night.matches.at(-1)!.finish, again = night !== nights[0];
  // The clean finish uses “too much for” both at the first stop and later. It is one wording.
  const forms = [0, 1, finish === 'clean' ? 0 : 2, 3].map(i => `${finish}/${i}`);
  const offset = pickIndex(`${week}/${night.day}`, 2);
  if (!history) return { town: night.town, form: forms[(again ? 2 : 0) + offset]!, repeat: true };
  const used = history.map(x => x.form), options = [...new Set(forms.slice(0, again ? 4 : 2))];
  // Break ties with the same seeded choice as before. Never use "again" at the first stop.
  if (offset) options.reverse();
  const form = options.reduce((a, b) => used.lastIndexOf(b) < used.lastIndexOf(a) ? b : a);
  return { town: night.town, form, repeat: history.length % 3 === 2 && !history.slice(-2).some(x => x.repeat) };
}

/** Reprint that account against the week's public facts, even when the report has been packed for the archive. A wording the paper no longer has prints as the first one it does. */
export function loopLead(nights: readonly NightLine[], week: number, printed?: RoadEdition, legacy = !printed): { headline: string; lead: string } | null {
  const s = seriesOf(nights), edition = printed ?? chooseEdition(nights, week);
  if (!s || !edition) return null;
  const night = nights.find(n => n.town === edition.town) ?? storyNight(nights)!;
  const { a, b, winner, finish } = s.main;
  if (winner === null && finish !== 'draw') return null;
  if (winner !== null && winner !== a && winner !== b) return null;
  const loser = winner === a ? b : a;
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
  const read = legacy ? (s: string) => s : mentions(onBill(night), true);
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

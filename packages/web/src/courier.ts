/** The paper uses only the facts a reader could have known that week. */
import { pickIndex } from '@payoff/media';
import { lineWords } from './finish-words';
import type { Difficulty } from './save';
import type { BillChange } from './bill';
import type { MatchLine, NightLine, WeekReport } from './report';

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

/** A change of bill proves a substitution or a missing match, but never its cause. */
export function majorNews(r: Pick<WeekReport, 'champ' | 'title' | 'cancelled' | 'injured'>, change: BillChange | null): string | null {
  if (r.champ) return r.champ.kind === 'new' ? `${r.champ.name} is champion` : `${r.champ.title} vacant`;
  // Before 0.19.2 only the title lines were saved.
  const crowned = (r.title ?? []).map(t => /^(.+?) (?:won the vacant|beat .+ and won)/.exec(t)?.[1]).find(Boolean);
  if (crowned) return `${crowned} is champion`;
  const sat = r.cancelled.find(c => c.startsWith('Sat'));
  if (sat) return `Saturday show off in ${sat.replace(/^Sat · /, '')}`;
  if (r.injured) return `${r.injured} injured in the ring`;
  if (change) return `${change.was[0]}–${change.was[1]} off the bill`;
  return null;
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

/**
 * The night the paper tells (BACKLOG 127): the biggest sold-out house, else a main event at least half a star above the
 * week's average, else the biggest crowd; the earlier night on a tie. Only a series of one booked result has one.
 */
export function storyNight(loop: readonly NightLine[]): NightLine | null {
  if (!seriesOf(loop)) return null;
  const best = (xs: readonly NightLine[]) => xs.reduce<NightLine | null>((b, n) => !b || n.attendance > b.attendance ? n : b, null);
  const sold = best(loop.filter(n => n.capacity > 0 && n.attendance === n.capacity));
  if (sold) return sold;
  const critic = (n: NightLine) => n.matches.at(-1)!.critic;
  const rated = loop.filter(n => critic(n) !== null);
  if (rated.length > 1) {
    const avg = rated.reduce((a, n) => a + critic(n)!, 0) / rated.length;
    const top = rated.reduce((b, n) => critic(n)! > critic(b)! ? n : b);
    if (critic(top)! >= avg + 0.5) return top;
  }
  return best(loop);
}

/**
 * The loop's headline and lead, told as one town's night with the rest of the week in a clause (BACKLOG 127). The
 * wording is chosen by the week and the night's day, so the same save always reads the same.
 */
export function loopLead(nights: readonly NightLine[], week: number): { headline: string; lead: string } | null {
  const s = seriesOf(nights), night = storyNight(nights);
  if (!s || !night) return null;
  const { a, b, winner, finish } = s.main;
  if (winner === null && finish !== 'draw') return null;
  if (winner !== null && winner !== a && winner !== b) return null;
  const loser = winner === a ? b : a;
  const T = night.town, again = night !== nights[0];
  const pick = (xs: readonly string[]) => xs[pickIndex(`${week}/${night.day}`, xs.length)]!;
  const W = winner === null ? '' : short(winner), L = short(loser);
  const headline = finish === 'draw'
    ? pick(again ? [`No winner again in ${T}`, `${short(a)} and ${short(b)} still level in ${T}`] : [`No winner in ${T}`, `${short(a)} and ${short(b)} level in ${T}`])
    : finish === 'dq'
      ? pick(again ? [`${L} thrown out again in ${T}`, `${T} sees ${L} disqualified again`] : [`${L} thrown out in ${T}`, `${T} sees ${L} disqualified`])
      : finish === 'dirty'
        ? pick(again ? [`${W} steals another in ${T}`, `${W} gets away with it again in ${T}`] : [`${W} steals one in ${T}`, `${W} gets away with it in ${T}`])
        : pick(again ? [`${W} too much for ${L} in ${T}`, `${W} still too much for ${L} in ${T}`] : [`${W} too much for ${L} in ${T}`, `${W} beats ${L} in ${T}`]);
  const clause = finish === 'draw' ? `${a} and ${b} fight to a draw` : finish === 'dq' ? `${winner} win on a disqualification`
    : finish === 'dirty' ? `${winner} get away with one over ${loser}` : `${winner} beat ${loser}`;
  const n = count(night.attendance), day = DAY_WORDS[night.day] ?? night.day;
  const critic = night.matches.at(-1)!.critic;
  const sold = night.capacity > 0 && night.attendance === night.capacity;
  const biggest = nights.reduce((x, y) => y.attendance > x.attendance ? y : x);
  // A small hall can sell out while a bigger one draws more: only the week's biggest crowd is its best house.
  const opener = sold ? `${n} filled the hall in ${T} on ${day}, ${night === biggest ? 'the best house of the week' : 'a full house'}, to see ${clause}.`
    : night !== biggest && critic !== null
      ? `In ${T} on ${day}, the week's best main event: ${n} saw ${clause}.`
      : `${n} came out in ${T} on ${day}, the biggest crowd of the week, to see ${clause}.`;
  const thin = nights.filter(x => x !== night && x.capacity > 0 && x.attendance * 3 < x.capacity && x.attendance < night.attendance)
    .reduce<NightLine | null>((m, x) => !m || x.attendance < m.attendance ? x : m, null);
  const contrast = thin ? ` Only ${count(thin.attendance)} turned up in ${thin.town}.` : '';
  return { headline, lead: `${opener} It ended the same way ${nights.length === 2 ? 'both nights' : 'at every stop on the loop'}.${contrast}` };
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
        : `${avg}★ average, best ${top.m.critic}★ in ${top.n.town}`;
    return { runs, decision: outcomes.join(' · '), critic: `Critic · ${grade}${partial}` };
  });
}

/** Never use a later week's estimates. Hard hears the call in words, as in the lead. */
export function weeklyLine(week: MatchLine['weekly'], level: Difficulty): string | null {
  if (!week) return null;
  let trend = week.ended ? 'Feud settled.' : '';
  if (!week.ended && week.heat) {
    const [from, to] = week.heat;
    const delta = to - from;
    trend = level === 'hard' ? `Heat ${delta > 0.05 ? 'rose' : delta < -0.05 ? 'fell' : 'held steady'} this week.`
      : `Heat this week ${from.toFixed(2)} → ${to.toFixed(2)}`;
  }
  return [trend, week.note].filter(Boolean).join(trend.endsWith('.') ? ' ' : ' · ') || null;
}

/** The paper uses only the facts a reader could have known that week. */
import { lineWords } from './finish-words';
import type { Difficulty } from './save';
import type { BillChange } from './bill';
import type { MatchLine, NightLine, WeekReport } from './report';

const count = (n: number) => n.toLocaleString('en-US');
const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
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

export function loopLead(nights: readonly NightLine[]): { headline: string; lead: string } | null {
  const s = seriesOf(nights);
  if (!s) return null;
  const { a, b, winner, finish } = s.main;
  const span = `${words[nights.length]} nights running`;
  if (winner === null) return finish === 'draw' ? { headline: `${short(a)} and ${short(b)} draw ${span}`, lead: `Neither ${a} nor ${b} could settle it.` } : null;
  if (winner !== a && winner !== b) return null;
  const loser = winner === a ? b : a;
  const headline = finish === 'dq' ? `${short(loser)} disqualified ${span}` : `${short(winner)} sweeps the loop`;
  const sold = nights.find(n => n.capacity > 0 && n.capacity === n.attendance);
  const light = nights.filter(n => n.capacity > 0 && n.attendance * 3 < n.capacity).sort((x, y) => x.attendance - y.attendance)[0];
  const contrast = sold && light && sold.town !== light.town && sold.attendance > light.attendance
    ? ` All ${count(sold.capacity)} seats were full in ${sold.town}, but only ${count(light.attendance)} ${light.attendance === 1 ? 'fan' : 'fans'} came out in ${light.town}.` : '';
  const lead = finish === 'dq' ? `${winner} took the whole series.` : `${loser} went home without a win in ${words[nights.length]} tries.`;
  return { headline, lead: lead + contrast };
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
  return groups.map(runs => {
    const counts = new Map<string, number>();
    let rated = 0, stars = 0;
    for (const { m } of runs) {
      const text = decision(m);
      counts.set(text, (counts.get(text) ?? 0) + 1);
      if (m.critic !== null) { rated++; stars += m.critic; }
    }
    const outcomes = [...counts].map(([text, count]) => {
      if (count === 1) return text;
      const times = words[count] ?? String(count);
      if (text.includes(' · ')) return `${times[0]!.toUpperCase()}${times.slice(1)} nights · ${text}`;
      return text + (count === 2 ? ' twice' : ` ${times} times`);
    });
    const avg = rated ? Math.round(stars * 4 / rated) / 4 : null;
    const grade = !rated ? 'unrated' : rated === 1 ? `${stars}★` : `${avg} star${avg === 1 ? '' : 's'} on average`;
    const partial = rated && rated < runs.length ? ` (${rated} of ${runs.length} rated)` : '';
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

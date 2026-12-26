/**
 * What the last paper, the wall and the company's cards say about one career (I470). Every line here is a true fact of
 * that career with a mark for how odd it is. The oddest go in, and no kind of line is used twice on a page.
 */
import { pronounsOf, type Pronouns, type World } from '@payoff/engine';
import { mentions } from './courier';
import { dateFull, dayName, MONTH_NAMES } from './civil';
import type { Bout, Player, Show } from './farewell';
import { numberWords, ordinal, timesWords } from './paper-tell';
import type { RingShot } from './ring-still';

const count = (n: number) => n.toLocaleString('en-US');
const cash = (cents: number) => '$' + count(Math.round(Math.abs(cents) / 100));
const Cap = (s: string) => s.replace(/^./, c => c.toUpperCase());
const month = (d: Date) => MONTH_NAMES[d.getUTCMonth()]!;
const when = (d: Date) => month(d) + ' ' + d.getUTCFullYear();
const list = (a: readonly (string | number)[]) => a.length < 2 ? String(a[0] ?? '') : a.slice(0, -1).join(', ') + ' and ' + a.at(-1);
const stars = (n: number) => { const w = Math.floor(n), q = ['', '¼', '½', '¾'][Math.round((n - w) * 4)]!; return (w || '') + q + '★'; };
const other = (b: Bout, id: string) => b.m.ids![0] === id ? b.m.ids![1] : b.m.ids![0];

/** A run of the same result, and the match that ended it. */
interface Run { n: number; from: Bout; to: Bout; over?: Bout }
/** One wrestler's whole time here. */
export interface Life extends Player { losses: number; draws: number; run?: Run; slide?: Run; bouts: number[] }
interface Pair { ids: [string, string]; bouts: number[]; won: Record<string, number> }
interface Reign { holder: string; from: number; to: number | null; first: boolean; bout?: Bout }

export interface Career {
  bouts: Bout[]; shows: Show[]; lives: Map<string, Life>; pairs: Map<string, Pair>; reigns: Reign[]; at: Map<Bout, number>;
  /** Runs either side of each match, going into it: how many each had won or lost in a row. */
  form: Map<Bout, Record<string, number>>; classics: Bout[]; lastWeek: number; years: number; folded: boolean;
  champion: string | null; name(id: string): string; he(id: string): Pronouns; classic: string;
}
export interface CareerFacts { world: World; folded: boolean; classic: string; nameOf(id: string): string }

const pairKey = (a: string, b: string) => a < b ? a + '|' + b : b + '|' + a;

/** Reads every surviving bill once. A match without IDs (a very old save) is on the bills but can't be followed. */
export function studyCareer(shows: Show[], all: Bout[], people: Player[], { world, folded, classic, nameOf }: CareerFacts): Career {
  const bouts = all.filter(b => b.m.ids), lives = new Map<string, Life>(), pairs = new Map<string, Pair>(), at = new Map<Bout, number>();
  for (const p of people) lives.set(p.id, { ...p, losses: 0, draws: 0, bouts: [] });
  const live = new Map<string, { won: boolean; run: Run }>(), form = new Map<Bout, Record<string, number>>();
  const keep = (p: Life, won: boolean, run: Run) => { const k = won ? 'run' : 'slide'; if (run.n > (p[k]?.n ?? 0)) p[k] = run; };
  bouts.forEach((b, i) => {
    at.set(b, i);
    const [x, y] = b.m.ids!, k = pairKey(x, y), w = b.m.winnerId ?? (b.m.winner ? b.m.winner === b.m.b ? y : x : null);
    const pair = pairs.get(k) ?? { ids: [x, y], bouts: [], won: {} };
    pair.bouts.push(i);
    if (w) pair.won[w] = (pair.won[w] ?? 0) + 1;
    pairs.set(k, pair);
    const going: Record<string, number> = {};
    for (const id of [x, y]) {
      const p = lives.get(id)!, was = live.get(id);
      p.bouts.push(i);
      going[id] = was ? was.won ? was.run.n : -was.run.n : 0;
      if (!w) p.draws++; else if (w !== id) p.losses++;
      const won = w === id;
      if (was && w && was.won === won) { was.run.n++; was.run.to = b; keep(p, won, was.run); continue; }
      if (was) was.run.over = b;
      if (!w) { live.delete(id); continue; }
      const run: Run = { n: 1, from: b, to: b };
      live.set(id, { won, run });
      keep(p, won, run);
    }
    form.set(b, going);
  });
  const lineage = world.promotion?.title?.lineage ?? [];
  const reigns = lineage.map((t, i): Reign => {
    const bout = bouts.find(b => b.belt && b.week === t.won && (b.m.winnerId ?? '') === t.holder);
    return { holder: t.holder, from: t.won, to: t.ended ?? null, first: lineage.findIndex(o => o.holder === t.holder) === i, ...(bout ? { bout } : {}) };
  });
  return { bouts, shows, lives, pairs, reigns, at, form, folded, classic, lastWeek: shows.at(-1)?.week ?? 0,
    years: new Set(shows.map(s => s.date.getUTCFullYear())).size, classics: bouts.filter(b => b.night.kind === 'tentpole' && b.m.slot === 'main'),
    champion: world.promotion?.title?.holder ?? null, name: nameOf, he: id => pronounsOf(world.characters[id]) };
}

const winnerOf = (b: Bout): string | null => b.m.winnerId ?? (b.m.winner && b.m.ids ? b.m.winner === b.m.b ? b.m.ids[1] : b.m.ids[0] : null);

// ---- the wall ------------------------------------------------------------------------------------------------------

export interface Picture { kind: string; text: string; sub: string; bout: Bout; shot: RingShot }
interface Line { kind: string; odd: number; text: string }
/** What has already been used on this wall. */
export interface Used { last?: string; titles: Map<string, number>; subs: Map<string, number>; people: Map<string, number>; shots: Map<RingShot, number> }
export const freshWall = (): Used => ({ titles: new Map(), subs: new Map(), people: new Map(), shots: new Map() });
const bump = <K>(m: Map<K, number>, k: K) => m.set(k, (m.get(k) ?? 0) + 1);

/** The line under the glass: who it's about, and whether the next line still has to say who was in the match. */
interface Title extends Line { named: boolean; about: string | null }
function titles(c: Career, b: Bout, top: boolean): Title[] {
  const { m, night: n } = b, w = winnerOf(b), [x, y] = m.ids!, W = m.winner, L = w ? c.name(other(b, w)) : null;
  const out: Title[] = [], say = (kind: string, odd: number, text: string, { named = true, about = w }: { named?: boolean; about?: string | null } = {}) => out.push({ kind, odd, text, named, about });
  const classic = n.kind === 'tentpole' && m.slot === 'main', year = c.classics.indexOf(b), where = classic ? 'at the Classic' : 'in ' + n.town;
  if (b.belt && w) {
    const r = c.reigns.findIndex(t => t.bout === b), reign = c.reigns[r];
    if (r === 0) say('first belt', 1.5, W + ' is the first champion.');
    else if (reign && r === c.reigns.length - 1 && c.champion === w) say('last belt', 1.4, W + ' wins the last belt there is.');
    else if (reign && !reign.first) say('belt back', 1.35, W + ' takes the belt back ' + where + '.');
    else if (m.belt?.from) say('belt', 1.05, W + ' takes the belt off ' + c.name(m.belt.from) + '.');
    else say('belt', 1, W + ' takes the belt ' + where + '.');
  }
  if (classic && w && L) {
    const before = c.classics[year - 1], was = before && winnerOf(before), lost = before && was && other(before, was);
    if (was === w) say('Classic again', 1.45, W + ' wins the Classic again.');
    if (lost && lost === other(b, w)) say('Classic lost again', 1.45, L + ' loses the Classic again.', { about: other(b, w) });
    if (c.lives.get(w)!.first.date.getUTCFullYear() === b.date.getUTCFullYear() && year > 0) say('newcomer', 1.45, W + ' wins the Classic in ' + c.he(w).his + ' first year.');
    if (!year) say('first Classic', 1.35, W + ' beats ' + L + ' at the first ' + c.classic + '.');
    else if (!c.folded && year === c.classics.length - 1 && c.years > 2) say('last Classic', 1.35, W + ' beats ' + L + ' at the last ' + c.classic + '.');
    else say('Classic', 1, W + ' beats ' + L + ' at the Classic.');
  }
  if (m.stip === 'cage' && w) say('cage', .85, 'They put ' + m.a + ' and ' + m.b + ' in a cage.', { about: null });
  if (!w) say('draw', 1.25, m.a + ' and ' + m.b + '. Nobody wins.');
  const pair = c.pairs.get(pairKey(x, y))!;
  if (m.blowoff && w && pair.bouts.length >= 12 && pair.bouts.at(-1) === c.at.get(b)) say('settled', .95, W + ' settles it with ' + L + ' ' + where + '.');
  if (!top || m.official === null) return out;
  const mark = stars(m.official), least = Math.min(...c.shows.map(s => s.night.capacity));
  if (m.slot === 'opener' && n.matches.length > 2) say('opener', 1.4, 'The best match of the year is the first one on, in ' + n.town + '.', { named: false });
  if (n.capacity === least && n.kind === 'loop') say('small hall', 1.2, mark + ' in ' + n.town + ', the smallest hall on the road.', { named: false });
  else if (n.attendance * 2 < n.capacity) say('empty seats', 1.15, mark + ' in ' + n.town + ', and ' + count(n.capacity - n.attendance) + ' empty seats.', { named: false });
  if (m.finish === 'dq' && w) say('disqualified', 1, L + ' gets disqualified ' + where + '.', { about: other(b, w) });
  if (m.finish === 'dirty' && w) say('stolen', .95, W + ' steals one from ' + L + ' ' + where + '.');
  if (w) say('best', .8, W + ' beats ' + L + ' ' + where + '.');
  return out;
}

/** What's worth knowing about it: one true thing, from before the match or after it. "He" is only ever whoever the title is about. */
function notes(c: Career, b: Bout, { about, text }: Title): Line[] {
  const { m, night: n } = b, w = winnerOf(b), out: Line[] = [], say = (kind: string, odd: number, text: string) => out.push({ kind, odd, text });
  const [x, y] = m.ids!, i = c.at.get(b)!, pair = c.pairs.get(pairKey(x, y))!, met = pair.bouts.length, nth = pair.bouts.indexOf(i) + 1, going = c.form.get(b)!;
  // A line about one of them has to say who the other was before it can count their meetings.
  const both = text.includes(m.a) && text.includes(m.b), one = both || !about ? null : c.he(about).He + ' met ' + c.name(other(b, about)) + ' ';
  if (met >= 40 && (both || one)) say('one of', w ? 1 : 1.35, one ? one + timesWords(met) + '.' : 'One of ' + count(met) + ' between them.');
  if (nth === met && met >= 6 && met < 40 && c.lastWeek - b.week > 8 && (both || one)) say('never again', 1.1, (one ?? 'They met ') + timesWords(met) + '. This was the last.');
  if (met === 1 && c.lastWeek - b.week > 8 && (both || one)) say('only once', 1.05, one ? one + 'once. This was it.' : 'It was the only time they met.');
  if (w) {
    const l = other(b, w), W = c.lives.get(w)!, L = c.lives.get(l)!, Ln = c.name(l), Wn = m.winner!, own = about === w, He = own ? c.he(w).He : Wn, him = own ? c.he(w).him : Wn;
    if (going[l]! >= 15) say('ends a run', 1.55, Ln + ' had won ' + numberWords(going[l]!) + ' in a row.');
    if (going[w]! <= -10) say('ends a slide', 1.6, Wn + ' had lost ' + numberWords(-going[w]!) + ' in a row.');
    if (!pair.bouts.slice(0, nth - 1).some(k => winnerOf(c.bouts[k]!) === w) && nth > 8) say('first win', 1.5, 'It took ' + him + ' until the ' + ordinal(nth) + ' try to beat ' + Ln + '.');
    const weeks = b.week - W.first.week, there = b.week - L.first.week, start = c.shows[0]!.week;
    if (W.first.week > start && weeks > 0 && weeks <= 14) say('new', 1.35, Wn + ' had been here ' + (weeks === 1 ? 'a week.' : numberWords(weeks) + ' weeks.'));
    else if (L.first.week > start && there > 0 && there <= 10) say('new', 1.15, Ln + ' had been here ' + (there === 1 ? 'a week.' : numberWords(there) + ' weeks.'));
    if (c.lastWeek - W.last.week > 20 && W.last.week - b.week <= 12) say('gone', 1.4, Wn + ' was gone by ' + month(new Date(+W.last.date + 7 * 864e5)) + '.');
    else if (c.lastWeek - L.last.week > 20 && L.last.week - b.week <= 10) say('gone', 1.2, Ln + ' was gone by ' + month(new Date(+L.last.date + 7 * 864e5)) + '.');
    if (b.belt) {
      const k = c.reigns.findIndex(t => t.bout === b), r = c.reigns[k], first = c.reigns.find(t => t.holder === w)?.bout;
      if (r && !r.first && first) say('first held', 1.3, (own ? He + '’d' : He + ' had') + ' first won it in ' + when(first.date) + '.');
      const next = c.reigns[k + 1];
      if (r?.to && next && next.from === r.to) {
        const held = r.to - r.from;
        if (held <= 5) say('short reign', 1, He + ' had it for ' + (held === 1 ? 'a week.' : numberWords(held) + ' weeks.'));
        if (held >= 30) say('long reign', 1.4, 'Nobody got it off ' + him + ' for ' + numberWords(held) + ' weeks.');
      }
    }
    const share = W.wins / W.matches;
    if (W.matches >= 150 && share < .4) say('record', 1.25, He + ' won ' + count(W.wins) + ' of ' + count(W.matches) + ' here.');
    if (W.matches >= 200 && share > .72) say('record', 1.15, He + ' won ' + count(W.wins) + ' of ' + count(W.matches) + ' here.');
    if (L.titles.length > 2) say('loser champion', 1, Ln + ' won the belt ' + timesWords(L.titles.length) + ' here.');
    if (m.upset) say('upset', .95, Ln + ' was the bigger name.');
  }
  if (n.attendance <= 250) say('few', 1.2, count(n.attendance) + ' people saw it.');
  if (m.minutes <= 7) say('short', 1.2, 'It took ' + numberWords(m.minutes) + ' minutes.');
  if (m.minutes >= 40) say('long', 1.05, 'It went ' + numberWords(m.minutes) + ' minutes.');
  if (m.stip === 'nodq') say('no rules', .9, 'No disqualifications, by agreement.');
  if (n.kind !== 'loop' && n.attendance >= n.capacity) say('full', .6, 'Every seat sold, all ' + count(n.capacity) + '.');
  say('day', .5, dayName(b.date) + ', ' + dateFull(b.date).replace(/, \d+$/, '') + '.');
  if (m.official !== null) say('stars', .45, stars(m.official) + ' on the official card.');
  return out;
}

const SHOTS: Readonly<Record<string, RingShot[]>> = {
  clean: ['clean', 'hold', 'comeback', 'slam', 'nearfall', 'strike', 'chop'], dirty: ['dirty', 'nearfall', 'strike'],
  dq: ['dq', 'strike', 'chop', 'lockup'], draw: ['hold', 'draw', 'lockup', 'chop'], no_contest: ['draw', 'lockup', 'chop'],
};
/** A different picture for each year while there's one to be had: the result first, then a moment from the match. */
function shotOf(b: Bout, used: Used): RingShot {
  const pool = [...(b.belt ? ['belt' as const] : []), ...(SHOTS[b.m.finish] ?? ['lockup' as const])];
  return pool.reduce((best, s) => (used.shots.get(s) ?? 0) < (used.shots.get(best) ?? 0) ? s : best);
}

/** One year's picture: of the Classic, the title changes and the best matches, the one with the oddest thing to say. */
export function yearPicture(c: Career, year: Bout[], used: Used): Picture | null {
  const free = year.filter(b => b.m.ids && b.m.ids.every(id => (used.people.get(id) ?? 0) < 3));
  const best = Math.max(0, ...year.map(b => b.m.official ?? 0));
  let pick: { odd: number; bout: Bout; title: Title; note: Line } | null = null;
  for (const bout of free) {
    const top = best > 0 && bout.m.official === best;
    if (!top && !bout.belt && !(bout.night.kind === 'tentpole' && bout.m.slot === 'main') && !(bout.m.blowoff && bout.night.kind !== 'loop')) continue;
    // A name's third time on the wall has to earn it.
    const again = bout.m.ids!.reduce((s, id) => s + (used.people.get(id) ?? 0), 0) * .12;
    const ts = titles(c, bout, top).filter(t => t.kind !== used.last && (used.titles.get(t.kind) ?? 0) < 1);
    if (!ts.length) continue;
    for (const title of ts) {
      const ns = title.named ? notes(c, bout, title).filter(t => !used.subs.has(t.kind) || t.kind === 'day') : [];
      const note = title.named ? ns.reduce<Line | null>((a, t) => !a || t.odd > a.odd ? t : a, null) : { kind: 'who', odd: .8, text: who(bout) };
      if (!note) continue;
      const odd = title.odd + note.odd - again;
      if (!pick || odd > pick.odd) pick = { odd, bout, title, note };
    }
  }
  if (!pick) return null;
  const { bout, title, note } = pick, shot = shotOf(bout, used);
  used.last = title.kind;
  bump(used.titles, title.kind);
  bump(used.subs, note.kind);
  bump(used.shots, shot);
  for (const id of bout.m.ids!) bump(used.people, id);
  return { kind: title.kind, bout, shot, text: title.text, sub: mentions([bout.m.a, bout.m.b])(title.text + '\n' + note.text).split('\n')[1]! };
}
/** Who was in it, when the line above is about the hall. */
function who(b: Bout): string {
  const { m } = b;
  if (!m.winner) return m.a + ' and ' + m.b + '. Nobody won.';
  const l = m.winner === m.a ? m.b : m.a;
  return m.finish === 'dq' ? m.winner + ' won when ' + l + ' was disqualified.' : m.winner + (m.finish === 'dirty' ? ' stole it from ' : ' beat ') + l + '.';
}

// ---- the last paper ------------------------------------------------------------------------------------------------

/** Where a story's facts can be looked up. */
export type Source = { kind: 'bouts'; title: string; bouts: Bout[] } | { kind: 'shows'; title: string; shows: Show[] } | { kind: 'player'; id: string } | { kind: 'books' };
export interface Story { form: string; odd: number; head: string; text: string[]; about: string[]; link: string; source: Source; bout?: Bout }
export interface PaperFacts { opening?: number | undefined; end?: number | undefined; low?: { cash: number; date: Date } | undefined; bestYear?: { label: string; gate: number } | undefined; weeks: number; best?: number | undefined; worst?: number | undefined; tickets: number }

/** Every story this career could lead with. */
export function stories(c: Career, f: PaperFacts): Story[] {
  const out: Story[] = [], all = [...c.lives.values()], last = c.shows.at(-1);
  // A name in full once, then the way a paper says it. The champion's is in the line above the lead, so it counts as said there.
  const add = (s: Story) => {
    const whole = [s.head, ...s.text].join('\n'), short = mentions([...all.map(p => p.name).filter(n => whole.includes(n)), ...(c.champion ? [c.name(c.champion)] : [])]);
    out.push({ ...s, head: short(s.head), text: s.text.map(short) });
  };
  if (!last || !all.length) return out;
  const lastDay = new Set(c.bouts.filter(b => b.week === c.lastWeek).flatMap(b => b.m.ids!)), start = new Set(c.bouts.filter(b => b.week === c.shows[0]!.week).flatMap(b => b.m.ids!));
  const span = c.folded ? 'in ' + (f.weeks === 1 ? 'one week' : numberWords(f.weeks) + ' weeks') : 'in ' + numberWords(c.years) + ' years';
  const vs = (b: Bout, id: string) => c.name(other(b, id)), most = <T>(a: T[], by: (x: T) => number) => a.reduce<T | undefined>((m, x) => m === undefined || by(x) > by(m) ? x : m, undefined);
  const file = (id: string) => ({ link: 'The record', source: { kind: 'player', id } as const, about: [id] });
  const life = c.champion ? c.lives.get(c.champion) : undefined, reign = c.reigns.at(-1), crown = reign?.holder === c.champion ? reign?.bout : undefined;

  if (life && crown) {
    const { He, he, him } = c.he(life.id), n = c.name(life.id), from = crown.m.belt?.from, took = from ? ', and took the belt off ' + (from === other(crown, life.id) ? c.he(from).him : c.name(from)) + '.' : ', and that was for the belt.';
    const beat = 'In ' + when(crown.date) + ' ' + he + ' beat ' + vs(crown, life.id) + took, share = life.wins / life.matches;
    if (life.matches >= 100 && share < .4 && life.losses > life.wins) add({ form: 'losing champion', odd: (.5 - share) * 8, head: He + ' won ' + count(life.wins) + ' of ' + count(life.matches) + ', and ' + he + '’s the champion', ...file(life.id), bout: crown,
      text: [n + ' worked ' + count(life.matches) + ' matches here and won ' + count(life.wins) + ' of them. ' + beat, 'Anybody who bet against ' + him + ' was right more often than not.'] });
    const here = c.lastWeek - life.first.week;
    if (!c.folded && here <= 80) add({ form: 'new champion', odd: 1.1 + (80 - here) / 60, head: n + ' got here in ' + when(life.first.date) + ' and leaves with the belt', ...file(life.id), bout: crown,
      text: [n + ' wrestled here for ' + numberWords(here + 1) + ' weeks out of ' + count(c.lastWeek) + '. ' + beat, 'There’s nobody left to take it back.'] });
    if (!c.folded && c.lastWeek - crown.week <= 2) add({ form: 'last title match', odd: 1, head: n + ' won the last title match there was', ...file(life.id), bout: crown,
      text: [beat.replace(when(crown.date), 'the last week' + ['', ' but one', ' but two'][c.lastWeek - crown.week]), He + ' won’t have to defend it.'] });
    if (c.folded && c.reigns.length === 1) add({ form: 'only champion', odd: 1.15, head: n + ' was the first champion and the last', ...file(life.id), bout: crown,
      text: [beat, 'That was ' + numberWords(Math.max(1, c.lastWeek - crown.week)) + (c.lastWeek - crown.week === 1 ? ' week' : ' weeks') + ' before the doors shut. ' + He + ' takes it home with ' + him + '.'] });
  }
  if (c.reigns.length) {
    const top = most(all, p => p.titles.length)!, t = top.titles.length;
    if (t >= 5) add({ form: 'belt collector', odd: t / 5.6, head: c.name(top.id) + ' won the belt ' + timesWords(t), ...file(top.id),
      text: [c.name(top.id) + ' won it first in ' + when(top.titles[0]!) + ' and last in ' + when(top.titles.at(-1)!) + '. Nobody can win a belt ' + timesWords(t) + ' without giving it up ' + timesWords(t - 1) + '.'] });
    const n = c.reigns.length, held = new Set(c.reigns.map(r => r.holder)).size, bouts = c.reigns.flatMap(r => r.bout ? [r.bout] : []);
    if (!c.folded && (n >= 36 || n <= 16)) add({ form: 'belt moves', odd: n >= 36 ? n / 36 : 1.2, head: 'The belt changed hands ' + timesWords(n) + ' ' + span, about: [], link: 'Every title change', source: { kind: 'bouts', title: 'The belt', bouts }, ...(bouts.at(-1) ? { bout: bouts.at(-1)! } : {}),
      text: [Cap(numberWords(held)) + ' people had it. The shortest time was ' + ((w) => w === 1 ? 'a week' : numberWords(w) + ' weeks')(Math.min(...c.reigns.map(r => (r.to ?? c.lastWeek) - r.from).filter(Boolean))) + ', and somebody still had to engrave the plate.'] });
    const wins = most(all, p => p.wins)!;
    if (!c.folded && !wins.titles.length && wins.wins >= 400) add({ form: 'never champion', odd: 1.6, head: c.name(wins.id) + ' won ' + count(wins.wins) + ' and never had the belt', ...file(wins.id),
      text: ['Nobody won more here. ' + Cap(numberWords(held)) + ' people held the belt ' + span + ', and ' + c.name(wins.id) + ' wasn’t one of them. ' + c.he(wins.id).He + ' beat ' + numberWords(new Set(c.reigns.map(r => r.holder).filter(id => (c.pairs.get(pairKey(id, wins.id))?.won[wins.id] ?? 0) > 0)).size) + ' of those who did.'] });
  }

  const rivals = most([...c.pairs.values()], p => p.bouts.length);
  if (rivals) {
    const n = rivals.bouts.length, [a, b] = rivals.ids, first = c.bouts[rivals.bouts[0]!]!, end = c.bouts[rivals.bouts.at(-1)!]!, weeks = end.week - first.week + 1, x = rivals.won[a] ?? 0, y = rivals.won[b] ?? 0;
    const rest = c.lastWeek - end.week, none = n - x - y, gone = [a, b].find(id => c.lives.get(id)!.last.week - end.week <= 1), records = { about: [a, b], link: 'Their record', source: { kind: 'bouts', title: c.name(a) + ' and ' + c.name(b), bouts: rivals.bouts.map(i => c.bouts[i]!) } as const, bout: end };
    const score = (n >= 2 && Math.max(x, y) === n ? c.name(x > y ? a : b) + ' won them all' : x === y ? 'It finished level, ' + count(x) + ' each' : c.name(x > y ? a : b) + ' won ' + count(Math.max(x, y)) + ' and ' + c.name(x > y ? b : a) + ' won ' + count(Math.min(x, y))) + (none ? '. ' + Cap(numberWords(none)) + ' had no winner.' : '.');
    const often = n / weeks >= 1 && weeks >= 52 ? 'That’s better than once a week for ' + (weeks < 78 ? 'a year' : numberWords(Math.round(weeks / 52)) + ' years') + '. ' : '';
    if (n >= (c.folded ? f.weeks * 1.6 : 200)) add({ form: 'rivals', odd: c.folded ? n / f.weeks / 2 : n / 330, head: c.name(a) + ' and ' + c.name(b) + ' met ' + timesWords(n) + (c.folded ? ' ' + span : ''), ...records,
      text: [often + 'The first was in ' + first.night.town + (weeks === 1 ? ' on ' + dayName(first.date) : ' in ' + when(first.date)) + '. ' + score, ...(weeks === 1 && rest === 0 ? [] : [rest === 0 ? 'They were still at it in the last week.' : rest <= 4 ? 'They were still at it in the last month.' : 'The last was in ' + when(end.date) + (gone ? ', and then ' + c.name(gone) + ' left.' : winnerOf(end) && rest <= 40 ? ', and ' + end.m.winner + ' won it.' : '. Nobody has explained why they stopped.')])] });
  }
  const level = most([...c.pairs.values()].filter(p => p.bouts.length >= 60 && (p.won[p.ids[0]] ?? 0) === (p.won[p.ids[1]] ?? 0)), p => p.bouts.length);
  if (level) {
    const n = level.bouts.length, [a, b] = level.ids, x = level.won[a] ?? 0, none = n - 2 * x;
    add({ form: 'dead level', odd: .7 + n / 220, head: 'After ' + numberWords(n) + ' matches, ' + c.name(a) + ' and ' + c.name(b) + ' are level', about: [a, b], link: 'Their record', source: { kind: 'bouts', title: c.name(a) + ' and ' + c.name(b), bouts: level.bouts.map(i => c.bouts[i]!) }, bout: c.bouts[level.bouts.at(-1)!]!,
      text: ['That’s ' + count(x) + ' wins each' + (none ? ', and ' + numberWords(none) + (none === 1 ? ' with no winner' : ' with no winner at all') : '') + '. They started in ' + when(c.bouts[level.bouts[0]!]!.date) + '. One more would have settled it.'] });
  }

  const beaten = most(all.filter(p => lastDay.has(p.id)), p => p.losses);
  if (beaten && !c.folded && beaten.losses >= 700) {
    const { He, he, his } = c.he(beaten.id), end = c.bouts[beaten.bouts.at(-1)!]!, w = winnerOf(end);
    add({ form: 'most losses', odd: beaten.losses / 1020, head: c.name(beaten.id) + ' lost ' + count(beaten.losses) + ' and was here to the end', ...file(beaten.id), bout: end,
      text: [c.name(beaten.id) + ' won ' + count(beaten.wins) + ' as well, so nobody can say ' + he + ' never had a good night. ' + Cap(his) + ' last match was in ' + end.night.town + ', against ' + vs(end, beaten.id) + '. ' + (!w ? 'Nobody won.' : w === beaten.id ? He + ' won it.' : He + ' lost.')] });
  }
  const winless = most(all.filter(p => !p.wins && p.losses), p => p.matches);
  if (winless && winless.matches >= (c.folded ? 25 : 40)) {
    const { He, he } = c.he(winless.id), from = when(winless.first.date), to = when(winless.last.date);
    add({ form: 'never won', odd: winless.matches / (c.folded ? 40 : 68), head: c.name(winless.id) + ' had ' + numberWords(winless.matches) + ' matches here and didn’t win one', ...file(winless.id), bout: winless.first,
      text: [He + ' started in ' + winless.first.night.town + (from === to ? ' in ' + from + '.' : ' in ' + from + ' and gave it until ' + to + '.') + (winless.draws ? ' The closest ' + he + ' came was a draw.' : '') + ' After ' + (winnerOf(c.bouts[winless.bouts[0]!]!) ? 'losing the first one, ' : 'the first one, ') + he + ' came back ' + timesWords(winless.matches - 1) + '.'] });
  }
  const run = most(all, p => p.run?.n ?? 0)!, slide = most(all, p => p.slide?.n ?? 0)!;
  if (run.run && run.run.n >= (c.folded ? 45 : 90)) {
    const r = run.run, { He } = c.he(run.id), n = c.name(run.id);
    add({ form: 'winning run', odd: r.n / (c.folded ? 55 : 118), head: n + ' won ' + numberWords(r.n) + ' in a row' + (c.folded ? '. It didn’t help' : ''), ...file(run.id), bout: r.to,
      text: ['It started in ' + r.from.night.town + ' on ' + dateFull(r.from.date) + (r.over ? '. It ended in ' + r.over.night.town + ' on ' + dateFull(r.over.date) + (winnerOf(r.over) ? ', when ' + vs(r.over, run.id) + ' beat ' + c.he(run.id).him + '.' : ', when nobody won.') : ', and nobody ever stopped it.') + (run.matches - r.n >= 40 ? ' ' + He + ' won ' + count(run.wins - r.n) + ' of the other ' + count(run.matches - r.n) + '.' : '')] });
  }
  if (slide.slide && slide.slide.n >= (c.folded ? 45 : 90)) {
    const r = slide.slide, { he } = c.he(slide.id), n = c.name(slide.id);
    add({ form: 'losing run', odd: r.n / (c.folded ? 60 : 122), head: n + ' lost ' + numberWords(r.n) + ' in a row and kept turning up', ...file(slide.id), bout: r.over ?? r.to,
      text: ['It started in ' + r.from.night.town + ' on ' + dateFull(r.from.date) + '. ' + (r.over ? winnerOf(r.over) ? 'On ' + dateFull(r.over.date) + ' ' + he + ' beat ' + vs(r.over, slide.id) + ' in ' + r.over.night.town + '. ' + vs(r.over, slide.id) + ' has never explained it.' : 'It took a match with no winner to stop it, on ' + dateFull(r.over.date) + '.' : 'It hasn’t stopped. There just aren’t any more shows.')] });
  }

  const years = (id: string, won: boolean) => c.classics.filter(b => { const w = winnerOf(b); return w && (won ? w === id : w !== id && b.m.ids!.includes(id)); });
  for (const won of [true, false]) {
    const p = most(all, q => years(q.id, won).length)!, y = years(p.id, won), { him } = c.he(p.id);
    if (y.length >= 3) add({ form: won ? 'Classic winner' : 'Classic loser', odd: y.length / 2.4, head: c.name(p.id) + (won ? ' won the ' : ' lost the ') + c.classic + ' ' + timesWords(y.length), about: [p.id], link: 'Every Classic', source: { kind: 'bouts', title: 'The ' + c.classic, bouts: c.classics }, bout: y.at(-1)!,
      text: ['That was in ' + list(y.map(b => b.date.getUTCFullYear())) + ', out of ' + numberWords(c.classics.length) + '. ' + (won ? 'The others had to share what was left.' : 'They kept asking ' + him + ' back.')] });
  }
  const steady = most(all, p => p.nights)!, missed = c.shows.length - steady.nights;
  if (!c.folded && missed <= 60) add({ form: 'never missed', odd: 1.25 + (60 - missed) / 90, head: c.name(steady.id) + (missed ? ' missed ' + (missed === 1 ? 'one show' : numberWords(missed) + ' shows') : ' never missed a show') + ' ' + span, ...file(steady.id),
    text: ['There were ' + count(c.shows.length) + '. ' + c.name(steady.id) + ' worked ' + (missed ? count(steady.nights) + ' of them. ' + c.he(steady.id).He + ' hasn’t said where ' + c.he(steady.id).he + ' was for the other' + (missed === 1 ? '.' : ' ' + numberWords(missed) + '.') : 'every one.')] });

  if (!c.folded) {
    const kept = [...start].filter(id => lastDay.has(id)).map(id => c.lives.get(id)!), was = numberWords(start.size), go = most([...start].map(id => c.lives.get(id)!), p => p.last.week)!;
    if (!kept.length) add({ form: 'first and last', odd: 1.4, head: 'Nobody from the first week was here for the last', about: [go.id], link: 'The record', source: { kind: 'player', id: go.id }, text: [Cap(was) + ' people wrestled that first week, in ' + when(c.shows[0]!.date) + '. The last of them to go was ' + c.name(go.id) + ', in ' + when(go.last.date) + '.'] });
    if (kept.length === 1) add({ form: 'first and last', odd: 1.2, head: 'Only ' + c.name(kept[0]!.id) + ' was here at both ends of it', ...file(kept[0]!.id),
      text: [Cap(was) + ' people wrestled the first week, in ' + when(c.shows[0]!.date) + '. One of them wrestled the last. ' + c.name(kept[0]!.id) + ' had ' + count(kept[0]!.matches) + ' matches here and won ' + count(kept[0]!.wins) + '.'] });
    if (f.low && f.end !== undefined && f.low.cash < 2_750_000 && f.end > f.low.cash * 3) add({ form: 'nearly broke', odd: 3_300_000 / Math.max(1, f.low.cash) / 1.15, head: 'It was down to ' + cash(f.low.cash) + ' in ' + when(f.low.date), about: [], link: 'The books', source: { kind: 'books' },
      text: ['It opened with ' + cash(f.opening ?? 0) + ' and closes with ' + cash(f.end) + '. Nobody at the office told the paper at the time.'] });
  }

  // The halls: a town that filled once, the ones that never did, and the last show.
  const towns = new Map<string, Show[]>();
  for (const s of c.shows) towns.set(s.night.town, [...(towns.get(s.night.town) ?? []), s]);
  const full = [...towns].map(([town, ss]) => ({ town, ss, sold: ss.filter(s => s.night.attendance >= s.night.capacity) }));
  const once = full.filter(t => t.sold.length === 1 && t.ss.length > 100).sort((a, b) => a.ss[0]!.night.capacity - b.ss[0]!.night.capacity)[0];
  if (once) {
    const s = once.sold[0]!, main = s.night.matches.find(m => m.slot === 'main') ?? s.night.matches.at(-1);
    add({ form: 'sold out once', odd: 1.12, head: once.town + ' sold out once', about: [], link: 'The night', source: { kind: 'shows', title: once.town, shows: [s] },
      text: ['It was ' + dayName(s.date) + ', ' + dateFull(s.date) + '. ' + (main ? main.a + ' and ' + main.b + ' were on last, and all ' : 'All ') + count(s.night.capacity) + ' seats went. For the other ' + count(once.ss.length - 1) + ' shows you could have brought a coat and given it a seat.'] });
  }
  const home = full[0] && [...full].sort((a, b) => b.sold.length - a.sold.length)[0]!, never = full.filter(t => !t.sold.length && t.ss.length > 20);
  const big = c.shows.reduce((m, s) => s.night.attendance > m.night.attendance ? s : m), few = last.night.attendance, dwindled = c.folded && big.night.attendance >= few * 8;
  if (home && home.sold.length) add({ form: 'full houses', odd: .82, head: home.town + ' sold out ' + timesWords(home.sold.length), about: [], link: 'The biggest houses', source: { kind: 'shows', title: 'Full houses', shows: home.sold.slice(-60).reverse() },
    text: [((others) => (others.length ? list(others.map((t, i) => t.town + (i ? ' ' : ' filled up ') + timesWords(t.sold.length))) + '. ' : '') + (never.length ? list(never.map(t => t.town)) + ' never did, and got a show every week anyway.' : others.length ? '' : 'It seats ' + count(home.ss[0]!.night.capacity) + '.'))(full.filter(t => t !== home && t.sold.length)).trim()] });
  else if (c.folded) {
    const near = c.shows.reduce((m, s) => s.night.attendance / s.night.capacity > m.night.attendance / m.night.capacity ? s : m);
    if (!dwindled || near !== big) add({ form: 'never full', odd: .95, head: 'They never filled a hall', about: [], link: 'The night', source: { kind: 'shows', title: near.night.town, shows: [near] },
      text: ['The nearest was ' + near.night.town + ' on ' + dateFull(near.date) + ', with ' + count(near.night.attendance) + ' in ' + count(near.night.capacity) + ' seats. That left ' + count(near.night.capacity - near.night.attendance) + ' to put coats on.'] });
  }
  if (dwindled) add({ form: 'first and last house', odd: Math.min(1.2, .7 + big.night.attendance / few / 120), head: count(big.night.attendance) + ' came in ' + month(big.date) + '. ' + count(few) + ' came on ' + dayName(last.date), about: [], link: 'The biggest house', source: { kind: 'shows', title: 'The biggest house and the last', shows: [big, last] },
    text: ['The ' + count(big.night.attendance) + ' were in ' + big.night.town + ' on ' + dateFull(big.date) + '. The ' + count(few) + ' were in ' + last.night.town + '. The ring was the same size both nights.'] });
  if (!c.folded && few <= 110) add({ form: 'last house', odd: .8 + (110 - few) / 110, head: numberWords(few).replace(/^./, x => x.toUpperCase()) + ' people saw the last show', about: [], link: 'The last night', source: { kind: 'shows', title: 'The last night', shows: [last] },
    text: ['It was in ' + last.night.town + (last.date.getUTCMonth() === 11 && last.date.getUTCDate() === 25 ? ' on Christmas Day' : ' on ' + dateFull(last.date)) + ', where there’s room for ' + count(last.night.capacity) + '. They got a full show.'] });
  const pick = (a: readonly Bout[]) => a.reduce<Bout | null>((m, b) => b.m.official !== null && (!m || b.m.official > m.m.official! || (b.m.official === m.m.official && b.night.attendance < m.night.attendance)) ? b : m, null), best = pick(c.bouts);
  if (best && best.night.attendance <= 160 && best.m.official! >= 4.75) add({ form: 'unseen', odd: .95 + (160 - best.night.attendance) / 300, head: count(best.night.attendance) + ' people saw ' + stars(best.m.official!) + ' in ' + best.night.town, about: best.m.ids!, link: 'The match', source: { kind: 'bouts', title: 'The match', bouts: [best] }, bout: best,
    text: ['It was ' + dayName(best.date) + ', ' + dateFull(best.date) + '. ' + who(best) + ' I’ve met more people than that who say they were there.'] });
  const fine = c.bouts.filter(b => (b.m.official ?? 0) >= 4.25);
  if (c.folded && fine.length >= 8) add({ form: 'good shows', odd: 1, head: 'It wasn’t the wrestling that closed it', about: [], link: 'The matches', source: { kind: 'bouts', title: 'The best of it', bouts: fine }, bout: fine.at(-1)!,
    text: [Cap(numberWords(fine.length)) + ' matches got 4¼★ or better on the official card. The last of them was ' + fine.at(-1)!.m.a + ' and ' + fine.at(-1)!.m.b + ' in ' + fine.at(-1)!.night.town + '.'] });

  // A month names a date until both fall in the same one.
  const same = month(c.shows[0]!.date) === month(last.date), at = (d: Date) => !same ? ' in ' + month(d) : c.shows[0]!.date.getUTCFullYear() === last.date.getUTCFullYear() ? ' on ' + dateFull(d).replace(/, \d+$/, '') : ' in ' + when(d);
  // The plainest story of all, for a promotion too short to have a stranger one. The two who met most have theirs already.
  const plain = rivals && pick(c.bouts.filter(b => !rivals.ids.every(id => b.m.ids!.includes(id))));
  if (plain) add({ form: 'best match', odd: .3, head: plain.night.town + ' saw ' + stars(plain.m.official!), about: plain.m.ids!, link: 'The match', source: { kind: 'bouts', title: 'The match', bouts: [plain] }, bout: plain,
    text: [who(plain) + ' It was on ' + dayName(plain.date) + ', ' + dateFull(plain.date) + '.'] });
  if (f.opening !== undefined && f.end !== undefined) add(c.folded
    ? { form: 'money', odd: .9, head: cash(f.opening) + at(c.shows[0]!.date) + '. ' + cash(f.end) + (f.end < 0 ? ' short' : '') + at(last.date), about: [], link: 'The books', source: { kind: 'books' },
      text: [(f.best !== undefined && f.best > 0 ? 'The best week made ' + cash(f.best) + '. ' : '') + (f.worst !== undefined && f.worst < 0 ? (f.weeks === 1 ? 'The only week lost ' : 'The worst week lost ') + cash(f.worst) + '.' : '')] }
    : { form: 'money', odd: .75, head: 'It opened with ' + cash(f.opening) + ' and closed with ' + cash(f.end), about: [], link: 'The books', source: { kind: 'books' },
      text: [(f.low && f.low.cash < f.opening ? 'It was down to ' + cash(f.low.cash) + ' in ' + when(f.low.date) + '. ' : '') + (f.bestYear ? 'The best year at the door was ' + f.bestYear.label + ', which took ' + cash(f.bestYear.gate) + '.' : '')] });
  return out.filter(s => s.text.every(Boolean)).sort((a, b) => b.odd - a.odd);
}

/** The lead and the three beside it: the oddest first, never two on the same subject. The books close the page if they can. */
export function frontPage(all: Story[]): { lead: Story | undefined; side: Story[] } {
  const [lead, ...rest] = all, family = (s: Story) => /belt|champion|title/.test(s.form) ? 'belt' : /house|full|once|unseen/.test(s.form) ? 'hall' : /money|broke/.test(s.form) ? 'money' : /run|level|rivals/.test(s.form) ? 'runs' : s.form;
  const side: Story[] = [];
  if (!lead) return { lead, side };
  const clash = (s: Story, t: Story) => family(s) === family(t) || s.about.some(id => t.about.includes(id));
  for (const s of rest) if (side.length < 3 && ![lead, ...side].some(t => clash(s, t))) side.push(s);
  for (const s of rest) if (side.length < 3 && !side.includes(s) && s.form !== lead.form && !side.some(t => t.form === s.form)) side.push(s);
  return { lead, side };
}

// ---- everybody -----------------------------------------------------------------------------------------------------

/** One line each for the six who worked the most nights, no two alike. */
export function bylines(c: Career, six: readonly Player[]): string[] {
  const used = new Set<string>(), all = [...c.lives.values()], most = Math.max(...all.map(p => p.wins)), belt = c.reigns.length > 0;
  const start = c.shows[0]?.week ?? 1, lastClassic = c.classics.at(-1);
  return six.map(({ id }) => {
    const p = c.lives.get(id);
    if (!p?.bouts.length) return '';
    const { He } = c.he(id), out: Line[] = [], say = (kind: string, odd: number, text: string) => out.push({ kind, odd, text });
    const rival = [...c.pairs.values()].filter(q => q.ids.includes(id)).reduce((m, q) => q.bouts.length > m.bouts.length ? q : m), foe = rival.ids[0] === id ? rival.ids[1] : rival.ids[0], t = p.titles.length;
    if (t > 1) say('belts', 1.15 + t * .05, 'Champion ' + timesWords(t) + ': the first in ' + when(p.titles[0]!) + ', the last in ' + when(p.titles.at(-1)!) + '.');
    if (t === 1) {
      const r = c.reigns.find(q => q.holder === id), held = r?.to ? r.to - r.from : 0;
      say('one belt', 1.15, held ? 'Took the belt in ' + when(p.titles[0]!) + ' and had it ' + (held === 1 ? 'a week.' : numberWords(held) + ' weeks.') : 'Took the belt in ' + when(p.titles[0]!) + '.');
    }
    if (p.wins === most) say('most wins', 1.3, 'Won ' + count(p.wins) + ', more than anybody.' + (rival.bouts.length >= 100 ? ' Spent ' + numberWords(rival.bouts.length) + ' nights with ' + c.name(foe) + '.' : ''));
    if (rival.bouts.length >= 25) say('rival', .9 + rival.bouts.length / 900, 'Met ' + c.name(foe) + ' ' + timesWords(rival.bouts.length) + '. Won ' + count(rival.won[id] ?? 0) + ' of them.');
    const won = c.classics.filter(b => winnerOf(b) === id).map(b => b.date.getUTCFullYear());
    if (won.length > 1) say('Classics', 1.3, 'Won the Classic in ' + list(won) + '.');
    else if (won.length) say('Classic', 1.05, 'Won the Classic in ' + won[0] + (t ? '.' : belt ? ', and never the belt.' : '.'));
    if (!c.folded && lastClassic && lastClassic.m.ids!.includes(id) && winnerOf(lastClassic) && winnerOf(lastClassic) !== id) say('last Classic', 1.35, 'Got the last Classic main event, and lost it.');
    if (p.matches >= 60 && p.wins / p.matches < .4) say('poor', 1.1, 'Won ' + count(p.wins) + ' of ' + count(p.matches) + ', and came back every time.');
    const early = p.first.week <= start, late = p.last.week === c.lastWeek, gone = c.lastWeek - p.last.week > 4, by = (r: Run) => c.folded ? ', up to ' + month(r.to.date) : ' in ' + r.to.date.getUTCFullYear();
    if (!c.folded && early && late) say('ends', 1.25, 'Here for the first week and the last.');
    else if (!c.folded && late && p.first.week > 20) say('stayed', 1, 'Got here in ' + when(p.first.date) + ' and saw it out.');
    if (p.run && p.run.n >= (c.folded ? 15 : 45)) say('run', 1.2, 'Won ' + numberWords(p.run.n) + ' in a row' + by(p.run) + '.');
    if (p.slide && p.slide.n >= (c.folded ? 15 : 45)) say('slide', 1.22, 'Lost ' + numberWords(p.slide.n) + ' in a row' + by(p.slide) + ', and stayed.');
    const missed = c.shows.length - p.nights;
    if (missed <= 12) say('missed', c.folded ? 1.05 : 1.6, missed ? 'Missed ' + (missed === 1 ? 'one show.' : numberWords(missed) + ' shows.') : 'Never missed a show.');
    if (!p.mains) say('no mains', 1.2, 'Never once got the main event.');
    if (belt && !t && p.wins >= 200) say('no belt', 1.18, 'Won ' + count(p.wins) + ' and never had the belt.');
    if (!c.folded && gone) { const end = c.bouts[p.bouts.at(-1)!]!, w = winnerOf(end); say('goodbye', .85, 'Left after ' + when(p.last.date) + '. ' + He + (w === id ? ' won the last one.' : w ? ' lost the last one.' : ' drew the last one.')); }
    say('plain', .3, 'Won ' + count(p.wins) + ' of ' + count(p.matches) + (p.mains > 1 ? ' and was on last ' + timesWords(p.mains) + '.' : '.'));
    const pick = out.filter(l => !used.has(l.kind)).reduce<Line | null>((a, l) => !a || l.odd > a.odd ? l : a, null) ?? { kind: '', odd: 0, text: 'Won ' + count(p.wins) + '. ' + (p.wins ? 'Beat ' + c.name(foe) + ' ' + timesWords(rival.won[id] ?? 0) + '.' : '') };
    used.add(pick.kind);
    return pick.text;
  });
}

/** Whoever worked least gets the last mention. */
export function fewest(people: readonly Player[]): string {
  const p = people.at(-1);
  if (!p) return '';
  const a = when(p.first.date), n = p.matches;
  return p.name + ', who had ' + (n === 1 ? 'one match' : numberWords(n) + ' matches') + (a === when(p.last.date) ? ' in ' + a : '') + ' and ' + (p.wins ? 'won ' + (p.wins === n && n > 1 ? 'all of them' : numberWords(p.wins)) : n === 1 ? 'lost it' : 'didn’t win one');
}

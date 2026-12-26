/**
 * Which of the paper's approved stories (paper-stories.ts) are true this week, with the facts each one prints (I522).
 * Numbers are the stories' own. A rule is stricter than its story's note where the words claim more than the note does:
 * a win because somebody was thrown out is never "beat", a draw ends a run, and a total needs the whole record.
 */
import { RENEW_BAR, type TitleReign, type Weekday } from '@payoff/engine';
import { venueOf } from './bill';
import { nightDate } from './civil';
import type { WeekReport } from './report';
import { beat, dayOf, loserOf, Memory, monthOf, paid, pairOf, runOf, sameMonth, townsIn, weeksBetween, wins, type House, type Row, type Top } from './paper-memory';
import { OFFICE_NEWS, ON_THE_AIR, PAPER_STORIES } from './paper-stories';
import { PEOPLE, type Facts } from './paper-tell';

export interface Cast {
  name(id: string): string;
  /** Who the crowd cheers for (face) or boos (heel); null when he changed sides this week, or nobody knows. */
  side(id: string): 'face' | 'heel' | null;
  woman(id: string): boolean;
}
export interface PaperWeek {
  rep: WeekReport;
  /** The weeks before it, oldest first. */
  earlier: readonly WeekReport[];
  cast: Cast;
  /** Who has held the belt, as the week left it. */
  lineage?: readonly TitleReign[];
  /** Another office's change of fortune this week, by the office's name and what caused it. */
  office?: { kind: string; cause: string; office: string };
  /** The December show's name. */
  classic: string;
}
export interface Fit { n: number; v: Facts; at?: number }

const HE = /\b(?:he|him|his|himself|man|he'd|he's)\b/i;
/** The hall by its own name, the way the town says it. */
const hallOf = (h: House): string => {
  const name = venueOf(h.townId ?? '', h.town).name.replace(`${h.town} `, '');
  return name === 'Memorial Hall' ? name : `The ${name}`;
};
const yearOf = (h: House): number => nightDate(h.week, h.day as Weekday).getUTCFullYear();

/** Everything the paper could truthfully lead with this week. */
export function storiesFor(x: PaperWeek): Fit[] {
  const { rep, cast, lineage = [] } = x, M = new Memory(x.earlier, rep), week = rep.week, fits: Fit[] = [];
  const { whole } = M, nights = M.nights(), now: Row[] = nights.flatMap((h) => h.rows);
  const { side } = cast, face = (id: string) => side(id) === 'face', heel = (id: string) => side(id) === 'heel';
  const say = (n: number, v: Record<string, string | number>, at?: { at: number }) => {
    const ids = PEOPLE.map((k) => v[k]).filter((id): id is string => typeof id === 'string');
    if (HE.test(PAPER_STORIES[n - 1]![1]) && ids.some(cast.woman)) return;
    fits.push({ n, v: { ...v, ...Object.fromEntries(PEOPLE.filter((k) => k in v).map((k) => [k, cast.name(v[k] as string)])) }, ...(at ? { at: at.at } : {}) });
  };
  /** Where and when, the two facts most stories print. */
  const on = (r: { town: string; day: string }) => ({ t: r.town, d: dayOf(r) });
  const allTowns = townsIn(nights), before = (r: { week: number }) => r.week < week, lastWeek = (r: { week: number }) => r.week === week - 1;

  // ---- The two in a main event, and everything between them --------------------------------------------------------
  const pairs = new Map<string, Row[]>();
  for (const h of nights) pairs.set(pairOf(h.top), [...(pairs.get(pairOf(h.top)) ?? []), h.top]);
  for (const mains of pairs.values()) {
    const { a: A, b: B } = mains[0]!, all = M.pair(A, B), was = all.filter(before), met = all.filter((r) => r.week === week), last = was.filter(lastWeek);
    const open = all.filter((r) => !r.w && r.f !== 'draw').length, draws = all.filter((r) => r.f === 'draw').length, sat = mains.find((r) => r.big), end = mains.at(-1)!;
    for (const [a, b] of [[A, B], [B, A]] as const) {
      const won = wins(all, a), lost = wins(all, b), wonOld = wins(was, a), lostOld = wins(was, b), stole = wins(all, a, 'dirty'), fair = wins(all, a, 'clean');
      const ab = { a, b };
      // Ten stolen wins over one man
      if (whole && stole >= 10 && wins(was, a, 'dirty') < 10) {
        const back = wins(all, b, 'dirty');
        if (back >= 5) { if (stole > back || (stole === back && a === A)) say(3, { ...ab, n: stole, m: back }, end); } else {
          if (heel(a)) say(1, { ...ab, n: stole }, end);
          if (face(a)) say(2, { ...ab, n: stole }, end);
          if (heel(a) && !lost) say(60, { ...ab, n: stole, m: all.length }, end);
          if (heel(a) && fair) say(61, { ...ab, n: stole, m: fair }, end);
        }
      }
      // The favorite is thrown out
      const out = mains.filter((r) => r.f === 'dq' && r.w === b);
      if (face(a) && out.length) {
        if (heel(b) && townsIn(out) >= 3) say(8, { ...ab, n: townsIn(out), m: paid(out) }, out.at(-1));
        if (heel(b) && out.length === 1 && mains.length >= 4 && townsIn(mains) === mains.length && mains.every((r) => r.w === b) && mains.some((r) => r.f === 'dirty')) say(56, { ...ab, n: mains.length - 1, m: mains.length }, out[0]);
        if (heel(b) && townsIn(out) >= 4 && townsIn(last) >= 4 && last.every((r) => r.f === 'dq' && r.w === a)) say(57, { ...ab, n: townsIn(out), m: townsIn(last) }, out.at(-1));
        const big = out.find((r) => r.big && r.att >= r.cap);
        if (big) say(58, { ...ab, ...on(big), n: big.att, m: big.min }, big);
        if (whole && was.length >= 5 && townsIn(out) >= 2 && !was.some((r) => r.f === 'dq' && r.w === b)) say(59, { ...ab, n: was.length, m: townsIn(out) }, out.at(-1));
      }
      // The favorite cheats
      const stolen = mains.filter((r) => r.f === 'dirty' && r.w === a);
      if (face(a) && stolen.length) {
        const theirs = wins(last, b, 'dirty'), clean = wins(was, a, 'clean'), big = stolen.find((r) => r.big);
        if (heel(b) && theirs >= 3 && wins(met, a, 'dirty') >= 3) say(22, { ...ab, n: theirs, m: wins(met, a, 'dirty') }, stolen.at(-1));
        if (heel(b) && townsIn(stolen) >= 3) say(23, { ...ab, n: townsIn(stolen), m: paid(stolen) }, stolen.at(-1));
        if (whole && clean >= 3 && townsIn(stolen) >= 2) say(68, { ...ab, n: clean, m: townsIn(stolen) }, stolen.at(-1));
        if (heel(b) && big) say(69, { ...ab, ...on(big), n: big.att }, big);
      }
      // The villain wins fair
      const honest = mains.filter((r) => r.f === 'clean' && r.w === a);
      if (heel(a) && face(b) && honest.length) {
        const big = honest.find((r) => r.big), end = honest.at(-1)!;
        if (whole && fair === 1 && won >= 4 && won === stole + 1) say(28, { ...ab, n: won, ...on(end) }, end);
        if (whole && fair >= 5) say(29, { ...ab, n: fair, ...on(end) }, end);
        if (big) say(74, { ...ab, ...on(big), n: big.att }, big);
        if (honest.length === nights.length && allTowns >= 4) say(75, { ...ab, n: allTowns }, end);
      }
      // The first fair win after all that
      const first = met.find((r) => r.w && r.f === 'clean');
      if (whole && first?.w === a && !was.some((r) => r.w && r.f === 'clean')) {
        const old = all.slice(0, all.indexOf(first)), ahead = wins(old, b), behind = wins(old, a), v = { ...ab, n: old.length, ...on(first) };
        if (old.length >= 6) {
          if (heel(a) && face(b) && !old.some((r) => r.f === 'draw')) say(119, v, first);
          if (face(a) && heel(b)) say(120, v, first);
          if (behind && ahead >= behind + 4 && lost > won && wins(all, a, 'clean') + wins(all, b, 'clean') === 1) say(121, { ...v, m: ahead, k: behind }, first);
        }
      }
      // Last week's loser wins them all back
      if (last.length >= 4 && met.length >= 4 && last.every((r) => r.w === b) && met.every((r) => r.w === a) && townsIn(met) === allTowns && townsIn(last) === townsIn(M.nights(week - 1)) && last.every(beat)) {
        const v = { ...ab, n: townsIn(last), m: townsIn(met) }, dirty = wins(met, a, 'dirty'), clean = wins(met, a, 'clean');
        // The first he's ever won off him isn't getting even (I546): they lead with that instead.
        const first = whole && was.length >= 8 && !wonOld && met.every(beat);
        if (first) say(175, { ...ab, ...on(met[0]!), n: was.length, m: townsIn(met), k: dirty }, met[0]);
        if (!first && dirty && clean && dirty + clean === townsIn(met)) say(127, { ...v, x: dirty, y: clean }, met.at(-1));
        if (!first && dirty === met.length) say(128, v, met.at(-1));
        if (wins(met, a, 'dq') === met.length) say(129, v, met.at(-1));
      }
      // Saturday breaks the tie
      if (whole && sat?.w === a) {
        const old = all.slice(0, all.indexOf(sat));
        if (all.at(-1) === sat && wins(old, a) === wins(old, b) && wins(old, a) >= 4) say(130, { ...ab, ...on(sat), n: wins(old, a) }, sat);
      }
      // An upset
      const mine = met.find((r) => r.w === a);
      if (whole && mine) { const old = all.slice(0, all.indexOf(mine)); if (!wins(old, a) && wins(old, b) >= 8) say(133, { ...ab, n: wins(old, b), ...on(mine) }, mine); }
      // Two rivals dead level
      if (whole && won === lost && all.length >= 8) {
        if (won >= 3 && stole === won && wins(all, b, 'clean') === won && face(a) && heel(b)) say(24, { ...ab, n: won }, end);
        const ahead = lostOld - wonOld;
        if (ahead >= 4 && wonOld) say(72, { ...ab, m: lostOld, k: wonOld, n: won, x: all.length }, end);
        if (a === A) {
          if (won >= 3) say(25, { ...ab, m: all.length, n: won, t: end.town }, end);
          if (draws > won && won && !open) say(70, { ...ab, n: all.length, m: won, k: draws }, end);
          if (won >= 4 && !all.some((r) => r.f === 'clean')) say(71, { ...ab, n: all.length, m: won }, end);
        }
      }
      // Many meetings, never a clean one
      if (whole && all.length >= 10 && Math.floor(all.length / 10) > Math.floor(was.length / 10) && !all.some((r) => r.w && r.f === 'clean')) {
        const back = wins(all, b, 'dirty'), out = all.filter((r) => r.f === 'dq').length;
        if (a === A && out > won + lost - out && out > 1) say(107, { ...ab, n: all.length, m: won + lost, k: out }, end);
        if (back >= 3 && (stole > back || (stole === back && a === A))) say(108, { ...ab, n: all.length, k: stole, m: back }, end);
        if (a === A && all.length >= 20 && won && lost) say(109, { ...ab, n: all.length, x: won, y: lost }, end);
      }
    }
    // A draw in the main event
    const drew = met.filter((r) => r.f === 'draw');
    if (drew.length) {
      if (met.length === drew.length && drew.map((r) => r.day).join() === 'Mon,Tue,Wed,Thu,Fri') say(52, { a: A, b: B }, drew.at(-1));
      const long = last[0]?.min ?? 0, short = met[0]!.min;
      if (last.length >= 3 && met.length >= 3 && met.length === drew.length && last.every((r) => r.f === 'draw' && r.min === long) && met.every((r) => r.min === short) && long > short) say(53, { a: A, b: B, n: long, m: short }, met.at(-1));
      if (sat?.f === 'draw' && sat.att >= sat.cap) say(98, { a: A, b: B, ...on(sat), n: sat.att, m: sat.min }, sat);
    }
    // A very short main event
    const quick = mains.filter((r) => r.w && r.min <= 9 && r.min > 1);
    for (const r of quick.slice(0, 1)) {
      const long = mains.filter((s) => !s.big && s.town !== r.town && s.min >= 2 * r.min && M.nights().find((h) => h.top === s)!.price === M.nights().find((h) => h.top === r)!.price).sort((s, u) => u.min - s.min)[0];
      if (!r.big && long) say(31, { a: A, b: B, ...on(r), m: r.min, u: long.town, n: long.min, e: dayOf(long), k: long.min - r.min }, r);
      const full = quick.find((s) => s.att >= s.cap), out = quick.find((s) => s.f === 'dq'), clean = quick.find((s) => s.f === 'clean');
      if (full) say(79, { a: A, b: B, ...on(full), n: full.att, m: full.min }, full);
      if (out) say(80, { a: loserOf(out), b: out.w!, ...on(out), m: out.min }, out);
      if (clean) say(82, { a: clean.w!, b: loserOf(clean), ...on(clean), m: clean.min }, clean);
      const two = quick.filter((s) => beat(s) && s.w === quick.find(beat)?.w).slice(0, 2);
      if (two.length === 2 && two[0]!.town !== two[1]!.town) say(81, { a: two[0]!.w!, b: loserOf(two[0]!), ...on(two[0]!), m: two[0]!.min, x: two[1]!.min, u: two[1]!.town, e: dayOf(two[1]!), k: two[0]!.min + two[1]!.min, n: 2 }, two[1]);
    }
    // A very long one
    for (const r of mains.filter((s) => s.min >= 30)) {
      if (r.f === 'draw') say(101, { a: A, b: B, ...on(r), m: r.min, n: r.att }, r);
      if (r.w && r.f === 'clean') say(102, { a: r.w, b: loserOf(r), ...on(r), n: r.att, m: r.min }, r);
      const short = mains.find((s) => s.w && s.w === r.w && s.min < 20);
      if (short) say(103, { a: r.w!, b: loserOf(r), ...on(r), m: r.min, u: short.town, e: dayOf(short), k: short.min }, r);
    }
    for (const r of mains) {
      // The same main event in the same town again
      const seen = all.filter((s) => s.main && s.town === r.town && (s.week < week || s.at <= r.at)), first = seen[0]!;
      if (whole && [4, 6, 8].includes(seen.length)) {
        const v = { a: A, b: B, ...on(r), n: seen.length };
        if (seen.every((s) => s.att >= s.cap)) say(32, v, r);
        else if (r.att < first.att * 0.85) say(33, { ...v, m: first.att, k: r.att }, r);
        else if (r.att > first.att * 1.15) say(34, { ...v, m: first.att, k: r.att }, r);
        if (r.w && seen.every((s) => s.w === r.w)) say(83, { ...v, a: loserOf(r), b: r.w, m: r.att }, r);
      }
      // A fine match in an empty hall
      if (r.stars >= 3.5 && r.att < 0.5 * r.cap) {
        const v = { a: A, b: B, ...on(r), n: r.att }, crowd = mains.find((s) => s.stars >= 0 && s.stars < r.stars && s.att >= 2.5 * r.att && s.town !== r.town);
        if (crowd && now.every((s) => s === r || s.stars < r.stars)) say(30, { ...v, e: dayOf(crowd), u: crowd.town, m: crowd.att }, r);
        say(76, { ...v, c: r.cap, m: r.cap - r.att }, r);
        say(77, { ...v, c: r.cap }, r);
        say(78, { ...v, m: r.cap - r.att }, r);
      }
      // A poor one in a full hall
      if (r.stars >= 0 && r.stars <= 1.75 && r.att >= r.cap) for (const n of [116, 117, 118]) say(n, { a: A, b: B, ...on(r), n: r.att, s: r.stars }, r);
    }
  }

  // ---- The towns ---------------------------------------------------------------------------------------------------
  for (const h of nights) {
    const { town: t, top } = h, all = M.visits(t), log = all.slice(0, all.indexOf(h)), prev = log.at(-1), v = { ...on(h) }, two = { a: top.a, b: top.b };
    const lately = log.filter((y) => y.week >= week - 10), low = lately.reduce<House | null>((m, y) => !m || y.att < m.att ? y : m, null);
    // A town fills up at last
    if (h.full && low && prev && low.att < 0.6 * low.cap && !prev.full) {
      const best = log.filter((y) => y.week <= week - 4 && y.att < 0.5 * y.cap && all.every((z) => z === y || z.stars < y.stars))[0];
      if (whole && best && !sameMonth(best, h)) say(16, { ...v, n: h.cap, g: monthOf(best, h), m: best.att }, h);
      if (low.att < 0.5 * low.cap && weeksBetween(low, h) >= 2) say(17, { ...v, n: weeksBetween(low, h), m: low.att, k: h.cap }, h);
      if (whole && week > 10 && !log.some((y) => y.full)) say(65, { ...v, n: h.cap, w: 10, m: low.att }, h);
      if (top.min > 1 && top.min <= 10) say(66, { ...v, ...two, n: h.cap, m: top.min }, h);
    }
    // The biggest house yet, and not full
    const old = log.reduce<House | null>((m, y) => !m || y.att > m.att ? y : m, null);
    if (whole && old && log.length >= 3 && !h.full && h.att > old.att * 1.05) {
      say(39, { ...v, n: h.att, m: h.cap - h.att }, h);
      const f = { ...v, n: h.att, g: monthOf(old, h), m: old.att, c: h.cap };
      if (!sameMonth(old, h) && h.cap - h.att < 100) say(88, f, h);
      if (!sameMonth(old, h) && h.att < 0.5 * h.cap) say(89, f, h);
      if (pairOf(old.top) === pairOf(top)) say(90, { ...v, ...two, n: h.att, m: old.att }, h);
    }
    // The house falls away
    if (prev && lately.length >= 2 && prev.att > 0.8 * prev.cap && h.att < 0.6 * prev.att) {
      if (pairOf(prev.top) === pairOf(top)) say(41, { ...v, ...two, m: prev.att, n: h.att }, h);
      else say(40, { ...v, ...two, p: prev.top.a, q: prev.top.b, m: prev.att, n: h.att, k: prev.week === week - 1 && prev.day === h.day && !prev.big ? 1 : 0 }, h);
      if (prev.stars >= 3) say(91, { ...v, m: prev.att, s: prev.stars, n: h.att }, h);
    }
    // A full house, night after night
    let run = 0;
    for (let k = all.indexOf(h); k >= 0 && all[k]!.full; k--) run++;
    if ([5, 10, 15].includes(run) && (whole || log.length >= run)) {
      const those = all.slice(all.indexOf(h) - run + 1, all.indexOf(h) + 1), kinds = new Set(those.map((y) => pairOf(y.top))).size;
      const first = log.find((y) => yearOf(y) === yearOf(h));
      if (run === 5) say(35, v, h); else say(36, { ...v, h: hallOf(h), n: run }, h);
      if (kinds >= 3) say(84, { ...v, c: h.cap, n: run, k: kinds }, h);
      if (whole && first && !those.includes(first) && first.att < 0.55 * first.cap) say(85, { ...v, c: h.cap, n: run, m: first.att }, h);
    }
  }
  if (allTowns >= 5) {
    const seats = nights.reduce((n, h) => n + h.cap, 0);
    if (nights.every((h) => h.full)) say(137, { n: allTowns, m: paid(nights) });
    const high = [...nights].sort((p, q) => q.att - p.att), top = high[0]!, low = high.at(-1)!;
    if (nights.length === allTowns && paid(nights) < 0.45 * seats) say(138, { n: allTowns, m: paid(nights), c: seats, x: top.att, t: top.town, y: low.att, u: low.town }, low);
  }

  // ---- The road's main event, week after week ------------------------------------------------------------------------
  const top = M.top(week), prev = M.top(week - 1);
  if (top) {
    const pick = { a: top.a, b: top.b }, tops = [...new Set(M.houses.map((h) => h.week))].filter((w) => w < week).map((w) => M.top(w)).filter((y): y is Top => !!y);
    const ran = tops.filter((y) => y.key === top.key), then = ran.at(-1), lead = top.rows.at(-1)!, both = M.pair(top.a, top.b), lastMain = both.filter((r) => r.main && before(r)).at(-1);
    if (prev && prev.key !== top.key) {
      const same = top.rows.flatMap((r) => { const o = prev.rows.find((y) => y.town === r.town); return o ? [{ r, o, up: r.att / Math.max(1, o.att) }] : []; }).sort((y, z) => z.up - y.up);
      const facts = (y: { r: Row; o: Row }) => ({ ...pick, p: prev.a, q: prev.b, ...on(y.r), n: y.o.att, m: y.r.att });
      if (then && then.week === lastMain?.week) {
        // An old main event comes back
        const gap = week - then.week, old = top.rows.flatMap((r) => { const o = then.rows.find((y) => y.town === r.town); return o ? [{ r, o, up: r.att / Math.max(1, o.att) }] : []; }).sort((y, z) => z.up - y.up), least = old.at(-1), most = old[0];
        if (gap === 2 && ran.length >= 3) say(13, pick, lead);
        if (gap >= 6 && least && least.up < 0.75 && !sameMonth(least.o, least.r)) say(14, { ...pick, ...on(least.r), g: monthOf(least.o, least.r), n: least.o.att, m: least.r.att }, least.r);
        if (gap >= 5 && most && most.up > 1.2 && !sameMonth(most.o, most.r)) say(15, { ...pick, ...on(most.r), g: monthOf(most.o, most.r), n: most.o.att, m: most.r.att }, most.r);
        if (gap >= 3 && gap <= 5 && ran.length >= 2) say(64, { ...pick, n: gap - 1 }, lead);
      } else if (!lastMain) {
        // A new main event
        const sold = same.find((y) => y.r.att >= y.r.cap && y.o.att >= y.o.cap), most = same[0], least = same.at(-1), level = same.find((y) => y.r.day === y.o.day && y.r.att !== y.o.att && Math.abs(y.up - 1) <= 0.03);
        if (sold) say(18, facts(sold), sold.r);
        if (most && most.up > 1.12) say(19, facts(most), most.r);
        if (least && least.up < 0.85) say(20, facts(least), least.r);
        if (level) say(21, facts(level), level.r);
      }
    }
    // Still on top, week after week
    let run = 1;
    while (tops.at(-run)?.key === top.key && tops.at(-run)!.week === week - run) run++;
    if ([4, 6, 8, 10].includes(run) && (whole || tops.some((y) => y.week === week - run))) {
      const first = tops.at(1 - run)!, a = wins(both, top.a) >= wins(both, top.b) ? top.a : top.b, b = a === top.a ? top.b : top.a, k = wins(both, a), y = wins(both, b), v = { a, b, n: run };
      say(43, { ...v, m: both.filter((r) => r.main && r.week > week - run).length }, lead);
      if (paid(top.rows) > 1.15 * paid(first.rows)) say(93, { ...v, m: paid(first.rows), k: paid(top.rows) }, lead);
      if (whole && y && k >= 5 * y && k + y === both.length) say(94, { ...v, m: both.length, k, x: y }, lead);
      if (whole && k === y + 1 && y >= 5) say(95, { ...v, m: both.length, k, x: y }, lead);
    }
    // The same winner two weeks running
    if (top.won && prev?.won === top.won) {
      const a = top.won, b = a === top.a ? top.b : top.a, p = a === prev.a ? prev.b : prev.a, those = M.pair(a, b).filter((r) => r.week >= week - 1), these = those.filter((r) => r.week === week), v = { a, b };
      if (p === b && those.every((r) => r.w === a)) {
        if (those.every(beat)) say(49, v, lead);
        if (these.every((r) => r.f === 'dq') && those.filter(lastWeek).every(beat)) say(50, { ...v, n: townsIn(these) }, lead);
        if (those.every((r) => r.f === 'dirty')) say(97, { ...v, n: those.length }, lead);
      }
      if (p !== b && top.rows.every(beat) && prev.rows.every(beat)) say(51, { a, b: p, p: b }, lead);
    }
  }

  // ---- One man at a time -------------------------------------------------------------------------------------------
  for (const id of new Set(now.flatMap((r) => [r.a, r.b]))) {
    const rs = M.of(id), old = rs.filter(before), mine = rs.filter((r) => r.week === week), other = (r: Row) => r.a === id ? r.b : r.a;
    // His first main event
    const mains = mine.filter((r) => r.main), first = mains[0];
    if (whole && week > 4 && first && !old.some((r) => r.main)) {
      const early = rs.slice(0, rs.indexOf(first)), W = wins(early, id), L = early.filter((r) => r.w && r.w !== id).length, lostAll = mains.every((r) => r.w && r.w !== id), wonAll = mains.every((r) => r.w === id), one = mains.every((r) => other(r) === other(first));
      const n = early.length, m = townsIn(mains), v = { a: id, b: other(first), ...on(first) };
      if (lostAll && L >= 20 && L > W * 1.5) say(4, { a: id, n: L, m: m > 1 ? m : 0, k: rs.filter((r) => r.w && r.w !== id).length }, first);
      if (lostAll && runOf(early, id, 1) >= 8 && rs.at(-1)!.w !== id) say(5, { ...v, n: runOf(early, id, 1) }, first);
      if (wonAll && m >= 3 && m === mains.length && n >= 40) say(6, { a: id, n, m }, first);
      if (lostAll && one && m >= 3 && m === mains.length && L > W && mains.every(beat)) say(7, { a: id, b: other(first), n, m }, first);
      if (first.w === id && first.f === 'dirty' && n >= 20) say(67, { ...v, n }, first);
    }
    // Long runs, and the nights they end
    for (const r of mine) {
      const up = rs.slice(0, rs.indexOf(r)), v = { a: id, b: other(r), ...on(r) }, down = runOf(up, id, -1), won = runOf(up, id, 1);
      if (r.w === id && down >= 12 && (whole || up.length > down)) say(r.f === 'clean' ? 113 : r.f === 'dirty' ? 114 : 115, { ...v, n: down }, r);
      if (r.w && r.w !== id && won >= 12 && (whole || up.length > won) && r.f !== 'dirty') say(r.f === 'dq' ? 131 : 132, { ...v, n: won }, r);
    }
    for (const way of [1, -1] as const) {
      const run = runOf(rs, id, way), was = runOf(old, id, way), hit = [15, 20, 30].some((k) => run >= k && !(run > mine.length && was >= k)), r = mine.at(-1)!;
      if (!hit || !(whole || rs.length > run)) continue;
      const win = rs.filter((y) => y.w === id).at(-1);
      if (way === 1) { if (heel(id)) say(134, { a: id, n: run }, r); if (face(id)) say(135, { a: id, n: run }, r); }
      else if (win) { if (!sameMonth(win, r)) say(125, { a: id, n: run, g: monthOf(win, r) }, r); } else if (whole) say(126, { a: id, n: run }, r);
    }
  }
  for (const r of now) if (!r.w && r.f === 'no_contest' && r.min > 1) say(136, { a: r.a, b: r.b, ...on(r), m: r.min, n: r.att }, r);
  // The best match since the doors opened
  const best = nights.map((h) => h.top).sort((y, z) => z.stars - y.stars)[0];
  if (whole && best && week > 8 && M.rows.every((r) => r === best || r.stars < best.stars)) {
    const v = { a: best.a, b: best.b, ...on(best), s: best.stars }, peak = Math.max(...M.rows.filter((r) => r !== best).map((r) => r.stars)), marks = M.rows.filter((r) => r !== best && r.stars === peak), old = marks[0]!;
    if (best.att < 0.7 * best.cap) say(122, { ...v, n: best.att, c: best.cap }, best);
    if (marks.length === 1 && peak > 0 && pairOf(old) === pairOf(best) && !sameMonth(old, best)) say(123, { ...v, x: peak, g: monthOf(old, best), u: old.town }, best);
    if (best.w && best.f === 'dq') say(124, { ...v, a: best.w, b: loserOf(best) }, best);
  }
  // Somebody is hurt
  if (rep.injured) {
    const id = [...new Set(now.flatMap((r) => [r.a, r.b]))].find((y) => cast.name(y) === rep.injured), rs = id ? M.of(id) : [], r = rs.at(-1);
    if (id && r && r.week === week && nights.some((h) => h.at > r.at)) {
      const v = { a: id, b: r.a === id ? r.b : r.a, ...on(r) };
      if (r.w === id && beat(r)) say(104, v, r);
      else if (r.main && r.w && r.w !== id) say(105, v, r);
      else if (whole && !r.main && rs.length >= 30) say(106, { ...v, n: rs.length }, r);
    }
  }

  // ---- Comings and goings ------------------------------------------------------------------------------------------
  for (const e of rep.rosterEvents ?? []) {
    const { id } = e, rs = M.of(id), n = rs.length, W = wins(rs, id), L = rs.filter((r) => r.w && r.w !== id).length, mains = rs.filter((r) => r.main), a = { a: id }, own = rs.filter((r) => r.week === week);
    if (whole && e.kind === 'hire') {
      if (!n) say(73, a);
      else if (n === own.length && n >= 4) { if (L === n) say(26, { ...a, n }, own.at(-1)); if (W === n) say(27, { ...a, d: dayOf(own[0]!) }, own.at(-1)); }
    }
    if (whole && e.kind === 'release') {
      const run = runOf(rs, id, 1), early = rs.slice(0, n - run);
      if (run >= 3 && early.length >= 8 && early.every((r) => r.w && r.w !== id)) say(44, { ...a, n: run, m: early.length });
      if (W >= 10 && L && W >= 2 * L) say(45, { ...a, n: W, m: n, k: L > 1 ? L : 0 });
      if (W >= 5 && W === L) say(46, { ...a, n: W });
      const to = new Set(rs.filter((r) => r.w && r.w !== id).map((r) => r.w)).size;
      if (L >= 10 && L >= 2 * W && to >= 2) say(47, { ...a, n: L, m: to });
      if (n >= 10) say(48, { ...a, n });
      if (mains.length >= 3 && n >= 20) say(96, { ...a, n, k: mains.length, x: wins(mains, id) || 'none' });
    }
    if (whole && e.kind === 'departure' && e.why === 'not_renewed' && n >= 15) {
      if (W > L && L) say(110, { ...a, n, m: W, k: L });
      if (L > W && rs.at(-1)!.week >= week - 1) say(111, { ...a, n, m: L });
      if (mains.length >= 10) say(112, { ...a, n, m: mains.length });
    }
    if (whole && e.kind === 'retirement' && e.age !== undefined && n >= 10) say(139, { ...a, n: e.age, m: n, k: mains.length > 1 ? mains.length : 0 });
    if (e.kind === 'returned') {
      const left = x.earlier.filter((r) => r.rosterEvents?.some((y) => y.id === id && y.kind === 'left_town')).at(-1), r = left && rs.find((y) => y.week === left.week && y.llt && y.w && y.w !== id), here = nights[0];
      if (r && here && !sameMonth(r, here)) say(42, { ...a, b: r.w!, g: monthOf(r, here) });
      if (r && here && whole) { const gone = rs.slice(0, rs.indexOf(r) + 1).filter((y) => y.w && y.w !== id); if (gone.length > 1 && gone.filter((y) => y.llt).length === 1 && rs.indexOf(r) === rs.filter(before).length - 1) say(92, { ...a, n: weeksBetween(r, here), k: weeksBetween(r, here), m: gone.length }); }
    }
  }
  // A feud ends, settled or not
  for (const f of rep.feudsEnded) {
    const all = M.rows.filter((r) => { const n = [cast.name(r.a), cast.name(r.b)]; return n.includes(f.a) && n.includes(f.b); }), end = all.at(-1);
    if (!end || all.some((r) => pairOf(r) !== pairOf(end))) continue;
    const g = monthOf(all[0]!, nights[0] ?? end), n = all.length, W = (id: string) => wins(all, id);
    if (f.how === 'blowoff') {
      if (end.week !== week || !end.big || !end.w || end.day !== 'Sat') continue;
      const a = end.w, b = loserOf(end), w = W(a), l = W(b), v = { a, b };
      if (heel(a) && face(b) && beat(end)) say(62, { ...v, ...on(end), m: end.min }, end);
      if (!whole || end.f !== 'clean') continue;
      if (w < l - 1) say(9, { ...v, g, n: w, m: l, k: w > 1 ? 1 : 0 }, end);
      if (w >= l + 5) say(10, { ...v, n: w }, end);
      if (!l) say(11, { ...v, n: w, m: n }, end);
      if (w === l + 1 && l) say(12, { ...v, g, n, m: l }, end);
      if (w === 1 && n >= 12 && !all.some((r) => r !== end && r.w && r.f === 'clean')) say(63, { ...v, n: n - 1, ...on(end) }, end);
      continue;
    }
    if (!whole) continue;
    const gone = [end.a, end.b].filter((id) => rep.rosterEvents?.some((e) => e.id === id && (e.kind === 'release' || e.kind === 'departure' || e.kind === 'retirement')));
    if (f.how === 'left' && gone.length === 1) {
      const id = gone[0]!, stay = id === end.a ? end.b : end.a;
      if (W(stay) > W(id)) say(54, { a: stay, b: id, n, m: W(stay), k: W(id) });
      if (W(id) > W(stay)) say(55, { a: id, b: stay, n: W(id), m: W(stay) });
    }
    const x = W(end.a), y = W(end.b), z = all.filter((r) => r.f === 'draw').length, v = { a: end.a, b: end.b, g, n, x, y, z };
    if ((f.how === 'apart' || f.how === 'dropped') && x + y + z === n) {
      if (n >= 12 && x > 1 && y > 1 && z > 1) say(99, v);
      if (n >= 8 && Math.abs(x - y) <= 1 && z !== 1) say(100, v);
    }
  }
  // Another office
  const region = /^the (.+) office$/i.exec(x.office?.office ?? '')?.[1], news = x.office && OFFICE_NEWS[x.office.cause];
  if (region && news) for (const n of x.office!.kind === 'rich' ? [37, 86] : [38, 87]) say(n, { o: region, c: news });

  // ---- The belt ----------------------------------------------------------------------------------------------------
  const reign = lineage.at(-1), held = lineage.at(-2), title = now.find((r) => r.belt?.to);
  if (title?.belt && reign) {
    const { belt } = title, a = belt.to!, b = title.a === a ? title.b : title.a, v = { a, b, ...on(title) }, ours = M.pair(a, b).filter((r) => r.belt), h = nights.find((y) => y.at === title.at)!;
    const since = (r: TitleReign) => r.won > 0 ? monthOf({ week: r.won, day: r.day }, title) : null, away = (r: TitleReign) => r.won > 0 && !sameMonth({ week: r.won, day: r.day }, title);
    if (belt.from !== belt.to) {
      if (lineage.length === 1 && beat(title)) { if (face(a)) say(140, v, title); if (heel(a)) say(141, v, title); }
      if (held && belt.from === held.holder && held.endedBy === 'lost') {
        const g = since(held), weeks = held.ended! - held.won, mine = lineage.filter((r) => r.holder === a), last = mine.at(-2), cards = h.top;
        if (g && title.f === 'dirty') say(142, { ...v, g }, title);
        if (beat(title) && !title.main && ![cards.a, cards.b].some((id) => id === a || id === b)) say(143, { ...v, p: cards.a, q: cards.b }, title);
        if (last?.endedBy === 'lost') say(144, { ...v, n: mine.length }, title);
        if (g && !held.defenses) say(145, { ...v, g }, title);
        if (weeks >= 15 && held.defenses) say(146, { ...v, n: weeks, m: held.defenses }, title);
        if (title.f === 'clean' && face(a) && heel(b)) say(147, v, title);
        if (held.from === a && away(held)) say(148, { ...v, g: g! }, title);
        if (g && title.classic) say(149, { ...v, g, c: x.classic }, title);
        const swaps = ours.filter((r) => r.belt!.from !== r.belt!.to).length;
        if (whole && ours.length >= 3 && swaps >= 2) say(159, { ...v, n: ours.length, m: swaps }, title);
      }
    } else if (reign.holder === a) {
      const kept = reign.defenses, g = since(reign);
      if (title.f === 'dq' && title.w === b) say(150, v, title);
      if (title.f === 'draw') say(151, { ...v, n: title.min }, title);
      if (title.w === a && beat(title)) {
        if (heel(a) && title.f === 'dirty') say(152, { ...v, n: kept }, title);
        if (heel(a) && face(b) && title.f === 'clean') say(153, v, title);
        if (kept >= 4 && away(reign)) say(154, { ...v, g: g!, n: kept }, title);
        if (h.full && title.stars >= 0 && title.stars <= 2) say(155, { ...v, n: h.att, s: title.stars }, title);
        const tries = ours.filter((r) => r.week > reign.won || r === title);
        if (M.since(reign.won) && tries.length >= 3) say(157, { ...v, n: tries.length }, title);
        if (reign.from === b && away(reign)) say(158, { ...v, g: g! }, title);
      }
    }
  }
  if (rep.champ?.kind === 'vacant' && reign?.endedBy === 'departed' && reign.won > 0 && reign.ended! - reign.won > 1 && rep.rosterEvents?.some((e) => e.id === reign.holder && e.why === 'not_renewed')) {
    say(156, { a: reign.holder, g: monthOf({ week: reign.won, day: reign.day }, nights[0] ?? { week, day: 'Mon' }), n: reign.ended! - reign.won });
  }

  // ---- Television --------------------------------------------------------------------------------------------------
  const { tv } = rep, show = tv?.episode, bar = RENEW_BAR;
  if (show && tv && !tv.network && !tv.slot && !tv.offer?.missing) {
    const past = x.earlier.flatMap((r) => r.tv?.episode ?? []), n = show.audience, form = tv.offer?.form ?? (show.bout ? 'match' : 'interview'), here = now.filter((r) => r.day === show.day && r.town === show.town);
    const bout = show.bout && here.find((r) => [r.a, r.b].map(cast.name).sort().join() === [show.bout!.a, show.bout!.b].sort().join()), ids = tv.offer?.names ?? (bout ? [bout.a, bout.b] : []);
    const at = bout ?? nights.find((h) => h.day === show.day && h.town === show.town), who = ids.slice(0, form === 'interview' ? 1 : 2), [a, b] = who, words = ON_THE_AIR[form];
    if (at && words && a && (b || form === 'interview') && (form === 'match') === !!bout) {
      const said = (k: 0 | 1) => words[k].replace('{a}', cast.name(a)).replace('{b}', b ? cast.name(b) : ''), two = { a, ...(b ? { b } : {}) }, v = { ...on(at), m: bar, n }, near = (y: number) => Math.round(y * 10) !== Math.round(bar * 10);
      if (whole && !past.length && near(n)) say(n >= bar ? 160 : 161, { ...v, ...two, c: said(0) }, at);
      const best = Math.max(0, ...past.map((e) => e.audience)), least = Math.min(...past.map((e) => e.audience)), more = Math.round(n * 10) > Math.round(best * 10);
      if (whole && past.length >= 5 && more && n >= bar && !show.bout) say(166, { ...v, ...two, c: said(0), m: best }, at);
      if (whole && past.length >= 6 && Math.round(n * 10) < Math.round(least * 10)) say(170, { ...v, ...two, c: said(1) }, at);
      if (past.length >= 3 && n < bar && near(n) && past.slice(-2).every((e) => e.audience < bar) && past.at(-3)!.audience >= bar) say(172, { ...v, ...two, c: said(1), x: past.at(-2)!.audience, y: past.at(-1)!.audience }, at);
      if (form === 'interview' && !show.bout && n >= bar + 2) say(169, { ...v, a }, at);
      if (form === 'brawl' && n < bar - 5) say(173, { ...v, ...two }, at);
      if (bout?.w && beat(bout)) {
        const f = { ...v, a: bout.w, b: loserOf(bout), s: bout.stars };
        if (whole && past.length >= 5 && more && n >= bar) say(167, { ...f, m: best }, bout);
        if (bout.stars >= 0 && bout.stars <= 2.5 && n >= bar) say(168, f, bout);
        if (bout.stars >= 3.5 && n < bar && near(n)) say(171, f, bout);
        if (reign && !reign.ended && reign.holder === loserOf(bout) && !bout.belt && (reign.won < week)) say(174, f, bout);
      }
    }
  }
  const verdict = tv?.review;
  if (verdict?.kind === 'renewal' && !tv?.network && Math.round(verdict.score * 10) !== Math.round(verdict.bar * 10)) {
    const { score, bar: m } = verdict, n = Math.min(6, verdict.episodes), shows = x.earlier.filter((r) => r.tv?.episode).length + (show ? 1 : 0), v = { n, m };
    if (verdict.ok && score < m + 0.7) say(162, { ...v, k: score });
    if (verdict.ok && score > m + 2.5) say(163, { ...v, k: score });
    if (whole && !verdict.ok && score > m - 1) say(164, { ...v, k: shows, x: score });
    if (whole && !verdict.ok && score < m - 1.5) say(165, { ...v, k: shows, x: score });
  }
  return fits;
}

/**
 * A raise letter from each wrestler (I544, backlog 243): what he can point to, from the matches he worked in the last four
 * weeks, and the line he writes about it. A fact he hasn't got is never written, two letters in one week don't make the same
 * case while either has another, and a man left waiting doesn't send the same letter again while he has another. Pure.
 */
import { pickIndex } from '@payoff/media';
import { numberWords } from './paper-tell';

/** When a night was, as a letter dated this Monday says it: `ago` in weeks. */
export const letterNight = (day: string, date: string, ago: number): string => (ago > 1 ? `on ${date}` : `${/^(Mon|Tues|Wednes)day$/.test(day) ? 'last' : 'on'} ${day}`);
/** One match he worked, as the letter needs it. `when` is said by letterNight. */
export interface AskNight { readonly week: number; readonly when: string; readonly town: string; readonly attendance: number; readonly capacity: number; readonly main: boolean; readonly minutes: number; readonly won: boolean; readonly lost: boolean; /** He lost it by being thrown out. */ readonly thrown: boolean; readonly foe: { readonly id: string; readonly name: string } }
export interface AskFacts {
  readonly champ: boolean; /** He worked here before these four weeks too: a run that fills them began earlier, and isn't counted. */ readonly before?: boolean; readonly nights: number; readonly mains: number; readonly thrown: number;
  /** The month the pay fell behind; '' while it's recent. */ readonly since: string;
  /** The last hall he sold out from the top of the card. */ readonly full?: { readonly town: string; readonly when: string };
  /** His run, from his last match back. */ readonly won?: number; readonly lost?: number;
  /** The one opponent he's had, night after night. */ readonly foe?: { readonly name: string; readonly nights: number; readonly paidMore: boolean };
  readonly long?: { readonly foe: string; readonly minutes: number; readonly town: string; readonly when: string };
}
const AT = { RUN: 6, FOE: 6, LONG: 25, THROWN: 4, MAINS: 4, NIGHTS: 8 };

/** `worked` is his four weeks in order, the first match first. */
export function factsOf(worked: readonly AskNight[], o: { champ: boolean; since: string; pay: number; payOf: (id: string) => number; before?: boolean }): AskFacts {
  const back = [...worked].reverse(), run = (on: (n: AskNight) => boolean) => ((k) => (k < 0 ? back.length : k))(back.findIndex((n) => !on(n)));
  const last = back[0], full = back.find((n) => n.main && n.attendance >= n.capacity), won = run((n) => n.won), lost = run((n) => n.lost);
  const same = last ? run((n) => n.foe.id === last.foe.id) : 0, long = back.reduce<AskNight | null>((a, n) => (n.minutes >= AT.LONG && n.minutes > (a?.minutes ?? 0) ? n : a), null);
  return { champ: o.champ, since: o.since, ...(o.before ? { before: true } : {}), nights: worked.length, mains: worked.filter((n) => n.main).length, thrown: worked.filter((n) => n.thrown).length,
    ...(full ? { full: { town: full.town, when: full.when } } : {}), ...(won >= AT.RUN ? { won } : {}), ...(lost >= AT.RUN ? { lost } : {}),
    ...(last && same >= AT.FOE ? { foe: { name: last.foe.name, nights: same, paidMore: o.payOf(last.foe.id) > o.pay } } : {}),
    ...(long ? { long: { foe: long.foe.name, minutes: long.minutes, town: long.town, when: long.when } } : {}) };
}

type Line = (f: AskFacts) => string | false | undefined;
const n = numberWords, N = (k: number) => ((t) => t.charAt(0).toUpperCase() + t.slice(1))(n(k));
/** A run that fills the four weeks, for a man who was here before them. */
const whole = (f: AskFacts, run: number): boolean => !!f.before && run === f.nights;
/** What he can point to, the strongest first, each said a few ways. A line gives nothing when it isn't true of him. */
const CASES: readonly (readonly Line[])[] = [
  [(f) => f.champ && "I carry the belt, and I'm paid like I carry the bags.", (f) => f.champ && "The champion shouldn't have to ask. I'm asking."],
  [(f) => f.full && `You sold every seat in ${f.full.town} ${f.full.when} with my name on top. Some of that was me.`, (f) => f.full && `There wasn't a seat left in ${f.full.town} ${f.full.when}, and I was the main event. I'd like to be paid like somebody noticed.`],
  [(f) => f.foe?.paidMore && `${whole(f, f.foe.nights) ? `That's four weeks with nobody but ${f.foe.name}` : `That's ${n(f.foe.nights)} nights running with ${f.foe.name}`}. I found out what ${f.foe.name} makes, and that's why I'm writing.`, (f) => f.foe && `${whole(f, f.foe.nights) ? `I've wrestled nobody but ${f.foe.name} for four weeks` : `I've wrestled ${f.foe.name} ${n(f.foe.nights)} nights running`}. By now even ${f.foe.name} says I'm underpaid.`],
  [(f) => !!f.lost && `I've lost ${whole(f, f.lost) ? 'every match for four weeks' : `my last ${n(f.lost)}`} because you asked me to. Losing that often ought to pay better.`, (f) => !!f.lost && `${whole(f, f.lost) ? 'Four weeks of nothing but losses' : `${N(f.lost)} losses in a row`}. I'll lie down for anybody you like, but not at this price.`],
  [(f) => !!f.won && `${whole(f, f.won) ? "I haven't lost in four weeks" : `I've won ${n(f.won)} straight`}, and I'm still paid like the ones who lost.`, (f) => !!f.won && `${whole(f, f.won) ? "I've won every match for four weeks" : `That's ${n(f.won)} wins in a row`}. I'll stop counting when the pay catches up.`],
  [(f) => f.long && `I went ${n(f.long.minutes)} minutes with ${f.long.foe} in ${f.long.town} ${f.long.when}. I want to be paid for all ${n(f.long.minutes)}.`, (f) => f.long && `${N(f.long.minutes)} minutes with ${f.long.foe} in ${f.long.town} ${f.long.when}. My back says that's worth more than I'm getting.`],
  [(f) => f.thrown >= AT.THROWN && `You've had me thrown out of ${n(f.thrown)} matches in four weeks. I don't mind the walk, but it ought to pay.`, (f) => f.thrown >= AT.THROWN && `I got thrown out ${n(f.thrown)} times in the last four weeks, and every time it was your idea. That's work. I want a raise.`],
  [(f) => f.mains >= AT.MAINS && `I've been in your main event ${n(f.mains)} nights in the last four weeks. I want to be paid for it.`, (f) => f.mains >= AT.MAINS && `You've put me on last ${n(f.mains)} nights in four weeks. Pay me like you meant it.`],
  [(f) => f.nights >= AT.NIGHTS && `I worked ${n(f.nights)} nights for you in the last four weeks. I want a raise.`, (f) => f.nights >= AT.NIGHTS && `${N(f.nights)} nights in four weeks. I'm not complaining about the work. I'm complaining about the pay.`,
    (f) => f.nights >= AT.NIGHTS && `You've had me in the ring ${n(f.nights)} nights in four weeks. My car gets more rest than I do. I want a raise.`],
  [() => "I could make more than this somewhere else, and I'd rather not pack. I want a raise.", () => "I asked around about what I'm worth. You might have asked first.", () => 'I know what the others are getting. I want a raise.', () => "I don't like writing these, and you don't like reading them. A raise would fix it for both of us.", () => 'I want a raise.'],
];
const SINCE: readonly ((month: string) => string)[] = [(m) => `I've been short since ${m}.`, (m) => `It's been this way since ${m}.`, (m) => `I've been patient since ${m}.`];

/** One man never argues his case. */
export const WEASEL = 'You know what I draw. I want a raise.';
/** The same line with other figures in it: half its words or more. */
function alike(a: string, b: string): boolean {
  const x = a.split(' '), left = b.split(' '), most = Math.max(x.length, left.length);
  return x.filter((w) => { const at = left.indexOf(w); if (at < 0) return false; left.splice(at, 1); return true; }).length * 2 >= most;
}
/** Everybody's letter for one week, by wrestler. `men` in the order they lie on the desk; `before` is what each wrote the last few times, the latest first. */
export function raiseLetters(men: ReadonlyArray<{ id: string; name: string; facts: AskFacts; before?: readonly string[] }>, week: number): Map<string, string> {
  const said = new Map<string, number>(), months = new Set<number>(), out = new Map<string, string>();
  for (const { id, name, facts, before = [] } of men) {
    if (name === 'The Weasel') { out.set(id, WEASEL); continue; }
    const from = pickIndex(`${id}/${week}`, 60);
    const told = before.map((t) => SINCE.reduce((x, s) => x.replace(` ${s(facts.since)}`, ''), t));
    // The least used case, then the strongest: a case made twice this week, or a line he has sent before, is worse than a weaker one.
    const sent = (text: string) => { const at = told.findIndex((t) => alike(t, text)); return at < 0 ? 0 : 700 - 40 * Math.min(at, 8); };
    let best: { key: string; text: string; cost: number } | null = null;
    CASES.forEach((lines, k) => lines.forEach((_, j) => {
      const at = (from + j) % lines.length, text = lines[at]!(facts), key = `${k}/${at}`;
      if (!text) return;
      const cost = 1000 * (said.get(key) ?? 0) + (k === 0 ? 0 : 100 * (said.get(`${k}`) ?? 0)) + sent(text) + 10 * k + j;
      if (!best || cost < best.cost) best = { key, text, cost };
    }));
    const { key, text } = best!;
    for (const x of [key, key.split('/')[0]!]) said.set(x, (said.get(x) ?? 0) + 1);
    const month = facts.since && !before.some((t) => t.includes(` since ${facts.since}.`)) ? [0, 1, 2].map((j) => (from + j) % SINCE.length).find((j) => !months.has(j)) : undefined;
    if (month !== undefined) months.add(month);
    out.set(id, month === undefined ? text : `${text} ${SINCE[month]!(facts.since)}`);
  }
  return out;
}

/** Whose letter lies on top: the champion's, then the sore ones, then the rest as they stand on the roster. */
export const orderAsking = <T extends { readonly champ: boolean; readonly sore: boolean }>(men: readonly T[]): T[] =>
  [...men].sort((a, b) => Number(b.champ) - Number(a.champ) || Number(b.sore) - Number(a.sore));

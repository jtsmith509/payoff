/**
 * Feud premises on the page (D178, the leverage plan's slice 1b): the booker's words for a premise's fit, its route,
 * what stalls it and the payoff the crowd wants; how a bout's winner and finish read against it; the poster's tagline and
 * the Courier's headline; and the week's premise desk, the owner's choices merged into the cards. Pure: no DOM or
 * storage, tested directly. The rules are the engine's (`readPremise`, `premiseWeek`, `premisePaidOff`); this says them.
 */
import {
  PREMISE_KINDS, PREMISE_OPEN, PREMISE_PAYOFF, PREMISE_ROUTE, PREMISE_STALL, PREMISE_TITLE, pairKey, premisePaidOff, premiseWeek, readPremise,
  type BookerRosterEntry, type BookerView, type FinishType, type PremiseChoice, type PremiseFit, type PremiseKind, type PremiseRead,
  type PremiseSubject, type ProgramPremise, type SimEvent, type WeekCards,
} from '@payoff/engine';
import { timesWords } from './paper-tell';
import type { MatchLine } from './report';

export const FIT_WORD: Readonly<Record<PremiseFit, string>> = { strong: 'Strong fit', fair: 'Fair fit', weak: 'Weak fit' };

/** What a premise reads about a wrestler, from the booker's view: his estimates, public records and billed weight. */
export const subjectOf = (r: BookerRosterEntry): PremiseSubject => ({
  id: r.id, alignment: r.alignment, starPower: r.starPower, careerMatches: r.careerMatches,
  est: { physicality: r.est.physicality, storytelling: r.est.storytelling },
  ...(r.weightLb !== undefined ? { weightLb: r.weightLb } : {}), ...(r.division === 'women' ? { women: true } : {}),
});

/** The booker's read of every premise for a pair, in the order he offers them; null when either isn't on his roster. */
export function premiseReads(view: BookerView, a: string, b: string): PremiseRead[] | null {
  const x = view.roster.find((r) => r.id === a), y = view.roster.find((r) => r.id === b);
  if (!x || !y) return null;
  return PREMISE_KINDS.map((k) => readPremise(k, subjectOf(x), subjectOf(y), view.premises === 2 ? 2 : 1));
}

/** The pair a premise reads, by role: the favoured (underdog, talker, prospect) and the other (big man, other, veteran). */
const roles = (read: Pick<PremiseRead, 'favoured'>, a: string, b: string) => ({ fav: read.favoured, other: read.favoured === a ? b : a });

/** Why it fits or doesn't, in the booker's words: one sentence per reason. */
export function fitWhy(read: PremiseRead, a: string, b: string, name: (id: string) => string): string[] {
  const { fav, other } = roles(read, a, b), F = name(fav), O = name(other);
  return read.reasons.map((r) => {
    switch (r) {
      case 'size_gap': return `${O} has the size on ${F}.`;
      case 'no_size_gap': return `There isn't enough size between them for the crowd to see it.`;
      case 'big_reputation': return `${O} has the bigger name, so ${F} beating ${O} would be an upset.`;
      case 'small_reputation': return `${F} is already the bigger name, so it isn't much of an upset.`;
      case 'underdog_face': return `${F} is a face the crowd will get behind.`;
      case 'underdog_heel': return `${F} is a heel: the crowd won't root for the underdog.`;
      case 'hero_size': return `${F} has the size on ${O}, so ${O} has to steal every win.`;
      case 'heel_name': return `${O} has the bigger name, and the crowd wants to see it taken away.`;
      case 'hero_name': return `${F} is already the bigger name, so there isn't much of ${O} to cut down.`;
      case 'two_talkers': return `Both of them can talk, so ${F} and ${O} can carry an argument week to week.`;
      case 'talker_vs_worker': return `${F} can talk, and ${O} works well enough to answer in the ring.`;
      case 'one_talker': return `${F} can talk, but ${O} can't hold up the other end.`;
      case 'no_talker': return `Neither of them can carry it on the microphone.`;
      case 'veteran_newcomer': return `${O} is a veteran and ${F} a newcomer: the crowd wants to see the newcomer earn it.`;
      case 'veteran_midcareer': return `${O} is a veteran, but ${F} isn't new, so it's less of a passing of the torch.`;
      case 'no_veteran': return `Neither of them is a veteran yet.`;
      case 'two_veterans': return `Both of them are veterans: there's no prospect to put over.`;
    }
  });
}

/** How to book it, what stalls it and the payoff the crowd wants, with the pair's names. */
export function premiseGuide(read: Pick<PremiseRead, 'kind' | 'favoured'>, a: string, b: string, name: (id: string) => string): { route: string; stall: string; payoff: string } {
  const { fav, other } = roles(read, a, b), F = name(fav), O = name(other);
  switch (read.kind) {
    case 'size': return {
      route: `Neither wins clean yet: a dirty finish, a DQ or a draw keeps it going.`,
      stall: `${O} winning clean two weeks running, or ${F} winning clean before the payoff.`,
      payoff: `${F} wins clean at the blowoff.`,
    };
    case 'lastWord': return {
      route: `A promo between them on the loop card most weeks.`,
      stall: `Two weeks running with no promo between them.`,
      payoff: `A clean finish at the blowoff settles the argument, whoever wins.`,
    };
    case 'oldGuard': return {
      route: `${O} makes ${F} earn it: ${O}'s wins and narrow results.`,
      stall: `${F} beating ${O} clean before the payoff.`,
      payoff: `${F} wins clean at the blowoff.`,
    };
  }
}

/** What the fit does to the opening week, by level: numbers on Easy, words otherwise; null for a fair fit. */
export function openingWords(fit: PremiseFit, easy: boolean): string | null {
  if (fit === 'fair') return null;
  const pct = Math.round(Math.abs(PREMISE_OPEN[fit] - 1) * 100);
  if (fit === 'strong') return easy ? `A strong fit opens stronger: its first week builds ${pct}% more heat.` : 'A strong fit opens stronger: the crowd buys it from the first week.';
  return easy ? `A weak fit opens weaker: its first week builds ${pct}% less heat. It can still be built from there.` : 'A weak fit opens weaker: the crowd takes a while to buy it. It can still be built from there.';
}

/** How a bout's result reads against a running premise: on its route, a stall, neither, or at a blowoff the payoff or not. */
export type OptionMark = 'route' | 'stall' | 'neither' | 'payoff' | 'nopayoff';

/** The mark for one winner and finish on a premise feud's bout (`segment`: the pair has a promo between them this week). */
export function optionMark(p: ProgramPremise, winner: string, finish: FinishType, blowoff: boolean, segment: boolean): OptionMark {
  if (blowoff) return premisePaidOff(p, { winner, finish, blowoff: true }) ? 'payoff' : 'nopayoff';
  return premiseWeek(p, { matches: [{ winner, finish, blowoff: false }], segment }).verdict;
}

/** A mark in words, by level: Easy gives the heat effect, Normal says it; Hard gets none (the booker's line instead). */
export function markWords(m: OptionMark, title: string, easy: boolean): string {
  switch (m) {
    case 'route': return easy ? `on ${title}'s route: this week's heat × ${PREMISE_ROUTE}` : `keeps ${title} on its route`;
    case 'stall': return easy ? `stalls ${title}: this week's heat × ${PREMISE_STALL}` : `stalls ${title}`;
    case 'neither': return easy ? `neither builds nor stalls ${title}` : `doesn't move ${title}`;
    case 'payoff': return easy ? `the payoff the crowd wants: the winner takes ${Math.round(PREMISE_PAYOFF * 100)}% more Drawing Power` : 'the payoff the crowd wants';
    case 'nopayoff': return `not the payoff the crowd wants`;
  }
}

/** A line's first letter in capitals, for a name that opens a sentence ("the Giant" → "The Giant"). */
const opening = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);

export function boutPremise(read: Pick<PremiseRead, 'kind' | 'favoured'>, a: string, b: string, name: (id: string) => string, blowoff: boolean): string {
  const guide = premiseGuide(read, a, b, name);
  return opening(blowoff ? guide.payoff : guide.route);
}

/** How somebody has been doing with us: the last ten bouts somebody won (I516). */
export interface Form { won: number; of: number }
export function formOf(id: string, reports: readonly { nights: readonly { matches: readonly MatchLine[] }[] }[], last = 10): Form {
  let won = 0, of = 0;
  for (let r = reports.length - 1; r >= 0; r--) for (let n = reports[r]!.nights.length - 1; n >= 0; n--) for (const m of reports[r]!.nights[n]!.matches) {
    if (of === last || !m.winner || !m.ids?.includes(id)) continue;
    of++;
    if ((m.winnerId ?? m.ids[m.winner === m.a ? 0 : 1]) === id) won++;
  }
  return { won, of };
}
const FORM = { ENOUGH: 5, WINNING: 0.7 };

/**
 * The handbill and poster's lines for a premise feud's bout, best first. A bill takes the first line no bout above it
 * has used, so two feuds sold on the same premise never read alike (I324). "Who finally stops him?" is for somebody who
 * has been winning (I516): the premise is cast on size and names, not on results.
 */
export function premiseTaglines(p: Pick<ProgramPremise, 'kind' | 'favoured'>, a: string, b: string, name: (id: string) => string, form?: (id: string) => Form): string[] {
  const { fav, other } = roles(p, a, b), F = name(fav), O = name(other), f = p.kind === 'size' ? form?.(other) : undefined;
  if (f && (f.of < FORM.ENOUGH || f.won < f.of * FORM.WINNING)) return [
    `Will ${O} get what's coming?`, `${opening(F)} has a score to settle with ${O}.`, `${opening(F)} asked for ${O}. Tonight ${F} gets the match.`, `${opening(O)} has had plenty to say about ${F}. Come and hear the answer.`];
  if (f && f.won < f.of) return premiseTaglines(p, a, b, name).filter((x) => !/has run through everyone/.test(x));
  switch (p.kind) {
    case 'size': return [`Can anyone cut ${O} down to size?`, `Who finally stops ${O}?`, `${opening(O)} has run through everyone. Is ${F} the one?`, `${opening(F)} says ${O}'s luck runs out tonight.`];
    case 'lastWord': return ['Who gets the last word?', "They've said plenty. Tonight it's settled in the ring.", 'Words are cheap. Who backs them up?', 'One of them eats those words tonight.'];
    case 'oldGuard': return [`Can ${F} get past the old guard?`, `${opening(O)} has seen kids like ${F} before.`, 'The young lion against the old pro.', `Has ${O} got one more good night left?`];
  }
}

/** The handbill and poster's first line for a premise feud's bout. */
export function premiseTagline(p: Pick<ProgramPremise, 'kind' | 'favoured'>, a: string, b: string, name: (id: string) => string): string {
  return premiseTaglines(p, a, b, name)[0]!;
}

/** The clipping under that headline (I516): the town, the time and one dry remark, in three wordings. A stall has no payoff to time. */
function clipping(kind: PremiseKind, what: { paidOff: boolean } | 'stall' | 'early', x: { F: string; O: string; W: string; L: string; at: { town: string; minutes: number; variant: number; wins?: number } }): string {
  const { F, O, W, L, at } = x, T = at.town, M = `${at.minutes} minute${at.minutes === 1 ? '' : 's'}`;
  // The question was who could beat him, and somebody has, before the night it was being saved for (I534).
  if (what === 'early') return [
    (at.wins ?? 1) > 1 ? `${opening(F)} beat ${O} clean ${timesWords(at.wins!)} this week. I'd been told to save my money for the first one.` : `It happened in ${T}, after ${M}, and it was clean. I'd been told to save my money for a bigger night.`,
    `The question was whether anybody could. ${opening(F)} answered it in ${T}, and now nobody has to buy a ticket to find out.`,
    `${opening(F)} beat ${O} in ${T} in ${M}, and nobody cheated. I don't know what they'll put on the poster now.`,
  ][at.variant % 3]!;
  const lines = what === 'stall' ? {
    size: [`The fans who came to see ${F} do it went home doubting it will ever happen.`, 'Some of them had bought the ticket to see it. They\'ll be asked to buy another.'],
    lastWord: ['The argument that filled the halls has gone quiet, and the crowd has noticed.', 'People paid to hear an argument. This week they got a wrestling match.'],
    oldGuard: [`The crowd wanted ${F} to earn it; they got the ending before the story.`, `It was meant to take ${F} a good while longer than that.`],
  }[kind] : !what.paidOff ? ['The feud is over, but not the way the crowd wanted it to end.', `It's finished, after ${M} in ${T}, and I couldn't find anybody who was pleased about it.`, `${T} had waited weeks for this, and is still waiting.`] : {
    size: [`It took ${F} ${M} in ${T}, and it was clean. ${opening(O)} had no complaint to make, and made several.`, `${opening(F)} beat ${O} clean in ${T}. The referee has had harder nights.`, `${M} in ${T}, and nothing behind the referee's back. ${opening(F)} beat ${O} fair.`],
    lastWord: [`${opening(W)} won it clean in ${T} after ${M}. ${opening(L)} has been asked for a reply and is still thinking.`, `They had said everything already. ${opening(W)} needed ${M} in ${T} to end the conversation.`, `${opening(W)} beat ${L} clean in ${T}. ${opening(L)} is free to have the last word next time.`],
    oldGuard: [`${opening(O)} made ${F} work ${M} for it in ${T}, and then ${F} won it clean.`, `${opening(F)} beat ${O} clean in ${T}. ${opening(O)} has beaten a good many newcomers, and knew what was happening.`, `Clean, in ${M}, in ${T}. ${opening(O)} will be asked about it, and so will ${F}, for different reasons.`],
  }[kind];
  return lines[at.variant % lines.length]!;
}

/** The Courier's headline and line after a premise feud's blowoff, a stalled week, or (`early`) the big man already beaten clean. */
export function premiseHeadline(p: Pick<ProgramPremise, 'kind' | 'favoured'>, a: string, b: string, what: { paidOff: boolean; winner: string | null } | 'stall' | 'early', name: (id: string) => string,
  at?: { town: string; minutes: number; /** Which wording, so two in one week never read alike. */ variant: number; /** The clean wins behind `early`. */ wins?: number }): { headline: string; body: string } {
  const { fav, other } = roles(p, a, b), F = name(fav), O = name(other);
  if (at) return { headline: premiseHeadline(p, a, b, what, name).headline, body: clipping(p.kind, what, { F, O, at, W: typeof what === 'string' || !what.winner ? F : name(what.winner), L: typeof what === 'string' || !what.winner ? O : name(what.winner === a ? b : a) }) };
  if (what === 'early') return { headline: `${F} has already cut ${O} down to size`, body: `${opening(F)} beat ${O} clean, and nobody has to buy a ticket to see whether it can be done.` };
  if (what === 'stall') {
    switch (p.kind) {
      case 'size': return { headline: `Is anyone left to cut ${O} down to size?`, body: `The fans who came to see ${F} do it went home doubting it will ever happen.` };
      case 'lastWord': return { headline: `Not a word between ${F} and ${O}`, body: `The argument that filled the halls has gone quiet, and the crowd has noticed.` };
      case 'oldGuard': return { headline: `${F} beats ${O} already`, body: `The crowd wanted ${F} to earn it; they got the ending before the story.` };
    }
  }
  const W = what.winner ? name(what.winner) : null;
  if (what.paidOff) {
    switch (p.kind) {
      case 'size': return { headline: `${F} cuts ${O} down to size`, body: `A clean win, the one the crowd paid to see, and the town will talk about it for weeks.` };
      case 'lastWord': return { headline: `${W ?? F} has the last word`, body: `After weeks of talk, a clean finish settled it, and the crowd went home satisfied.` };
      case 'oldGuard': return { headline: `${F} gets past the old guard`, body: `${O} made ${F} earn it, then put ${F} over clean: the crowd saw a new star made.` };
    }
  }
  return { headline: `${F} and ${O}: not the ending they came for`, body: `The feud is over, but not the way the crowd wanted it to end.` };
}

/** The owner's premise choices this week (D178): a kind, or 'none' to clear the booker's pick, by pair key. */
export interface PremiseDesk { week: number; set: Record<string, PremiseKind | 'none'> }

export function validDesk(x: unknown): x is PremiseDesk {
  if (!x || typeof x !== 'object') return false;
  const d = x as { week?: unknown; set?: unknown };
  return typeof d.week === 'number' && !!d.set && typeof d.set === 'object' && !Array.isArray(d.set)
    && Object.entries(d.set as Record<string, unknown>).every(([k, v]) => /^[^|]+\|[^|]+$/.test(k) && (v === 'none' || (PREMISE_KINDS as readonly unknown[]).includes(v)));
}

/**
 * The cards with the owner's premise choices for the week (D178): his kind replaces the booker's for that pair, 'none'
 * clears it, and the rest of the booker's picks stand. Pairs he chose that the cards don't book stay on them: the session
 * drops a premise whose pair isn't booked when the week runs, so building the card around the pair later keeps it.
 */
export function deskCards(cards: WeekCards, desk: PremiseDesk | undefined, week: number): WeekCards {
  if (!desk || desk.week !== week || !Object.keys(desk.set).length) return cards;
  const out = new Map<string, PremiseChoice>();
  for (const p of cards.premises ?? []) out.set(pairKey(p.a, p.b), p);
  for (const [k, v] of Object.entries(desk.set)) {
    const [a, b] = k.split('|') as [string, string];
    if (v === 'none') out.delete(k);
    else out.set(k, { a, b, kind: v });
  }
  const { premises: _p, ...rest } = cards;
  return out.size ? { ...rest, premises: [...out.values()] } : rest;
}

/** The premise a pair has or will have this week: its program's, else the one on these cards. */
export function premiseFor(view: BookerView, cards: Pick<WeekCards, 'premises'> | undefined, a: string, b: string): { premise: ProgramPremise; opening: boolean } | null {
  const k = pairKey(a, b);
  const running = view.pairs.get(k)?.program?.premise;
  if (running) return { premise: running, opening: false };
  const choice = cards?.premises?.find((p) => pairKey(p.a, p.b) === k);
  if (!choice) return null;
  const read = premiseReads(view, a, b)?.find((r) => r.kind === choice.kind);
  return read ? { premise: { kind: read.kind, favoured: read.favoured, fit: read.fit, streak: 0, routes: 0, stalls: 0 }, opening: true } : null;
}

/** The premise a pair's program opened on in a week's events (its `program_start`), if it opened on one. */
export function premiseOpened(events: readonly Pick<SimEvent, 'type' | 'participants' | 'payload'>[], a: string, b: string): Pick<ProgramPremise, 'kind' | 'favoured'> | undefined {
  const k = pairKey(a, b);
  const e = events.find((x) => x.type === 'program_start' && x.participants.length === 2 && pairKey(x.participants[0]!, x.participants[1]!) === k && typeof x.payload.premise === 'string');
  return e && (PREMISE_KINDS as readonly unknown[]).includes(e.payload.premise) && typeof e.payload.favoured === 'string' ? { kind: e.payload.premise as PremiseKind, favoured: e.payload.favoured } : undefined;
}

export { PREMISE_TITLE };

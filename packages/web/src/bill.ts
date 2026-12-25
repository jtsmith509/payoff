/**
 * The Saturday show bill (I202): what the promotion advertised for a big night, kept with the save as it stood when the
 * week was committed, and the facts its printed pieces need (the hall, the date, the bell, admission, the card from
 * the main event down). The bill is the public card: names as billed that week, titles, stipulations and special
 * attractions, never results, finishes or forecasts. A substitution on the night leaves the bill as it was and shows as
 * a change of bill beside it. Pure: no DOM or storage, tested directly.
 */
import { HOME_TOWN, STIPULATION_RULES, type MatchBooking } from '@payoff/engine';
import type { WeekReport } from './report';
import { isoDay, saturdayOf } from './civil';

/** A hall on the circuit, as its posters named it. Display data: nothing simulated reads it. */
export interface Venue { name: string; street: string; bell: string; doors: string }

/**
 * The Tidewater Circuit's five buildings (I202): the town's one venue, with the street a fan would look for and when the
 * doors open and the first bout starts. Any other town gets a plain auditorium on Main Street.
 */
export const VENUES: Readonly<Record<string, Venue>> = Object.freeze({
  'T-A': { name: `${HOME_TOWN} Memorial Hall`, street: 'Water Street at Pier Road', bell: '8:30 P.M.', doors: '7:30' },
  'T-B': { name: 'Millbrook Armory', street: 'Mill Street and Canal', bell: '8:30 P.M.', doors: '7:30' },
  'T-C': { name: 'Fairview Sports Arena', street: 'Route 9, east of the fairgrounds', bell: '8:30 P.M.', doors: '7:30' },
  'T-D': { name: 'Cedar Falls Legion Hall', street: 'Main and Third', bell: '8:15 P.M.', doors: '7:15' },
  'T-E': { name: 'Lone Pine Grange Hall', street: 'County Road 4', bell: '8 P.M.', doors: '7' },
});
export const venueOf = (townId: string, town: string): Venue => VENUES[townId] ?? { name: `${town} Municipal Auditorium`, street: 'Main Street', bell: '8:30 P.M.', doors: '7:30' };

/** One bout on the bill, main event first: the names as billed that week, and its billing above the names. */
export interface BillBout {
  /** The card's match ID, to set the night's actual bout beside it. */
  id: string;
  a: string; b: string; ids: [string, string];
  /** "FOR THE PORT QUINLAN HEAVYWEIGHT CHAMPIONSHIP" */
  title?: string;
  /** "STEEL CAGE" */
  stip?: string;
  /** Billed as a special attraction (D164 step 5). */
  attraction?: true;
  /** The feud's premise as the poster sells it (D178): "Can anyone cut the Giant down to size?" */
  premise?: string;
  /** Each man's signature move the town knew going in (D196), by wrestler ID, for the program to name. */
  moves?: Record<string, string>;
}
/** A Saturday's bill as the promotion put it out. */
export interface ShowBill {
  crew?: 1;
  v: 1;
  week: number;
  kind: 'big' | 'tentpole';
  /** The Saturday's civil date, "1952-11-22". */
  date: string;
  townId: string; town: string; venue: Venue; capacity: number;
  /** Admission at the door, in cents. */
  price: number;
  promotion: string; short: string;
  /** The event's own name, for the tentpole. */
  event?: string;
  /** The promotion's line under its name (D158): its booking philosophy, under the style rules. */
  slogan?: string;
  bouts: BillBout[];
  /** False when an older save's bill is set from the night's results: what ran, not what was advertised. */
  advertised: boolean;
}

/** What a bill is set from, besides the card: the night's facts and how the office names things that week. */
export interface BillSource {
  week: number; kind: 'big' | 'tentpole';
  townId: string; town: string; capacity: number; price: number;
  promotion: string; short: string; event?: string;
  /** The promotion's line under its name, if its philosophy has one (D158). */
  slogan?: string;
  /** A wrestler's name as billed that week. */
  name: (id: string) => string;
  /** The title billing of a bout, if it's for the championship. */
  title: (m: MatchBooking) => string | undefined;
  /** Whether a wrestler is billed as a special attraction that week. */
  attraction: (id: string) => boolean;
  /** The lines the feud's premise can be sold on, best first, if the pair is sold on one (D178, I324). */
  premise?: (a: string, b: string) => readonly string[] | undefined;
  /** What the last few bills already said (I516), so the same pair isn't sold on the same words twice running. */
  recent?: readonly string[];
  /** The signature move the town knows him for going in, if any (D196). */
  move?: (id: string) => string | undefined;
}
/**
 * The bill for a card: its bouts from the main event down (the card runs opener first), each with the names as billed
 * that week, its title and stipulation billing, and a special attraction marked. Only the public card: no winners,
 * finishes, lengths or blowoffs.
 */
export function billOf(matches: readonly Pick<MatchBooking, 'id' | 'wrestlers' | 'title' | 'stip'>[], src: BillSource, advertised = true): ShowBill {
  const used = new Set<string>();
  return {
    v: 1, crew: 1, week: src.week, kind: src.kind, date: isoDay(saturdayOf(src.week)), townId: src.townId, town: src.town, venue: venueOf(src.townId, src.town), capacity: src.capacity,
    price: src.price, promotion: src.promotion, short: src.short, ...(src.event ? { event: src.event } : {}), ...(src.slogan ? { slogan: src.slogan } : {}), advertised,
    bouts: matches.slice().reverse().map((m) => {
      const title = src.title(m as MatchBooking), fresh = src.premise?.(m.wrestlers[0], m.wrestlers[1])?.filter((l) => !used.has(l));
      const premise = fresh?.find((l) => !src.recent?.includes(l)) ?? fresh?.[0];
      if (premise) used.add(premise);
      const moves = Object.fromEntries(m.wrestlers.flatMap((id) => ((x) => (x ? [[id, x] as const] : []))(src.move?.(id))));
      return {
        id: m.id, a: src.name(m.wrestlers[0]), b: src.name(m.wrestlers[1]), ids: [m.wrestlers[0], m.wrestlers[1]],
        ...(title ? { title } : {}), ...(m.stip ? { stip: STIPULATION_RULES[m.stip].billing } : {}),
        ...(m.wrestlers.some((x) => src.attraction(x)) ? { attraction: true as const } : {}),
        ...(premise ? { premise } : {}), ...(Object.keys(moves).length ? { moves } : {}),
      };
    }),
  };
}

/** One change of bill: the advertised bout, and who wrestled in it instead. */
export interface BillChange { id: string; was: [string, string]; now: [string, string] | null }
/**
 * What changed between the bill and the night: a bout whose wrestlers changed (a substitute), or one that didn't run.
 * Compared by match ID and wrestler ID, so the same names on a different bout never read as a change.
 */
export function billChanges(bill: ShowBill, rep: WeekReport | undefined): BillChange[] {
  const night = rep?.nights.find((n) => n.kind !== 'loop');
  if (!night || !bill.advertised) return [];
  // Older packed reports kept the wrestlers but dropped bout IDs. A missing ID cannot prove a cancellation.
  const keyed = night.matches.every(m => !!m.id);
  const out: BillChange[] = [];
  for (const b of bill.bouts) {
    const ran = night.matches.find((m) => m.id === b.id);
    if (!ran) { if (keyed) out.push({ id: b.id, was: [b.a, b.b], now: null }); continue; }
    const same = ran.ids ? ran.ids.every((x) => b.ids.includes(x)) : ran.a === b.a && ran.b === b.b || ran.a === b.b && ran.b === b.a;
    if (!same) out.push({ id: b.id, was: [b.a, b.b], now: [ran.a, ran.b] });
  }
  return out;
}

/**
 * A bill for a big night that ran before bills were kept: its card from the night itself, main event first, marked
 * as set from the results (titles and stipulations weren't kept in the report, so it bills the names only).
 */
export function billFromReport(rep: WeekReport, base: Omit<ShowBill, 'v' | 'week' | 'kind' | 'townId' | 'town' | 'venue' | 'capacity' | 'bouts' | 'advertised'>): ShowBill | null {
  const night = rep.nights.find((n) => n.kind !== 'loop');
  if (!night) return null;
  const townId = night.townId ?? '';
  return {
    v: 1, week: rep.week, kind: night.kind === 'tentpole' ? 'tentpole' : 'big', townId, town: night.town, venue: venueOf(townId, night.town), capacity: night.capacity,
    ...base, ...(night.crew ? { crew: night.crew } : {}), advertised: false,
    bouts: night.matches.slice().reverse().map((m, k) => ({ id: m.id ?? `m${k}`, a: m.a, b: m.b, ids: m.ids ?? ['', ''] })),
  };
}

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const isStr = (x: unknown): x is string => typeof x === 'string';
/** A saved bill, kept only if whole. */
export function validShowBill(x: unknown): x is ShowBill {
  if (!isObj(x) || x.v !== 1 || (x.crew !== undefined && x.crew !== 1) || !Number.isInteger(x.week) || (x.kind !== 'big' && x.kind !== 'tentpole') || !isStr(x.date) || !/^\d{4}-\d{2}-\d{2}$/.test(x.date)) return false;
  if (!isStr(x.townId) || !isStr(x.town) || !Number.isInteger(x.capacity) || !Number.isInteger(x.price) || !isStr(x.promotion) || !isStr(x.short) || typeof x.advertised !== 'boolean') return false;
  const v = x.venue;
  if (!isObj(v) || !isStr(v.name) || !isStr(v.street) || !isStr(v.bell) || !isStr(v.doors)) return false;
  if (x.event !== undefined && !isStr(x.event)) return false;
  if (x.slogan !== undefined && !isStr(x.slogan)) return false;
  return Array.isArray(x.bouts) && x.bouts.every((b) => isObj(b) && isStr(b.id) && isStr(b.a) && isStr(b.b) && Array.isArray(b.ids) && b.ids.length === 2 && b.ids.every(isStr)
    && (b.title === undefined || isStr(b.title)) && (b.stip === undefined || isStr(b.stip)) && (b.attraction === undefined || b.attraction === true) && (b.premise === undefined || isStr(b.premise))
    && (b.moves === undefined || (typeof b.moves === 'object' && b.moves !== null && Object.values(b.moves).every(isStr))));
}

/** Admission as the bill prints it: "$1.50", "75¢". */
export const admission = (cents: number): string => (cents < 100 ? `${cents}¢` : `$${(cents / 100).toFixed(2)}`);

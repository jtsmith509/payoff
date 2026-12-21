/** Scheduled shows only. Reading ahead needs neither a card nor a simulated turn. */
import {
  WEEKS_PER_YEAR, calendarOf, promotionProfile, townAtIndex, weekNights, withMarketSaturday,
  type CardKind, type OwnerDecisions, type ScenarioState, type Weekday, type World,
} from '@payoff/engine';
import { venueOf } from './bill';
import { isoDay, nightDate } from './civil';
import { SANDBOX } from './scenarios';

export interface BookingNight {
  readonly week: number;
  readonly day: Weekday;
  /** Civil date (YYYY-MM-DD). */
  readonly date: string;
  readonly townId: string;
  readonly town: string;
  readonly hall: string;
  readonly card: 'loop' | 'big';
  readonly kind: CardKind;
  /** Only a Saturday outside the monthly schedule. */
  readonly added: boolean;
  /** The promotion's own name for the Classic. */
  readonly event?: string;
}

export interface BookingWeek {
  week: number;
  source: 'confirmed' | 'answered';
  nights: BookingNight[];
  /** The itinerary in an open Office edit, kept out of the selectable dates. */
  preview?: BookingNight[];
}
/** Civil month (YYYY-MM). A loop can have stops in two months. */
export interface BookingMonth { month: string; nights: BookingNight[] }

type OfficeDates = Pick<OwnerDecisions, 'visitor' | 'bids'>;
export interface CalendarOffice {
  readonly answered?: OfficeDates;
  /** A full replacement for the answer. An empty edit previews withdrawing it. */
  readonly proposed?: OfficeDates;
}

/** Read only the date choices, leaving the visitor's terms and the TV deal alone. */
function withOfficeDates(world: World, office?: OfficeDates): World {
  const moves = office?.visitor?.towns;
  const market = office?.bids?.market;
  if (!moves?.length && market === undefined) return world;
  let saturdays = world.saturdays;
  if (moves?.length) saturdays = saturdays?.map(s => moves.find(m => m.week === s.week) ?? s);
  if (market !== undefined) saturdays = withMarketSaturday(saturdays, market);
  return { ...world, saturdays };
}

const saturdayTown = (world: World, week: number) => world.saturdays?.find(s => s.week === week)?.townIndex;

/** Also usable for the live week. Off nights have no entry, so each show carries its actual weekday. */
export function bookingWeek(world: World, week: number): BookingWeek {
  const cal = calendarOf(world, week);
  const nights: BookingNight[] = [];
  for (const { day, townIndex, card, cardKind } of weekNights(cal)) {
    const town = townAtIndex(world, townIndex);
    if (!town) continue;
    nights.push({
      week, day, date: isoDay(nightDate(week, day)), townId: town.id, town: town.name, hall: venueOf(town.id, town.name).name,
      card, kind: cardKind, added: card === 'big' && !!cal.added,
      ...(cardKind === 'tentpole' ? { event: promotionProfile(world.promotion).tentpoleName } : {}),
    });
  }
  return { week, nights, source: 'confirmed' };
}

/** The next playable year after the live decision, across annual reviews. */
export function bookingCalendar(world: World, scenario: Pick<ScenarioState, 'id' | 'endWeek'>, office: CalendarOffice = {}) {
  const weeks: BookingWeek[] = [];
  const months: BookingMonth[] = [];
  if (world.status === 'folded' || !world.promotion) return { weeks, months };

  const now = world.week + 1;
  const lastTurn = world.career?.lastTurn ?? (scenario.id === SANDBOX.id ? Infinity : scenario.endWeek);
  const end = Math.min(now + WEEKS_PER_YEAR, lastTurn);
  const scheduled = withOfficeDates(world, office.answered);
  const edit = office.proposed && withOfficeDates(world, office.proposed);
  for (let week = now + 1; week <= end; week++) {
    const row = bookingWeek(scheduled, week);
    const town = saturdayTown(scheduled, week);
    if (town !== saturdayTown(world, week)) row.source = 'answered';
    if (edit && town !== saturdayTown(edit, week)) row.preview = bookingWeek(edit, week).nights;
    weeks.push(row);
    for (const night of row.nights) {
      const month = night.date.slice(0, 7);
      const last = months.at(-1);
      if (last?.month === month) last.nights.push(night);
      else months.push({ month, nights: [night] });
    }
  }
  return { weeks, months };
}

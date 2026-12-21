/** Private instructions for future shows. The last revision governs, including on a same-week edit. */
import { WEEKS_PER_YEAR, type FinishType, type PositionLabel, type ScenarioState, type Weekday, type World } from '@payoff/engine';
import { SANDBOX } from './scenarios';

export interface ReservationStop {
  readonly day: Weekday;
  readonly townId: string;
}

type BoutResult =
  | { readonly finish?: 'draw'; readonly winner?: never }
  | { readonly finish: Exclude<FinishType, 'draw'>; readonly winner: string };

export type ReservationInstruction = {
  /** Absolute decision week. */
  readonly at: number;
  /** Absolute target week. */
  readonly week: number;
  readonly card: 'loop' | 'big';
  readonly stops: readonly ReservationStop[];
} & (
  | { readonly kind: 'date' }
  | { readonly kind: 'slot'; readonly position: PositionLabel }
  | { readonly kind: 'bout'; readonly pair: readonly [string, string]; readonly position?: PositionLabel } & BoutResult
    & ({ readonly card: 'loop'; readonly titleId?: never } | { readonly card: 'big'; readonly titleId?: string })
  | { readonly kind: 'interview'; readonly speaker: string; readonly target?: string }
);

export type ReservationRevision = ReservationInstruction | { readonly kind: 'release'; readonly at: number };

export interface Reservation {
  readonly id: number;
  readonly revisions: readonly [ReservationInstruction, ...ReservationRevision[]];
}

const positive = (x: unknown): x is number => typeof x === 'number' && Number.isSafeInteger(x) && x > 0;
const futureWeek = (week: unknown, at: number) => positive(week) && week > at && week - at <= WEEKS_PER_YEAR;

/** New holds start after the live decision. A sandbox can roll past its nominal end. */
export function canReserveWeek(week: number, world: Pick<World, 'week' | 'status' | 'promotion' | 'career'>,
  scenario: Pick<ScenarioState, 'id' | 'endWeek'>): boolean {
  if (world.status === 'folded' || !world.promotion) return false;
  const lastTurn = world.career?.lastTurn ?? (scenario.id === SANDBOX.id ? Infinity : scenario.endWeek);
  return futureWeek(week, world.week + 1) && week <= lastTurn;
}

const record = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const identifier = (x: unknown): x is string => typeof x === 'string' && x.trim().length > 0;
const only = (x: object, ...fields: string[]) => Object.keys(x).every(key => fields.includes(key));
const days: readonly Weekday[] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const positions: readonly PositionLabel[] = ['main', 'semi', 'third', 'fourth', 'fifth', 'opener'];

function validStops(stops: unknown, card: 'loop' | 'big'): stops is ReservationStop[] {
  if (!Array.isArray(stops) || !stops.length) return false;
  let last = -1;
  for (const stop of stops) {
    if (!record(stop) || !only(stop, 'day', 'townId') || !identifier(stop.townId)) return false;
    const day = days.findIndex(d => d === stop.day);
    if (day <= last || (stop.day === 'Sat') !== (card === 'big')) return false;
    last = day;
  }
  return true;
}

function validBout(r: Record<string, unknown>): boolean {
  const { pair, position, titleId, finish, winner } = r;
  if (!Array.isArray(pair) || pair.length !== 2 || !identifier(pair[0]) || !identifier(pair[1]) || pair[0] === pair[1]) return false;
  if ('position' in r && !positions.some(p => p === position)) return false;
  if ('titleId' in r && (r.card !== 'big' || !identifier(titleId))) return false;
  if (!('finish' in r) || finish === 'draw') return !('winner' in r);
  return (finish === 'clean' || finish === 'dirty' || finish === 'dq') && pair.includes(winner);
}

const instructionFields = ['at', 'kind', 'week', 'card', 'stops'];

function validRevision(r: unknown, previous?: ReservationRevision): r is ReservationRevision {
  if (!record(r) || !positive(r.at)) return false;
  if (previous && (r.at < previous.at || (previous.kind !== 'release' && r.at > previous.week))) return false;
  if (r.kind === 'release') return !!previous && previous.kind !== 'release' && only(r, 'at', 'kind');

  // An existing hold can still be edited on the day its card is due.
  if (!futureWeek(r.week, r.at) && !(previous && r.week === r.at)) return false;
  if ((r.card !== 'loop' && r.card !== 'big') || !validStops(r.stops, r.card)) return false;
  switch (r.kind) {
    case 'date': return only(r, ...instructionFields) && r.stops.length === 1;
    case 'slot': return only(r, ...instructionFields, 'position') && positions.some(p => p === r.position);
    case 'bout': return only(r, ...instructionFields, 'position', 'pair', 'titleId', 'finish', 'winner') && validBout(r);
    case 'interview': return only(r, ...instructionFields, 'speaker', 'target') && identifier(r.speaker)
      && (!('target' in r) || (identifier(r.target) && r.target !== r.speaker));
    default: return false;
  }
}

function validEntry(entry: unknown): entry is Reservation {
  if (!record(entry) || !only(entry, 'id', 'revisions') || !positive(entry.id)) return false;
  if (!Array.isArray(entry.revisions) || !entry.revisions.length) return false;
  let previous: ReservationRevision | undefined;
  for (const revision of entry.revisions) {
    if (!validRevision(revision, previous)) return false;
    previous = revision;
  }
  return true;
}

/** Check history as written. Later changes to people, belts and towns need review, not deletion. */
export function readReservations(raw: unknown): Reservation[] {
  if (!Array.isArray(raw)) return [];
  // Count before validating so a damaged duplicate cannot give its ID to another instruction.
  const counts = new Map<number, number>();
  for (const entry of raw) {
    if (record(entry) && positive(entry.id)) counts.set(entry.id, (counts.get(entry.id) ?? 0) + 1);
  }
  return raw.filter((entry): entry is Reservation => validEntry(entry) && counts.get(entry.id) === 1);
}

export function currentInstruction(entry: Reservation): ReservationInstruction | null {
  const last = entry.revisions.at(-1)!;
  return last.kind === 'release' ? null : last;
}

/** Check canReserveWeek against the open game before confirming a new instruction. */
export function createReservation(list: readonly Reservation[], instruction: ReservationInstruction): Reservation[] {
  const id = list.reduce((largest, entry) => Math.max(largest, entry.id), 0) + 1;
  if (!positive(id)) throw new RangeError('No safe reservation ID remains');
  if (!validRevision(instruction)) throw new RangeError('Invalid reservation instruction');
  return [...list, { id, revisions: [structuredClone(instruction)] }];
}

function append(list: readonly Reservation[], id: number, revision: ReservationRevision): Reservation[] {
  const index = list.findIndex(entry => entry.id === id);
  const entry = list[index];
  if (!entry) throw new RangeError('Unknown reservation ID');
  if (!validRevision(revision, entry.revisions.at(-1))) throw new RangeError('Invalid reservation revision');
  const next = [...list];
  next[index] = { id, revisions: [...entry.revisions, structuredClone(revision)] };
  return next;
}

/** Replace the whole instruction. Undo also appends, keeping the intervening decisions. */
export function reviseReservation(list: readonly Reservation[], id: number, instruction: ReservationInstruction): Reservation[] {
  return append(list, id, instruction);
}

export function releaseReservation(list: readonly Reservation[], id: number, at: number): Reservation[] {
  return append(list, id, { at, kind: 'release' });
}

export function reservedWeeks(list: readonly Reservation[]): number[] {
  const weeks = new Set<number>();
  for (const entry of list) {
    const instruction = currentInstruction(entry);
    if (instruction) weeks.add(instruction.week);
  }
  return [...weeks].sort((a, b) => a - b);
}

/** Play Ahead stops before any reserved week, independently of the refusal preference. */
export function pausesBefore(week: number, list: readonly Reservation[]): boolean {
  return list.some(entry => currentInstruction(entry)?.week === week);
}

/** Compare the held night or the whole shared itinerary by stable IDs, so renames are harmless. */
export function stopsChanged(instruction: ReservationInstruction, proposed: readonly ReservationStop[]) {
  const original = instruction.stops;
  const same = original.length === proposed.length
    && original.every((stop, i) => stop.day === proposed[i]!.day && stop.townId === proposed[i]!.townId);
  return same ? null : { original, proposed };
}

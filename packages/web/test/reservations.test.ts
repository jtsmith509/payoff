import { describe, expect, it } from 'vitest';
import { loadPinnedConstants } from '@payoff/constants';
import { PROMOTION, SANDBOX } from '../src/scenarios';
import {
  canReserveWeek, createReservation, currentInstruction, pausesBefore, readReservations, releaseReservation,
  reservedWeeks, reviseReservation, stopsChanged, type Reservation, type ReservationInstruction,
} from '../src/reservations';

const tue = { day: 'Tue', townId: 'T-B' } as const;
const wed = { day: 'Wed', townId: 'T-C' } as const;
const road = [tue, wed, { day: 'Thu', townId: 'T-D' }, { day: 'Fri', townId: 'T-E' }] as const;
const date = { at: 40, kind: 'date', week: 42, card: 'loop', stops: [tue] } as const satisfies ReservationInstruction;
const slot = { ...date, kind: 'slot', week: 51, stops: road, position: 'opener' } as const;
const saturday = { at: 40, week: 51, card: 'big', stops: [{ day: 'Sat', townId: 'T-A' }] } as const;
const bout = { ...saturday, kind: 'bout', pair: ['logan', 'keller'] } as const;
const interview = { ...saturday, kind: 'interview', speaker: 'logan' } as const;
const release = { at: 41, kind: 'release' } as const;
const held = { id: 4, revisions: [date] } as const;
const other = { id: 9, revisions: [interview] } as const;

describe('reading private reservations', () => {
  it('starts empty on an older save or a non-list', () => {
    for (const raw of [undefined, null, held, '[]', []]) expect(readReservations(raw)).toEqual([]);
  });

  it('round-trips every kind, open choices and same-week changes without consulting the current roster or belt', () => {
    const list: Reservation[] = [
      held, other, { id: 2, revisions: [slot, { ...slot, kind: 'bout', pair: ['keller', 'logan'] }] },
      { id: 3, revisions: [
        bout, { ...bout, titleId: 'heavyweight', position: 'main' },
        { ...bout, finish: 'clean', winner: 'logan' }, { ...bout, finish: 'dirty', winner: 'keller' },
        { ...bout, finish: 'dq', winner: 'logan' }, { ...bout, titleId: 'heavyweight', finish: 'draw' }, release,
      ] },
      { id: 5, revisions: [{ ...interview, target: 'keller' }, release, { ...interview, at: 42 }] },
    ];
    expect(readReservations(JSON.parse(JSON.stringify(list)))).toStrictEqual(list);
  });

  it('quarantines every copy of an ambiguous ID even if one copy is damaged', () => {
    expect(readReservations([held, other, { ...held, revisions: [slot] }])).toEqual([other]);
    expect(readReservations([{ id: 9 }, held, other])).toEqual([held]);
  });

  it('keeps independent neighbours of malformed entries and unsafe IDs', () => {
    const badIds = [0, -1, 1.5, '3', undefined, Number.MAX_SAFE_INTEGER + 1].map(id => ({ id, revisions: [date] }));
    expect(readReservations([held, null, 3, ...badIds, { id: 1 }, { id: 2, revisions: [] },
      { id: 3, revisions: date }, { id: 5, revisions: [date, null, slot] }, other])).toEqual([held, other]);
  });

  it.each([
    ['release first', [release]], ['double release', [date, release, release]],
    ['release with booking fields', [date, { ...release, week: 42 }]],
    ['backdated edit', [date, { ...slot, at: 39 }]], ['backdated release', [date, { ...release, at: 39 }]],
    ['already played', [date, { ...slot, at: 43 }]], ['incomplete replacement', [date, { at: 41, kind: 'date', week: 44 }]],
    ['move into the past', [date, { ...date, at: 41, week: 40 }]], ['move beyond a year', [date, { ...date, at: 41, week: 94 }]],
  ])('rejects the whole history for %s', (_, revisions) => {
    expect(readReservations([held, { id: 2, revisions }, other])).toEqual([held, other]);
  });

  it.each([
    ['missing decision week', { ...date, at: undefined }], ['zero decision week', { ...date, at: 0 }],
    ['fractional week', { ...date, week: 42.5 }], ['unsafe week', { ...date, at: Number.MAX_SAFE_INTEGER, week: Number.MAX_SAFE_INTEGER + 1 }],
    ['live week on creation', { ...date, week: 40 }], ['more than 52 weeks away', { ...date, week: 93 }],
    ['unknown kind', { ...date, kind: 'plan' }], ['Classic as a third card', { ...bout, card: 'tentpole' }],
    ['missing stops', { ...date, stops: undefined }], ['empty road', { ...slot, stops: [] }],
    ['two nights for one date', { ...date, stops: [tue, wed] }], ['unknown day', { ...date, stops: [{ ...tue, day: 'Sun' }] }],
    ['missing town', { ...date, stops: [{ day: 'Tue' }] }], ['blank town', { ...date, stops: [{ ...tue, townId: ' ' }] }],
    ['duplicate day', { ...slot, stops: [tue, { ...tue, townId: 'T-C' }] }], ['out of order', { ...slot, stops: [wed, tue] }],
    ['Saturday on the road', { ...date, stops: saturday.stops }], ['weekday on the big card', { ...bout, stops: [tue] }],
    ['position on a date', { ...date, position: 'main' }], ['pair on a date', { ...date, pair: bout.pair }],
    ['missing slot position', { ...slot, position: undefined }], ['unknown position', { ...bout, position: 'sixth' }],
    ['missing pair', { ...bout, pair: undefined }], ['one wrestler', { ...bout, pair: ['logan'] }],
    ['third wrestler', { ...bout, pair: ['logan', 'keller', 'slade'] }], ['self pairing', { ...bout, pair: ['logan', 'logan'] }],
    ['empty ID', { ...bout, pair: ['logan', ''] }], ['non-string ID', { ...bout, pair: [1, 2] }],
    ['road title', { ...bout, card: 'loop', stops: road, titleId: 'heavyweight' }], ['blank title', { ...bout, titleId: '' }],
    ['title on an interview', { ...interview, titleId: 'heavyweight' }], ['finish on a slot', { ...slot, finish: 'draw' }],
    ['unknown finish', { ...bout, finish: 'countout', winner: 'logan' }], ['winner alone', { ...bout, winner: 'logan' }],
    ['wrong winner', { ...bout, finish: 'clean', winner: 'slade' }], ['draw with winner', { ...bout, finish: 'draw', winner: 'logan' }],
    ['clean without winner', { ...bout, finish: 'clean' }], ['dirty without winner', { ...bout, finish: 'dirty' }],
    ['DQ without winner', { ...bout, finish: 'dq' }], ['speaker on a bout', { ...bout, speaker: 'logan' }],
    ['target on a date', { ...date, target: 'logan' }], ['missing speaker', { ...saturday, kind: 'interview' }],
    ['blank speaker', { ...interview, speaker: ' ' }], ['self interview', { ...interview, target: 'logan' }],
    ['invalid target', { ...interview, target: 3 }], ['pair on an interview', { ...interview, pair: bout.pair }],
  ])('discards only the entry with %s', (_, revision) => {
    expect(readReservations([held, { id: 1, revisions: [revision] }, other])).toEqual([held, other]);
  });
});

describe('editing reservations', () => {
  it('starts at 1 and allocates above the largest ID, including released entries in an unsorted list', () => {
    expect(createReservation([], date)).toEqual([{ id: 1, revisions: [date] }]);
    const list = [{ id: 9, revisions: [interview, release] }, held] as const;
    const next = createReservation(list, slot);
    expect(next).toEqual([...list, { id: 10, revisions: [slot] }]);
    expect(list).toHaveLength(2);
    expect(() => createReservation([{ ...held, id: Number.MAX_SAFE_INTEGER }], slot)).toThrow(RangeError);
  });

  it('moves by complete replacement, releases and restores after reload without rewriting earlier decisions', () => {
    const call = { ...bout, titleId: 'heavyweight', finish: 'clean', winner: 'logan' } as const;
    const list = [held, { id: 8, revisions: [call] }] as const;
    const moved = reviseReservation(list, 8, date);
    expect(currentInstruction(moved[1]!)).toStrictEqual(date);
    const closed = releaseReservation(moved, 8, 41);
    expect(currentInstruction(closed[1]!)).toBeNull();
    const restored = reviseReservation(readReservations(closed), 8, { ...date, at: 41 });
    expect(currentInstruction(restored[1]!)).toEqual({ ...date, at: 41 });
    expect(restored[1]!.revisions).toEqual([call, date, release, { ...date, at: 41 }]);
    expect(closed[1]!.revisions).toEqual([call, date, release]);
    expect(moved[1]!.revisions).toEqual([call, date]);
    expect(list[1].revisions).toEqual([call]);
    expect(restored[0]).toEqual(held);
  });

  it('allows changes on the due card and moves to the last possible future week', () => {
    const due = reviseReservation([held], 4, { ...date, at: 42 });
    const moved = reviseReservation(due, 4, { ...date, at: 42, week: 94 });
    expect(readReservations(moved)).toEqual(moved);
    expect(currentInstruction(moved[0]!)?.week).toBe(94);
  });

  it('preserves the original stops and pairing when a caller reuses the editing form', () => {
    const stops = [{ day: 'Tue' as const, townId: 'T-B' }];
    const pair: [string, string] = ['logan', 'keller'];
    const first = createReservation([], { ...date, stops });
    const next = reviseReservation(first, 1, { ...bout, pair });
    stops[0]!.townId = 'T-A';
    pair.reverse();
    expect(next[0]!.revisions).toEqual([date, bout]);
  });

  it('rejects edits that would save a broken history', () => {
    expect(() => createReservation([], { ...date, week: 40 })).toThrow(RangeError);
    expect(() => reviseReservation([held], 4, { ...bout, finish: 'dq', winner: 'slade' })).toThrow(RangeError);
    expect(() => reviseReservation([held], 4, { ...date, week: 93 })).toThrow(RangeError);
    expect(() => reviseReservation([held], 5, date)).toThrow(RangeError);
    expect(() => releaseReservation([held], 4, 39)).toThrow(RangeError);
    expect(() => releaseReservation(releaseReservation([held], 4, 41), 4, 41)).toThrow(RangeError);
  });
});

describe('review before play', () => {
  it('pauses once per live week, including a fully called bout, ignoring the old date and final releases', () => {
    const list: Reservation[] = [
      { id: 1, revisions: [date, { ...bout, finish: 'dq', winner: 'keller' }] },
      { id: 2, revisions: [{ ...slot, week: 47 }] }, { id: 3, revisions: [{ ...interview, week: 47 }] },
      { id: 4, revisions: [{ ...date, week: 48 }, release] }, { id: 5, revisions: [{ ...date, week: 45 }] },
    ];
    expect(reservedWeeks(list)).toEqual([45, 47, 51]);
    for (const week of [45, 47, 51]) expect(pausesBefore(week, list)).toBe(true);
    for (const week of [42, 46, 48, 52]) expect(pausesBefore(week, list)).toBe(false);
    expect(pausesBefore(42, [])).toBe(false);
  });

  it('compares stable IDs and weekdays, showing both itineraries for a move, a missing night or an extra stop', () => {
    const renamed = road.map(stop => ({ ...stop, town: 'New name' }));
    expect(stopsChanged(slot, renamed)).toBeNull();
    const moved = [{ day: 'Sat', townId: 'T-B' }] as const;
    expect(stopsChanged(bout, moved)).toEqual({ original: saturday.stops, proposed: moved });
    expect(stopsChanged(date, [])).toEqual({ original: [tue], proposed: [] });
    const monday = { day: 'Mon', townId: 'T-A' } as const;
    for (const proposed of [[{ ...tue, day: 'Mon' as const }, ...road.slice(1)], [monday, ...road], road.slice(1), [...road].reverse()]) {
      expect(stopsChanged(slot, proposed)).toEqual({ original: road, proposed });
    }
  });
});

describe('new reservation window', () => {
  const { world } = PROMOTION.start(2, loadPinnedConstants());
  const sandbox = { id: SANDBOX.id, endWeek: 52 };
  const late = { ...world, career: undefined, week: 50 };

  it('opens after the current decision and rolls through New Year for exactly 52 weeks in sandbox', () => {
    for (const week of [50, 51, 51.5, 104]) expect(canReserveWeek(week, late, sandbox)).toBe(false);
    for (const week of [52, 53, 103]) expect(canReserveWeek(week, late, sandbox)).toBe(true);
  });

  it('includes the final story or career turn and closes on a fold or loss of the promotion', () => {
    const story = { id: 'story', endWeek: 55 };
    expect(canReserveWeek(55, late, story)).toBe(true);
    expect(canReserveWeek(56, late, story)).toBe(false);
    const last = world.career!.lastTurn;
    const career = { ...world, week: last - 3 };
    expect(canReserveWeek(last, career, sandbox)).toBe(true);
    expect(canReserveWeek(last + 1, career, sandbox)).toBe(false);
    expect(canReserveWeek(52, { ...late, status: 'folded' }, sandbox)).toBe(false);
    expect(canReserveWeek(52, { ...late, promotion: null }, sandbox)).toBe(false);
  });
});

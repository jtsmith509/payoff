import { describe, expect, it } from 'vitest';
import { bookkeeper, memoLines, memoSchedule, type MemoNight } from '../src/bookkeeper';

const visit = (town: string, paid: number, short = 0, day = 'Mon', seats = 600): MemoNight => ({
  town, attendance: paid, capacity: seats, gate: 30000 - short, money: { payoffs: 15000, rent: 15000 }, day,
});
const weeks = (...rows: MemoNight[][]) => rows.map((nights, i) => ({ week: i + 1, nights }));
const pine = visit('Lone Pine', 150), cedar = visit('Cedar Falls', 205, 0, 'Thu', 1200);

describe('the bookkeeper (I448)', () => {
  it('stays quiet on no show, an even gate, exactly a third or only two poor visits', () => {
    const even = visit('Lone Pine', 200);
    expect([...memoSchedule(weeks([], [pine], [pine], [even], [pine], [pine]))]).toEqual([]);
  });
  it('takes the largest shortfall in cents ahead of the emptiest repeat', () => {
    const loss = visit('Port Quinlan', 450, 2, 'Sat');
    const memos = memoSchedule(weeks([pine], [pine], [pine, visit('Millbrook', 100, 1, 'Tue'), loss]));
    expect(memos.size).toBe(1);
    expect(memos.get(3)).toMatchObject({ night: loss, short: 2 });
  });
  it('breaks equal losses by share of seats, then by the first night', () => {
    const pick = visit('Millbrook', 300, 10, 'Tue', 1200);
    expect(memoSchedule(weeks([visit('A', 180, 10), pick, visit('B', 150, 10, 'Wed')])).get(1)?.night).toBe(pick);
  });
  it('takes the emptiest recurring house by share, then the first, regardless of gate surplus', () => {
    const last = visit('Cedar Falls', 300, -1700, 'Thu', 1200);
    const row = [pine, cedar];
    expect(memoSchedule(weeks(row, row, row)).get(3)?.night).toBe(cedar);
    expect(memoSchedule(weeks(row, row, [pine, last])).get(3)?.night).toBe(pine);
  });
  it('counts actual visits, including a full but losing Saturday, and resets after a good visit', () => {
    const sat = visit('Lone Pine', 600, 20, 'Sat');
    const hist = weeks([pine, sat], [], [pine], [visit('Lone Pine', 200)], [pine], [pine], [pine]);
    const notes = memoSchedule(hist);
    expect([...notes.keys()]).toEqual([1, 3, 7]);
    expect(notes.get(3)).toMatchObject({ night: pine, short: 0, streak: 3, prior: 600 });
    expect(notes.get(7)?.streak).toBe(3);
  });
  it('skips the last town for one week, considers the next town, and lets a bigger loss through', () => {
    const loss = visit('Lone Pine', 170, 20), worse = visit('Lone Pine', 100, 21);
    const row = [pine, cedar];
    const notes = memoSchedule(weeks(row, row, [loss, cedar], [loss, cedar], [loss], [worse], [loss], [pine]));
    expect([...notes.values()].map(x => x.night.town)).toEqual(['Lone Pine', 'Cedar Falls', 'Lone Pine', 'Lone Pine', 'Lone Pine']);
    expect([...notes.keys()]).toEqual([3, 4, 5, 6, 8]);
  });
  it('treats a new loss as bigger than a thin house and leaves a missing settlement alone', () => {
    const loss = visit('Lone Pine', 170, 1);
    const old = { ...pine, money: undefined };
    expect([...memoSchedule(weeks([pine], [pine], [pine], [loss])).keys()]).toEqual([3, 4]);
    expect(memoSchedule(weeks([old], [old], [old])).size).toBe(0);
    const note = memoSchedule(weeks([old], [loss])).get(2)!;
    expect(memoLines(note)[1]).toContain('Last time we drew 150.');
    expect(note.streak).toBe(1);
  });
  it('keeps the same bookkeeper and six different suggestions for each reason across a reload', () => {
    const clerk = bookkeeper(29);
    expect(clerk.initials).toBe(clerk.name.split(' ').map(w => w[0] + '.').join(''));
    expect(bookkeeper(29)).toEqual(clerk);
    expect(bookkeeper(30)).not.toEqual(clerk);
    for (const night of [pine, visit('Fairview', 312, 5405)]) {
      const reports = weeks(...Array.from({ length: 14 }, () => [night]));
      const notes = [...memoSchedule(reports).values()].slice(0, 6);
      expect(new Set(notes.map(n => memoLines(n).at(-1))).size).toBe(6);
      expect([...memoSchedule(JSON.parse(JSON.stringify(reports)))].slice(0, 6).map(([, n]) => memoLines(n))).toEqual(notes.map(memoLines));
    }
  });
});

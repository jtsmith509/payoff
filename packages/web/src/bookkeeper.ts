/** The bookkeeper's copy of the settlements, in cents (D179). Archived weeks keep these figures. */
export interface MemoNight {
  day: string; town: string; townId?: string; capacity: number; attendance: number; gate: number;
  money?: { payoffs: number; rent: number };
}

export interface OfficeMemo {
  night: MemoNight;
  /** How far the gate fell short of payoffs and rent. Zero for a thin house that covered both. */
  short: number;
  streak: number;
  prior?: number;
  copy: number;
}

/** One office hand for the life of the territory, independent of the booker or a change of champion. */
export function bookkeeper(seed: number) {
  const first = ['Edwin', 'Ruth', 'Harold', 'Vera', 'Leon', 'Ada', 'Hugh', 'Elsie'];
  const last = ['Bickford', 'Nesbit', 'Talbot', 'Pryce', 'Pell', 'Haskett', 'Merrick', 'Alden', 'Coates'];
  const key = seed >>> 0;
  const a = first[key % first.length]!, b = last[key % last.length]!;
  return { name: a + ' ' + b, initials: a[0] + '.' + b[0] + '.' };
}

/**
 * Read the visits in show order. A Saturday counts even if the same hall held a weeknight card.
 * A skipped visit still counts toward the next run. Equal shares leave the earlier night in place.
 */
export function memoSchedule(reports: readonly { week: number; nights: readonly MemoNight[] }[]): Map<number, OfficeMemo> {
  const notes = new Map<number, OfficeMemo>();
  const past = new Map<string, { streak: number; paid: number }>();
  const key = (n: MemoNight) => n.townId ?? n.town;
  let losses = 0, houses = 0;
  for (const { week, nights } of reports) {
    const last = notes.get(week - 1);
    let best: OfficeMemo | undefined;
    for (const n of nights) {
      const id = key(n), prev = past.get(id);
      if (n.capacity <= 0) continue;
      // Older books can give us the last crowd even if they can't prove a run of poor settlements.
      if (!n.money) { past.set(id, { streak: 0, paid: n.attendance }); continue; }
      const short = Math.max(0, n.money.payoffs + n.money.rent - n.gate);
      const thin = n.attendance * 3 < n.capacity;
      const streak = short || thin ? (prev?.streak ?? 0) + 1 : 0;
      past.set(id, { streak, paid: n.attendance });
      if (!short && !(thin && streak >= 3)) continue;
      if (last && key(last.night) === id && short <= last.short) continue;
      if (best && (short < best.short || (short === best.short &&
        n.attendance * best.night.capacity >= best.night.attendance * n.capacity))) continue;
      best = { night: n, short, streak, prior: prev?.paid, copy: 0 };
    }
    if (best) {
      best.copy = (best.short ? losses++ : houses++) % 6;
      notes.set(week, best);
    }
  }
  return notes;
}

const count = (n: number) => n.toLocaleString('en-US');
const cash = (n: number) => '$' + (n / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const memoFigure = ({ night: n, short }: OfficeMemo) => short
  ? cash(short) + ' short of payoffs and rent' : `${count(n.attendance)} paid / ${count(n.capacity)} seats`;

/** A short gate need not be a loss on the whole night. Keep concessions and other costs out of this comparison. */
export function memoLines({ night: n, short, prior, streak, copy }: OfficeMemo): string[] {
  const last = prior === undefined ? 'First visit in these books.' : `Last time we drew ${count(prior)}.`;
  if (short) {
    const m = n.money!;
    const look = [
      "I'd check the pay envelopes before we book the return.",
      "Let's price the next card against the rent first.",
      "I'd go over the hall charge before we sign again.",
      "I'd put the next payroll beside this gate.",
      "Let's see what the same bill costs us up the road.",
      "I'd look at the ticket before we print the next bill.",
    ];
    return [`Gate ${cash(n.gate)}. Payoffs ${cash(m.payoffs)}, rent ${cash(m.rent)}.`,
      `${count(n.attendance)} paid. ${last}`, look[copy]!];
  }
  const look = [
    "I'd look at the main event before we go back.",
    "Let's check the ticket against the last good house.",
    "I'd lay the last two main events side by side.",
    "I'd see who drew here before we book the return.",
    "Let's go over the price before the bills go up.",
    "I'd check the gate book before we promise a rematch.",
  ];
  return [`Under a third full. ${last}`, `${streak} poor visits in a row.`, look[copy]!];
}

/** The lengths a match can go, folded where the page would print the same thing twice (I500). */

/** One length as the page reads it: the words or stars printed for it, the middle of its forecast, and how it suits the pair. */
export interface LengthRead { minutes: number; shown: string; mid: number; state: 'short' | 'right' | 'long' }
/** A stretch of neighbouring lengths that print the same, and the one minute it stands for. */
export interface LengthStop extends LengthRead { from: number; to: number }

/** The stretches, shortest first. Each stands for the booker's own length if he's in it, else its best minute, the shorter on a tie. */
export function lengthStops(reads: readonly LengthRead[], booker?: number): LengthStop[] {
  const runs: LengthRead[][] = [];
  for (const r of reads) {
    const last = runs.at(-1);
    if (last && last[0]!.shown === r.shown) last.push(r); else runs.push([r]);
  }
  return runs.map((run) => {
    const best = run.find((r) => r.minutes === booker) ?? run.reduce((a, b) => (b.mid > a.mid ? b : a));
    return { ...best, from: run[0]!.minutes, to: run.at(-1)!.minutes };
  });
}
/** The stretch a length falls in; past either end, the end one. */
export function stopAt(stops: readonly LengthStop[], minutes: number): LengthStop | undefined {
  return stops.find((s) => minutes <= s.to) ?? stops.at(-1);
}
/** The next stretch longer or shorter, so a press of an arrow key always changes the rating. The end one stays put. */
export function nextStop(stops: readonly LengthStop[], minutes: number, step: 1 | -1): LengthStop | undefined {
  const at = stops.indexOf(stopAt(stops, minutes)!);
  return stops[Math.max(0, Math.min(stops.length - 1, at + step))];
}

/** What this length leaves the rest of the card. `whose` says who the other matches are waiting on. */
export function roomLine(x: { minutes: number | undefined; booked: number; room: number; open: number; whose?: string }): string {
  const { minutes, booked, room, open } = x;
  if (minutes === undefined) {
    if (!booked) return `The card has ${room} minutes for ${open + 1} match${open ? 'es' : ''}.`;
    return `The card has ${Math.max(0, room - booked)} minutes left for ${open ? `${open + 1} matches` : 'this match'}.`;
  }
  const left = room - booked - minutes;
  if (left < 0) return `That's ${-left} minute${left === -1 ? '' : 's'} more than the card has.`;
  if (!open) return `The card runs ${booked + minutes} of its ${room} minutes.`;
  const each = Math.round(left / open), others = `for the ${open === 1 ? 'match' : `${open} matches`} ${x.whose ?? 'still open'}`;
  return `Leaves ${!left ? 'nothing' : `${each < 5 ? 'only ' : ''}${left} of the card's ${room} minutes`} ${others}${open > 1 && each >= 5 ? `, about ${each} each` : ''}.`;
}

/** One in-memory stack for both of this week's cards. Builders edit slots and
 * promo rows in place, so an earlier snapshot must never share their arrays. */
export class CardHistory<T> {
  private week = -1;
  private readonly edits: T[] = [];

  private forWeek(week: number): T[] {
    if (week !== this.week) {
      this.clear();
      this.week = week;
    }
    return this.edits;
  }

  push(week: number, state: T): void {
    const edits = this.forWeek(week);
    edits.push(structuredClone(state));
    if (edits.length > 10) edits.shift();
  }

  latest(week: number): T | undefined { return this.forWeek(week).at(-1); }
  take(week: number): T | undefined { return this.forWeek(week).pop(); }
  clear(): void { this.edits.length = 0; }
}

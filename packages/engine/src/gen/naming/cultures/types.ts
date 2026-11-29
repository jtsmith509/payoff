import type { NamePool } from '../random';
import type { CultureId, Era } from '../types';

/** One heritage pool. A person's first and last name are both drawn from one of these. */
export interface CultureData {
  readonly id: CultureId;
  /** Display label for docs and debugging. */
  readonly label: string;
  /** One line on who carries these names in the era, for docs. */
  readonly description: string;
  readonly male: NamePool;
  readonly female: NamePool;
  readonly surnames: NamePool;
  /**
   * Chance that a person of this heritage carries an everyday American first
   * name from the shared `AMERICAN_FIRST_*` pools instead of a heritage first
   * name ("Frank Kowalski", "George Tanaka"). This is the ONLY cross-culture
   * pattern the generator produces. 0 for pools whose first names are already
   * the American mainstream.
   */
  readonly americanizedFirstChance: number;
  /** Eras the pool is valid in; omitted means every era. */
  readonly eras?: readonly Era[];
}

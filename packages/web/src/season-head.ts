/**
 * The finale's headline from the whole season (the 0.64.0 playtest): what went right first, a record night, the house,
 * the score settled, the money; then the worst miss. "A record night, an unfinished score."
 */
export interface SeasonFacts {
  /** The tentpole had the season's best-rated match. */
  readonly recordNight: boolean;
  /** The tentpole sold every seat. */
  readonly sellout: boolean;
  /** The blowoff goal: met, short of the mark, or no blowoff booked. */
  readonly blowoff: 'met' | 'short' | 'none';
  /** The house goal was met. */
  readonly house: boolean;
  /** The cash goal was met. */
  readonly cash: boolean;
}

export function seasonHead(f: SeasonFacts): string {
  const goods = [f.recordNight ? 'a record night' : null, f.sellout ? 'a full house' : f.house ? 'a strong house' : null,
    f.blowoff === 'met' ? 'the score settled' : null, f.cash ? 'money in the bank' : null].filter((x): x is string => x !== null);
  const misses = [f.blowoff === 'none' ? 'no payoff' : f.blowoff === 'short' ? 'an unfinished score' : null, f.house ? null : 'empty seats',
    f.cash ? null : 'red ink'].filter((x): x is string => x !== null);
  const line = !misses.length ? goods.slice(0, 2).join(' and ')
    : !goods.length ? misses.slice(0, 2).join(' and ')
    : goods.length > 1 ? `${goods[0]} and ${goods[1]}, but ${misses[0]}` : `${goods[0]}, ${misses[0]}`;
  return line.charAt(0).toUpperCase() + line.slice(1);
}

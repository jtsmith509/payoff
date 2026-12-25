/**
 * What the station says the morning after (I499). It has something new to say every time: each career goes through the
 * lines for a result in an order of its own, and starts over only once it has used them all. The commonest results have
 * twelve, so whatever a player keeps putting on, no line comes back within ten broadcasts.
 *
 * The voice is the station's manager: thinks wrestling is good for business, counts telephone calls, worries about the
 * sponsor, and says it once. {A} is the star it was for and {town} the town.
 */
import { unitHash, type EpisodeOffer } from '@payoff/engine';
import { STATION_LINES } from './station-line-list';

/** Where a broadcast stands in its career: whose it is, and what aired before it, oldest first. */
export interface StationTurn { readonly career: string; readonly before: readonly Pick<EpisodeOffer, 'reason' | 'result' | 'missing'>[] }

/** The station's remark on a broadcast. A career uses every line it has for a result before any comes back. */
export function stationLine(o: Pick<EpisodeOffer, 'reason' | 'result'>, turn?: StationTurn): string {
  const lines = STATION_LINES[o.reason][o.result];
  if (!turn) return lines[0]!;
  const key = `${turn.career}|${o.reason}|${o.result}|`, order = lines.map((text, i) => ({ text, at: unitHash(key + i) })).sort((a, b) => a.at - b.at);
  const said = turn.before.filter((x) => x.missing === undefined && x.reason === o.reason && x.result === o.result).length;
  return order[said % order.length]!.text;
}

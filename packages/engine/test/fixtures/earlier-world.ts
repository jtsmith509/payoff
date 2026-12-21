import { type World, worldHash } from '../../src';

/** I383. Compare a completed simulation with records from before the rename.
 * Only for these standard starts, write the home names and profile field order as recorded.
 * Keep the original digests so a change to any other part of the world still fails. */
export function earlierWorldJSON(w: Omit<World, 'identity'>): string {
  const pr = w.promotion?.profile;
  let saved = w;
  if (pr && w.promotion) {
    const { shortName, founded, homeTownId, tagline, history, bookingIdentity, brand, circuitName, tentpoleName, ...rest } = pr;
    const profile = { shortName, founded, homeTownId, tagline, history, bookingIdentity, brand, circuitName, tentpoleName, ...rest };
    saved = { ...w, promotion: { ...w.promotion, profile } };
  }
  return JSON.stringify(saved).replaceAll('Port Quinlan', 'Harbor City').replaceAll('Tidewater Circuit', 'Harbor Circuit').replaceAll('PQW', 'HCW');
}

/** These recordings omit the engine identity, which changes each release. */
export const earlierWorldHash = (w: Omit<World, 'identity'>): string =>
  worldHash(JSON.parse(earlierWorldJSON(w)) as World);

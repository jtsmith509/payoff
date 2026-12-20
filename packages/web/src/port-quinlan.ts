/** Earlier saves use the original house names (I383). Translate the game’s own labels on read.
 * Never edit the source slot, a wrestler's name, an identifier or the player's save label. */
import { HARBOR_CITY_PROFILE, HOME_PROMOTION, HOME_TOWN, promotionProfile, type PromotionProfile } from '@payoff/engine';

type Row = Record<string, unknown>;
const row = (x: unknown): x is Row => x !== null && typeof x === 'object' && !Array.isArray(x);
const oldTown = 'Harbor City';
const home = HARBOR_CITY_PROFILE;

export const promotionName = (name: string): string => name === 'Harbor City Wrestling' ? HOME_PROMOTION : name;

function copy(text: string): string {
  return text.replace(/\bHarbor City (?:Winter|Lamplight) Classic\b/g, home.tentpoleName)
    .replace(/\bHarbor City\b/g, HOME_TOWN).replace(/\bHCW\b/g, home.shortName)
    .replace(/\bHarbor Circuit\b/g, 'Tidewater Circuit');
}

// Only these fields hold authored prose, printed billing or place names. Personal names on a
// picture card, in a night’s results and in the packed week’s name table stay as recorded.
const printed = new Set([
  'town', 'closedTowns', 'cancelled', 'note', 'pitch', 'story', 'deck', 'strips',
  'title', 'belt', 'text', 'lead', 'next', 'visitor', 'bids', 'moves',
  'masthead', 'headline', 'body', 'paper', 'subject', 'address', 'inside', 'paragraphs',
  'routing', 'message', 're', 'sub', 'building',
]);

/** Walk only records which print the home names. Arrays of lines inherit the field of the lines.
 * Packed nights (year.ts) put the town at index 1, with optional town ID at index 7. */
function record(value: unknown, field: string, parent = ''): unknown {
  if (typeof value === 'string') {
    if (field === 'promotion' || field === 'office') return promotionName(value);
    if (field === 'short' && value === 'HCW') return home.shortName;
    if (field === 'event' && /^Harbor City (Winter|Lamplight) Classic$/.test(value)) return home.tentpoleName;
    if ((field === 'venue' || (field === 'name' && parent === 'venue')) && value === 'Harbor City Memorial Hall') return copy(value);
    if (field === 'name' && parent === 'stations' && value === oldTown) return HOME_TOWN;
    if (field === 'line' || (field === 'name' && (parent === 'commission' || parent === 'title'))) {
      return /^(Harbor City|HCW) Heavyweight Championship$/.test(value) ? copy(value) : value;
    }
    if (field === 'from' && parent === 'paper' && value === 'The Harbor City Courier') return copy(value);
    return printed.has(field) ? copy(value) : value;
  }
  if (Array.isArray(value)) {
    if (field === 'nights' && Array.isArray(value[6]) && typeof value[1] === 'string') {
      const night = value.slice() as unknown[];
      if (night[1] === oldTown && (night[7] == null || night[7] === home.homeTownId)) night[1] = HOME_TOWN;
      night[6] = record(night[6], 'bouts');
      return night;
    }
    return value.map((item: unknown) => record(item, field, parent));
  }
  if (!row(value)) return value;
  // Forecast ranges are looked up by the name printed on the night.
  if (field === 'towns' && Object.hasOwn(value, oldTown) && !Object.hasOwn(value, HOME_TOWN)) {
    const { [oldTown]: range, ...rest } = value;
    return { ...rest, [HOME_TOWN]: range };
  }
  return Object.fromEntries(Object.entries(value).map(([key, v]) => [
    key, key === 'town' && value.townId && value.townId !== home.homeTownId ? v : record(v, key, field),
  ]));
}

export function homeNames(save: Row): Row {
  const w = save.world;
  if (save.v !== 2 || !row(w) || !Array.isArray(w.towns)) return save;
  const p = row(w.promotion) ? w.promotion : null;
  const isOldHome = (t: unknown): t is Row => row(t) && t.id === home.homeTownId && t.name === oldTown;
  const profile = row(p?.profile) ? promotionProfile({ profile: p.profile as unknown as PromotionProfile }) : undefined;
  const name = typeof p?.name === 'string' ? promotionName(p.name) : p?.name;
  if (!w.towns.some(isOldHome) && name === p?.name && (!profile || profile === p?.profile)) return save;

  const world: Row = { ...w, towns: w.towns.map((t: unknown) => isOldHome(t) ? { ...t, name: HOME_TOWN } : t) };
  if (p) world.promotion = { ...p, name, ...(profile ? { profile } : {}), ...(p.title ? { title: record(p.title, 'title') } : {}) };
  for (const key of ['bids', 'tv', 'inbox']) if (w[key]) world[key] = record(w[key], key);
  const out: Row = { ...save, world };
  for (const key of ['reports', 'bills', 'cards', 'reviews', 'year', 'forecast', 'answers', 'draft', 'log']) {
    if (save[key]) out[key] = record(save[key], key);
  }
  return out;
}

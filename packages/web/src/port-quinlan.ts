/** Earlier saves use the original house names (I383). Translate the game’s own labels on read.
 * Never edit the source slot, a wrestler's name, an identifier or the player's save label. */
import { HARBOR_CITY_PROFILE, HOME_PROMOTION, HOME_TOWN, promotionProfile, type PromotionProfile } from '@payoff/engine';

type Row = Record<string, unknown>;
const row = (x: unknown): x is Row => x !== null && typeof x === 'object' && !Array.isArray(x);
const oldTown = 'Harbor City';
const home = HARBOR_CITY_PROFILE;

export const promotionName = (name: string): string => name === 'Harbor City Wrestling' ? HOME_PROMOTION : name;

function copy(text: string, names: readonly string[] = []): string {
  return text.replace(/\b(?:Harbor City(?: (?:Winter|Lamplight) Classic)?|HCW|Harbor Circuit)\b/g, (label, at: number) => {
    // The same sentence can bill "Harbor City Jack" and give the town. Protect only the
    // occurrence inside a recorded name. Imported names are literal text, including punctuation.
    if (names.some(name => {
      const start = text.lastIndexOf(name, at), end = start + name.length;
      return start >= 0 && end >= at + label.length && !/\w/.test(text.charAt(start - 1)) && !/\w/.test(text.charAt(end));
    })) return label;
    if (label === oldTown) return HOME_TOWN;
    if (label === 'HCW') return home.shortName;
    if (label === 'Harbor Circuit') return 'Tidewater Circuit';
    return home.tentpoleName;
  });
}

/** A past billing can survive only on a card, in a bout or in the names kept with the mail or packed week. */
function personalNames(world: Row, save: Row): string[] {
  const names = new Set<string>();
  const add = (name: unknown) => { if (typeof name === 'string' && copy(name) !== name) names.add(name); };
  const rows = (value: unknown): Row[] => Array.isArray(value) ? value.filter(row) : row(value) ? Object.values(value).filter(row) : [];
  for (const list of [world.characters, world.wrestlers, world.contacts, save.cards]) {
    for (const person of rows(list)) { add(person.name); add(person.ringName); }
  }
  for (const item of rows(world.inbox)) if (row(item.names)) Object.values(item.names).forEach(add);
  for (const report of rows(save.reports)) {
    if (Array.isArray(report.names)) report.names.forEach(add);
    for (const night of rows(report.nights)) for (const bout of rows(night.matches)) { add(bout.a); add(bout.b); }
  }
  for (const bill of rows(save.bills)) for (const bout of rows(bill.bouts)) { add(bout.a); add(bout.b); }
  return [...names];
}

// Only these fields hold authored prose, printed billing or place names. Personal names on a
// picture card, in a night’s results and in the packed week’s name table stay as recorded.
const printed = new Set([
  'cancelled', 'note', 'pitch', 'story', 'deck', 'strips',
  'title', 'belt', 'text', 'lead', 'next', 'visitor', 'bids', 'moves',
  'masthead', 'headline', 'body', 'subject', 'address', 'inside', 'paragraphs',
  'routing', 'message', 're', 'sub',
]);

/** Walk only records which print the home names. Arrays of lines inherit the field of the lines.
 * Packed nights (year.ts) put the town at index 1, with optional town ID at index 7. */
function record(value: unknown, field: string, names: readonly string[], parent = ''): unknown {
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
    if (field === 'town' || field === 'closedTowns' || field === 'building' || field === 'paper') return copy(value);
    return printed.has(field) ? copy(value, names) : value;
  }
  if (Array.isArray(value)) {
    if (field === 'nights' && Array.isArray(value[6]) && typeof value[1] === 'string') {
      const night = value.slice() as unknown[];
      if (night[1] === oldTown && (night[7] == null || night[7] === home.homeTownId)) night[1] = HOME_TOWN;
      night[6] = record(night[6], 'bouts', names);
      return night;
    }
    return value.map((item: unknown) => record(item, field, names, parent));
  }
  if (!row(value)) return value;
  // Forecast ranges are looked up by the name printed on the night.
  if (field === 'towns' && Object.hasOwn(value, oldTown) && !Object.hasOwn(value, HOME_TOWN)) {
    const { [oldTown]: range, ...rest } = value;
    return { ...rest, [HOME_TOWN]: range };
  }
  return Object.fromEntries(Object.entries(value).map(([key, v]) => [
    key, key === 'town' && value.townId && value.townId !== home.homeTownId ? v : record(v, key, names, field),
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

  const names = personalNames(w, save);
  const world: Row = { ...w, towns: w.towns.map((t: unknown) => isOldHome(t) ? { ...t, name: HOME_TOWN } : t) };
  if (p) world.promotion = { ...p, name, ...(profile ? { profile } : {}), ...(p.title ? { title: record(p.title, 'title', names) } : {}) };
  for (const key of ['bids', 'tv', 'inbox']) if (w[key]) world[key] = record(w[key], key, names);
  const out: Row = { ...save, world };
  for (const key of ['reports', 'bills', 'cards', 'reviews', 'year', 'forecast', 'answers', 'draft', 'log']) {
    if (save[key]) out[key] = record(save[key], key, names);
  }
  return out;
}

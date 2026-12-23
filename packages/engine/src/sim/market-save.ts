import { sha256Hex, type Constants } from '@payoff/constants';
import { generateDraftPool } from '../gen/draft';
import type { World } from '../model/world';
import { openingCast, type OutsideMarket, type OutsideWrestler } from './market';

/** Only the living career has this wire format. A running world always has ordinary, complete records. */
const fields = ['characters', 'wrestlers', 'pastProspects', 'estimates', 'relationships', 'pastRelationships'] as const;
type Field = typeof fields[number];
type Shape = string[];
type Row = [number, ...unknown[]];
type Packed = Omit<World, Field | 'outside'> & Record<Field, Row> & {
  outside: Omit<OutsideMarket, 'cast'> & { format: 'cast-1'; shapes: Shape[]; people: [string, Row][]; hash: string; seeded: Seeded };
};
/** The regenerated cast in brief: its words, and the total of its numbers. */
type Seeded = readonly [words: string, total: number];
type Header = Pick<World, 'identity' | 'contacts'>;
type Origins = { constants: Constants; people: Map<string, Partial<OutsideWrestler>>; seeded: Seeded };
/** The casts already made, by what makes them, so every save of a career shares one. The title and Load Game read
 * several saves at a time, and a cast takes most of a fifth of a second. The last few careers are enough. */
const openings = new Map<string, Origins>();
const CAREERS = 8;

/** Browsers differ in the last digits of log and exp, so the regenerated cast can too. A total compared
 * within a small margin allows that. Rounding each number wouldn't: two browsers can round it apart. */
const MARGIN = 0.01;
function inBrief(people: Origins['people']): Seeded {
  let total = 0;
  const words = JSON.stringify([...people], (_, v) => typeof v === 'number' ? (total += v, 0) : v);
  return [sha256Hex(words), total];
}
const hashOf = (w: Packed) => sha256Hex(JSON.stringify({ ...w, outside: { ...w.outside, hash: '' } }));

// Regenerate the ordinary draft and both outside pools only once per run. Names and order matter
// when the generator redraws duplicates. A later recruit has no such baseline and is kept in full.
function origins({ identity, contacts }: Header, c: Constants) {
  const key = JSON.stringify([identity, contacts.map(k => [k.id, k.name])]);
  const hit = openings.get(key);
  if (hit?.constants === c) {
    openings.delete(key);
    openings.set(key, hit);
    return hit;
  }
  const pool = generateDraftPool(identity, c, { recipe: 4 });
  const { market } = openingCast(pool, contacts, pool.nextCharacterSeq, c);
  const people = new Map<string, Partial<OutsideWrestler>>();
  for (const character of pool.characters) {
    const id = character.id;
    people.set(id, { id, character, wrestler: pool.wrestlers[id] });
  }
  for (const p of market.cast) people.set(p.id, p);
  const entry: Origins = { constants: c, people, seeded: inBrief(people) };
  openings.set(key, entry);
  if (openings.size > CAREERS) openings.delete(openings.keys().next().value!);
  return entry;
}

// A shape records field order once for all similar records. [] copies the corresponding
// seeded value. [-1, ...] is an array, [shape, ...] an object. No rounding of grades or errors.
export function writeMarketSave(w: World, c: Constants): World | Packed {
  if (!w.outside || w.career?.market !== 'living-v1') return w;
  const { people, seeded } = origins(w, c);
  const shapes: Shape[] = [], indices = new Map<string, number>();
  function pack(value: unknown, base?: unknown): unknown {
    if (base !== undefined && (base === value || (typeof value === 'object' &&
      JSON.stringify(value) === JSON.stringify(base)))) return [];
    if (!value || typeof value !== 'object') return value;
    if (Array.isArray(value)) return [-1, ...value.map(x => pack(x))];
    const entries = Object.entries(value).filter(([, v]) => v !== undefined);
    const keys = entries.map(([key]) => key), key = JSON.stringify(keys);
    let index = indices.get(key);
    if (index === undefined) {
      index = shapes.push(keys) - 1;
      indices.set(key, index);
    }
    const original = base as Record<string, unknown> | undefined;
    return [index, ...entries.map(([k, v]) => pack(v, original?.[k]))];
  }
  const cast: [string, Row][] = w.outside.cast.map(p => [p.id, pack(p, people.get(p.id)) as Row]);
  const rows = Object.fromEntries(fields.map(k => [k, pack(w[k])])) as Record<Field, Row>;
  const { cast: _cast, ...rest } = w.outside;
  const packed: Packed = { ...w, ...rows, outside: { ...rest, format: 'cast-1', shapes, people: cast, seeded, hash: '' } };
  return { ...packed, outside: { ...packed.outside, hash: hashOf(packed) } };
}

/** Plain saved data. A copy, so what happens to the loaded world can't reach the next save read. */
function copyOf(x: unknown): unknown {
  if (Array.isArray(x)) return x.map(copyOf);
  return x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, copyOf(v)])) : x;
}

/** Expand before validating the page's career. Refuse a different recipe or damaged data. */
export function readMarketSave(w: World | Packed, c: Constants): World {
  if (!w.outside || !('format' in w.outside)) return w as World;
  const { format, shapes, people, hash, seeded, ...rest } = w.outside;
  if (format !== 'cast-1' || w.career?.market !== 'living-v1') throw Error('Unknown market save');
  if (hashOf(w as Packed) !== hash) throw Error('Market save is damaged');
  const { people: made, seeded: here } = origins(w, c);
  if (here[0] !== seeded[0] || !(Math.abs(here[1] - seeded[1]) < MARGIN)) throw Error('Market save did not reproduce');
  function unpack(row: unknown, base?: unknown): unknown {
    if (!Array.isArray(row)) return row;
    if (!row.length) {
      if (base === undefined) throw Error('Unknown market record');
      return copyOf(base);
    }
    const [index, ...items] = row;
    if (index === -1) return items.map(x => unpack(x));
    const keys = shapes[index];
    if (!keys || keys.length !== items.length) throw Error('Incomplete market record');
    const ref = base as Record<string, unknown> | undefined;
    return Object.fromEntries(keys.map((key, i) => [key, unpack(items[i], ref?.[key])]));
  }
  const cast = people.map(([id, row]) => unpack(row, made.get(id)) as OutsideWrestler);
  const rows = Object.fromEntries(fields.map(k => [k, unpack(w[k])])) as Pick<World, Field>;
  return { ...w, ...rows, outside: { cast, ...rest } };
}

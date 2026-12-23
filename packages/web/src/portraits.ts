/**
 * Who gets which painted portrait (BACKLOG 76; the portraits design §2). Read from the world alone, so saves carry
 * nothing new: the fixed cast of territory 2 and its booker have their own portraits; every other wrestler gets one from
 * the pool by division, mask, build and age; a booker elsewhere gets a stand-in of his age. Anyone with no match keeps
 * the drawn face.
 *
 * The pool is handed out over everyone the world has ever created, in creation order, the prospects who came and went
 * included, so nobody's face changes when someone arrives or leaves. Within a set of images, none is given twice before
 * every one has been given once.
 */
import type { Constants } from '@payoff/constants';
import { drawArrivals, drawName, drawWomanName, generateProspect, RngStream, seedIndexedStream, type OwnerView,
  billedWeight, isMaskedRingName, sizeLabel, type Character, type DraftPool, type World, type WrestlerState } from '@payoff/engine';
import { portraitParts, seeded, type PaintedRef } from './art';

interface Images { key: string; head: string; bust: string }
export interface NamedEntry extends Images { name: string }
export interface PoolEntry extends Images {
  division: 'men' | 'women';
  build: 'light' | 'heavy' | 'giant' | 'lean' | 'strong';
  age: 'u30' | '30s' | '37p' | 'any';
  masked: boolean;
  skin: string; hair: string; facial: string;
}
export interface StaffEntry extends Images { role: 'booker'; age: '35p' | '50p'; skin: string; hair: string; facial: string }
export interface PortraitData { version: 1; named: NamedEntry[]; pool: PoolEntry[]; staff: StaffEntry[] }
export const EMPTY_PORTRAITS: PortraitData = Object.freeze({ version: 1, named: [], pool: [], staff: [] }) as PortraitData;
export type PortraitPick = { kind: 'named' | 'pool' | 'staff'; key: string } | { kind: 'drawn' };

/** The page's packed portraits (`#portrait-data`, written by the build); the empty set when absent or unreadable. */
export function readPortraitData(doc: { getElementById(id: string): { textContent: string | null } | null } | null): PortraitData {
  try {
    const text = doc?.getElementById('portrait-data')?.textContent;
    if (!text) return EMPTY_PORTRAITS;
    const d = JSON.parse(text) as Partial<PortraitData>;
    const ok = <T extends Images>(list: unknown): T[] => (Array.isArray(list) ? list.filter((e): e is T =>
      !!e && typeof e.key === 'string' && typeof e.head === 'string' && typeof e.bust === 'string') : []);
    return { version: 1, named: ok<NamedEntry>(d.named), pool: ok<PoolEntry>(d.pool), staff: ok<StaffEntry>(d.staff) };
  } catch {
    return EMPTY_PORTRAITS;
  }
}

/** Territory 2's fixed cast and booker (ids and legal names as every written scenario starts them, 2026-12-12). */
export const NAMED_PORTRAITS: ReadonlyArray<{ seed: number; id: string; legal: string; key: string }> = [
  ['C0002', 'Stan Colter', 'stan-colter'], ['C0004', 'Lou Tolliver', 'weasel'], ['C0005', 'Ed Easton', 'ed-easton'],
  ['C0006', 'Sam Hale', 'sunny-sam-hale'], ['C0007', 'Sam Kincaid', 'phantom-terror'], ['C0008', 'Hal Logan', 'lefty-logan'],
  ['C0009', 'Vic Oakes', 'rocky-oakes'], ['C0010', 'Abe Slade', 'abe-slade'], ['C0011', 'Sam Calder', 'steady-sam-calder'],
  ['C0012', 'Otto Rourke', 'otto-rourke'], ['C0013', 'Sid Tully', 'sid-tully'], ['C0014', 'Pat Conley', 'sailor-pat-conley'],
  ['C0015', 'Curt Stroud', 'midnight-condor'], ['C0016', 'Earl Radford', 'flash-radford'], ['C0017', 'Gil Boyle', 'red-gil-boyle'],
  ['C0026', 'Cliff Calder', 'cliff-calder'], ['C0032', 'Cliff Calder', 'cliff-calder'], ['C0033', 'Vern Graves', 'vern-graves'],
  ['C0037', 'Frank Kruger', 'professor-kruger'],
].map(([id, legal, key]) => ({ seed: 2, id: id!, legal: legal!, key: key! }));
export const MASKED_NAMED = new Set(['phantom-terror', 'midnight-condor']);
/** A woman's billed weight under this reads lean, at or over it strong: the women's mean in the body model, fixed. */
export const WOMEN_LEAN_BELOW_LB = 140;

const SKIN: Readonly<Record<string, string>> = {
  '#f3d5b9': 'light', '#e9bd94': 'light', '#d9a274': 'medium', '#c4885a': 'tan', '#a56b43': 'brown', '#7b4b2c': 'dark', '#5c3720': 'dark',
};
const FACIAL: Readonly<Record<string, string>> = { mustache: 'moustache', handlebar: 'moustache', beard: 'beard', goatee: 'beard', sideburns: 'sideburns', none: 'none' };

interface Person { ch: Character; w: WrestlerState | undefined }
interface Traits { division: 'men' | 'women'; masked: boolean; build: PoolEntry['build']; age: 'u30' | '30s' | '37p'; skin: string; hair: string | null; facial: string }

/** Age in whole years at the later of the world's first week and his 22nd birthday: fixed for the game. */
const anchoredAge = (ch: Character) => Math.floor((Math.max(0, ch.birthWeek + 22 * 52) - ch.birthWeek) / 52);

/** A wrestler's build, from his division and billed weight: the pool portrait's, and the painted finish's figure. */
export function buildOf(seed: number, ch: Character): PoolEntry['build'] {
  const lb = billedWeight(seed, ch, false);
  if (ch.division === 'women') return lb < WOMEN_LEAN_BELOW_LB ? 'lean' : 'strong';
  const size = sizeLabel(lb);
  return size === 'Giant' ? 'giant' : size === 'Heavyweight' ? 'heavy' : 'light';
}

function traitsOf(seed: number, p: Person): Traits {
  const division = p.ch.division === 'women' ? 'women' : 'men';
  const masked = isMaskedRingName(p.w?.ringName ?? p.ch.name);
  const build = buildOf(seed, p.ch);
  const years = anchoredAge(p.ch);
  const age = years < 30 ? 'u30' : division === 'women' || years < 37 ? '30s' : '37p';
  const parts = portraitParts(p.ch.id);
  return { division, masked, build, age, skin: SKIN[parts.skin] ?? 'medium', hair: division === 'men' && !masked ? parts.hair : null, facial: FACIAL[parts.facial] ?? 'none' };
}

const tie = (seed: number, id: string, key: string) => seeded(`pool:${seed}:${id}:${key}`)();
const order = (id: string) => Number(id.replace(/\D/g, '')) || 0;

/** A cast identity follows the original person across scenarios, even without the optional image data. */
export function castKey(seed: number, ch: Pick<Character, 'id' | 'name'>, masked: boolean): string | undefined {
  const n = NAMED_PORTRAITS.find(x => x.seed === seed && x.id === ch.id && x.legal === ch.name);
  return n && masked === MASKED_NAMED.has(n.key) ? n.key : undefined;
}

/** The person's own portrait, the drawn face when the data lacks it, or null outside the cast. */
function namedPick(world: PortraitSource, p: Person, data: PortraitData): PortraitPick | null {
  const key = castKey(world.identity.seed, p.ch, isMaskedRingName(p.w?.ringName ?? p.ch.name));
  if (!key) return null;
  return data.named.some(e => e.key === key) ? { kind: 'named', key } : { kind: 'drawn' };
}

const AGES = ['u30', '30s', '37p'];
// The draft contains the same people in creation order, before anyone signs.
type PortraitSource = World | DraftPool;
const cache = new WeakMap<PortraitSource, WeakMap<PortraitData, ReadonlyMap<string, PortraitPick>>>();

// The Office includes this week's new arrivals before the save contains them. Reproduce just their builds
// from private copies of the talent streams, in creation order, so the ordinary portrait assignment is stable.
const arrivals = new WeakMap<World, World>();
export function withArrivals(world: World, view: OwnerView, c: Constants): World {
  const week = world.week + 1;
  if (view.calendar.week !== week) return world;
  const hit = arrivals.get(world);
  if (hit) return hit;
  const fresh = view.pool.filter(r => !world.characters[r.id]);
  if (!fresh.length) return world;
  const characters = { ...world.characters }, wrestlers = { ...world.wrestlers };
  const taken = new Set([...Object.values(characters).map(ch => ch.name), ...world.pastProspects.map(p => p.character.name)]);
  const talent = new RngStream(world.rng.talent);
  const { school } = drawArrivals(c, talent);
  for (const [i, r] of fresh.entries()) {
    const woman = r.division === 'women';
    const stream = woman ? new RngStream(seedIndexedStream(world.identity.seed, 'women_prospect', week)) : talent;
    const name = (woman ? drawWomanName : drawName)(stream, taken);
    if (name !== (r.legalName ?? r.name)) return world;
    taken.add(name);
    const p = generateProspect({ id: r.id, name, source: woman || i < school ? 'school' : 'other', week }, stream,
      { p: c.OTHER_BOOM_P, mean: c.OTHER_BOOM_MEAN });
    characters[r.id] = { ...p.character, division: r.division };
    wrestlers[r.id] = { ...p.wrestler, alignment: r.alignment!, ringName: r.name };
  }
  const source = { ...world, characters, wrestlers };
  arrivals.set(world, source);
  return source;
}

/** Every person's portrait, for everyone the world has ever created. */
export function assignPortraits(world: PortraitSource, data: PortraitData): ReadonlyMap<string, PortraitPick> {
  const hit = cache.get(world)?.get(data);
  if (hit) return hit;
  const seed = world.identity.seed;
  const booker = 'staff' in world ? world.staff.booker.id : world.promotion?.staff.booker.id;
  const byId = new Map<string, Person>();
  if ('pastProspects' in world) for (const pp of world.pastProspects) byId.set(pp.character.id, { ch: pp.character, w: pp.wrestler });
  for (const ch of Object.values(world.characters)) byId.set(ch.id, { ch, w: world.wrestlers[ch.id] });
  const people = [...byId.values()].sort((a, b) => order(a.ch.id) - order(b.ch.id) || a.ch.id.localeCompare(b.ch.id));
  const out = new Map<string, PortraitPick>();
  const uses = new Map<string, number>(), last = new Map<string, number>(), stays = new Map<string, number>();
  people.forEach((p, i) => {
    const id = p.ch.id;
    const named = namedPick(world, p, data);
    if (named) { out.set(id, named); return; }
    if (id === booker) {
      const band = anchoredAge(p.ch) < 50 ? '35p' : '50p';
      const pick = [...data.staff].sort((a, b) => Number(a.age !== band) - Number(b.age !== band) || tie(seed, id, a.key) - tie(seed, id, b.key))[0];
      out.set(id, pick ? { kind: 'staff', key: pick.key } : { kind: 'drawn' });
      return;
    }
    if (p.ch.source === 'staff' || !p.w) return;
    const t = traitsOf(seed, p);
    const same = data.pool.filter((e) => e.division === t.division && e.masked === t.masked);
    const build = same.filter((e) => e.build === t.build);
    // Same age band, or the next one over once that is used up (never under-30 to 37 and over, I312).
    const near = build.filter((e) => e.age === 'any' || Math.abs(AGES.indexOf(e.age) - AGES.indexOf(t.age)) <= 1);
    const set = near.length ? near : build.length ? build : same;
    if (!set.length) { out.set(id, { kind: 'drawn' }); return; }
    // A repeat goes first to a face only prospects wore: most prospects leave, a veteran stays on the books, so his
    // face counts four times over (I312). The next age band costs less than any repeat, more than any look hint.
    const score = (e: PoolEntry) => 10 * (uses.get(e.key) ?? 0) + 30 * (stays.get(e.key) ?? 0)
      + (e.age === 'any' || e.age === t.age ? 0 : 4)
      + Number(e.skin !== t.skin) + Number(t.hair !== null && e.hair !== t.hair) + Number(e.facial !== t.facial);
    const best = set.map((e) => ({ e, s: score(e), l: last.get(e.key) ?? -1, h: tie(seed, id, e.key) }))
      .sort((a, b) => a.s - b.s || a.l - b.l || a.h - b.h)[0]!.e;
    uses.set(best.key, (uses.get(best.key) ?? 0) + 1);
    last.set(best.key, i);
    if (p.ch.source === 'veteran') stays.set(best.key, (stays.get(best.key) ?? 0) + 1);
    out.set(id, { kind: 'pool', key: best.key });
  });
  let byData = cache.get(world);
  if (!byData) cache.set(world, (byData = new WeakMap()));
  byData.set(data, out);
  return out;
}

export const portraitFor = (world: PortraitSource, id: string, data: PortraitData): PortraitPick => assignPortraits(world, data).get(id) ?? { kind: 'drawn' };

/** The images for a person's portrait, or null for the drawn face. */
export function paintedRef(world: PortraitSource, id: string, data: PortraitData): PaintedRef | null {
  const pick = portraitFor(world, id, data);
  if (pick.kind === 'drawn') return null;
  const list: readonly Images[] = pick.kind === 'named' ? data.named : pick.kind === 'pool' ? data.pool : data.staff;
  const e = list.find((x) => x.key === pick.key);
  return e ? { key: e.key, head: e.head, bust: e.bust } : null;
}

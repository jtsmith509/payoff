import { sceneFor } from './official';
import type { MatchLine } from './report';
import type { Cue, ShowBout, ShowFrame, ShowPlan } from './show-plan';

export type Sides = (id: string) => 'face' | 'heel' | undefined;
export interface Ending {
  pin: boolean;
  reaction: 'pop' | 'boos' | 'protest' | 'groan' | 'murmur' | null;
}

export const RESPONSE_MS = 520;
/** The packed hall's own recordings, kept for a match the whole house came for. */
const PACKED: Partial<Record<string, string>> = { pop: 'cheer', boos: 'boo', protest: 'gasp' };
const takes = new Map([['pop', 3], ['boos', 3], ['groan', 3], ['chop', 3], ['bump', 3], ['rope', 2], ['effort', 2], ['protest', 2]]);

/** Choose takes before the show so a skipped picture, a slow load or the Sound switch can't change later bouts. */
export function soundTakes(plan: ShowPlan) {
  const selected = new Map<ShowBout | ShowFrame | Cue, string>();
  const next = new Map<string, number>();
  const decisions = new Map<string, number>();
  function choose(key: ShowBout | ShowFrame | Cue, id: string | null, rotation: Map<string, number>, avoid?: string) {
    if (!id) return;
    const n = takes.get(id) ?? 1;
    const take = (i: number) => i ? `${id}-${i + 1}` : id;
    let i = (rotation.get(id) ?? plan.soundSeed ?? 0) % n;
    if (take(i) === avoid) i = (i + 1) % n;
    selected.set(key, take(i));
    rotation.set(id, i + 1);
  }
  for (const b of plan.bouts) {
    // Reserve the decision first. An earlier near fall can bring the same reaction with a different take.
    const packed = b.big && !plan.thin ? PACKED[b.ending.reaction ?? ''] : undefined;
    if (packed) selected.set(b, packed); else choose(b, b.ending.reaction, decisions);
    for (const f of b.frames) {
      choose(f, f.sound, next, selected.get(b));
      for (const c of f.cues ?? []) choose(c, c.sound, next, selected.get(b));
    }
  }
  return selected;
}

/** A score alone doesn't tell us how a fall was taken. A saved scene can tell us what the house saw. */
export function endingFor(m: MatchLine, winner: string | null, sides: Sides): Ending {
  if (m.finish === 'draw') return { pin: false, reaction: 'groan' };
  if (m.finish === 'no_contest') return { pin: false, reaction: 'murmur' };
  if (!winner || !m.ids) return { pin: false, reaction: null };
  if (m.scene === 'blind-1' && sceneFor(m) === m.scene) return { pin: false, reaction: 'protest' };
  const pin = !m.broken && m.finish === 'clean' && m.fall === 'slam_and_press';
  const w = sides(winner), l = sides(m.ids[0] === winner ? m.ids[1] : m.ids[0]);
  return { pin, reaction: !w || !l || w === l ? null : w === 'face' ? 'pop' : 'boos' };
}

/** What the ring announcer says over a match: before its bell and at its finish. He never says a name. The page prints them. */
export interface Calls { before: string[]; after: string[]; /** The belt has a new holder, so the band plays. */ crowned?: true }
const KIND_CALL = { falls: 'say-falls', nodq: 'say-nodq', cage: 'say-cage', llt: 'say-llt' } as const;

export function callsFor(m: MatchLine, main: boolean): Calls {
  const kind = m.belt ? 'say-title' : m.stip ? KIND_CALL[m.stip] : null;
  const before = main ? ['say-main', ...(kind ? [kind] : [])] : [kind ?? 'say-one-fall'];
  const after = m.finish === 'draw' ? ['say-draw'] : m.finish === 'dq' && m.winner !== null ? ['say-dq'] : m.winner !== null ? ['say-winner'] : [];
  const b = m.belt, crowned = !!b && b.to !== null && b.to !== b.from;
  if (after.length && b?.to) after.push(crowned ? 'say-new' : 'say-still');
  return { before, after, ...(crowned && after.length ? { crowned: true as const } : {}) };
}

/** The night's opening. The announcer recorded a welcome for each of the five towns; anywhere else hears "Ladies and gentlemen". */
export interface Opening { music: string; says: { id: string; at: number }[]; /** The first match waits this long. */ ms: number }
const WELCOMES = ['Port Quinlan', 'Millbrook', 'Fairview', 'Cedar Falls', 'Lone Pine'];
export function openingFor(town: string, classic: boolean): Opening {
  // The Classic's name ends just before its last chord, at 8.1 seconds, and the chord rings out. An ordinary night gets
  // three bars, and the band fades under the first call.
  if (classic) return { music: 'classic', says: [{ id: 'say-ladies', at: 1600 }, { id: 'say-classic', at: 5250 }], ms: 10900 };
  return { music: 'band', says: [{ id: WELCOMES.includes(town) ? 'say-' + town.toLowerCase().replace(' ', '-') : 'say-ladies', at: 1900 }], ms: 5650 };
}

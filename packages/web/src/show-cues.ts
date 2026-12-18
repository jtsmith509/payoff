import { sceneFor } from './official';
import type { MatchLine } from './report';
import type { Cue, ShowBout, ShowFrame, ShowPlan } from './show-plan';

export type Sides = (id: string) => 'face' | 'heel' | undefined;
export interface Ending {
  pin: boolean;
  reaction: 'pop' | 'boos' | 'protest' | 'groan' | 'murmur' | null;
}

export const RESPONSE_MS = 520;
const takes = new Map([['pop', 3], ['boos', 3], ['groan', 3], ['chop', 3], ['bump', 3], ['rope', 2], ['effort', 2], ['protest', 2]]);

/** Choose takes before the show so a skipped picture, a slow load or the Sound switch can't change later bouts. */
export function soundTakes(plan: ShowPlan) {
  const selected = new Map<ShowBout | ShowFrame | Cue, string>();
  const next = new Map<string, number>();
  const decisions = new Map<string, number>();
  function choose(key: ShowBout | ShowFrame | Cue, id: string | null, rotation = next) {
    if (!id) return;
    const n = takes.get(id) ?? 1;
    const i = (rotation.get(id) ?? plan.soundSeed ?? 0) % n;
    selected.set(key, i ? `${id}-${i + 1}` : id);
    rotation.set(id, i + 1);
  }
  for (const b of plan.bouts) {
    for (const f of b.frames) {
      choose(f, f.sound);
      for (const c of f.cues ?? []) choose(c, c.sound);
    }
    // A missing earlier crowd painting must not change a later ruling.
    choose(b, b.ending.reaction, decisions);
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

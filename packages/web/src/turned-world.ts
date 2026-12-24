/**
 * The world as this week's turns will leave it (I488). A turn waits in the Office until the week runs, so a page that
 * reads the booker's view between weeks would judge a pair on the sides they're about to leave. Read-only: the engine
 * makes the turn itself (sim/tick.ts, D128 H4), and a test holds this to the cards it hands over.
 */
import type { World } from '@payoff/engine';

export function turnedWorld(world: World, turns: readonly string[]): World {
  const due = turns.filter((id) => world.wrestlers[id]);
  if (!due.length) return world;
  const wrestlers = { ...world.wrestlers };
  for (const id of due) wrestlers[id] = { ...wrestlers[id]!, alignment: wrestlers[id]!.alignment === 'face' ? 'heel' : 'face', turnedWeek: world.week + 1 };
  return { ...world, wrestlers };
}

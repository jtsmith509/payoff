import { stepWeek, worldHash, type TickResult, type World } from '@payoff/engine';
import { completeLog, type Save } from './save';

export interface ClassicTry {
  number: number;
  main: string;
  result: string;
  stars: number | null;
  house: number | null;
  won: boolean;
}

export function readTry(value: unknown): ClassicTry | undefined {
  if (!value || typeof value !== 'object') return;
  const { number, main, result, stars, house, won } = value as ClassicTry;
  if (Number.isSafeInteger(number) && number >= 1 && number < Number.MAX_SAFE_INTEGER &&
      typeof main === 'string' && typeof result === 'string' && typeof won === 'boolean' &&
      (stars === null || Number.isFinite(stars) && stars >= 0) &&
      (house === null || Number.isSafeInteger(house) && house >= 0)) return { number, main, result, stars, house, won };
  return undefined;
}

/** Replay the actual decisions, never the substitutions allowed for an upgrade. Only return weeks before the
 * Classic. Replaying the original ending verifies the log even on saves from before the week 50 checkpoint. */
export function replayClassic(opening: World, finished: Pick<Save, 'world' | 'log'> & { classicStart?: string },
  constants: Parameters<typeof stepWeek>[1]): TickResult[] {
  if (finished.world.week !== 51 || !completeLog(finished.log, opening.week + 1, 51)) throw new Error('Incomplete season');
  const prefix: TickResult[] = [];
  let world = opening;
  for (const entry of finished.log!) {
    if (entry.week === 51 && finished.classicStart !== undefined && worldHash(world) !== finished.classicStart) {
      throw new Error('Different opening world');
    }
    const step = stepWeek(world, constants, entry.answers);
    if (step.kind !== 'done' || step.result.world.week !== entry.week) throw new Error('Decision could not be repeated');
    world = step.result.world;
    if (entry.week < 51) prefix.push(step.result);
  }
  if (prefix.at(-1)?.world.week !== 50 || worldHash(world) !== worldHash(finished.world)) throw new Error('Different ending');
  return prefix;
}

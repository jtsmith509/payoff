/** Review 36. Reading a preview must never run a week, repair a draft or award a win. */
import { calendarWeek } from '@payoff/engine';
import { checkSave, saveInfo, type Save, type SaveIdentity } from './save';
import { copyId } from './slots';

/** Only a directly playable earlier position from the same run can start a separate career. */
export function recoveryWeek(active: Save, text: string, identity: SaveIdentity): Save | null {
  try {
    const raw: unknown = JSON.parse(text);
    if (saveInfo(raw, identity, calendarWeek).status !== 'ok') return null;
    const g = checkSave(raw, identity);
    if (typeof g === 'string' || g.dropped || g.verdict || !g.run || g.run.id !== active.run?.id
      || g.promo?.id !== active.promo?.id || g.scenario.id !== active.scenario.id
      || g.world.identity.seed !== active.world.identity.seed || g.world.week >= active.world.week
      || !g.world.promotion?.roster.every(id => Object.hasOwn(g.world.wrestlers, id))) return null;
    return g;
  } catch { return null; }
}

/** Keep the history, including optional booking introductions. A copy has no launch eligibility or pending claim. */
export function separateCareer(source: Save, id: string, at: number): Save {
  if (!source.run || id === source.run.id || !/^[a-f0-9]{32}$/.test(id)) throw new Error('A new run ID is required.');
  const { stamp: _stamp, award: _award, ...copy } = source;
  return {
    ...copy, run: { ...source.run, id },
    ...(source.promo ? { promo: { ...source.promo, id: copyId(id), begun: at } } : {}),
  };
}

import { CHANNEL_SIX, FIRST_CHAMPION, ROAD_TO_DECEMBER, VACANT_BELT } from '@payoff/engine';
import type { LockKey } from './builder-copy';
import { nightLabel } from './civil';
import type { NextAction } from './hub/facts';
import { PROMOTION, SANDBOX } from './scenarios';

export function guidePrice(price: number | null): string {
  return price === null ? 'Set the ticket price, then review cards.' : 'Keep the price or change it.';
}

/** Use Lock's own reason. In particular, a draw never waits for a winner. */
export function guideBout(key: LockKey | null): string {
  switch (key) {
    case 'pick-pair': return 'Pick two wrestlers.';
    case 'pick-one': return 'Pick an opponent.';
    case 'stale-call': return 'Call the main event again.';
    case 'winner': return 'Choose a winner.';
    case 'finish': return 'Choose a finish.';
    case 'feud-call': return 'Decide whether to end the feud.';
    case null: return 'Lock the bout.';
    default: return 'Choose a length.';
  }
}

export function guideCard(card: { open: number; booker: string } | Pick<NextAction, 'act' | 'label'>): string {
  if ('act' in card) return card.act === 'approve' || card.act === 'run' ? `Card ready · ${card.label}` : card.label;
  return `${card.booker} can book the remaining ${card.open === 1 ? 'bout' : `${card.open} bouts`}.`;
}

/** The First Champion can announce early. From then on use the night the player chose. */
export function guideResult(id: string, crowning?: number, planned = false): string | null {
  switch (id) {
    case ROAD_TO_DECEMBER.id: return planned ? 'Check December’s headliner in Feuds.' : 'Choose December’s headliner in Feuds.';
    case FIRST_CHAMPION.id: {
      const week = crowning ?? FIRST_CHAMPION.announceWeek;
      return `${crowning ? 'Crown a champion' : 'Announce the belt'} in Week ${week}. ${nightLabel(week, 'Sat')}`;
    }
    case CHANNEL_SIX.id: return `The station writes in Week ${CHANNEL_SIX.offerWeek}. ${nightLabel(CHANNEL_SIX.offerWeek, 'Mon')}`;
    case VACANT_BELT.id: {
      const { aprilWeek, endWeek } = VACANT_BELT;
      return `Crown a champion in Week ${aprilWeek} or ${endWeek}. ${nightLabel(aprilWeek, 'Sat')} or ${nightLabel(endWeek, 'Sat')}`;
    }
    case PROMOTION.id: case SANDBOX.id: return 'Plan your first feud.';
    default: return null;
  }
}

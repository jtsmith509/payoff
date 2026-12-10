/**
 * Signature moves on the page: the move's name, printed in a wrestler's file as information while the move rules are
 * parked (D203). The grades, calls, record and paper lines the rules had (D196) come back with the rules.
 */
import { moveDef } from '@payoff/engine';

/** The move's name as the reports print it: "airplane spin", "Boston crab". */
export const moveName = (id: string): string => moveDef(id)?.name ?? id.replace(/_/g, ' ');

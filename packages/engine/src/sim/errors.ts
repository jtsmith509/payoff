/**
 * A decision the engine refused (D114, Codex review of the playable owner): which decision it belongs to, so a player
 * is sent back to the right one. Anything else that goes wrong in a week is a simulation fault, not the player's answer.
 */
export type DecisionKind = 'owner' | 'cards' | 'refusal' | 'recovery' | 'renewal' | 'share';

export class DecisionRejected extends Error {
  constructor(readonly decision: DecisionKind, readonly key: string, message: string) {
    super(message);
    this.name = 'DecisionRejected';
  }
}

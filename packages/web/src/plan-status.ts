/**
 * The Office's top line on Easy (the Office's plans, said once): the plan followed and where it stands, with its fix
 * only when it's behind. The checkpoint's figures live in the plan's card at the Office, not here.
 */
export type CheckState = 'ahead' | 'on' | 'behind' | 'lost';

const WORDS: Record<CheckState, string> = { ahead: 'on track', on: 'on track', behind: 'behind', lost: 'out of reach' };

export function planStatus(name: string, state: CheckState | null, fix: string | null): string {
  if (!state) return name;
  const line = `${name} · ${WORDS[state]}`;
  return state === 'behind' && fix ? `${line}. ${fix}` : line;
}

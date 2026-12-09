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

/** Sentences joined with one space, each closed with a full stop unless it already ends a sentence. */
export const sentences = (...parts: (string | null | undefined)[]): string =>
  parts.filter((p): p is string => !!p).map((p, i, xs) => (i < xs.length - 1 && !/[.!?]$/.test(p) ? `${p}.` : p)).join(' ');

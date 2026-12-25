/**
 * The paper's stories this browser has already shown, career by career (I534). A joke is fresh once, so a new career
 * leads with stories its player hasn't read before when it has any that are true. Kept beside the saves and never in
 * one: a paper that has run keeps its story whatever is remembered here.
 */
const KEY = 'payoff-paper-read', CAREERS = 8;
type Shelf = [run: string, stories: number[]][];

function shelf(): Shelf {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return (Array.isArray(raw) ? raw : []).filter((x): x is [string, unknown[]] => Array.isArray(x) && typeof x[0] === 'string' && Array.isArray(x[1]))
      .map(([run, stories]) => [run, stories.filter((n): n is number => Number.isInteger(n) && (n as number) > 0)]);
  } catch { return []; }
}
/** How many other careers have shown each story. */
export function readElsewhere(run: string): ReadonlyMap<number, number> {
  const count = new Map<number, number>();
  for (const [id, stories] of shelf()) if (id !== run) for (const n of new Set(stories)) count.set(n, (count.get(n) ?? 0) + 1);
  return count;
}
/** This career has shown the player this story. The last eight careers are kept. */
export function rememberRead(run: string, n: number): void {
  const all = shelf(), mine = all.find(([id]) => id === run)?.[1] ?? [];
  if (mine.includes(n)) return;
  try { localStorage.setItem(KEY, JSON.stringify([...all.filter(([id]) => id !== run), [run, [...mine, n]]].slice(-CAREERS))); } catch { /* a convenience only */ }
}

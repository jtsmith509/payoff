/** The Inbox uses the same active roster and deal order as the week's renewal decisions. */
interface Terms { guarantee: number; points: number }
interface Deal extends Terms { key: string; endsWeek: number }
type Reply = { kind: 'accept' } | { kind: 'let_go' } | ({ kind: 'counter' } & Terms);

export function contractsDue(
  roster: readonly { id: string; status: string; deal?: { guarantee: number } }[],
  people: Readonly<Record<string, { deal?: Deal }>>,
  week: number,
  answers: Readonly<Record<string, Reply>>,
) {
  const rows = roster.flatMap(({ id, status, deal: now }) => {
    // After each answer the Office view has the new terms. The world still has the expiring deal.
    const deal = people[id]?.deal;
    if (status !== 'active' || !deal || deal.endsWeek > week) return [];
    const key = 'renewal:' + deal.key, answer = answers[key];
    const change = answer && now ? now.guarantee - deal.guarantee : 0;
    return [{ id, key, deal, answer, change }];
  }).sort((a, b) => a.key < b.key ? -1 : 1);
  return { rows, left: rows.filter(x => !x.answer).length, change: rows.reduce((total, x) => total + x.change, 0) };
}

export interface RosterMoves { hire: string | null; release: string | null }

/** The Office's roster precedes both moves, even when the card already includes a new signing. */
export function rosterImpact(
  roster: readonly { id: string; deal?: Terms }[],
  pool: readonly { id: string; ask?: Terms }[],
  charges: Readonly<Record<string, number>> | undefined,
  before: RosterMoves,
  next: RosterMoves,
) {
  const signing = pool.find(r => r.id === next.hire)?.ask;
  const release = roster.find(r => r.id === next.release)?.deal;
  const withdrawn = [
    before.hire !== next.hire ? before.hire : null,
    before.release !== next.release ? before.release : null,
  ].filter((id): id is string => !!id);
  return {
    dirty: before.hire !== next.hire || before.release !== next.release,
    count: roster.length + Number(!!next.hire) - Number(!!next.release),
    change: (next.hire && !signing) || (next.release && !release) ? null : (signing?.guarantee ?? 0) - (release?.guarantee ?? 0),
    charge: next.hire ? charges?.[next.hire] ?? null : null,
    signing, release, withdrawn,
  };
}

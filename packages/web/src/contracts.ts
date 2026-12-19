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

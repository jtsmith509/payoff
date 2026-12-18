/** Why the engine refused a week, in the player's words: no "tick:" prefix, no bout ids (BACKLOG 91). */
const Cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);

export const plainRejection = (message: string): string =>
  message.replace(/^tick: /, '').replace(/(^|; )\w+(?:-\w+)*-S?\d+: /g, '$1').split('; ').map((x) => Cap(x)).join('. ');

/** The alert when a hand-off can't go through: the reason as a sentence, then that nothing changed. */
export const handoffAlert = (message: string): string => {
  const why = plainRejection(message);
  return `${/[.!?]$/.test(why) ? why : `${why}.`} Nothing was handed off; your cards are as you left them.`;
};

interface FaultCard { readonly id: string; readonly matches: readonly { readonly id: string; readonly wrestlers: readonly string[]; readonly plannedWinner?: string }[]; readonly segments?: readonly { readonly id: string; readonly wrestlerId: string }[] }

/**
 * A refused card in the desk's words (the 0.66.0 iPad playtest: "Illegal card C5-L: C5-L: promo C5-L-S1 after C5-L-4 …"):
 * the engine's prefixes go, a promo reads as its speaker's, a bout as its pairing, a wrestler by name. Ids it doesn't know
 * are left to plainRejection.
 */
export function cardFaultWords(message: string, cards: readonly FaultCard[], name: (id: string) => string): string {
  const words = new Map<string, string>();
  for (const c of cards) {
    for (const m of c.matches) {
      words.set(m.id, `${name(m.wrestlers[0]!)} vs ${name(m.wrestlers[1]!)}`);
      // The planned winner by name even when no longer in the bout: the engine's refusal names it.
      for (const w of [...m.wrestlers, ...(m.plannedWinner ? [m.plannedWinner] : [])]) words.set(w, name(w));
    }
    for (const s of c.segments ?? []) { words.set(`promo ${s.id}`, `${name(s.wrestlerId)}'s promo`); words.set(s.wrestlerId, name(s.wrestlerId)); }
  }
  let t = message.replace(/^tick: /, '').replace(/^illegal card [\w-]+: /i, '');
  for (const c of cards) t = t.split(`${c.id}: `).join('');
  const keys = [...words.keys()].sort((a, b) => b.length - a.length).map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  if (keys.length) t = t.replace(new RegExp(`(?<![\\w-])(?:${keys.join('|')})(?![\\w-])`, 'g'), (k) => words.get(k) ?? k);
  return plainRejection(t);
}

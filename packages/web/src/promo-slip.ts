/**
 * The promo slip (audit pass 3), pure: the head of an open promo reads like the producer's slip for the segment — its
 * kind in type, the line the speaker will say, and what it does on the card. The line is picked by the promo's id, so a
 * promo keeps its line while it is booked. Every line is in the speaker's own voice ("I", "you", names) and names no
 * one by he or she: either division speaks them.
 */
import type { Constants } from '@payoff/constants';
import { promoRowWords, type PromoDraft } from './promos';

export type SlipKind = 'RINGSIDE INTERVIEW' | 'IN-RING ADDRESS';

/** A promo aimed at someone is an interview at ringside; one to the crowd alone is an address from the ring. */
export function slipKind(p: PromoDraft): SlipKind {
  return p.targetId ? 'RINGSIDE INTERVIEW' : 'IN-RING ADDRESS';
}

/** The lines by focus, tone, and whether the promo is aimed at someone (`{target}` stands for that wrestler's name). */
export const QUOTES: Record<'self' | 'match', Record<'over' | 'heat', Record<'at' | 'alone', readonly string[]>>> = {
  self: {
    over: {
      at: [
        '{target} can say what they like. You folks know who works hard in this ring, and it\'s me.',
        'I\'ve wrestled in every barn from here to the coast. {target} hasn\'t seen half of them.',
        'Every night I give you my best. Ask {target} what that feels like.',
        '{target} wants the spotlight. I\'d rather earn it, one town at a time, with you.',
        'You put me here, folks, and no {target} is going to take that from us.',
        'I don\'t need tricks, {target}. I\'ve got these two hands and these people behind me.',
      ],
      alone: [
        'I came up in these halls, folks. Every cheer you give me, I mean to earn twice over.',
        'My old trainer said give the people everything. Tonight that\'s what I aim to do.',
        'I\'m not the biggest in this territory, but nobody will outwork me. That\'s a promise.',
        'You folks paid your dimes to see a wrestler. I\'m going to give you one.',
        'Win or lose, I go home with nothing left. That\'s how it\'s done in this business.',
        'I\'ve seen every town on this circuit, and this crowd is the best of the lot.',
      ],
    },
    heat: {
      at: [
        '{target}? I\'ve forgotten more holds than {target} will ever learn.',
        'Folks, take a good look at {target}. That\'s what second best looks like.',
        '{target} carries my bags on the road. Tonight everybody gets to see why.',
        'You want to cheer {target}? Fine. Cheer the one I\'m about to put down.',
        'I made this territory. {target} just walked in the door and thinks it\'s theirs.',
        'When I\'m through with {target}, you\'ll all be buying tickets to see me.',
      ],
      alone: [
        'Look at you all, booing the finest wrestler this town will ever see. Keep it up.',
        'I don\'t need your cheers. I need your money, and you keep paying it.',
        'This town is lucky I even stop here. Next week I may not bother.',
        'Champion material, that\'s me. The rest of this circuit is just filling the card.',
        'Throw your programs, folks. It won\'t change who the best is.',
        'I\'ve beaten better than anyone in this building. Go home and tell your friends.',
      ],
    },
  },
  match: {
    over: {
      at: [
        'Tonight it\'s me and {target}, and you don\'t want to miss a minute of it.',
        '{target} is tough, I\'ll give you that. Come the bell, we settle it in the ring.',
        'I respect {target}. That\'s why I\'m bringing everything I\'ve got.',
        'Bring your neighbors, folks. {target} and I are going to tear the house down.',
        'Nobody\'s ever pinned me clean, {target}. You\'re welcome to try.',
        'One fall, one winner. {target}, I\'ll see you in the middle of that ring.',
      ],
      alone: [
        'Folks, this is the best card this hall has seen all year. Don\'t you leave early.',
        'Whoever they put across from me, I\'ll be ready. You come and see it.',
        'I\'ve trained all week for this one. Tell your friends to get here early.',
        'There\'s a main event in this building tonight, and I mean to be in it.',
        'Every bout on this card means something. Stay in your seats till the last bell.',
        'Get your tickets for next week now, folks. They go fast in this town.',
      ],
    },
    heat: {
      at: [
        '{target}, you\'ll leave this ring on a stretcher, and these people can watch.',
        'I hope you all bought tickets, because {target} won\'t be walking out alone.',
        '{target} talks about honor. Tonight I show everyone what honor gets you.',
        'Rules? Ask the referee about rules. {target} will be asking for mercy.',
        'Mark my words: {target} will regret ever signing for this match.',
        'Boo all you like. When the bell rings, {target} is mine.',
      ],
      alone: [
        'Whoever they send out there tonight had better say their goodbyes first.',
        'This crowd wants a hero? There isn\'t one on this card. Just me.',
        'Same old card, same old suckers paying to watch me win.',
        'I\'ll win tonight, and I\'ll win next week, and you\'ll keep paying to watch it.',
        'Buy your tickets, folks. I like a full house when I bend the rules.',
        'You came to see somebody get hurt. Tonight you\'re in luck.',
      ],
    },
  },
};

/** The promo's line once its focus and tone are set; the same line for the same promo id. */
export function slipQuote(p: PromoDraft, nameOf: (id: string) => string): string | null {
  if (!p.focus || !p.tone) return null;
  const list = QUOTES[p.focus][p.tone][p.targetId ? 'at' : 'alone'];
  let h = 0;
  for (const ch of p.id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const line = list[h % list.length]!;
  return p.targetId ? line.split('{target}').join(nameOf(p.targetId)) : line;
}

/** What the promo does on the card: the row's words without "Promo · <who> · ". */
export function slipEffect(p: PromoDraft, boutName: (id: string) => string, c: Pick<Constants, 'PROMO_MINUTES'>): string {
  return promoRowWords(p, () => '', boutName, c).split(' · ').slice(2).join(' · ');
}

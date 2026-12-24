/** Q101, Part four of STOP-THE-TRICK-REPORT. All trial state belongs to one simulated career. */
import { fileURLToPath } from 'node:url';
import { loadPinnedConstants } from '@payoff/constants';
import { DEFAULT_HOOKS, blowoffReady, pairKey, withTastes, worldHash, type SimHooks, type World } from '@payoff/engine';
import { opening } from './one-trick';
import { study } from './stop-the-trick';
import { stale } from './settling-cost';

const c = loadPinnedConstants();
const players = ['booker', 'keep', 'timely', 'frequent'] as const;
type Player = typeof players[number];

export function qualifies(plan: { blowoff?: boolean; plannedWinner: string; finish: string }, finish: string, winner: string | null) {
  return !!plan.blowoff && plan.finish === 'clean' && finish === 'clean' && winner === plan.plannedWinner;
}

export class Credits {
  private readonly pending = new Map<string, { opponent: string; week: number }>();

  award(week: number, winner: string, opponent: string) {
    this.pending.set(winner, { opponent, week });
  }

  // The next declaration spends the opportunity even if it's a rematch. Two winners get one lift between them.
  claim(week: number, a: string, b: string, how?: string) {
    if (how !== 'declared') return false;
    let use = false;
    for (const [id, other] of [[a, b], [b, a]] as const) {
      const win = this.pending.get(id);
      if (!win || week <= win.week) continue;
      this.pending.delete(id);
      if (week <= win.week + 6 && other !== win.opponent) use = true;
    }
    return use;
  }
}

// At the first eligible big-show meeting, finish clean. The frequent player also fills the booker's
// program slots, never saves one for December and declares spare pairs that are already on the loop.
function settle(frequent: boolean): SimHooks['bookCards'] {
  return x => {
    const constants = frequent ? { ...c, PROGRAMS_MIN: c.PROGRAMS_MAX, TENTPOLE_SAVED_FEUDS: 0 } : c;
    let cards = DEFAULT_HOOKS.bookCards({ ...x, constants });
    if (frequent) {
      const declare = [...cards.feuds?.declare ?? []];
      const busy = new Set([...(x.view.feuding ?? []), ...declare.flatMap(d => [d.a, d.b])]);
      for (const m of cards.loop.matches) {
        const [a, b] = m.wrestlers;
        if (busy.has(a) || busy.has(b) || x.view.pairs.get(pairKey(a, b))?.cooling) continue;
        declare.push({ a, b, by: 'owner' });
        busy.add(a).add(b);
      }
      if (declare.length) cards = { ...cards, feuds: { ...cards.feuds, declare } };
    }
    if (cards.big) {
      const matches = cards.big.matches.map(m => {
        const p = x.view.pairs.get(pairKey(...m.wrestlers));
        if (!p?.program || !blowoffReady(p.program, x.view.repeatRules, c)) return m;
        return { ...m, blowoff: true, finish: 'clean' as const, ...(m.falls ? { falls: '2-1' as const } : {}) };
      });
      cards = { ...cards, big: { ...cards.big, matches } };
    }
    x.check!(cards);
    return cards;
  };
}

export function quicker(start: World, player: Player, size = 0, cap = false, weeks = 156) {
  const credits = new Credits(), winners = new Map<string, string>(), lastTop = new Map<string, string>();
  let lifts = 0, payoffs = 0, cleanWins = 0, starts = 0, declared = 0, repeats = 0, comparisons = 0, capped = 0;
  let end = start;
  const row = study(start, player === 'keep' ? 'keep' : 'booker', {}, weeks, undefined, {
    ...(player === 'timely' || player === 'frequent' ? { book: settle(player === 'frequent') } : {}),
    attendance: DEFAULT_HOOKS.attendance,
    matches(x) {
      const out = DEFAULT_HOOKS.resolveMatch(x);
      if (out.winnerId && qualifies(x.match, out.finish, out.winnerId)) winners.set(pairKey(...x.match.wrestlers), out.winnerId);
      return out;
    },
    close({ world, events }) {
      for (const e of events) {
        if (e.type === 'program_start') {
          starts++;
          if (e.payload.how === 'declared') declared++;
        }
        if (e.type !== 'match_result' || e.payload.position !== 'main' || !e.townId) continue;
        const key = pairKey(e.participants[0]!, e.participants[1]!);
        if (lastTop.has(e.townId)) comparisons++;
        if (key === lastTop.get(e.townId)) repeats++;
        lastTop.set(e.townId, key);
      }
      const previous = new Map(end.relationships.map(r => [r.key, r]));
      // Post new credits after claims, so even a payoff and a declaration in the same week cannot chain.
      const awards: [string, string][] = [];
      const relationships = world.relationships.map(r => {
        if (r.feudEnd?.week === world.week && r.feudEnd.reason === 'blowoff') {
          payoffs++;
          const winner = winners.get(r.key);
          if (winner) awards.push([winner, r.a === winner ? r.b : r.a]);
        }
        if (!r.program || !r.heat) return r;
        const prev = previous.get(r.key);
        let exponent = r.heat.exponent;
        if (cap && prev?.program && prev.heat) {
          exponent = stale(prev.program.weeks, prev.heat.exponent, exponent);
          if (exponent !== r.heat.exponent) capped++;
        }
        if (size && !prev?.program && credits.claim(world.week, r.a, r.b, r.program.how)) {
          exponent = Math.min(c.HEAT_E_MAX, exponent + size);
          if (exponent > r.heat.exponent) lifts++;
        }
        return exponent === r.heat.exponent ? r : { ...r, heat: { ...r.heat, exponent } };
      });
      for (const [winner, loser] of awards) credits.award(world.week, winner, loser);
      cleanWins += awards.length;
      winners.clear();
      end = cap || size ? { ...world, relationships } : world;
      return end;
    },
  });
  return { ...row, player, size, cap, weeks: end.week, starts, declared, payoffs, cleanWins, lifts, capped, repeats, comparisons, hash: worldHash(end) };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [, , first, last, ...amounts] = process.argv;
  if (![first, last].every(v => Number.isSafeInteger(Number(v))) || Number(first) > Number(last)
    || amounts.some(n => !(Number(n) > 0 && Number(n) <= c.HEAT_E_MAX))) throw Error('FIRST LAST [BONUS ...]');
  for (let seed = Number(first); seed <= Number(last); seed++) {
    const start = withTastes(opening(seed));
    for (const cap of [false, true]) for (const player of players) {
      const base = quicker(start, player, 0, cap);
      if (player === 'keep' && base.payoffs) throw Error('Unexpected holdout payoff');
      console.log(JSON.stringify(base));
      for (const size of amounts.map(Number)) {
        // The never-settler has no payoff, so every size has exactly the same world under that cap.
        console.log(JSON.stringify(player === 'keep' ? { ...base, size } : quicker(start, player, size, cap)));
      }
    }
  }
}

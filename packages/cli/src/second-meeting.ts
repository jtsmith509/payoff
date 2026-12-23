/** Q13. Run with pnpm exec tsx packages/cli/src/second-meeting.ts */
import { pathToFileURL } from 'node:url';
import { loadPinnedConstants } from '@payoff/constants';
import { cents, pairKey, stepWeek, type WeekCards, type World } from '@payoff/engine';
import { sandbox } from './sameness-harness';

const c = loadPinnedConstants();
const town = 'T-B'; // Still a weeknight on a Saturday week.
const owner = { ticketPrice: cents(150), release: null, hire: null };
const versions = ['same', 'better', 'worse', 'dq', 'clean', 'other', 'rest'] as const;
type Version = typeof versions[number];
function proposal(w: World) {
  const d = stepWeek(w, c, { owner });
  if (d.kind !== 'decision' || d.decision.kind !== 'cards') return;
  return d.decision.proposal;
}

export type Stop = { world: World; cards: WeekCards; owner: typeof owner };
/** Supply a recorder to replay exactly these stops as unapproved cards on the page. */
export function meetings(seed: number, record?: (name: string, stop: Stop) => void) {
  const start = sandbox(seed, 'night', c);
  const initial = proposal(start);
  if (!initial) return;
  const lineup = initial.loop.matches;
  const main = lineup.at(-1)!;
  const [a, b] = main.wrestlers, key = pairKey(a, b);
  const name = (id: string) => start.wrestlers[id]!.ringName ?? start.wrestlers[id]!.name;
  const pair = [name(a), name(b)].join(' / ');
  const rel = (w: World) => w.relationships.find(r => r.key === key)!;
  function play(world: World, tag: string, version: Version | 'off' = 'same') {
    const p = proposal(world);
    if (!p) return;
    const bout = { ...main, minutes: version === 'better' ? 16 : version === 'worse' ? 3 : 9,
      finish: version === 'clean' || version === 'dq' ? version : 'dirty' as const,
      plannedWinner: version === 'other' ? (main.plannedWinner === a ? b : a) : main.plannedWinner };
    const matches = [...lineup.slice(0, -1), ...(version === 'off' ? [] : [bout])]
      .map((m, i) => ({ ...m, id: p.loop.id + '-' + (i + 1) }));
    const cards: WeekCards = { loop: { id: p.loop.id, kind: 'loop', matches }, ...(p.big ? { big: p.big } : {}),
      ...(!world.week ? { feuds: { declare: [{ a, b, by: 'owner' as const }] } } : {}) };
    const s = stepWeek(world, c, { owner, cards });
    if (s.kind !== 'done') return;
    const r = s.result, night = r.summary.nights.find(n => n.townId === town);
    if (!night) return;
    record?.(tag, { world, cards, owner });
    const e = r.events.find(e => e.type === 'match_result' && e.townId === town && e.payload.position === 'main');
    if (!e || typeof e.payload.starsRaw !== 'number') return;
    if (version !== 'off' && (e.payload.winnerId !== bout.plannedWinner || e.payload.finish !== bout.finish ||
        ![a, b].every(id => e.participants.includes(id)))) return;
    return { world: r.world, night, stars: e.payload.starsRaw, repeat: (e.payload.repeat as { mult: number }).mult };
  }
  const first = play(start, 'first');
  if (!first || !rel(first.world).program || !rel(first.world).townBeats?.some(t => t.townId === town)) return;
  const rows = [];
  for (const version of versions) {
    const before = version === 'rest' ? play(first.world, 'off', 'off')?.world : first.world;
    if (!before || !rel(before).program) return;
    const second = play(before, version, version);
    if (!second) return;
    const w = second.world, feud = rel(w), beat = feud.townBeats?.find(t => t.townId === town);
    const advice = proposal(w);
    if (!feud.program || !beat || !advice) return;
    const call = advice.loop.matches.find(m => pairKey(...m.wrestlers) === key);
    const third = play(w, version + '-return');
    if (!third) return;
    const n = second.night, next = third.night;
    rows.push({ seed, pair, town: start.towns.find(t => t.id === town)!.name, version, week: w.week,
      first: first.stars, stars: second.stars, repeat: second.repeat, winner: name(beat.winner), kind: beat.kind, count: beat.count,
      heat: feud.heat!.exponent, buzz: next.buzz, paid: n.attendance, net: n.net / 100,
      booked: !!call, advice: call ? name(call.plannedWinner) + ' ' + call.finish : 'apart',
      returnPaid: next.attendance, returnGate: next.gate / 100, returnNet: next.net / 100 });
  }
  return rows;
}

type Run = NonNullable<ReturnType<typeof meetings>>;
export function summary(runs: Run[]) {
  return versions.map((version, i) => {
    const group = runs.map(rows => rows[i]!);
    const mean = (key: 'stars' | 'heat' | 'buzz' | 'paid' | 'net' | 'returnPaid' | 'returnGate' | 'returnNet') =>
      Number((group.reduce((sum, row) => sum + row[key], 0) / group.length).toFixed(4));
    return { version, stars: mean('stars'), aboveFirst: group.filter(row => row.stars > row.first).length,
      heat: mean('heat'), buzz: mean('buzz'), paid: mean('paid'), net: mean('net'),
      booked: group.filter(row => row.booked).length, changed: runs.filter(rows => rows[i]!.advice !== rows[0]!.advice).length,
      returnPaid: mean('returnPaid'), returnGate: mean('returnGate'), returnNet: mean('returnNet') };
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const runs = [];
  for (let seed = 1; runs.length < 40 && seed <= 500; seed++) {
    const rows = meetings(seed);
    if (rows) runs.push(rows);
  }
  if (runs.length !== 40) throw Error('Incomplete sample: ' + runs.length);
  console.table(summary(runs));
  console.log(JSON.stringify(runs.flat()));
}

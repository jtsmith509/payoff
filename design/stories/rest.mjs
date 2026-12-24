// The stories still to write: picks a real week for each one and writes the facts into the brief for whoever writes them.
// node rest.mjs docs/writing/REST-BRIEF.md   (needs the c-*.json careers, README.md). The weeks it picked go in rest.json.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { careers, walk } from './memory.mjs';
import { mentions, num, people } from './stories.mjs';

const dir = new URL('.', import.meta.url).pathname;
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const month = (week) => MONTHS[new Date(Date.UTC(1952, 0, 1 + (week - 1) * 7)).getUTCMonth()];
const cmp = (a, b) => (a < b ? -1 : 1);
const s = (n, one, many = `${one}s`) => `${people(n)} ${n === 1 ? one : many}`;
const crowd = (n) => `${people(n.att)} people${n.att >= n.cap ? ' (every seat sold)' : ` in a hall that holds ${people(n.cap)}`}`;
const stars = (n) => `${n.critic} stars`;
/** How one main event went, the way the trial's brief said it. */
const went = (w, a, b, n) => !n.w ? 'a draw' : n.f === 'dq' ? `${w.name(n.w === a ? b : a)} was thrown out, so ${w.name(n.w)} won` : n.f === 'dirty' ? `${w.name(n.w)} cheated and won` : `${w.name(n.w)} won fair`;
const night = (w, a, b, n, extra = []) => `${n.day}, ${n.town}: ${[went(w, a, b, n), ...extra].join('. ')}.`;
const sides = (w, a, b) => {
  const say = (id) => `${w.name(id)} is the one they ${w.side(id) === 'heel' ? 'boo' : 'cheer for'}`;
  return w.side(a) === w.side(b) ? `They ${w.side(a) === 'heel' ? 'boo' : 'cheer for'} both men.` : `${say(a)}. ${say(b)}.`;
};
const record = (w, a, b, r) => `All told, ${s(r.total, 'match', 'matches')}: ${w.name(a)} has won ${r.a}, ${w.name(b)} ${r.b}${r.draws ? `, with ${s(r.draws, 'draw')}` : ''}.`;

// ---- The kinds memory.mjs doesn't hold -------------------------------------------------------------------------------
function* extra(w, best) {
  const { wk } = w, seenMain = [];
  for (const n of wk.nights) {
    if (!n.matches.length) continue;
    const m = n.matches.at(-1), [a, b] = m.ids;
    const full = { Mon: 'Monday', Tue: 'Tuesday', Wed: 'Wednesday', Thu: 'Thursday', Fri: 'Friday', Sat: 'Saturday' }[n.day];
    seenMain.push({ a, b, day: full, town: n.town, w: m.w, f: m.f, min: m.min, critic: m.critic, att: n.att, cap: n.cap, big: n.kind !== 'loop' });
  }
  const pairs = new Map();
  for (const n of seenMain) { const k = [n.a, n.b].sort(cmp).join('+'); pairs.set(k, [...(pairs.get(k) ?? []), n]); }
  for (const [k, nights] of pairs) {
    const { a, b } = nights[0], all = w.met.get(k), was = all.filter((x) => x.week < w.week), won = (id, xs) => xs.filter((x) => x.w === id).length;
    const rec = { total: all.length, a: won(a, all), b: won(b, all), draws: all.filter((x) => !x.w).length };
    const base = { a, b, nights, all, was, rec };
    const long = nights.filter((n) => n.min >= 30);
    if (long.length) yield ['long', { ...base, long, short: nights.filter((n) => n.min < 20).sort((x, y) => x.min - y.min)[0] }];
    if (all.length >= 10 && !all.some((x) => x.f === 'clean') && Math.floor(all.length / 10) > Math.floor(was.length / 10)) yield ['never clean', { ...base, stoleA: all.filter((x) => x.w === a && x.f === 'dirty').length, stoleB: all.filter((x) => x.w === b && x.f === 'dirty').length, outA: all.filter((x) => x.w === b && x.f === 'dq').length, outB: all.filter((x) => x.w === a && x.f === 'dq').length }];
    const now = all.filter((x) => x.week === w.week), i = now.findIndex((x) => x.w && x.f === 'clean');
    if (i >= 0 && !was.some((x) => x.f === 'clean') && was.length + i >= 6) yield ['first clean', { ...base, n: { ...now[i] }, before: was.length + i, who: now[i].w, opp: now[i].w === a ? b : a, winsBefore: won(now[i].w, all.slice(0, was.length + i)), lossesBefore: won(now[i].w === a ? b : a, all.slice(0, was.length + i)) }];
    const lw = was.filter((x) => x.week === w.week - 1);
    for (const id of [a, b]) { const o = id === a ? b : a; if (lw.length >= 4 && lw.every((x) => x.w === o) && nights.length >= 4 && nights.every((x) => x.w === id)) yield ['all back', { ...base, who: id, opp: o, lw, how: new Set(nights.map((x) => x.f)).size === 1 ? nights[0].f : 'mixed', lwHow: new Set(lw.map((x) => x.f)).size === 1 ? lw[0].f : 'mixed' }]; }
    const sat = nights.find((n) => n.big), before = sat ? all.slice(0, -1) : [];
    if (sat?.w && before.length >= 6 && won(a, before) === won(b, before)) yield ['tie', { ...base, sat, each: won(a, before), who: sat.w, opp: sat.w === a ? b : a, draws: before.filter((x) => !x.w).length }];
    const first = all.findIndex((x) => x.week === w.week && x.w), x = all[first];
    if (x && first >= 8 && all.slice(0, first).filter((y) => y.w).every((y) => y.w !== x.w) && all.slice(0, first).filter((y) => y.w).length >= 8) yield ['upset', { ...base, who: x.w, opp: x.w === a ? b : a, n: x, lost: all.slice(0, first).filter((y) => y.w).length }];
  }
  for (const n of seenMain) {
    if (n.critic <= 1.75 && n.att >= n.cap) yield ['poor full', { ...n, n }];
    if (best.stars && n.critic > best.stars && w.week > 8) yield ['best', { ...n, n, old: { ...best }, same: [n.a, n.b].sort(cmp).join() === [best.a, best.b].sort(cmp).join() }];
    if (n.critic > (best.stars ?? 0)) Object.assign(best, { stars: n.critic, a: n.a, b: n.b, week: w.week, town: n.town, day: n.day, att: n.att });
  }
  for (const n of wk.nights) for (const m of n.matches) if (m.broken) yield ['wrong', { a: m.ids[0], b: m.ids[1], n: { ...n, min: m.min }, main: m === n.matches.at(-1) }];
  for (const e of wk.events) {
    if (e.type === 'injury' && e.payload.unavailableRestOfWeek) {
      const id = e.who[0], on = wk.nights.flatMap((n) => n.matches.filter((m) => m.ids?.includes(id)).map((m) => ({ n, m }))), last = on.at(-1), after = last ? wk.nights.slice(wk.nights.indexOf(last.n) + 1).filter((n) => n.matches.length) : [];
      if (last && after.length) yield ['hurt', { who: id, opp: last.m.ids.find((x) => x !== id), m: last.m, n: last.n, main: last.m === last.n.matches.at(-1), missed: after.length, p: { ...w.P(id) } }];
    }
    if (e.type === 'retirement') yield ['retires', { who: e.who[0], p: { ...w.P(e.who[0]) }, age: e.payload.age }];
  }
  const ran = wk.nights.filter((n) => n.matches.length);
  if (ran.length >= 5 && ran.every((n) => n.att >= n.cap)) yield ['all full', { ran, tickets: ran.reduce((t, n) => t + n.att, 0) }];
  if (ran.length >= 5 && ran.reduce((t, n) => t + n.att, 0) < 0.45 * ran.reduce((t, n) => t + n.cap, 0)) yield ['thin', { ran, tickets: ran.reduce((t, n) => t + n.att, 0), seats: ran.reduce((t, n) => t + n.cap, 0) }];
  const ids = new Set(ran.flatMap((n) => n.matches.flatMap((m) => m.ids ?? [])));
  for (const id of ids) {
    const p = w.P(id), x = Math.abs(p.streak), had = wk.nights.flatMap((n) => n.matches).filter((m) => m.ids?.includes(id) && m.w).length;
    const hit = [15, 20, 30].find((k) => x >= k && x - had < k);
    if (hit) yield [p.streak < 0 ? 'losing' : 'winning', { who: id, run: x, p: { ...p } }];
  }
}

// ---- What's still to write: kind, how many, when it runs, which weeks fit, and the facts -------------------------------
const pairFacts = (f, w, xs) => [sides(w, f.a, f.b), ...xs];
const J = [
  // Memory's kinds
  ['The favorite is thrown out', 'the favorite is thrown out', 1, 'the favorite is thrown out in one town only, and wins in none that week', (f) => f.nights.length === 1 && f.pair.of(f.who).wins >= 1 && !f.pair.nights.some((n) => n.w === f.who) && f.oppSide === 'heel', (f, w) => pairFacts(f.pair, w, f.pair.nights.map((n) => night(w, f.pair.a, f.pair.b, n)))],
  ['The favorite is thrown out', 'the favorite is thrown out', 1, 'last week the villain was thrown out in every town, and this week the favorite was', (f) => f.nights.length >= 4 && f.pair.lastWk.length >= 4 && f.pair.lastWk.every((n) => n.f === 'dq' && n.w === f.who), (f, w) => pairFacts(f.pair, w, [`Last week ${w.name(f.opp)} was thrown out in ${num(f.pair.lastWk.length)} towns.`, `This week ${w.name(f.who)} was thrown out in ${num(f.nights.length)}.`, record(w, f.pair.a, f.pair.b, f.pair.rec)])],
  ['The favorite is thrown out', 'the favorite is thrown out', 1, 'the favorite is thrown out on a big Saturday in front of a full house', (f) => f.nights.some((n) => n.big && n.att >= n.cap), (f, w) => { const n = f.nights.find((x) => x.big); return pairFacts(f.pair, w, [night(w, f.pair.a, f.pair.b, n, [`${n.min} minutes`, crowd(n)]), record(w, f.pair.a, f.pair.b, f.pair.rec)]); }],
  ['The favorite is thrown out', 'the favorite is thrown out', 1, 'the favorite had never been thrown out against this man before, after at least five matches', (f) => f.pair.old.total >= 5 && !f.pair.was.some((x) => x.f === 'dq' && x.w === f.opp) && f.nights.length >= 2, (f, w) => pairFacts(f.pair, w, [`They'd met ${num(f.pair.old.total)} times before this week, and ${w.name(f.who)} had never been thrown out.`, `This week ${w.name(f.who)} was thrown out in ${num(f.nights.length)} towns: ${f.nights.map((n) => n.town).join(', ')}.`])],
  ['Ten stolen wins over one man', 'ten stolen wins over one man', 1, 'a villain has now stolen ten or more, and the other man has never beaten him', (f) => f.side === 'heel' && f.pair.of(f.opp).wins === 0, (f, w) => pairFacts(f.pair, w, [`${w.name(f.who)} has cheated and won ${num(f.pair.of(f.who).stole)} times against ${w.name(f.opp)}. The referee missed every one.`, record(w, f.pair.a, f.pair.b, f.pair.rec)])],
  ['Ten stolen wins over one man', 'ten stolen wins over one man', 1, 'a villain has now stolen ten or more, and has also beaten the same man fair at least once', (f) => f.side === 'heel' && f.pair.of(f.who).clean >= 1 && f.pair.of(f.opp).stole < 5, (f, w) => pairFacts(f.pair, w, [`${w.name(f.who)} has cheated and won ${num(f.pair.of(f.who).stole)} times against ${w.name(f.opp)}, and beaten him fair ${f.pair.of(f.who).clean === 1 ? 'once' : `${num(f.pair.of(f.who).clean)} times`}.`, record(w, f.pair.a, f.pair.b, f.pair.rec)])],
  ['A feud is settled', 'a feud is settled', 1, 'the villain wins the last one', (f, w) => f.last?.w && w.side(f.last.w) === 'heel' && w.side(f.a) !== w.side(f.b) && f.rec.total >= 15, (f, w) => pairFacts(f, w, [`They've agreed Saturday was the last one. ${night(w, f.a, f.b, f.last, [`${f.last.min} minutes`, crowd(f.last)])}`, `They first met in ${month(f.firstMet.week)}. ${record(w, f.a, f.b, f.rec)}`])],
  ['A feud is settled', 'a feud is settled', 1, 'none of their matches before Saturday had been won fair, and the last one was', (f) => f.last?.w && f.last.f === 'clean' && f.rec.clean === 1 && f.rec.total >= 12, (f, w) => pairFacts(f, w, [`They've agreed Saturday was the last one. ${night(w, f.a, f.b, f.last, [`${f.last.min} minutes`])}`, `None of the ${num(f.rec.total - 1)} before it was won fair. ${record(w, f.a, f.b, f.rec)}`])],
  ['An old main event comes back', 'an old main event comes back', 1, 'the same two had the main event two to five weeks ago', (f) => f.gap >= 3 && f.gap <= 5 && f.ran.length >= 2, (f, w) => pairFacts(f.pair, w, [`They had the main event for ${num(f.ran.length)} weeks this year and stopped ${num(f.gap - 1)} weeks ago. This week they had it again.`, `The main event in between was ${w.name(f.prevTop.a)} and ${w.name(f.prevTop.b)}.`, record(w, f.pair.a, f.pair.b, f.pair.rec)])],
  ['A town fills up at last', 'town fills up at last', 1, 'a town sells every seat for the first time ever', (f) => !f.everFull && f.house.town !== 'Port Quinlan', (f, w) => [`${f.house.day}, ${f.house.town}: every seat sold, ${people(f.house.cap)} of them. It had never sold out before.`, `The smallest house there in the last ten weeks was ${people(f.low.att)}.`, `The main event was ${w.name(f.pair.a)} and ${w.name(f.pair.b)}: ${went(w, f.pair.a, f.pair.b, f.night)}. ${f.night.min} minutes.`]],
  ['A town fills up at last', 'town fills up at last', 1, 'a town sells every seat, and the main event is over in ten minutes or less', (f) => f.night.min <= 10 && f.house.town !== 'Port Quinlan', (f, w) => [`${f.house.day}, ${f.house.town}: every seat sold, ${people(f.house.cap)} of them. The smallest house there in the last ten weeks was ${people(f.low.att)}.`, `The main event was ${w.name(f.pair.a)} and ${w.name(f.pair.b)}: ${went(w, f.pair.a, f.pair.b, f.night)}. It lasted ${f.night.min} minutes.`]],
  ['A first main event', 'a first main event', 1, 'a man wins his first main event by cheating, or because the other man is thrown out', (f) => f.night.w === f.who && ['dirty', 'dq'].includes(f.night.f) && f.before >= 20, (f, w) => [`${w.name(f.who)} had wrestled here ${num(f.before)} times, never in the main event.`, `His first main event was ${f.night.day} in ${f.night.town}, against ${w.name(f.opp)}: ${went(w, f.who, f.opp, f.night)}. ${f.night.min} minutes.`]],
  ['The favorite cheats', 'the favorite cheats', 1, 'the favorite has beaten this man before without cheating, and this week he cheated', (f) => f.nights.length >= 2 && f.pair.old && f.pair.of(f.who, f.pair.old).clean >= 3 && f.oppSide === 'heel', (f, w) => pairFacts(f.pair, w, [`Before this week ${w.name(f.who)} had beaten ${w.name(f.opp)} fair ${num(f.pair.of(f.who, f.pair.old).clean)} times.`, `This week he cheated and won in ${num(f.nights.length)} towns: ${f.nights.map((n) => n.town).join(', ')}. The referee missed it every time.`])],
  ['The favorite cheats', 'the favorite cheats', 1, 'the favorite cheats and wins on a big Saturday', (f) => f.nights.some((n) => n.big) && f.oppSide === 'heel', (f, w) => { const n = f.nights.find((x) => x.big); return pairFacts(f.pair, w, [night(w, f.pair.a, f.pair.b, n, [`${n.min} minutes`, crowd(n)]), record(w, f.pair.a, f.pair.b, f.pair.rec)]); }],
  ['Two rivals dead level', 'two rivals dead level', 1, 'they have won the same number each, and there have been more draws than either man has wins', (f) => f.pair.rec.draws > f.pair.rec.a && f.pair.rec.a >= 1, (f, w) => pairFacts(f.pair, w, [record(w, f.pair.a, f.pair.b, f.pair.rec)])],
  ['Two rivals dead level', 'two rivals dead level', 1, 'they have won the same number each, and none of the wins was fair', (f) => f.pair.rec.clean === 0 && f.pair.rec.a >= 4, (f, w) => pairFacts(f.pair, w, [record(w, f.pair.a, f.pair.b, f.pair.rec), `None of the wins was fair. ${w.name(f.pair.a)} stole ${num(f.pair.rec.stoleA)} and ${w.name(f.pair.b)} stole ${num(f.pair.rec.stoleB)}. The rest came when the other man was thrown out.`])],
  ['Two rivals dead level', 'two rivals dead level', 1, 'one man was ahead by four or five a week ago, and now they have won the same number each', (f) => Math.abs(f.pair.old.a - f.pair.old.b) >= 4, (f, w) => pairFacts(f.pair, w, [`A week ago ${f.pair.old.a > f.pair.old.b ? w.name(f.pair.a) : w.name(f.pair.b)} was ahead ${num(Math.max(f.pair.old.a, f.pair.old.b))} to ${num(Math.min(f.pair.old.a, f.pair.old.b)) === 'zero' ? 'nothing' : num(Math.min(f.pair.old.a, f.pair.old.b))}.`, record(w, f.pair.a, f.pair.b, f.pair.rec)])],
  ['A new signing', 'a new signing', 1, 'he was signed this week and has not wrestled yet', (f) => !f.p || !f.p.matches, (f, w) => [`${w.name(f.who)} signed to work here this week. He hasn't had a match yet.`]],
  ['The villain wins fair', 'the villain wins fair', 1, 'the villain wins fair on a big Saturday', (f) => f.nights.some((n) => n.big), (f, w) => { const n = f.nights.find((x) => x.big); return pairFacts(f.pair, w, [night(w, f.pair.a, f.pair.b, n, [`${n.min} minutes`, crowd(n)]), record(w, f.pair.a, f.pair.b, f.pair.rec)]); }],
  ['The villain wins fair', 'the villain wins fair', 1, 'the villain wins fair in every town, against a man the crowd cheers for', (f) => f.nights.length === f.pair.nights.length && f.nights.length >= 4, (f, w) => pairFacts(f.pair, w, [`This week ${w.name(f.who)} won fair in ${num(f.nights.length)} towns: ${f.nights.map((n) => n.town).join(', ')}.`, record(w, f.pair.a, f.pair.b, f.pair.rec)])],
  ['A fine match in an empty hall', 'fine match, empty hall', 3, 'a match gets three and a half stars or more, and the hall is less than half full', (f) => f.night.town !== 'Port Quinlan', (f, w) => [`${f.night.day}, ${f.night.town}, the main event: ${w.name(f.pair.a)} and ${w.name(f.pair.b)}. ${went(w, f.pair.a, f.pair.b, f.night)}. ${f.night.min} minutes. ${stars(f.night)}. ${crowd(f.night)}.`]],
  ['A very short main event', 'a very short main event', 1, 'a main event is over in nine minutes or less, and the hall was full', (f) => f.nights.some((n) => n.att >= n.cap), (f, w) => { const n = f.nights.find((x) => x.att >= x.cap); return pairFacts(f.pair, w, [night(w, f.pair.a, f.pair.b, n, [`${n.min} minutes`, crowd(n)])]); }],
  ['A very short main event', 'a very short main event', 1, 'a main event is over in nine minutes or less because one man is thrown out', (f) => f.nights.some((n) => n.f === 'dq'), (f, w) => { const n = f.nights.find((x) => x.f === 'dq'); return pairFacts(f.pair, w, [night(w, f.pair.a, f.pair.b, n, [`${n.min} minutes`, crowd(n)])]); }],
  ['A very short main event', 'a very short main event', 1, 'the main event is over in nine minutes or less in two towns or more', (f) => f.nights.length >= 2, (f, w) => pairFacts(f.pair, w, f.nights.map((n) => night(w, f.pair.a, f.pair.b, n, [`${n.min} minutes`])))],
  ['A very short main event', 'a very short main event', 1, 'a main event is over in nine minutes or less, and won fair', (f) => f.nights.some((n) => n.f === 'clean'), (f, w) => { const n = f.nights.find((x) => x.f === 'clean'); return pairFacts(f.pair, w, [night(w, f.pair.a, f.pair.b, n, [`${n.min} minutes`, crowd(n)])]); }],
  ['The same main event in the same town again', 'same main event, same town, again', 1, 'the town has seen it four times or more, and the same man won every one', (f) => { const x = f.past.filter((p) => p.w); return x.length === f.past.length && x.every((p) => p.w === x[0].w); }, (f, w) => [`${f.night.town} has seen ${w.name(f.pair.a)} and ${w.name(f.pair.b)} in the main event ${num(f.here)} times. ${w.name(f.past[0].w)} won all ${num(f.here)}.`, `${people(f.past[0].att)} people came the first time and ${people(f.night.att)} came on ${f.night.day}.`]],
  ['A full house, night after night', 'full house, night after night', 1, 'five, ten or fifteen sellouts running, in a town where the main event keeps changing', (f) => new Set(f.house.log.slice(-f.straight + 1).map((x) => [x.a, x.b].sort().join())).size >= 3, (f, w) => { const xs = f.house.log.slice(-f.straight + 1); return [`${f.house.town} has sold every seat ${num(f.straight)} times running, ${people(f.house.cap)} each time.`, `In that stretch it has seen ${num(new Set([...xs.map((x) => [x.a, x.b].sort().join()), [f.pair.a, f.pair.b].sort().join()]).size)} different main events.`]; }],
  ['A full house, night after night', 'full house, night after night', 1, 'five or more sellouts running, in a town that started with small houses', (f) => f.house.first < 0.55 * f.house.cap, (f) => [`${f.house.town} has sold every seat ${num(f.straight)} times running, ${people(f.house.cap)} each time.`, `The first card there this year drew ${people(f.house.first)}.`]],
  ['Free agents get scarce or plentiful', 'free agents scarce or plentiful', 1, 'another office is letting wrestlers go, so there are plenty looking for work', (f) => f.kind === 'rich', (f) => [`${f.office.replace(/^the/, 'The')} ${{ television_lost: 'lost its television program', hall: 'lost its hall', cuts: 'cut its roster' }[f.cause]}. There are more wrestlers than usual looking for work.`]],
  ['Free agents get scarce or plentiful', 'free agents scarce or plentiful', 1, 'another office is hiring, so there are few wrestlers to be had', (f) => f.kind === 'thin', (f) => [`${f.office.replace(/^the/, 'The')} ${{ television: 'got a television program', town: 'opened a new town', hot: 'has had a big year' }[f.cause]} and is hiring. There are fewer wrestlers than usual to be had.`]],
  ['The biggest house yet, and not full', 'biggest house yet, not full', 1, 'a town has its biggest house yet, and there are fewer than a hundred seats empty', (f) => f.house.cap - f.house.att < 100, (f, w) => [`${f.house.day}, ${f.house.town}: ${people(f.house.att)} people. That's the most yet. The hall holds ${people(f.house.cap)}.`, `The old record was ${people(f.best.att)}, in ${month(f.best.week)}.`]],
  ['The biggest house yet, and not full', 'biggest house yet, not full', 1, 'a town has its biggest house yet, and it is still less than half full', (f) => f.house.att < 0.5 * f.house.cap, (f, w) => [`${f.house.day}, ${f.house.town}: ${people(f.house.att)} people. That's the most yet. The hall holds ${people(f.house.cap)}.`, `The old record was ${people(f.best.att)}, in ${month(f.best.week)}.`]],
  ['The biggest house yet, and not full', 'biggest house yet, not full', 1, 'a town has its biggest house yet, for the same main event that set the old record', (f) => [f.pair.a, f.pair.b].sort().join() === [f.best.a, f.best.b].sort().join(), (f, w) => [`${f.house.day}, ${f.house.town}: ${people(f.house.att)} people came to see ${w.name(f.pair.a)} and ${w.name(f.pair.b)}. That's the most yet.`, `The old record was ${people(f.best.att)}, and it was the same two. The hall holds ${people(f.house.cap)}.`]],
  ['The house falls away', 'house falls away', 1, 'the last house there was close to full, this one is about half that, and the last main event was a good one', (f) => f.prevHouse.critic >= 3, (f, w) => [`${f.house.town} drew ${people(f.prevHouse.att)} the last time and ${people(f.house.att)} on ${f.house.day}. The hall holds ${people(f.house.cap)}.`, `The best match there the last time got ${f.prevHouse.critic} stars.`]],
  ['Somebody comes back', 'somebody comes back', 1, 'a man is back after losing a match where the loser leaves town, twelve weeks ago', () => true, (f, w) => [`${w.name(f.who)} is back at work here this week. He'd lost a match where the loser has to leave town, and was gone twelve weeks.`, `Before he left he had wrestled here ${num(f.p.matches)} times: ${s(f.p.wins, 'win')}, ${s(f.p.losses, 'loss', 'losses')}${f.p.draws ? `, ${s(f.p.draws, 'draw')}` : ''}.`]],
  ['Still on top, week after week', 'still on top, week after week', 1, 'the same two have had the main event for four weeks or more, and the crowds have grown', (f, w) => w.top.at(-1).paid > 1.15 * f.first.paid, (f, w) => pairFacts(f.pair, w, [`They've had the main event for ${num(f.run)} weeks running.`, `The first of those weeks sold ${people(f.first.paid)} tickets on the road. This week sold ${people(w.top.at(-1).paid)}.`])],
  ['Still on top, week after week', 'still on top, week after week', 1, 'the same two have had the main event for four weeks or more, and one man has won nearly all of them', (f) => Math.max(f.pair.rec.a, f.pair.rec.b) >= 5 * Math.max(1, Math.min(f.pair.rec.a, f.pair.rec.b)), (f, w) => pairFacts(f.pair, w, [`They've had the main event for ${num(f.run)} weeks running.`, record(w, f.pair.a, f.pair.b, f.pair.rec)])],
  ['Still on top, week after week', 'still on top, week after week', 1, 'the same two have had the main event for four weeks or more, and there is hardly anything between them', (f) => Math.abs(f.pair.rec.a - f.pair.rec.b) <= 1 && f.pair.rec.a >= 5, (f, w) => pairFacts(f.pair, w, [`They've had the main event for ${num(f.run)} weeks running.`, record(w, f.pair.a, f.pair.b, f.pair.rec)])],
  ['A wrestler is let go', 'a wrestler is let go', 1, 'he had been in the main event here, and now he is let go', (f) => f.p?.mains >= 3 && f.p.matches >= 20, (f, w) => [`${w.name(f.who)} was let go this week after ${num(f.p.matches)} matches here: ${s(f.p.wins, 'win')}, ${s(f.p.losses, 'loss', 'losses')}${f.p.draws ? `, ${s(f.p.draws, 'draw')}` : ''}.`, `${num(f.p.mains).replace(/^./, (c) => c.toUpperCase())} of them were the main event, and he won ${f.p.mainWins ? num(f.p.mainWins) : 'none'} of those.`]],
  ['The same winner two weeks running', 'the same winner two weeks running', 1, 'he beat the same man in every town two weeks running, and cheated every time', (f) => f.sameOpp && f.pair.nights.every((n) => n.f === 'dirty') && f.prevTop.nights.every((n) => n.f === 'dirty'), (f, w) => pairFacts(f.pair, w, [`${w.name(f.who)} beat ${w.name(f.opp)} in every town last week and in every town this week, ${num(f.pair.nights.length + f.prevTop.nights.length)} matches in all. He cheated in every one, and the referee missed every one.`])],
  ['A draw in the main event', 'a draw in the main event', 1, 'a big Saturday ends in a draw, in front of a full house', (f) => f.nights.some((n) => n.big && n.att >= n.cap), (f, w) => { const n = f.nights.find((x) => x.big); return pairFacts(f.pair, w, [`${n.day}, ${n.town}: a draw. ${n.min} minutes. ${crowd(n)}.`, record(w, f.pair.a, f.pair.b, f.pair.rec)]); }],
  ['A feud fizzles', 'a feud fizzles', 1, 'the main event stops being these two, and nothing was settled', (f, w) => f.rec.total >= 12 && !w.wk.events.some((e) => ['departure', 'release', 'retirement', 'left_town'].includes(e.type) && [f.a, f.b].includes(e.payload.wrestlerId ?? e.who[0])), (f, w) => pairFacts(f, w, [`They first met in ${month(f.firstMet.week)}. This week the office stopped matching them, and there was no last match.`, record(w, f.a, f.b, f.rec)])],
  ['A feud fizzles', 'a feud fizzles', 1, 'nothing was settled, and they had won the same number each or within one', (f) => f.rec.total >= 8 && Math.abs(f.rec.a - f.rec.b) <= 1, (f, w) => pairFacts(f, w, [`They first met in ${month(f.firstMet.week)}. This week it stopped, and there was no last match.`, record(w, f.a, f.b, f.rec)])],
  // The kinds found above
  ['A very long main event', 'long', 1, 'a main event goes thirty minutes or more and nobody wins', (f) => f.long.some((n) => !n.w), (f, w) => { const n = f.long.find((x) => !x.w); return pairFacts(f, w, [`${n.day}, ${n.town}: a draw. ${n.min} minutes. ${crowd(n)}.`]); }],
  ['A very long main event', 'long', 1, 'a main event goes thirty minutes or more and somebody wins', (f) => f.long.some((n) => n.w && n.f === 'clean'), (f, w) => { const n = f.long.find((x) => x.w && x.f === 'clean'); return pairFacts(f, w, [night(w, f.a, f.b, n, [`${n.min} minutes`, crowd(n)])]); }],
  ['A very long main event', 'long', 1, 'one town gets thirty minutes or more, and another gets under twenty from the same two', (f) => f.short, (f, w) => pairFacts(f, w, [night(w, f.a, f.b, f.long[0], [`${f.long[0].min} minutes`]), night(w, f.a, f.b, f.short, [`${f.short.min} minutes`])])],
  ['Somebody is hurt', 'hurt', 1, 'he was hurt in a match he won, and missed the rest of the week', (f) => f.m.w === f.who, (f, w) => [`${w.name(f.who)} was hurt on ${f.day} in ${f.n.town}, against ${w.name(f.opp)}: ${went(w, f.who, f.opp, f.m)}. He missed the rest of the week, ${s(f.missed, 'town')}.`, `He has wrestled here ${num(f.p.matches)} times.`]],
  ['Somebody is hurt', 'hurt', 1, 'he was hurt in the main event', (f) => f.main && f.m.w !== f.who, (f, w) => [`${w.name(f.who)} was hurt on ${f.day} in ${f.n.town}, in the main event against ${w.name(f.opp)}: ${went(w, f.who, f.opp, f.m)}. He missed the rest of the week, ${s(f.missed, 'town')}.`]],
  ['Somebody is hurt', 'hurt', 1, 'he was hurt early on the card, and he had wrestled here thirty times or more', (f) => !f.main && f.p.matches >= 30 && f.m.w !== f.who, (f, w) => [`${w.name(f.who)} was hurt on ${f.day} in ${f.n.town}, against ${w.name(f.opp)}, before the main event. He missed the rest of the week, ${s(f.missed, 'town')}.`, `He has wrestled here ${num(f.p.matches)} times.`]],
  ['Many meetings, never a clean one', 'never clean', 1, 'ten matches or more, none won fair, and most of the wins came when one man was thrown out', (f) => f.outA + f.outB > f.stoleA + f.stoleB, (f, w) => pairFacts(f, w, [record(w, f.a, f.b, f.rec), `Nobody has won one fair. ${w.name(f.a)} has been thrown out ${num(f.outA)} times and ${w.name(f.b)} ${num(f.outB)}.`])],
  ['Many meetings, never a clean one', 'never clean', 1, 'ten matches or more, none won fair, and both men have stolen some', (f) => f.stoleA >= 3 && f.stoleB >= 3, (f, w) => pairFacts(f, w, [record(w, f.a, f.b, f.rec), `Nobody has won one fair. ${w.name(f.a)} has cheated and won ${num(f.stoleA)} times and ${w.name(f.b)} ${num(f.stoleB)}.`])],
  ['Many meetings, never a clean one', 'never clean', 1, 'twenty matches or more, and none won fair', (f) => f.rec.total >= 20, (f, w) => pairFacts(f, w, [record(w, f.a, f.b, f.rec), 'Nobody has won one fair.'])],
  ['A wrestler leaves', 'a wrestler leaves', 1, 'his contract ran out and he left, having won more than he lost', (f) => f.p?.matches >= 15 && f.p.wins > f.p.losses, (f, w) => [`${w.name(f.who)}'s contract ran out, and he's left the territory. He wrestled here ${num(f.p.matches)} times: ${s(f.p.wins, 'win')}, ${s(f.p.losses, 'loss', 'losses')}${f.p.draws ? `, ${s(f.p.draws, 'draw')}` : ''}.`]],
  ['A wrestler leaves', 'a wrestler leaves', 1, 'his contract ran out and he left, having lost more than he won', (f) => f.p?.matches >= 15 && f.p.losses > f.p.wins, (f, w) => [`${w.name(f.who)}'s contract ran out, and he's left the territory. He wrestled here ${num(f.p.matches)} times: ${s(f.p.wins, 'win')}, ${s(f.p.losses, 'loss', 'losses')}${f.p.draws ? `, ${s(f.p.draws, 'draw')}` : ''}.`]],
  ['A wrestler leaves', 'a wrestler leaves', 1, 'his contract ran out and he left, and he had been in the main event ten times or more', (f) => f.p?.mains >= 10, (f, w) => [`${w.name(f.who)}'s contract ran out, and he's left the territory. He wrestled here ${num(f.p.matches)} times, ${num(f.p.mains)} of them in the main event. He won ${num(f.p.mainWins)} of those.`]],
  ['A long losing run ends', 'a long losing run ends', 1, 'twelve losses or more in a row, and then he wins fair', (f) => f.night.f === 'clean' && f.after >= 12, (f, w) => [`${w.name(f.who)} had lost ${num(f.after)} matches in a row. On ${f.night.day} in ${f.night.town} he beat ${w.name(f.opp)} fair. ${f.night.min} minutes.`]],
  ['A long losing run ends', 'a long losing run ends', 1, 'twelve losses or more in a row, and then he cheats and wins', (f) => f.night.f === 'dirty', (f, w) => [`${w.name(f.who)} had lost ${num(f.after)} matches in a row. On ${f.night.day} in ${f.night.town} he cheated ${w.name(f.opp)} and won. The referee missed it. ${f.night.min} minutes.`]],
  ['A long losing run ends', 'a long losing run ends', 1, 'twelve losses or more in a row, and then the other man is thrown out', (f) => f.night.f === 'dq', (f, w) => [`${w.name(f.who)} had lost ${num(f.after)} matches in a row. On ${f.night.day} in ${f.night.town}, ${w.name(f.opp)} was thrown out, so ${w.name(f.who)} won. ${f.night.min} minutes.`]],
  ['A poor match in a full hall', 'poor full', 3, 'the main event gets a star and three quarters or less, and every seat was sold', () => true, (f, w) => [`${f.day}, ${f.town}, the main event: ${w.name(f.a)} and ${w.name(f.b)}. ${went(w, f.a, f.b, f)}. ${f.min} minutes. ${stars(f)}. ${crowd(f)}.`]],
  ['The first clean win after all that', 'first clean', 1, 'the villain wins the first fair one, after six or more that were not', (f, w) => w.side(f.who) === 'heel' && w.side(f.opp) === 'face', (f, w) => pairFacts(f, w, [`They'd met ${num(f.before)} times and nobody had won one fair. ${night(w, f.a, f.b, f.n, [`${f.n.min} minutes`])}`])],
  ['The first clean win after all that', 'first clean', 1, 'the favorite wins the first fair one, after six or more that were not', (f, w) => w.side(f.who) === 'face' && w.side(f.opp) === 'heel', (f, w) => pairFacts(f, w, [`They'd met ${num(f.before)} times and nobody had won one fair. ${night(w, f.a, f.b, f.n, [`${f.n.min} minutes`])}`])],
  ['The first clean win after all that', 'first clean', 1, 'the man who was well behind wins the first fair one', (f) => f.lossesBefore >= f.winsBefore + 4, (f, w) => pairFacts(f, w, [`They'd met ${num(f.before)} times and nobody had won one fair. ${w.name(f.opp)} was ahead ${num(f.lossesBefore)} to ${f.winsBefore ? num(f.winsBefore) : 'nothing'}.`, night(w, f.a, f.b, f.n, [`${f.n.min} minutes`])])],
  ['The best match since the doors opened', 'best', 1, 'the best match yet, in a hall with plenty of empty seats', (f) => f.att < 0.7 * f.cap, (f, w) => [`${f.day}, ${f.town}: ${w.name(f.a)} and ${w.name(f.b)}. ${went(w, f.a, f.b, f)}. ${f.min} minutes. ${stars(f)}, the most any match has had here. ${crowd(f)}.`]],
  ['The best match since the doors opened', 'best', 1, 'the best match yet, by the same two men who had the old best', (f) => f.same, (f, w) => [`${f.day}, ${f.town}: ${w.name(f.a)} and ${w.name(f.b)}. ${went(w, f.a, f.b, f)}. ${f.min} minutes. ${stars(f)}, the most any match has had here.`, `The old best was ${f.old.stars} stars, in ${month(f.old.week)} in ${f.old.town}. It was the same two.`]],
  ['The best match since the doors opened', 'best', 1, 'the best match yet, and it ended in a draw or with one man thrown out', (f) => !f.w || f.w && f.f === 'dq', (f, w) => [`${f.day}, ${f.town}: ${w.name(f.a)} and ${w.name(f.b)}. ${went(w, f.a, f.b, f)}. ${f.min} minutes. ${stars(f)}, the most any match has had here.`]],
  ['A long losing run', 'losing', 1, 'fifteen losses or more in a row, and he has won here before', (f) => f.p.wins >= 1, (f, w) => [`${w.name(f.who)} has now lost ${num(f.run)} matches in a row. His last win here was in ${month(f.p.lastWin)}.`]],
  ['A long losing run', 'losing', 1, 'fifteen losses or more in a row, and he has never won here', (f) => !f.p.wins, (f, w) => [`${w.name(f.who)} has now lost ${num(f.run)} matches in a row. He hasn't won one here yet.`]],
  ['Last week’s loser wins them all back', 'all back', 1, 'he lost to this man in every town last week, and beat him in every town this week, some fair and some not', (f) => f.how === 'mixed', (f, w) => pairFacts(f, w, [`Last week ${w.name(f.opp)} beat ${w.name(f.who)} in ${num(f.lw.length)} towns. This week ${w.name(f.who)} beat ${w.name(f.opp)} in ${num(f.nights.length)} towns: ${f.nights.map((n) => `${n.town}, ${{ clean: 'won fair', dirty: 'cheated and won', dq: 'the other man was thrown out' }[n.f]}`).join('; ')}.`])],
  ['Last week’s loser wins them all back', 'all back', 1, 'he lost to this man in every town last week, and this week he cheated and won in every town', (f) => f.how === 'dirty', (f, w) => pairFacts(f, w, [`Last week ${w.name(f.opp)} beat ${w.name(f.who)} in ${num(f.lw.length)} towns${{ clean: ', all of them fair', dirty: ', cheating every time', dq: `, because ${w.name(f.who)} was thrown out of every one` }[f.lwHow] ?? ''}. This week ${w.name(f.who)} cheated and won in ${num(f.nights.length)} towns.`])],
  ['Last week’s loser wins them all back', 'all back', 1, 'he lost to this man in every town last week, and this week the other man was thrown out in every town', (f) => f.how === 'dq', (f, w) => pairFacts(f, w, [`Last week ${w.name(f.opp)} beat ${w.name(f.who)} in ${num(f.lw.length)} towns. This week ${w.name(f.opp)} was thrown out in ${num(f.nights.length)} towns, so ${w.name(f.who)} won them all.`])],
  ['Saturday breaks the tie', 'tie', 1, 'they had won the same number each, and Saturday decided it', (f) => f.each >= 4, (f, w) => pairFacts(f, w, [`Before Saturday they'd won ${num(f.each)} each${f.draws ? `, with ${s(f.draws, 'draw')}` : ''}. ${night(w, f.a, f.b, f.sat, [`${f.sat.min} minutes`, crowd(f.sat)])}`])],
  ['A long winning run ends', 'a long winning run ends', 1, 'twelve wins or more in a row, and then he is thrown out', (f) => f.night.f === 'dq', (f, w) => [`${w.name(f.who)} had won ${num(f.after)} matches in a row. On ${f.night.day} in ${f.night.town} he was thrown out against ${w.name(f.opp)}. ${f.night.min} minutes.`]],
  ['A long winning run ends', 'a long winning run ends', 1, 'twelve wins or more in a row, and then somebody beats him fair', (f) => f.night.f === 'clean', (f, w) => [`${w.name(f.who)} had won ${num(f.after)} matches in a row. On ${f.night.day} in ${f.night.town}, ${w.name(f.opp)} beat him fair. ${f.night.min} minutes.`]],
  ['An upset', 'upset', 1, 'he had lost every match he ever had with this man, eight or more, and now he wins one', () => true, (f, w) => pairFacts(f, w, [`${w.name(f.opp)} had beaten ${w.name(f.who)} ${num(f.lost)} times and never lost to him. ${night(w, f.a, f.b, f.n, [`${f.n.min} minutes`])}`])],
  ['A long winning run', 'winning', 1, 'fifteen wins or more in a row, for a man they boo', (f, w) => w.side(f.who) === 'heel', (f, w) => [`${w.name(f.who)} is one they boo. He has now won ${num(f.run)} matches in a row.`]],
  ['A long winning run', 'winning', 1, 'fifteen wins or more in a row, for a man they cheer for', (f, w) => w.side(f.who) === 'face', (f, w) => [`${w.name(f.who)} is one they cheer for. He has now won ${num(f.run)} matches in a row.`]],
  ['A finish goes wrong', 'wrong', 1, 'the referee stops the match and gives no decision', () => true, (f, w) => [`${f.day}, ${f.n.town}: ${w.name(f.a)} and ${w.name(f.b)}. The referee threw the match out after ${num(f.n.min)} minutes. No winner, and no reason given. ${crowd(f.n)}.`]],
  ['Every hall full', 'all full', 1, 'every seat in every town is sold in the same week', () => true, (f) => [`Every seat was sold in ${num(f.ran.length)} towns this week: ${f.ran.map((n) => `${n.town} ${people(n.att)}`).join(', ')}. ${people(f.tickets)} tickets in all.`]],
  ['A thin week everywhere', 'thin', 1, 'less than half the seats in all the towns are sold in the same week', () => true, (f) => [`This week's houses: ${f.ran.map((n) => `${n.town} ${people(n.att)}`).join(', ')}. That's ${people(f.tickets)} tickets for ${people(f.seats)} seats.`]],
  ['A wrestler retires', 'retires', 1, 'a man retires', (f) => f.p.matches >= 10, (f, w) => [`${w.name(f.who)} has retired at ${num(f.age)}. He wrestled here ${num(f.p.matches)} times: ${s(f.p.wins, 'win')}, ${s(f.p.losses, 'loss', 'losses')}${f.p.draws ? `, ${s(f.p.draws, 'draw')}` : ''}. ${f.p.mains ? `He had the main event ${num(f.p.mains)} times.` : 'He never had the main event.'}`]],
];

// ---- One real week for each --------------------------------------------------------------------------------------------
const DAYS = { Mon: 'Monday', Tue: 'Tuesday', Wed: 'Wednesday', Thu: 'Thursday', Fri: 'Friday', Sat: 'Saturday' };
const found = J.map(() => []);
for (const c of careers) {
  const best = {};
  for (const w of walk(c)) {
    const beats = [...w.beats.map((b) => [b.kind, b.f]), ...extra(w, best)];
    for (const [kind, f] of beats) {
      if (f.n?.day && DAYS[f.n.day]) f.day = DAYS[f.n.day];
      if (kind === 'a feud is settled' || kind === 'a feud fizzles') f.last = f.all.at(-1);
      J.forEach(([, k, , , fits, facts], i) => {
        if (k !== kind || found[i].length >= 400 || !fits(f, w)) return;
        const names = Object.keys(c.people).map(w.name), text = facts(f, w), used = names.filter((n) => text.some((t) => t.includes(n)));
        const say = mentions(used);
        // Every fact line keeps full names; only the second and later uses in one line are shortened by the game's own rule.
        found[i].push({ seed: w.seed, week: w.week, used, text: say(text.join('\n')).split('\n') });
      });
    }
  }
}
const taken = new Set(), seeds = new Map(), jobs = [];
J.forEach(([title, , many, when], i) => {
  for (let k = 0; k < many; k++) {
    const pool = found[i].filter((x) => !x.used.some((n) => taken.has(n)));
    if (!pool.length) { console.log('NONE', title, '|', when, found[i].length); continue; }
    pool.sort((x, y) => (seeds.get(x.seed) ?? 0) - (seeds.get(y.seed) ?? 0) || (x.seed * 7919 + x.week * 31) % 101 - (y.seed * 7919 + y.week * 31) % 101);
    const pick = pool[0];
    pick.used.forEach((n) => taken.add(n)); seeds.set(pick.seed, (seeds.get(pick.seed) ?? 0) + 1);
    jobs.push({ title, when, seed: pick.seed, week: pick.week, text: pick.text, of: found[i].length });
  }
});
console.log(jobs.length, 'stories;', J.map((j, i) => `${j[1]} ${found[i].length}`).join(', '));
if (process.argv[2]) {
  // The stories already written for each kind, so nobody tells the same joke twice.
  const done = new Map(readFileSync(`${dir}../../docs/writing/STORIES.md`, 'utf8').split(/^### /m).slice(1).map((x) => [x.split('\n')[0].trim(), [...x.matchAll(/^\d+\. \*\*(.+?)\*\* (.+?) \*\(/gm)].map((m) => `${m[1]} ${m[2]}`)]));
  const lines = [], from = 56;
  let last = '';
  jobs.forEach((j, i) => {
    if (i % 28 === 0) lines.push(`BATCH ${i / 28 + 1}: STORIES ${from + i} TO ${from + i + 27}`, '');
    if (j.title !== last || i % 28 === 0) {
      lines.push(j.title.toUpperCase());
      for (const x of done.get(j.title) ?? done.get(j.title.replace('get scarce', 'scarce')) ?? []) lines.push(`Already written: ${x}`);
      lines.push('');
    }
    last = j.title;
    lines.push(`${from + i}. Runs when: ${j.when}.`, ...j.text, '');
  });
  const intro = existsSync(`${dir}rest-intro.txt`) ? readFileSync(`${dir}rest-intro.txt`, 'utf8') : '';
  writeFileSync(process.argv[2], `${intro}\n${lines.join('\n').trimEnd()}\n`);
  writeFileSync(`${dir}rest.json`, `${JSON.stringify(jobs.map(({ title, when, seed, week, text }, i) => ({ n: from + i, title, when, seed, week, facts: text })), null, 1)}\n`);
}

// What a paper could remember: walks saved careers and hands each week's situations over with every fact behind them.
import { readFileSync } from 'node:fs';
const dir = new URL('.', import.meta.url).pathname;
export const careers = [1, 11, 21, 31].flatMap((n) => JSON.parse(readFileSync(`${dir}c-${n}.json`, 'utf8')));
export const DAY = { Mon: 'Monday', Tue: 'Tuesday', Wed: 'Wednesday', Thu: 'Thursday', Fri: 'Friday', Sat: 'Saturday', Sun: 'Sunday' };
export const HALL = { 'Port Quinlan': 'Memorial Hall', Millbrook: 'the Armory', Fairview: 'the Sports Arena', 'Cedar Falls': 'the Legion Hall', 'Lone Pine': 'the Grange' };

const cmp = (a, b) => (a < b ? -1 : 1);
export function* walk(career) {
  const met = new Map(), towns = new Map(), person = new Map(), top = [], weeksOut = [];
  const P = (id) => person.get(id) ?? person.set(id, { id, matches: 0, wins: 0, losses: 0, draws: 0, mains: 0, mainWins: 0, streak: 0, first: null, firstMain: null, last: null, lastWin: null, longLoss: 0 }).get(id);
  let prev = null;
  for (const wk of career.weeks) {
    const name = (id) => career.people[id]?.name ?? id, side = (id) => wk.side[id] ?? prev?.side[id] ?? null;
    const beats = [], add = (kind, key, f) => { if (!beats.some((b) => b.kind === kind && b.key === key)) beats.push({ kind, key, f }); };
    const before = new Map([...met].map(([k, v]) => [k, v.length]));
    const loop = wk.nights.filter((n) => n.kind === 'loop' && n.matches.length), big = wk.nights.find((n) => n.kind !== 'loop' && n.matches.length) ?? null;
    const main = (n) => n.matches.at(-1);
    // The record two people have, up to and including a night.
    const record = (a, b, all) => {
      const w = (id, f) => all.filter((p) => p.w === id && (!f || p.f === f)).length;
      return { total: all.length, a: w(a), b: w(b), draws: all.filter((p) => !p.w).length, clean: all.filter((p) => p.w && p.f === 'clean').length, cleanA: w(a, 'clean'), cleanB: w(b, 'clean'), stoleA: w(a, 'dirty'), stoleB: w(b, 'dirty'), dqWonByA: w(a, 'dq'), dqWonByB: w(b, 'dq') };
    };
    const nightsFacts = [];
    let night = 0;
    for (const n of wk.nights) {
      if (!n.matches.length) continue;
      const log = towns.get(n.id) ?? [], m = main(n), full = n.att >= n.cap;
      const house = { town: n.town, id: n.id, day: DAY[n.day], att: n.att, cap: n.cap, full, big: n.kind !== 'loop', log: [...log], first: log[0]?.att ?? null, firstWeek: log[0]?.week ?? null, last: log.at(-1) ?? null };
      for (const x of n.matches) {
        if (!x.ids) continue;
        const [a, b] = x.ids, key = [a, b].sort(cmp).join('+'), past = met.get(key) ?? met.set(key, []).get(key), isMain = x === m;
        const row = { week: wk.week, day: DAY[n.day], town: n.town, w: x.w, f: x.f, main: isMain, min: x.min, critic: x.critic, att: n.att, cap: n.cap, big: n.kind !== 'loop' };
        for (const id of [a, b]) {
          const p = P(id);
          p.first ??= wk.week; p.matches++; p.last = wk.week; p.lastTown = n.town;
          if (isMain) { p.mains++; if (x.w === id) p.mainWins++; if (p.mains === 1) { p.firstMain = wk.week; if (wk.week > 4) add('a first main event', id, { who: id, opp: id === a ? b : a, before: p.matches - 1, wins: p.wins, losses: p.losses, night: { ...house, ...row }, streak: p.streak }); } }
          const d = x.w === id ? 1 : x.w ? -1 : 0;
          if (d) { const s = Math.sign(p.streak) === d ? p.streak + d : d;
            if (Math.sign(p.streak) === -d && Math.abs(p.streak) >= 12) add(d > 0 ? 'a long losing run ends' : 'a long winning run ends', id, { who: id, after: Math.abs(p.streak), opp: id === a ? b : a, night: { ...house, ...row }, main: isMain });
            p.streak = s; if (d > 0) { p.wins++; p.lastWin = wk.week; } else p.losses++; } else p.draws++;
        }
        past.push(row);
        if (isMain) nightsFacts.push({ n: house, m: { ...row, a, b, key } });
      }
      log.push({ week: wk.week, day: DAY[n.day], att: n.att, cap: n.cap, full, critic: Math.max(...n.matches.map((x) => x.critic)), a: m.ids?.[0], b: m.ids?.[1], f: m.f, big: n.kind !== 'loop' });
      towns.set(n.id, log); night++;
    }
    // One week's main events, by pair
    const byPair = new Map();
    for (const x of nightsFacts) byPair.set(x.m.key, [...(byPair.get(x.m.key) ?? []), x]);
    const loopKey = nightsFacts.find((x) => !x.n.big)?.m.key ?? null;
    for (const [key, list] of byPair) {
      const [a, b] = [list[0].m.a, list[0].m.b], all = met.get(key), rec = record(a, b, all), was = all.slice(0, before.get(key) ?? 0), old = record(a, b, was);
      const lastWk = was.filter((p) => p.week === wk.week - 1), nights = list.map((x) => ({ ...x.m, ...x.n }));
      const wins = (id) => list.filter((x) => x.m.w === id).length;
      const pair = { a, b, key, rec, old, nights, lastWk, was, all, sat: nights.find((n) => n.big) ?? null, loop: nights.filter((n) => !n.big), sweep: wins(a) === list.length ? a : wins(b) === list.length ? b : null };
      const other = (id) => (id === a ? b : a), of = (id, r = rec) => (id === a ? { wins: r.a, clean: r.cleanA, stole: r.stoleA, dq: r.dqWonByA } : { wins: r.b, clean: r.cleanB, stole: r.stoleB, dq: r.dqWonByB });
      Object.assign(pair, { other, of });
      const decide = nights.at(-1);
      for (const id of [a, b]) {
        const st = of(id), stOld = of(id, old);
        if (st.stole >= 10 && stOld.stole < 10) add('ten stolen wins over one man', key, { who: id, opp: other(id), pair, side: side(id) });
        const dqd = nights.filter((n) => n.f === 'dq' && n.w === other(id)), stolen = nights.filter((n) => n.f === 'dirty' && n.w === id);
        if (side(id) === 'face' && dqd.length) add('the favorite is thrown out', key, { who: id, opp: other(id), pair, nights: dqd, oppSide: side(other(id)) });
        if (side(id) === 'face' && stolen.length) add('the favorite cheats', key, { who: id, opp: other(id), pair, nights: stolen, oppSide: side(other(id)) });
        const fair = nights.filter((n) => n.f === 'clean' && n.w === id);
        if (side(id) === 'heel' && side(other(id)) === 'face' && fair.length) add('the villain wins fair', key, { who: id, opp: other(id), pair, nights: fair });
      }
      if (rec.total >= 8 && rec.a === rec.b) add('two rivals dead level', key, { pair });
      const draws = nights.filter((n) => n.f === 'draw');
      if (draws.length) add('a draw in the main event', key, { pair, nights: draws });
      const short = nights.filter((n) => n.min <= 9 && n.w);
      if (short.length) add('a very short main event', key, { pair, nights: short });
      for (const n of nights) {
        const here = all.filter((p) => p.town === n.town && p.main).length;
        if ([4, 6, 8].includes(here)) add('same main event, same town, again', key, { pair, night: n, here, past: all.filter((p) => p.town === n.town && p.main) });
        if (n.critic >= 3.5 && n.att < 0.5 * n.cap) add('fine match, empty hall', n.town, { pair, night: n });
      }
    }
    for (const { n, m } of nightsFacts) {
      const pair = { a: m.a, b: m.b }, recent = n.log.filter((x) => x.week >= wk.week - 10), low = recent.length ? recent.reduce((x, y) => (y.att < x.att ? y : x)) : null;
      if (n.full && low && low.att < 0.6 * low.cap && !recent.at(-1).full) add('town fills up at last', n.town, { house: n, low, pair, night: m, everFull: n.log.some((x) => x.full) });
      if (n.log.length >= 3 && !n.full && n.att > Math.max(...n.log.map((x) => x.att)) * 1.05) add('biggest house yet, not full', n.town, { house: n, best: n.log.reduce((x, y) => (y.att > x.att ? y : x)), pair, night: m });
      if (recent.length >= 2 && recent.at(-1).att > 0.8 * recent.at(-1).cap && n.att < 0.6 * recent.at(-1).att) add('house falls away', n.town, { house: n, prevHouse: recent.at(-1), pair, night: m });
      let q = n.full ? 1 : 0; if (q) for (let i = n.log.length - 1; i >= 0 && n.log[i].full; i--) q++;
      if ([5, 10, 15].includes(q)) add('full house, night after night', n.town, { house: n, straight: q, since: n.log[n.log.length - q + 1], pair, night: m });
    }
    if (loopKey) {
      const list = byPair.get(loopKey), [a, b] = [list[0].m.a, list[0].m.b], prevTop = top.at(-1), ran = top.filter((t) => t.key === loopKey);
      let run = 1; for (let i = top.length - 1; i >= 0 && top[i].key === loopKey && top[i].week === wk.week - (top.length - i); i--) run++;
      const sweep = list.filter((x) => !x.n.big), won = sweep.length >= 4 && sweep.every((x) => x.m.w && x.m.w === sweep[0].m.w) ? sweep[0].m.w : null;
      const base = { a, b, key: loopKey, all: met.get(loopKey), rec: record(a, b, met.get(loopKey)), nights: list.map((x) => ({ ...x.m, ...x.n })) };
      if (prevTop && run === 1) add(ran.length ? 'an old main event comes back' : 'a new main event', loopKey, { pair: base, prevTop, ran, gap: ran.length ? wk.week - ran.at(-1).week : null });
      if ([4, 6, 8, 10].includes(run)) add('still on top, week after week', loopKey, { pair: base, run, first: top.slice(-run + 1)[0] });
      if (won && prevTop?.won === won && prevTop.week === wk.week - 1) add('the same winner two weeks running', won, { who: won, opp: won === a ? b : a, pair: base, prevTop, sameOpp: prevTop.key === loopKey });
      top.push({ week: wk.week, key: loopKey, a, b, won, nights: base.nights, paid: loop.reduce((s, n) => s + n.att, 0) });
    }
    for (const f of wk.feudsEnded) {
      const ids = Object.keys(career.people).filter((id) => [f.a, f.b].includes(name(id))), key = ids.sort(cmp).join('+'), all = met.get(key) ?? [];
      if (ids.length !== 2) continue;
      const rec = record(ids[0], ids[1], all), firstMet = all[0], last = all.at(-1);
      add(/blow/.test(String(f.how)) ? 'a feud is settled' : 'a feud fizzles', key, { a: ids[0], b: ids[1], how: f.how, rec, firstMet, last, all, mains: all.filter((x) => x.main).length });
    }
    for (const e of wk.events) {
      const id = e.payload.wrestlerId ?? e.who[0], p = id ? { ...P(id) } : null;
      if (e.type === 'release') add('a wrestler is let go', id, { who: id, p, run: person.get(id) });
      if (e.type === 'hire') add('a new signing', id, { who: id, p });
      if (e.type === 'returned') add('somebody comes back', id, { who: id, p: { ...P(id) }, back: wk });
      if (e.type === 'departure') add('a wrestler leaves', id, { who: id, p });
      if (e.type === 'market_stretch') add('free agents scarce or plentiful', 'm', { ...e.payload });
    }
    const paid = wk.nights.reduce((s, n) => s + n.att, 0);
    yield { seed: career.seed, week: wk.week, label: wk.label, wk, name, side, beats, big, paid, P, met, towns, top, weeksOut };
    weeksOut.push({ week: wk.week, paid }); prev = wk;
  }
}

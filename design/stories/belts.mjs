// The belt and television stories: picks a real week for each one and writes the facts into the brief for whoever writes them.
// node belts.mjs docs/writing/BELTS-BRIEF.md   (needs the b-*.json seasons, README.md). The weeks it picked go in belts.json.
import { readFileSync, writeFileSync } from 'node:fs';
import { mentions, num, people } from './stories.mjs';

const dir = new URL('.', import.meta.url).pathname, FROM = 140, BAR = 20.5;
const careers = [1, 11, 21, 31].flatMap((n) => JSON.parse(readFileSync(`${dir}b-${n}.json`, 'utf8')));
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const month = (week) => MONTHS[new Date(Date.UTC(1952, 0, 1 + (week - 1) * 7)).getUTCMonth()];
const DAY = { Mon: 'Monday', Tue: 'Tuesday', Wed: 'Wednesday', Thu: 'Thursday', Fri: 'Friday', Sat: 'Saturday' };
const key = (a, b) => [a, b].sort().join('+');
const s = (n, one, many = `${one}s`) => `${people(n)} ${n === 1 ? one : many}`;
const times = (n) => (n === 1 ? 'once' : n === 2 ? 'twice' : `${num(n)} times`);
const crowd = (n) => `${people(n.att)} people${n.att >= n.cap ? ' (every seat sold)' : ` in a hall that holds ${people(n.cap)}`}`;
const pts = (x) => (Math.round(x * 10) / 10).toFixed(1);

/** Every title match and broadcast of a season, with what came before it. */
function* walk(c) {
  const name = (id) => c.people[id]?.name ?? id, met = new Map(), title = new Map(), reigns = [], air = [];
  let champ = null;
  for (const wk of c.weeks) {
    const side = (id) => wk.side[id], beats = [];
    const tape = wk.tv?.episode, taped = tape && wk.nights.find((n) => n.day === tape.day);
    for (const n of wk.nights) for (const m of n.matches) {
      if (!m.ids) continue;
      const [a, b] = m.ids, k = key(a, b), past = met.get(k) ?? met.set(k, []).get(k);
      if (m.belt) {
        if (m.belt.from && champ?.id !== m.belt.from) champ = { id: m.belt.from, since: wk.week, kept: 0, from: null, unseen: true };
        const was = champ, before = title.get(k) ?? title.set(k, []).get(k), top = n.matches.at(-1);
        const won = (id, xs = past) => xs.filter((x) => x.w === id).length;
        const f = { n, m, day: DAY[n.day], a, b, w: m.w, lose: m.w === a ? b : m.w === b ? a : null, changed: m.belt.from !== m.belt.to, first: !m.belt.from, was, champ: m.belt.from, rival: m.belt.from === a ? b : a,
          won, past: [...past], before: [...before], main: m === top, top, held: was ? wk.week - was.since : 0, kept: was?.kept ?? 0, reigns: reigns.filter((r) => r.id === m.belt.to).length };
        if (!was?.unseen) beats.push([f.changed ? 'won' : 'kept', f]);
        before.push({ week: wk.week, w: m.w, f: m.f, from: m.belt.from, to: m.belt.to });
        if (f.changed) { champ = { id: m.belt.to, since: wk.week, kept: 0, from: m.belt.from }; reigns.push({ id: champ.id, week: wk.week }); } else if (champ) champ.kept++;
      }
      past.push({ week: wk.week, w: m.w, f: m.f });
    }
    for (const e of wk.events) if (e.type === 'title_vacated') { beats.push(['vacated', { was: champ, why: wk.events.find((x) => x.type !== 'title_vacated' && [...x.who, x.payload.wrestlerId].includes(champ?.id)), held: champ ? wk.week - champ.since : 0, e }]); champ = null; }
    if (tape) {
      const o = wk.tv.offer, mine = tape.bout && taped?.matches.find((m) => key(m.a, m.b) === key(tape.bout.a, tape.bout.b)), last = [...air];
      const f = { aud: tape.audience, day: DAY[tape.day], town: tape.town, form: o?.form ?? (tape.bout ? 'match' : 'interview'), names: o?.names ?? [], m: mine, last, champ: champ?.id, missing: o?.missing, best: Math.max(0, ...last.map((x) => x.aud)), worst: Math.min(99, ...last.map((x) => x.aud)) };
      if (!f.missing && (f.form !== 'match' || mine)) beats.push(['air', f]);
      air.push(f);
    }
    if (wk.tv?.review?.kind === 'renewal') beats.push(['decided', { ...wk.tv.review, shows: air.length }]);
    yield { seed: c.seed, week: wk.week, name, side, beats };
  }
}

// ---- The facts, said the way the other briefs say them ------------------------------------------------------------------
const boo = (w, id) => `${w.name(id)} is the one they ${w.side(id) === 'heel' ? 'boo' : 'cheer for'}`;
const sides = (w, a, b) => (w.side(a) === w.side(b) ? `They ${w.side(a) === 'heel' ? 'boo' : 'cheer for'} them both.` : `${boo(w, a)}. ${boo(w, b)}.`);
const how = (w, f) => !f.w ? (f.m.f === 'draw' ? `${w.name(f.a)} and ${w.name(f.b)} went to a draw` : `the referee stopped ${w.name(f.a)} and ${w.name(f.b)} and gave no decision`)
  : f.m.f === 'dq' ? `${w.name(f.lose)} was thrown out, so ${w.name(f.w)} won` : f.m.f === 'dirty' ? `${w.name(f.w)} cheated and beat ${w.name(f.lose)}` : `${w.name(f.w)} beat ${w.name(f.lose)} fair`;
const night = (w, f) => `${f.day}, ${f.n.town}, for the belt: ${how(w, f)}. ${f.m.min} minutes. ${crowd(f.n)}.`;
const reign = (w, f) => `${w.name(f.was.id)} had held it since ${month(f.was.since)}, ${s(f.held, 'week')}${f.kept ? `, and had kept it ${times(f.kept)}` : ', and this was the first time he put it up'}.`;
const met = (w, f) => (!f.past.length ? 'They had never met before.' : `Before that night they'd met ${times(f.past.length)}. ${w.name(f.a)} had won ${f.won(f.a)}, ${w.name(f.b)} ${f.won(f.b)}.`);
const FORM = { interview: (w, x) => `${w.name(x[0])} talked. There was no match`, challenge: (w, x) => `${w.name(x[0])} called out ${w.name(x[1])}. There was no match`, brawl: (w, x) => `${w.name(x[0])} and ${w.name(x[1])} got into a brawl. There was no match`, faceoff: (w, x) => `${w.name(x[0])} and ${w.name(x[1])} stood face to face. There was no match` };
const show = (w, f) => {
  const m = f.m, on = f.form !== 'match' ? FORM[f.form](w, f.names) : (() => { const [a, b] = m.ids, l = m.w === a ? b : a; return `${w.name(a)} against ${w.name(b)}. ${!m.w ? 'Nobody won' : m.f === 'dq' ? `${w.name(l)} was thrown out, so ${w.name(m.w)} won` : m.f === 'dirty' ? `${w.name(m.w)} cheated and won` : `${w.name(m.w)} won fair`}. ${m.min} minutes. ${m.critic} stars`; })();
  return `This week's program, filmed on ${f.day} in ${f.town}: ${on}.`;
};
const figure = (f, more = '') => `The audience figure was ${pts(f.aud)}. The station wants ${BAR}.${more}`;
const lead = (w, f) => `The main event was ${w.name(f.top.ids[0])} and ${w.name(f.top.ids[1])}.`;

const WON = 'A new champion', LOST = 'A champion loses the belt', KEPT = 'The champion keeps the belt', AGAIN = 'The same two, for the belt again', GOOD = 'A good night on television', BAD = 'A bad night on television';
const J = [
  [WON, 'won', 'the belt is brand new, and the first man to win it is one they cheer for', (f, w) => f.first && w.side(f.w) === 'face' && f.reigns === 0, (f, w) => [sides(w, f.a, f.b), 'The belt is new. Nobody had held it before.', night(w, f)]],
  [WON, 'won', 'the belt is brand new, and the first man to win it is one they boo', (f, w) => f.first && w.side(f.w) === 'heel' && w.side(f.lose) === 'face' && f.reigns === 0, (f, w) => [sides(w, f.a, f.b), 'The belt is new. Nobody had held it before.', night(w, f)]],
  [WON, 'won', 'the challenger cheats and takes the belt', (f, w) => !f.first && f.m.f === 'dirty' && w.side(f.w) === 'heel' && w.side(f.lose) === 'face', (f, w) => [sides(w, f.a, f.b), night(w, f), reign(w, f)]],
  [WON, 'won', 'the belt changes hands, and it was not the main event', (f) => !f.first && !f.main && f.top.ids && f.m.f === 'clean', (f, w) => [sides(w, f.a, f.b), night(w, f), lead(w, f)]],
  [WON, 'won', 'he wins the belt for the second time or more', (f) => !f.first && f.reigns >= 1 && f.was.from !== f.w, (f, w) => [sides(w, f.a, f.b), night(w, f), `It's the ${f.reigns === 1 ? 'second' : 'third'} time ${w.name(f.w)} has won it.`, reign(w, f)]],
  [LOST, 'won', 'the champion loses the belt the first time he puts it up', (f) => !f.first && f.kept === 0, (f, w) => [sides(w, f.a, f.b), night(w, f), reign(w, f)]],
  [LOST, 'won', 'the champion loses the belt after fifteen weeks or more', (f) => !f.first && f.held >= 15, (f, w) => [sides(w, f.a, f.b), night(w, f), reign(w, f)]],
  [LOST, 'won', 'a champion they boo is beaten fair by one they cheer for', (f, w) => !f.first && f.m.f === 'clean' && w.side(f.lose) === 'heel' && w.side(f.w) === 'face' && f.kept >= 1, (f, w) => [sides(w, f.a, f.b), night(w, f), reign(w, f)]],
  [LOST, 'won', 'the champion loses the belt back to the same man he won it from', (f) => !f.first && f.was.from === f.w, (f, w) => [sides(w, f.a, f.b), `${w.name(f.lose)} won the belt from ${w.name(f.w)} in ${month(f.was.since)}.`, night(w, f)]],
  [LOST, 'won', 'the champion loses the belt at the December Classic', (f) => !f.first && f.n.kind === 'tentpole', (f, w) => [sides(w, f.a, f.b), "Saturday was the December Classic, the biggest show of the year.", night(w, f), reign(w, f)]],
  [KEPT, 'kept', 'the champion is thrown out, and keeps the belt because of it', (f) => f.m.f === 'dq' && f.lose === f.champ, (f, w) => [sides(w, f.a, f.b), night(w, f), `${w.name(f.champ)} is the champion, and he keeps the belt. It only changes hands when the champion is beaten.`]],
  [KEPT, 'kept', 'nobody wins, so the champion keeps the belt', (f) => f.m.f === 'draw', (f, w) => [sides(w, f.a, f.b), night(w, f), `${w.name(f.champ)} is the champion, and a draw means he keeps the belt.`]],
  [KEPT, 'kept', 'the champion cheats to keep the belt', (f, w) => f.m.f === 'dirty' && f.w === f.champ && w.side(f.champ) === 'heel', (f, w) => [sides(w, f.a, f.b), night(w, f), `${w.name(f.champ)} is the champion. He has now kept the belt ${times(f.kept + 1)}.`]],
  [KEPT, 'kept', 'the champion keeps the belt fair, and it is one they boo', (f, w) => f.m.f === 'clean' && f.w === f.champ && w.side(f.champ) === 'heel' && w.side(f.rival) === 'face', (f, w) => [sides(w, f.a, f.b), night(w, f), `${w.name(f.champ)} is the champion. He has now kept the belt ${times(f.kept + 1)}.`]],
  [KEPT, 'kept', 'the champion has now kept the belt four times or more', (f) => f.w === f.champ && f.kept >= 3, (f, w) => [sides(w, f.a, f.b), night(w, f), `${w.name(f.champ)} is the champion. He won the belt in ${month(f.was.since)}, and has now kept it ${times(f.kept + 1)}.`]],
  [KEPT, 'kept', 'a match for the belt gets two stars or less, in front of a full house', (f) => f.m.critic <= 2 && f.n.att >= f.n.cap && f.w === f.champ, (f, w) => [sides(w, f.a, f.b), night(w, f), `${f.m.critic} stars. ${w.name(f.champ)} is the champion, and he keeps the belt.`]],
  ['Nobody has the belt', 'vacated', 'the champion has gone, and nobody holds the belt', (f) => f.was, (f, w) => [`${w.name(f.was.id)} was the champion. He'd held the belt since ${month(f.was.since)}, ${s(f.held, 'week')}.`, `${{ retirement: 'He has retired', release: 'He has been let go', departure: 'His contract ran out, and he has left', left_town: 'He lost a match where the loser has to leave town', injury: 'He is hurt and out of work' }[f.why?.type] ?? 'He is gone'}, and nobody holds the belt now.`]],
  [AGAIN, 'kept', 'the same two have now fought for the belt three times or more, and the champion has kept it every time', (f) => f.before.length >= 2 && f.before.every((x) => x.from === f.champ && x.to === f.champ), (f, w) => [sides(w, f.a, f.b), `${w.name(f.champ)} is the champion. ${w.name(f.rival)} has now tried to take the belt from him ${times(f.before.length + 1)}. He hasn't done it yet.`, night(w, f)]],
  [AGAIN, 'kept', 'the old champion gets another try at the belt, and does not get it', (f) => f.was?.from === f.rival, (f, w) => [sides(w, f.a, f.b), `${w.name(f.champ)} won the belt from ${w.name(f.rival)} in ${month(f.was.since)}.`, night(w, f), `${w.name(f.champ)} still has it.`]],
  [AGAIN, 'won', 'the same two have fought for the belt three times or more, and it has gone back and forth', (f) => f.before.filter((x) => x.from && x.from !== x.to).length >= 1 && f.before.length >= 2, (f, w) => [sides(w, f.a, f.b), `They've now fought for the belt ${times(f.before.length + 1)}, and it has changed hands ${times(f.before.filter((x) => x.from !== x.to).length + 1)}.`, night(w, f)]],
  ['The first program goes out', 'air', 'the first program goes out, and the audience is as big as the station wants', (f) => !f.last.length && f.aud >= BAR, (f, w) => ['The station has started showing our wrestling. This was the first program.', show(w, f), figure(f)]],
  ['The first program goes out', 'air', 'the first program goes out, and the audience is smaller than the station wants', (f) => !f.last.length && f.aud < BAR, (f, w) => ['The station has started showing our wrestling. This was the first program.', show(w, f), figure(f)]],
  ['The station keeps the program', 'decided', 'the station keeps the program, and the audience only just cleared what it wanted', (f) => f.ok && f.score < BAR + 0.7, (f) => [`The station looked at the last six programs and has decided to keep us on. They averaged ${pts(f.score)}, and it wanted ${BAR}.`]],
  ['The station keeps the program', 'decided', 'the station keeps the program, and the audience was well over what it wanted', (f) => f.ok && f.score > BAR + 2.5, (f) => [`The station looked at the last six programs and has decided to keep us on. They averaged ${pts(f.score)}, and it wanted ${BAR}.`]],
  ['The station drops the program', 'decided', 'the station drops the program, and it missed by less than a point', (f) => !f.ok && f.score > BAR - 1, (f) => [`The station looked at the last six programs and has decided to stop showing us. They averaged ${pts(f.score)}, and it wanted ${BAR}. There were ${num(f.shows)} programs in all.`]],
  ['The station drops the program', 'decided', 'the station drops the program, and it was not close', (f) => !f.ok && f.score < BAR - 1.5, (f) => [`The station looked at the last six programs and has decided to stop showing us. They averaged ${pts(f.score)}, and it wanted ${BAR}. There were ${num(f.shows)} programs in all.`]],
  [GOOD, 'air', 'the biggest audience yet, for a program with no match on it', (f) => f.last.length >= 5 && f.aud > f.best && f.aud >= BAR && f.form === 'brawl', (f, w) => [show(w, f), figure(f, ` It's the most any program has had. The old best was ${pts(f.best)}.`)]],
  [GOOD, 'air', 'the biggest audience yet, for a match', (f) => f.last.length >= 5 && f.aud > f.best && f.aud >= BAR && f.form === 'match', (f, w) => [show(w, f), figure(f, ` It's the most any program has had. The old best was ${pts(f.best)}.`)]],
  [GOOD, 'air', 'a match gets two and a half stars or less, and the audience is as big as the station wants', (f) => f.form === 'match' && f.m.critic <= 2.5 && f.aud >= BAR, (f, w) => [show(w, f), figure(f)]],
  [GOOD, 'air', 'a big audience for one man talking', (f) => f.form === 'interview' && f.aud >= BAR + 2, (f, w) => [show(w, f), figure(f)]],
  [BAD, 'air', 'the smallest audience yet', (f) => f.last.length >= 6 && f.aud < f.worst && f.form !== 'match', (f, w) => [show(w, f), figure(f, ` It's the least any program has had.`)]],
  [BAD, 'air', 'a match gets three and a half stars or more, and the audience is smaller than the station wants', (f) => f.form === 'match' && f.m.critic >= 3.5 && f.aud < BAR, (f, w) => [show(w, f), figure(f)]],
  [BAD, 'air', 'the third week in a row with a smaller audience than the station wants', (f) => f.last.length >= 4 && f.aud < BAR && f.last.slice(-2).every((x) => x.aud < BAR) && f.last.at(-3).aud >= BAR, (f, w) => [show(w, f), `The audience figure was ${pts(f.aud)}. The two before it were ${pts(f.last.at(-1).aud)} and ${pts(f.last.at(-2).aud)}. The station wants ${BAR}.`]],
  [BAD, 'air', 'two men come to blows on the program, and hardly anybody watches', (f) => f.form === 'brawl' && f.aud < BAR - 5, (f, w) => [show(w, f), figure(f)]],
  ['The champion is beaten on television', 'air', 'the champion loses on the program, in a match that was not for the belt', (f) => f.form === 'match' && f.champ && f.m.w && !f.m.belt && f.m.ids.includes(f.champ) && f.m.w !== f.champ && f.m.f !== 'dq', (f, w) => [`${w.name(f.champ)} is the champion.`, show(w, f), 'The match was not for the belt, so he still has it.', figure(f)]],
];

const found = J.map(() => []);
for (const c of careers) for (const w of walk(c)) for (const [kind, f] of w.beats) J.forEach(([, k, , fits, facts], i) => {
  if (k !== kind || !fits(f, w)) return;
  const names = Object.keys(c.people).map(w.name), text = facts(f, w), used = names.filter((n) => text.some((t) => t.includes(n)));
  found[i].push({ seed: c.seed, week: w.week, used, text: mentions(used)(text.join('\n')).split('\n') });
});
const taken = new Set(), seeds = new Map(), jobs = [];
J.forEach(([title, , when], i) => {
  const pool = found[i].filter((x) => !x.used.some((n) => taken.has(n)));
  if (!pool.length) return console.log('NONE', title, '|', when, found[i].length);
  pool.sort((x, y) => (seeds.get(x.seed) ?? 0) - (seeds.get(y.seed) ?? 0) || (x.seed * 7919 + x.week * 31) % 101 - (y.seed * 7919 + y.week * 31) % 101);
  const p = pool[0];
  p.used.forEach((n) => taken.add(n)); seeds.set(p.seed, (seeds.get(p.seed) ?? 0) + 1);
  jobs.push({ title, when, seed: p.seed, week: p.week, text: p.text, of: found[i].length });
});
console.log(jobs.length, 'stories'); J.forEach((j, i) => console.log(String(found[i].length).padStart(5), j[2]));
if (process.argv[2]) {
  const half = Math.ceil(jobs.length / 2), end = FROM + jobs.length - 1, lines = [];
  let last = '';
  jobs.forEach((j, i) => {
    if (i % half === 0) { lines.push(i ? `SECOND HALF: STORIES ${FROM + half} TO ${end}` : `FIRST HALF: STORIES ${FROM} TO ${FROM + half - 1}`, ''); last = ''; }
    if (j.title !== last) lines.push(j.title.toUpperCase(), '');
    last = j.title;
    lines.push(`${FROM + i}. Runs when: ${j.when}.`, ...j.text, '');
  });
  const intro = readFileSync(`${dir}belts-intro.txt`, 'utf8').replaceAll('{count}', num(jobs.length)).replaceAll('{from}', FROM).replaceAll('{mid}', FROM + half - 1).replaceAll('{next}', FROM + half).replaceAll('{end}', end);
  writeFileSync(process.argv[2], `${intro}\n${lines.join('\n').trimEnd()}\n`);
  writeFileSync(`${dir}belts.json`, `${JSON.stringify(jobs.map(({ title, when, seed, week, text }, i) => ({ n: FROM + i, title, when, seed, week, facts: text })), null, 1)}\n`);
}

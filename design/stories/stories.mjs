// The first stories in the editor's voice. Each kind holds variants in order; the first whose facts fit is printed.
// node stories.mjs [count per kind] ["kind"]   or   node stories.mjs run SEED FROM TO
import { careers, walk } from './memory.mjs';
import { pathToFileURL } from 'node:url';

const ONES = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ');
const TENS = ' ten twenty thirty forty fifty sixty seventy eighty ninety'.split(' ');
export const num = (n) => n < 20 ? ONES[n] : n < 100 ? TENS[Math.floor(n / 10)] + (n % 10 ? '-' + ONES[n % 10] : '') : n === 100 ? 'a hundred' : n < 200 ? `a hundred and ${num(n - 100)}` : String(n);
const Num = (n) => num(n).replace(/^./, (c) => c.toUpperCase());
const ORD = { one: 'first', two: 'second', three: 'third', five: 'fifth', eight: 'eighth', nine: 'ninth', twelve: 'twelfth' };
const ord = (n) => { const w = num(n), last = w.split(/[- ]/).at(-1); return w.slice(0, w.length - last.length) + (ORD[last] ?? last.replace(/y$/, 'ie') + 'th'); };
export const people = (n) => n.toLocaleString('en-US');
const score = (a, b) => `${num(a)} to ${b ? num(b) : 'nothing'}`;
const times = (n) => n === 1 ? 'once' : n === 2 ? 'twice' : `${num(n)} times`;
const HALL = { 'Port Quinlan': 'Memorial Hall', Millbrook: 'the Armory', Fairview: 'the Sports Arena', 'Cedar Falls': 'the Legion Hall', 'Lone Pine': 'the Grange' };
const list = (xs) => xs.length < 2 ? xs.join('') : xs.slice(0, -1).join(', ') + ' and ' + xs.at(-1);

// The game's own rule for names (courier.ts, mentions): in full once, then the way people say them.
const surname = (n) => n.split(' ').at(-1);
const short = (n) => /^The /.test(n) ? n : surname(n) || n;
export function mentions(card) {
  const names = [...new Set(card)].sort((a, b) => b.length - a.length), seen = new Set();
  const re = new RegExp('(?<![\\p{L}\\d])(?:' + names.map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')(?![\\p{L}\\d])', 'gu');
  return (text) => text.replace(re, (name, pos) => {
    const start = !pos || /[.!?]\s+$/.test(text.slice(0, pos));
    if (!seen.has(name)) { seen.add(name); return start ? name : name.replace(/^The /, 'the '); }
    const title = /^Professor /.test(name) ? 'Professor' : /^The .+ /.test(name) ? surname(name) : '';
    if (names.some((n) => n !== name && surname(n) === surname(name))) return start ? name : name.replace(/^The /, 'the ');
    if (title) return (start ? 'The ' : 'the ') + title;
    return start ? short(name) : short(name).replace(/^The /, 'the ');
  });
}

const MONTH = { 'Jan.': 'January', 'Feb.': 'February', 'Aug.': 'August', 'Sept.': 'September', 'Oct.': 'October', 'Nov.': 'November', 'Dec.': 'December' };
const V = {
  'ten stolen wins over one man': [
    ['lying around', (f) => f.pair.of(f.opp).stole >= 5, (f, w) => { const [x, y] = f.pair.of(f.who).stole >= f.pair.of(f.opp).stole ? [f.who, f.opp] : [f.opp, f.who]; return { h: 'A pair of thieves', t: `${w.n(x)} has stolen ${num(f.pair.of(x).stole)} matches from ${w.n(y)}, and ${w.n(y)} has stolen ${num(f.pair.of(y).stole)} back. It's getting so you can't leave a match lying around.` }; }],
    ['bank', (f) => f.side === 'heel', (f, w) => ({ h: `${w.s(f.who)} robs ${w.s(f.opp)} again`, t: `${w.n(f.who)} has now stolen ${num(f.pair.of(f.who).stole)} matches from ${w.n(f.opp)}. A bank would have changed the locks.` })],
    ['check', (f) => f.side === 'face', (f, w) => ({ h: `${Num(f.pair.of(f.who).stole)}, by my count`, t: `${w.n(f.who)} has now stolen ${num(f.pair.of(f.who).stole)} matches from ${w.n(f.opp)}. ${w.n(f.who)} is the one they cheer for. I had to check.` })],
  ],
  'a first main event': [
    ['fifty-five', (f) => f.lost === f.n && f.losses >= 20 && f.losses > f.wins * 1.5, (f, w) => ({ h: `${w.s(f.who)} gets his chance`, t: `${w.n(f.who)} had lost ${num(f.losses)} matches in this territory. This week they gave him the main event${f.n >= 4 ? ` in ${num(f.n)} towns` : ''}. ${Num(f.losses + f.n)}.` })],
    ['none in a row', (f) => f.lost === f.n && f.streak >= 8, (f, w) => ({ h: `${w.s(f.who)} moves up`, t: `${w.n(f.who)} won ${num(f.streak)} in a row in the early matches. So on ${f.night.day} in ${f.night.town} they let him go on last, and now he's won none in a row.` })],
    ['sat down', (f) => f.won === f.n && f.n >= 3 && f.before >= 40, (f, w) => ({ h: `${w.s(f.who)} goes on last`, t: `It took ${w.n(f.who)} ${num(f.before)} matches to get to the main event. This week he had it in ${num(f.n)} towns and won ${f.n === 5 ? 'all five' : `all ${num(f.n)}`}. I asked what took so long, and everybody looked at somebody else.` })],
    ['home early', (f) => f.lost === f.n && f.n >= 3, (f, w) => ({ h: `${w.s(f.who)} goes on last`, t: `${w.n(f.who)} wrestled here ${num(f.before)} times before he got the main event. ${w.n(f.opp)} beat him in ${num(f.n)} towns. He used to lose early and get a good night's sleep.` }), (f) => f.losses > f.wins],
  ],
  'the favorite is thrown out': [
    ['came to see', (f) => f.oppSide === 'heel' && f.nights.length >= 3, (f, w) => ({ h: `${w.s(f.who)} thrown out, by popular demand`, t: `${w.n(f.who)} was thrown out in ${num(f.nights.length)} towns this week for what he did to ${w.n(f.opp)}. Those towns had bought ${people(f.nights.reduce((s, n) => s + n.att, 0))} tickets to see him do it.` })],
  ],
  'a feud is settled': [
    ['everybody agrees', (f) => f.last?.w && f.winner.wins < f.loser.wins - 1, (f, w) => ({ h: `${w.s(f.winner.id)} wins it, ${num(f.winner.wins)} to ${num(f.loser.wins)}`, t: `${w.n(f.loser.id)} beat ${w.n(f.winner.id)} ${times(f.loser.wins)} since ${w.month(f.firstMet.week)}. ${w.n(f.winner.id)} only beat him ${times(f.winner.wins)}. But ${f.winner.wins === 1 ? 'that' : 'one of those'} was Saturday, and it was the last one, so everybody agrees ${w.n(f.winner.id)} won.` })],
    ['shut out', (f) => f.last?.w && f.loser.wins === 0, (f, w) => ({ h: `${Num(f.winner.wins)} to nothing`, t: `${w.n(f.winner.id)} and ${w.n(f.loser.id)} finished it on Saturday, after ${num(f.rec.total)} matches. ${w.n(f.loser.id)} didn't win any of them. He's the one who'd like to keep going.` })],
    ['closer', (f) => f.last?.w && f.winner.wins >= f.loser.wins + 5, (f, w) => ({ h: `${w.s(f.winner.id)} finishes it`, t: `${w.n(f.winner.id)} beat ${w.n(f.loser.id)} for the ${ord(f.winner.wins)} time on Saturday, and they've agreed that's the end of it. ${w.n(f.loser.id)} agreed first.` })],
    ['by one', (f) => f.last?.w && f.winner.wins === f.loser.wins + 1, (f, w) => ({ h: `${w.s(f.winner.id)}, by one`, t: `${w.n(f.winner.id)} and ${w.n(f.loser.id)} met ${times(f.rec.total)} since ${w.month(f.firstMet.week)}. By Saturday they'd won ${num(f.loser.wins)} each. ${w.n(f.winner.id)} won on Saturday, so he's the better man, by one.` })],
  ],
  'an old main event comes back': [
    ['last week', (f) => f.gap === 2 && f.ran.length >= 3, (f, w) => ({ h: 'Back to normal', t: `For one week, the main event was somebody besides ${w.n(f.pair.a)} and ${w.n(f.pair.b)}. That was last week.` })],
    ['remember', (f) => f.gap >= 6 && f.memory && f.memory.now < f.memory.then * 0.75, (f, w) => ({ h: `${w.s(f.pair.a)} and ${w.s(f.pair.b)} again`, t: `${w.n(f.pair.a)} and ${w.n(f.pair.b)} last had the main event in ${w.month(f.ran.at(-1).week)}. They had it again this week. ${f.memory.town} bought ${people(f.memory.then)} tickets for them in ${w.month(f.ran.at(-1).week)} and ${people(f.memory.now)} on ${f.memory.day}. People remember.` })],
    ['always this good', (f) => f.gap >= 5 && f.memory && f.memory.now > f.memory.then * 1.2, (f, w) => ({ h: `${w.s(f.pair.a)} and ${w.s(f.pair.b)} again`, t: `In ${w.month(f.ran.at(-1).week)}, ${f.memory.town} bought ${people(f.memory.then)} tickets to see ${w.n(f.pair.a)} and ${w.n(f.pair.b)}. They had the main event again this week, and it bought ${people(f.memory.now)}. ${w.n(f.pair.a)} and ${w.n(f.pair.b)} say they were always this good.` })],
    ['complaining', (f) => f.gap >= 2 && f.gap <= 8 && f.ran.length >= 3, (f, w) => ({ h: `${w.s(f.pair.a)} and ${w.s(f.pair.b)} are back`, t: `${w.n(f.pair.a)} and ${w.n(f.pair.b)} had the main event for ${num(f.ran.length)} weeks, and then other people had it for ${f.gap === 2 ? 'one' : num(f.gap - 1)}. This week they got it back. I'd started to miss complaining about them.` })],
  ],
  'town fills up at last': [
    ['were there', (f) => f.better, (f, w) => ({ h: `${f.house.town} sells out`, t: `Every seat in ${f.house.town} was sold on ${f.house.day}, all ${people(f.house.cap)}. The best match I've seen there was in ${w.month(f.better.week)}. There were ${people(f.better.att)} of us.` })],
    ['two seats', (f) => f.low.att < 0.5 * f.low.cap, (f, w) => ({ h: `${f.house.town} sells out`, t: `${w.weeks(w.week - f.low.week)} ago there were ${people(f.low.att)} people in ${f.house.town}, and everybody had a seat for his hat. On ${f.house.day} there were ${people(f.house.cap)}. They held their hats.` })],
  ],
  'a new main event': [
    ['poster', (f) => f.pqNow?.full && f.pqThen?.full, (f, w) => ({ h: 'New names on the poster', t: `Last week the main event in Port Quinlan was ${w.n(f.prevTop.a)} and ${w.n(f.prevTop.b)}, and every seat was sold. This week it was ${w.n(f.pair.a)} and ${w.n(f.pair.b)}, and every seat was sold. I'm not sure anybody reads the poster.` })],
    ['up', (f) => f.road && f.road.now > f.road.then * 1.12, (f, w) => ({ h: `${f.road.town} likes the change`, t: `${w.n(f.prevTop.a)} and ${w.n(f.prevTop.b)} sold ${people(f.road.then)} tickets in ${f.road.town} last week. ${w.n(f.pair.a)} and ${w.n(f.pair.b)} sold ${people(f.road.now)}. I haven't told ${w.n(f.prevTop.a)} and ${w.n(f.prevTop.b)}.` })],
    ['available', (f) => f.worst && f.worst.now < f.worst.then * 0.85, (f, w) => ({ h: `${f.worst.town} gets its change`, t: `${f.worst.town} wanted a change. Last week it had ${w.n(f.prevTop.a)} and ${w.n(f.prevTop.b)}, and bought ${people(f.worst.then)} tickets. This week it got ${w.n(f.pair.a)} and ${w.n(f.pair.b)}, and bought ${people(f.worst.now)}. ${w.n(f.prevTop.a)} and ${w.n(f.prevTop.b)} are available.` })],
    ['likes wednesdays', (f) => f.level, (f, w) => ({ h: `${f.level.town}, as usual`, t: `${w.n(f.prevTop.a)} and ${w.n(f.prevTop.b)} sold ${people(f.level.then)} tickets in ${f.level.town} last week. This week it was ${w.n(f.pair.a)} and ${w.n(f.pair.b)}, and they sold ${people(f.level.now)}. I think ${f.level.town} just likes ${f.level.day}s.` })],
  ],
  'the favorite cheats': [
    ['a rule', (f) => f.lastStolen >= 3 && f.nights.length >= 3, (f, w) => ({ h: `${w.s(f.who)} takes them back`, t: `Last week ${w.n(f.opp)} stole ${num(f.lastStolen)} matches from ${w.n(f.who)}, and everybody told me there ought to be a rule. This week ${w.n(f.who)} stole ${num(f.nights.length)} from ${w.n(f.opp)}. There is a rule. Nobody brought it up.` })],
    ['saw it', (f) => f.nights.length >= 3 && f.oppSide === 'heel', (f, w) => ({ h: `${w.s(f.who)} has friends`, t: `${w.n(f.who)} cheated ${w.n(f.opp)} in ${num(f.nights.length)} towns this week. There were ${people(f.nights.reduce((s, n) => s + n.att, 0))} people there, and I'm still looking for a witness.` })],
  ],
  'two rivals dead level': [
    ['the honest one', (f) => f.crook && f.pair.rec.a >= 3, (f, w) => ({ h: `${Num(f.pair.rec.a)} apiece`, t: `${w.n(f.pair.a)} and ${w.n(f.pair.b)} have won ${num(f.pair.rec.a)} apiece. ${w.n(f.crook.villain)} won his fair. ${w.n(f.crook.hero)} stole his. The one they boo is ${w.n(f.crook.villain)}.` })],
    ['both', (f) => f.pair.rec.a >= 3, (f, w) => ({ h: `${Num(f.pair.rec.a)} apiece`, t: `${w.n(f.pair.a)} and ${w.n(f.pair.b)} have met ${times(f.pair.rec.total)} and won ${num(f.pair.rec.a)} each. I asked around ${f.pair.nights.at(-1).town} which one's better. They both are. People were very sure about it.` })],
  ],
  'a new signing': [
    ['lost them all', (f) => f.fresh && f.p.losses >= 4 && f.p.losses === f.p.matches, (f, w) => ({ h: `Meet ${w.s(f.who)}`, t: `${w.n(f.who)} is new here. He wrestled ${num(f.p.matches)} times this week and lost ${num(f.p.losses)}. He says everybody's been very welcoming.` })],
    ['won them all', (f) => f.fresh && f.p.wins >= 4 && f.p.wins === f.p.matches, (f, w) => ({ h: `Meet ${w.s(f.who)}`, t: `${w.n(f.who)} came to work here on ${f.firstDay} and hasn't lost yet. He asked me if it's always like this. I said yes.` })],
  ],
  'the villain wins fair': [
    ['just to see', (f) => f.pair.of(f.who).clean === 1 && f.pair.of(f.who).wins >= 4, (f, w) => ({ h: `${w.s(f.who)} tries it the other way`, t: `${w.n(f.who)} has beaten ${w.n(f.opp)} ${times(f.pair.of(f.who).wins)}. On ${f.nights[0].day} he did it without cheating, just to see.` })],
    ['reputation', (f) => f.pair.of(f.who).clean >= 5, (f, w) => ({ h: `${w.s(f.who)}, fair again`, t: `${w.n(f.who)} beat ${w.n(f.opp)} on ${f.nights.at(-1).day} and didn't break a rule. That's ${num(f.pair.of(f.who).clean)} honest wins over the same man. They still boo him, but you can hear them thinking about it.` })],
  ],
  'fine match, empty hall': [
    ['four thousand', (f) => f.pq && f.pq.critic < f.night.critic && f.pq.att >= 3000, (f, w) => ({ h: `You should have gone to ${f.night.town}`, t: `${w.n(f.pair.a)} and ${w.n(f.pair.b)} had the best match of the week in ${f.night.town} on ${f.night.day}. ${people(f.night.att)} people saw it. On ${f.pq.day} in Port Quinlan they had a worse one for ${people(f.pq.att)}.` }), (f) => f.isBest],
  ],
  'a very short main event': [
    ['same ticket', (f) => f.long, (f, w) => ({ h: `${Num(f.nights[0].min)} minutes`, t: `${f.nights[0].town} got ${num(f.nights[0].min)} minutes of ${w.n(f.pair.a)} and ${w.n(f.pair.b)} on ${f.nights[0].day}. ${f.long.town} got ${num(f.long.min)} on ${f.long.day}, for the same ticket. If I lived in ${f.nights[0].town} I'd write to somebody.` })],
  ],
  'same main event, same town, again': [
    ['in line', (f) => f.night.full && f.past.every((p) => p.att >= p.cap), (f, w) => ({ h: `${f.night.town} has had enough`, t: `${f.night.town} has seen ${w.n(f.pair.a)} and ${w.n(f.pair.b)} in the main event ${times(f.here)}, and it's sold out every time. Everybody I asked on ${f.night.day} was tired of it. I asked them in the ticket line.` })],
    ['how it goes', (f) => f.night.att < f.past[0].att * 0.85, (f, w) => ({ h: `${Num(f.here)} times in ${f.night.town}`, t: `${f.night.town} has seen ${w.n(f.pair.a)} and ${w.n(f.pair.b)} in the main event ${times(f.here)}. The first time, ${people(f.past[0].att)} people came. On ${f.night.day} it was ${people(f.night.att)}, and a few of them started counting before the referee did.` })],
    ['other way', (f) => f.night.att > f.past[0].att * 1.15, (f, w) => ({ h: `${Num(f.here)} times in ${f.night.town}`, t: `${f.night.town} has seen ${w.n(f.pair.a)} and ${w.n(f.pair.b)} in the main event ${times(f.here)}. The first time, ${people(f.past[0].att)} people came. On ${f.night.day} it was ${people(f.night.att)}. I'd have bet on it going the other way, and I did.` })],
  ],
  'full house, night after night': [
    ['count the seats', (f) => f.straight >= 10, (f, w) => ({ h: `${Num(f.straight)} in a row`, t: `${HALL[f.house.town].replace(/^the /, 'The ')} sold every seat on ${f.house.day}, for the ${ord(f.straight)} time running. I've quit counting the people. This week I counted the seats.` })],
    ['a tie', (f) => f.straight === 5, (f, w) => ({ h: `Five in a row in ${f.house.town}`, t: `${f.house.town} has sold out five times running. The man at the ticket window has started wearing a tie.` })],
  ],
  'free agents scarce or plentiful': [
    ['weather', (f) => f.kind === 'rich', (f, w) => ({ h: 'The telephone rings', t: `${f.office.replace(/^the/, 'The')} ${{ television_lost: 'lost its television program', hall: 'lost its hall', cuts: 'cut its roster' }[f.cause]} this week. I haven't been told how many wrestlers are looking for work, but a few of them have called to ask me how the weather is here.` })],
    ['already', (f) => f.kind === 'thin', (f, w) => ({ h: 'Help wanted', t: `${f.office.replace(/^the/, 'The')} ${{ television: 'got itself a television program', town: 'opened a new town', hot: 'has had a big year' }[f.cause]} and is hiring. If there's a wrestler you've been meaning to call, he isn't home.` })],
  ],
  'biggest house yet, not full': [
    ['two records', (f) => true, (f, w) => ({ h: `Two records in ${f.house.town}`, t: `${f.house.town} set two records on ${f.house.day}. ${people(f.house.att)} people came, which is the most yet, and ${people(f.house.cap - f.house.att)} seats were empty, which is the fewest.` })],
  ],
  'house falls away': [
    ['came up', (f) => f.changed, (f, w) => ({ h: `Where was ${f.house.town}?`, t: `${f.prevHouse.week === w.week - 1 && !f.prevHouse.big ? 'Last ' + f.house.day : 'The last time'}, ${people(f.prevHouse.att)} people in ${f.house.town} came to see ${w.n(f.prevHouse.a)} and ${w.n(f.prevHouse.b)}. This ${f.house.day} it was ${w.n(f.pair.a)} and ${w.n(f.pair.b)}, and ${people(f.house.att)} came. I've talked to some of the others. Something came up.` })],
    ['same two', (f) => !f.changed, (f, w) => ({ h: `Where was ${f.house.town}?`, t: `${w.n(f.pair.a)} and ${w.n(f.pair.b)} drew ${people(f.prevHouse.att)} in ${f.house.town} the last time and ${people(f.house.att)} on ${f.house.day}. I asked the ones who stayed home. They'd seen it.` })],
  ],
  'somebody comes back': [
    ['nobody said', (f) => f.gone, (f, w) => ({ h: `${w.s(f.who)} is back`, t: `In ${w.month(f.gone.week)}, ${w.n(f.who)} lost a match to ${w.n(f.gone.by)}, and the loser had to leave town. He left. It turns out nobody wrote down for how long.` })],
  ],
  'still on top, week after week': [
    ['jobs', (f) => true, (f, w) => ({ h: `${Num(f.run)} weeks on top`, t: `${w.n(f.pair.a)} and ${w.n(f.pair.b)} have had the main event for ${num(f.run)} weeks. That's ${num(f.nightsRun)} matches. I've had jobs that didn't last that long.` })],
  ],
  'a wrestler is let go': [
    ['a winning streak', (f) => f.p.wins >= 3 && f.p.streak === f.p.wins && f.p.losses >= 8 && !f.p.draws, (f, w) => ({ h: `${w.s(f.who)} let go`, t: `${w.n(f.who)} lost his first ${num(f.p.losses)} matches here. Then he won ${num(f.p.wins)} in a row, and they let him go.` })],
    ['found the five', (f) => f.p.wins >= 10 && f.p.wins >= 2 * f.p.losses && f.p.losses >= 1, (f, w) => ({ h: `${w.s(f.who)} let go`, t: `${w.n(f.who)} won ${num(f.p.wins)} of his ${num(f.p.matches)} matches here, and this week they let him go. I went looking for the reason. I found ${f.p.losses === 1 ? 'the one he lost' : `the ${num(f.p.losses)} he lost`}.` })],
    ['came with', (f) => f.p.wins >= 5 && f.p.wins === f.p.losses, (f, w) => ({ h: `${w.s(f.who)} let go`, t: `${w.n(f.who)} won ${num(f.p.wins)} matches here and lost ${num(f.p.losses)}. They let him go this week. He's leaving with what he came with.` })],
    ['somebody has to', (f) => f.p.losses >= 2 * f.p.wins && f.p.losses >= 10 && f.beat >= 2, (f, w) => ({ h: `${w.s(f.who)} let go`, t: `${w.n(f.who)} was let go this week. He lost ${num(f.p.losses)} matches here. The ${num(f.beat)} people he lost to all said he was very good.` })],
    ['meant to', (f) => f.p.matches >= 10, (f, w) => ({ h: `${w.s(f.who)} let go`, t: `${w.n(f.who)} was let go this week, after ${num(f.p.matches)} matches here. I'd been meaning to write something about him.` })],
  ],
  'the same winner two weeks running': [
    ['closer', (f) => f.sameOpp && f.pair.nights.every((n) => n.f !== 'dq'), (f, w) => ({ h: `${w.s(f.who)} again`, t: `${w.n(f.who)} beat ${w.n(f.opp)} everywhere they went last week. This week he beat him everywhere again. ${w.n(f.opp)} says he's getting closer.` })],
    ['thrown out', (f) => f.sameOpp && f.pair.nights.every((n) => n.f === 'dq'), (f, w) => ({ h: `${w.s(f.who)} again`, t: `${w.n(f.who)} has beaten ${w.n(f.opp)} two weeks running, and this week he didn't have to do anything. ${w.n(f.opp)} got himself thrown out in ${num(f.pair.nights.length)} towns.` })],
    ['same road', (f) => !f.sameOpp, (f, w) => ({ h: `${w.s(f.who)} makes the rounds`, t: `Last week ${w.n(f.who)} beat ${w.n(f.prevOpp)} in every town on the road. This week he beat ${w.n(f.opp)} in every town on the road. He stopped at the same diners.` })],
  ],
  'a draw in the main event': [
    ['grateful', (f) => f.lastDraw && f.lastDraw > f.nights[0].min, (f, w) => ({ h: 'Still a draw', t: `Last week ${w.n(f.pair.a)} and ${w.n(f.pair.b)} wrestled ${num(f.lastDraw)} minutes a night and nobody won. This week it was ${num(f.nights[0].min)} minutes a night, and nobody won. I call that an improvement.` })],
    ['suspect', (f) => f.nights.length === 5, (f, w) => ({ h: 'Five draws', t: `${w.n(f.pair.a)} and ${w.n(f.pair.b)} wrestled to a draw on Monday. They did it again on Tuesday, Wednesday and Thursday. By Friday I'd begun to suspect they were about the same.` })],
  ],
  'a feud fizzles': [
    ['calling it a win', (f) => f.gone && f.ahead === f.stayed && f.lead > 0, (f, w) => ({ h: `${w.s(f.stayed)} runs out of opponent`, t: `${w.n(f.stayed)} and ${w.n(f.gone)} had met ${times(f.rec.total)}, and ${w.n(f.stayed)} was ahead ${score(f.winsStayed, f.winsGone)}. Now ${w.n(f.gone)} has left the territory. ${w.n(f.stayed)} is counting that one too.` })],
    ['left ahead', (f) => f.gone && f.ahead === f.gone, (f, w) => ({ h: `${w.s(f.gone)} leaves ahead`, t: `${w.n(f.gone)} beat ${w.n(f.stayed)} ${times(f.winsGone)} here and ${f.winsStayed ? 'lost ' + num(f.winsStayed) : 'never lost to him'}. Now he's left the territory. ${w.n(f.stayed)} says he was just about to do something.` })],
  ],
};

// The extra facts a variant asks about, worked out once per beat.
function enrich(kind, f, w, state) {
  const g = { ...f };
  const loop = (x) => x.nights.filter((n) => !n.big);
  if (kind === 'a first main event') {
    const wk = w.mainsOf(f.who); g.n = wk.length; g.won = wk.filter((n) => n.w === f.who).length; g.lost = wk.filter((n) => n.w && n.w !== f.who).length;
  }
  if (kind === 'a feud is settled') {
    const { a, b, rec, last } = f, win = last?.w, lose = win === a ? b : a;
    g.winner = { id: win, wins: win === a ? rec.a : rec.b }; g.loser = { id: lose, wins: win === a ? rec.b : rec.a };
    if (!last?.big || last.week !== w.week || last.f !== 'clean') g.last = null;
  }
  if (kind === 'an old main event comes back') {
    const then = f.ran.at(-1), best = loop(f.pair).map((n) => { const t = then.nights.find((x) => x.town === n.town && !x.big); return t && { town: n.town, day: n.day, now: n.att, then: t.att, r: n.att / t.att }; }).filter(Boolean);
    best.sort((a, b) => Math.abs(1 - b.r) - Math.abs(1 - a.r)); g.memory = best[0] ?? null;
    if (Math.max(...f.ran.map((r) => r.week)) !== then.week) g.memory = null;
  }
  if (kind === 'town fills up at last') g.better = f.house.log.filter((x) => x.critic > w.towns.get(f.house.id).at(-1).critic && x.att < 0.5 * x.cap && x.week <= w.week - 4 && f.house.log.every((y) => y === x || y.critic < x.critic))[0] ?? null;
  if (kind === 'a new main event') {
    g.pqNow = f.pair.nights.find((n) => n.town === 'Port Quinlan' && !n.big); g.pqThen = f.prevTop.week === w.week - 1 ? f.prevTop.nights.find((n) => n.town === 'Port Quinlan' && !n.big) : null;
    const r = loop(f.pair).map((n) => { const t = f.prevTop.week === w.week - 1 && f.prevTop.nights.find((x) => x.town === n.town && !x.big); return t && { town: n.town, day: n.day, now: n.att, then: t.att, full: n.full && t.full }; }).filter(Boolean);
    r.sort((a, b) => b.now / b.then - a.now / a.then); g.road = r[0] ?? null; g.worst = r.at(-1) ?? null;
    g.level = r.filter((x) => !x.full && Math.abs(x.now - x.then) <= 0.03 * x.then && x.now !== x.then)[0] ?? null;
  }
  if (kind === 'the favorite cheats') g.lastStolen = f.pair.lastWk.filter((p) => p.main && p.w === f.opp && p.f === 'dirty').length;
  if (kind === 'two rivals dead level') {
    const { a, b, rec } = f.pair, one = (hero, vill, st, cl) => w.side(hero) === 'face' && w.side(vill) === 'heel' && st === rec.a && cl === rec.a ? { hero, villain: vill } : null;
    g.crook = one(a, b, rec.stoleA, rec.cleanB) ?? one(b, a, rec.stoleB, rec.cleanA);
  }
  if (kind === 'a new signing') { const d = w.firstDay(f.who); g.firstDay = d; g.p = w.weekOf(f.who); g.fresh = f.p.matches === g.p.matches; }
  if (kind === 'fine match, empty hall') {
    g.pq = f.pair.nights.find((n) => n.town === 'Port Quinlan' && !n.big) ?? null;
    g.isBest = f.night.critic >= w.bestCritic && w.bestCount === 1;
  }
  if (kind === 'a very short main event') { const s = f.nights.find((n) => !n.big); g.nights = s ? [s] : []; g.long = s ? loop(f.pair).filter((n) => n.min >= 2 * s.min && n.town !== s.town).sort((a, b) => b.min - a.min)[0] : null; }
  if (kind === 'house falls away') g.changed = [f.prevHouse.a, f.prevHouse.b].sort().join() !== [f.pair.a, f.pair.b].sort().join();
  if (kind === 'somebody comes back') g.gone = state.left.get(f.who) ?? null;
  if (kind === 'still on top, week after week') g.nightsRun = w.top.slice(-f.run).reduce((s, t) => s + t.nights.length, 0);
  if (kind === 'a wrestler is let go') g.beat = new Set([...w.met.values()].flat().length ? [...w.met].filter(([k, v]) => k.split('+').includes(f.who) && v.some((p) => p.w && p.w !== f.who)).map(([k]) => k) : []).size;
  if (kind === 'the same winner two weeks running') g.prevOpp = f.prevTop.a === f.who ? f.prevTop.b : f.prevTop.a;
  if (kind === 'a draw in the main event') { const d = f.pair.lastWk.filter((p) => !p.w); g.lastDraw = d.length >= 3 && d.every((p) => p.min === d[0].min) && f.nights.length >= 3 ? d[0].min : null; if (g.nights.some((n) => n.big)) g.nights = g.nights.filter((n) => !n.big); if (!g.nights.length) g.nights = f.nights; }
  if (kind === 'a feud fizzles') {
    const gone = [f.a, f.b].find((id) => w.goneNow(id)); g.gone = f.how === 'left' ? gone : null; g.stayed = gone === f.a ? f.b : f.a;
    const W = (id) => id === f.a ? f.rec.a : f.rec.b; if (gone) { g.winsGone = W(gone); g.winsStayed = W(g.stayed); g.ahead = g.winsGone > g.winsStayed ? gone : g.stayed; g.lead = Math.abs(g.winsGone - g.winsStayed); }
  }
  return g;
}

export function* told(career) {
  const state = { left: new Map() };
  for (const w of walk(career)) {
    const label = (week) => { const l = career.weeks.find((x) => x.week === week)?.label ?? ''; const m = l.split('· ')[1]?.split(' ')[0]; return MONTH[m] ?? m; };
    const nights = w.wk.nights.filter((n) => n.matches.length);
    Object.assign(w, {
      n: (id) => w.name(id), s: (id) => { const n = w.name(id); return /^Professor /.test(n) ? 'The Professor' : /^The .+ /.test(n) ? 'The ' + surname(n) : short(n); }, month: label,
      weeks: (n) => `${Num(n)} week${n === 1 ? '' : 's'}`,
      mainsOf: (id) => nights.map((n) => n.matches.at(-1)).filter((m) => m.ids?.includes(id)),
      firstDay: (id) => { const n = nights.find((x) => x.matches.some((m) => m.ids?.includes(id))); return n && { Mon: 'Monday', Tue: 'Tuesday', Wed: 'Wednesday', Thu: 'Thursday', Fri: 'Friday', Sat: 'Saturday' }[n.day]; },
      weekOf: (id) => { const ms = nights.flatMap((n) => n.matches).filter((m) => m.ids?.includes(id)); return { matches: ms.length, wins: ms.filter((m) => m.w === id).length, losses: ms.filter((m) => m.w && m.w !== id).length }; },
      goneNow: (id) => w.wk.events.some((e) => ['release', 'departure', 'retirement', 'left_town'].includes(e.type) && (e.payload.wrestlerId ?? e.who[0]) === id),
      bestCritic: Math.max(...nights.flatMap((n) => n.matches.map((m) => m.critic))),
    });
    w.bestCount = nights.flatMap((n) => n.matches).filter((m) => m.critic === w.bestCritic).length;
    const out = [];
    for (const b of w.beats) {
      if (!V[b.kind]) continue;
      const f = enrich(b.kind, b.f, w, state);
      const v = V[b.kind].find(([, ok, , also]) => { try { return ok(f, w) && (!also || also(f, w)); } catch { return false; } });
      if (!v) { out.push({ kind: b.kind, key: b.key, none: true }); continue; }
      const { h, t } = v[2](f, w), ids = [...new Set(Object.values(f).flatMap((x) => typeof x === 'string' && career.people[x] ? [x] : x && typeof x === 'object' && x.a && x.b ? [x.a, x.b] : []))];
      const names = [...new Set(Object.keys(career.people).map((id) => w.name(id)).filter((n) => t.includes(n)))];
      out.push({ kind: b.kind, key: b.key, id: v[0], h: h.replace(/(\S )The (?=[A-Z])/g, '$1the '), t: names.length ? mentions(names)(t) : t, ids, town: f.house?.town ?? f.night?.town ?? null });
    }
    for (const e of w.wk.events) if (e.type === 'left_town') state.left.set(e.payload.wrestlerId, { week: w.week, by: e.payload.winnerId });
    yield { ...w, stories: out };
  }
}

const fs = await import('node:fs');
const rare = () => JSON.parse(fs.readFileSync(new URL('./rare.json', import.meta.url), 'utf8'));
/** One story a week: the rarest that fits, its kind rested six weeks, its people and town three, and a wording never twice in a year while another is left. */
export function* paper(career, R) {
  const kinds = new Map(), subj = new Map(), used = new Map();
  for (const w of told(career)) {
    const free = w.stories.filter((s) => !s.none && w.week - (kinds.get(s.kind) ?? -99) >= 6), fresh = free.filter((s) => ![...s.ids, s.town].some((x) => x && w.week - (subj.get(x) ?? -99) < 3));
    const ok = (fresh.length ? fresh : free).sort((a, b) => (used.get(a.kind + a.id) ?? 0) - (used.get(b.kind + b.id) ?? 0) || R[a.kind] - R[b.kind]);
    const s = ok[0];
    if (s) { kinds.set(s.kind, w.week); used.set(s.kind + s.id, (used.get(s.kind + s.id) ?? 0) + 1); for (const x of [...s.ids, s.town]) if (x) subj.set(x, w.week); }
    yield { w, s: s ?? null };
  }
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (process.argv[2] === 'run') {
    const [seed, from, to] = process.argv.slice(3).map(Number);
    for (const { w, s } of paper(careers.find((c) => c.seed === seed), rare())) if (w.week >= from && w.week <= to)
      console.log(`${w.label}\n  ${s ? `[${s.kind} / ${s.id}] ${s.h}${/[?.]$/.test(s.h) ? '' : '.'} ${s.t}` : `(nothing) ${[...new Set(w.stories.map((x) => x.kind + (x.none ? '-' : '')))].join('; ')}`}`);
  } else if (process.argv[2] === 'count') {
    const R = rare(), wk = Array(53).fill(0), used = new Map(), most = new Map(); let n = 0, months = 0;
    for (const c of careers) { const mine = new Map(); for (const { w, s } of paper(c, R)) if (s) { n++; wk[w.week]++; const k = `${s.kind} / ${s.id}`; mine.set(k, (mine.get(k) ?? 0) + 1); used.set(k, (used.get(k) ?? 0) + 1); } for (const [k, v] of mine) most.set(k, Math.max(most.get(k) ?? 0, v)); }
    console.log('weeks with a story', n, 'of', careers.length * 52, (100 * n / careers.length / 52).toFixed(1) + '%'); console.log('by week', wk.slice(1).map((x) => Math.round(x / careers.length * 100)).join(' '));
    console.log([...used].sort((a, b) => b[1] - a[1]).map(([k, v]) => `${(v / careers.length).toFixed(1)} a year, most ${most.get(k)}: ${k}`).join('\n'));
  } else {
    const many = Number(process.argv[2] ?? 3), only = process.argv[3], by = new Map(), cover = new Map(), first = new Map();
    for (const c of careers) for (const w of told(c)) for (const s of w.stories) {
      const c0 = cover.get(s.kind) ?? { has: 0, none: 0 }; s.none ? c0.none++ : c0.has++; cover.set(s.kind, c0);
      if (!s.none) { const k = `${s.kind} / ${s.id}`; (by.get(k) ?? by.set(k, []).get(k)).push(`   ${s.h}${/[?.]$/.test(s.h) ? '' : '.'} ${s.t}  (${w.seed}, wk ${w.week})`); }
    }
    for (const kind of Object.keys(V)) {
      if (only && !kind.includes(only)) continue;
      const c0 = cover.get(kind) ?? { has: 0, none: 0 }; console.log(`\n## ${kind}: ${c0.has} told, ${c0.none} not`);
      for (const [id] of V[kind]) { const g = by.get(`${kind} / ${id}`) ?? []; console.log(` ${id} (${g.length})`); for (let i = 0; i < Math.min(many, g.length); i++) console.log(g[Math.floor((i + 0.5) * g.length / Math.min(many, g.length))]); }
    }
    fs.writeFileSync(new URL('./told.json', import.meta.url), JSON.stringify(careers.flatMap((c) => [...told(c)].flatMap((w) => w.stories.filter((x) => !x.none).map((x) => ({ seed: w.seed, week: w.week, ...x }))))));
    (await import('node:fs')).writeFileSync(new URL('./rare.json', import.meta.url), JSON.stringify(Object.fromEntries([...cover].map(([k, v]) => [k, v.has + v.none]))));
  }
}

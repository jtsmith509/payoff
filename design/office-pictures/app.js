'use strict';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const n = (x) => Math.round(x).toLocaleString('en-US'), usd = (x) => (x < 0 ? '−$' : '$') + n(Math.abs(x)), pr = (c) => '$' + (c / 100).toFixed(2);
document.documentElement.style.setProperty('--man', `url("data:image/svg+xml,${encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 10 14'><circle cx='5' cy='3.4' r='3.1'/><path d='M0 14V10.6Q0 7.5 3 7.5H7Q10 7.5 10 10.6V14Z'/></svg>")}")`);

const HALLS = [['T-A', 'Port Quinlan', 4000, 'port-quinlan'], ['T-B', 'Millbrook', 2500, 'millbrook'], ['T-C', 'Fairview', 1800, 'fairview'], ['T-D', 'Cedar Falls', 1200, 'cedar-falls'], ['T-E', 'Lone Pine', 600, 'lone-pine']];
/** What each week adds to its figures: the dates, and the men. Every number is from the saved week, or worked out from it by the game's own rule. */
const WEEKS = {
  go: { dates: 'March 24–29, 1952', karl: 100, satKarl: 175, sat: 'Sat. April 26', last: '4,000 of 4,000 at $1.75', nights: 'Monday to Friday', before: '38 cards',
    head: 'One move to suggest', due: 'next week', files: ['bruno', 'maddox'] },
  sign: { dates: 'April 14–19, 1952', karl: 125, satKarl: 175, sat: 'Sat. April 26', last: '4,000 of 4,000 at $1.75', nights: 'Monday to Friday', before: '35 cards',
    head: 'One move to suggest', files: ['decker', 'wilder9'] },
  quiet: { dates: 'April 14–19, 1952', karl: 125, satKarl: 175, sat: 'Sat. April 26', last: '4,000 of 4,000 at $1.75', nights: 'Monday to Friday', before: '35 cards',
    head: 'No move to suggest', files: ['wilder', 'decker2'] },
  letter: { dates: 'March 17–22, 1952', karl: 100, satKarl: 175, sat: 'Sat. March 22', last: '4,000 of 4,000 at $1.50', nights: 'Tuesday to Friday', before: '39 cards',
    head: 'A letter, and one move', due: 'in two weeks', files: [] },
};
const MEN = {
  bruno: { pic: 'bruno', tab: 'KARL WOULD LET HIM GO', name: '“Gentleman” Don Bruno', w: 'Heel brawler · 26 · draws 77, the least you have', out: ['He’s paid', 336], in: ['Brings in', 208],
    why: 'His name brings in <b>62¢ for every dollar</b> he’s paid. Everybody together brings in $1.57.', but: '<b>For keeping him:</b> he’s 26, and he draws a little more than he did in January, 77 against 70.',
    act: 'Let him go', kind: 'out', done: 'Released', pts: -3.03, after: 'That’s $48 a week back, and 3¢ of every gate dollar.', keep: 'Keep him' },
  maddox: { pic: 'maddox', tab: 'BEST OF THE 14 LOOKING FOR WORK', name: 'Lefty Maddox', w: 'Heel technician · 32 · draws 233', out: ['He’d cost', 472], in: ['He’d bring in', 596],
    why: 'He asks <b>$117 a week</b> and 3.7¢ of each gate dollar. He’d bring in about $1.26 for every dollar.', but: 'Karl isn’t asking for anybody this week.',
    act: 'Sign him', kind: 'in', done: 'Signed', pts: 3.74, after: 'He starts this week.' },
  decker: { pic: 'decker', tab: 'KARL WOULD SIGN HIM', name: 'Vic Decker', w: 'Face · a giant · 27 · draws 443, which only two of yours beat', out: ['He’d cost', 594], in: ['He’d bring in', 1356],
    why: '<b>Nine men make four matches. A tenth makes five.</b> He asks $184 a week and 3.9¢ of each gate dollar.', but: '<b>Against:</b> nobody here has seen him work. He’s between territories, and he’s leaving soon.',
    act: 'Sign him', kind: 'in', done: 'Signed', pts: 3.89, after: 'That makes ten.', keep: 'Not this week' },
  wilder9: { pic: 'wilder', tab: 'NEXT TO TALK TERMS', name: 'Professor Wilder', w: 'Heel technician · 32 · draws 575, the most you have', out: ['He’s paid', 788], in: ['Brings in', 1970],
    why: '<b>His deal runs out after week 17.</b> He’s on $330 a week and 4.3¢ of each gate dollar.', but: 'He drew 626 in January. He’ll name a new price then.' },
  wilder: { pic: 'wilder', tab: 'NEXT TO TALK TERMS', name: 'Professor Wilder', w: 'Heel technician · 32 · draws 555, third on your roster', out: ['He’s paid', 827], in: ['Brings in', 1786],
    why: '<b>His deal runs out after week 17.</b> He’s on $330 a week and 4.3¢ of each gate dollar.', but: 'He drew 626 in January. He’ll name a new price then.' },
  decker2: { pic: 'decker', tab: 'BIGGEST NAME LOOKING FOR WORK', name: 'Vic Decker', w: 'Face · a giant · 27 · draws 443', out: ['He’d cost', 640], in: ['He’d bring in', 1290],
    why: 'He asks <b>$194 a week</b> and 3.9¢ of each gate dollar. He’d bring in about $2.02 for every dollar.', but: 'Nobody here has seen him work. You have thirteen men, so Karl isn’t asking.',
    act: 'Sign him', kind: 'in', done: 'Signed', pts: 3.89, after: 'That makes fourteen.' },
};
let week = 'go', S = {};
const start = (w) => { const W = WEEKS[w]; S = { price: W.karl, sat: W.satKarl, by: 'karl', act: {}, tv: null }; };

const man = (cap, sure, may) => { const all = Math.round(cap / 50), a = Math.min(all, Math.round(sure / 50)), b = Math.min(all, Math.max(a, Math.round(may / 50))); return `<div class="p" aria-hidden="true">${Array.from({ length: all }, (_, i) => `<i class="${i < a ? 'sure' : i < b ? 'may' : ''}"></i>`).join('')}</div>`; };
const at = (R, p) => R.road.find((r) => r.p === p);
const heads = (r) => Object.values(r.mid).reduce((a, b) => a + b, 0);
/** What the road leaves after the wrestlers' share of the gate, with 25¢ a head at the stands. */
const left = (R, r) => heads(r) * (r.p / 100 * (1 - R.share) + 0.25);

function money(R) {
  const m = R.money, come = m.gate + m.conc, c = (x) => Math.round(100 * x / come), wr = c(m.pay), ha = c(m.rent), lost = m.net < 0, gone = c(m.outflow), rest = gone - wr - ha, over = gone - 100;
  const px = (v) => `width:${(v / Math.max(100, gone) * 100).toFixed(2)}%`;
  const over$ = lost ? `<i class="over" style="width:${(over / rest * 100).toFixed(1)}%"></i>` : '';
  return `<header class="money"><div><h1>The last four weeks, on average</h1><p class="kept ${lost ? 'lost' : 'won'}">${lost ? 'Lost' : 'Kept'} ${usd(Math.abs(m.net))} a week</p></div>
   <div class="cut" role="img" aria-label="Of every dollar that came in, ${wr} cents went to the wrestlers, ${ha} to the halls and ${rest} to trucks, staff and the office${lost ? `: ${over} more than came in` : `, and you kept ${100 - gone}`}.">
    <div class="brace" style="${px(100)}"><span>Every dollar that came in</span></div>${lost ? `<div class="brace bank" style="${px(over)};left:auto;right:0"><span>${over}¢ from the bank</span></div>` : ''}
    <div class="pc first" style="${px(wr)}"><b>${wr}¢</b><span>to the wrestlers</span></div><div class="pc" style="${px(ha)}"><b>${ha}¢</b><span>to the halls</span></div><div class="pc ${lost ? 'last' : ''}" style="${px(rest)}">${over$}<b>${rest}¢</b><span>trucks, staff and the office</span></div>
    ${lost ? '' : `<div class="pc keep last" style="${px(100 - gone)};min-width:84px;flex:none"><b>${100 - gone}¢</b><span>kept</span></div>`}</div></header>`;
}
const ticket = (id, p, red, words) => `<div class="tick ${red ? 'red' : ''}"><button data-${id}="-25" aria-label="Lower the ${words} price">−</button><div>Any seat<b aria-live="polite">${pr(p)}</b></div><button data-${id}="25" aria-label="Raise the ${words} price">+</button></div>`;
function road(R, W) {
  const r = at(R, S.price), best = Math.max(...R.road.map((x) => left(R, x))), flat = R.road.filter((x) => left(R, x) >= 0.96 * best), lo = flat[0], hi = flat[flat.length - 1];
  const f = flat.map((x) => left(R, x));
  return `<section class="sec"><h2>The road <small>${W.nights} · each figure is 50 people</small><span class="key"><span><span class="p"><i class="sure"></i></span>count on them</span><span><span class="p"><i class="may"></i></span>may come</span><span><span class="p"><i></i></span>empty</span></span></h2>
   <div>${ticket('road', S.price, false, 'road')}<div class="idea"><img src="img/karl.webp" alt=""><p>${S.price === W.karl ? `Karl’s price, and last week’s.` : `Karl would ask ${pr(W.karl)}, last week’s price. <button class="link" data-use>Use it</button>`}</p></div></div>
   <div class="halls">${HALLS.filter((h) => r.mid[h[0]] !== undefined).map(([id, name, cap, img]) => { const q = r.range[id]; const full = q[0] >= cap; return `<div class="hall"><img src="img/m-${img}.webp" alt="">${man(cap, q[0], q[1])}<b>${name}</b><span>${full ? `${n(cap)}  <br>a full house` : q[1] >= cap ? `${n(q[0])} up to <br>a full ${n(cap)}` : `${n(q[0])}–${n(q[1])} <br>of ${n(cap)}`}</span></div>`; }).join('')}</div>
   <div class="each"><p>${flat.length > 1 ? `<b>From ${pr(lo.p)} to ${pr(hi.p)} the road leaves you about the same.</b> What you’re choosing is how many people see the show.` : ''}</p><p class="phone">At ${pr(S.price)} it leaves you <b>${usd(left(R, r))}</b>.</p>
    <div class="cols">${R.road.map((x) => `<button data-set="${x.p}" aria-pressed="${x.p === S.price}" aria-label="${pr(x.p)} leaves about ${usd(left(R, x))}"><span>${usd(left(R, x))}</span><span class="c"><i style="height:${left(R, x) / best * 100}%"></i>${x.p === W.karl ? '<img class="k" src="img/karl.webp" alt="Karl’s price">' : ''}</span><s>${pr(x.p)}</s></button>`).join('')}</div></div></section>`;
}
function saturday(R, W) {
  const p = S.by === 'road' ? S.price : S.sat, q = R.sat.find((x) => x.p === p) ?? R.sat[0], low = Math.min(4000, q.low);
  return `<section class="sec sat"><h2>Saturday <small>${W.sat} · Port Quinlan · last time ${W.last}</small></h2>
   ${ticket('sat', p, true, 'Saturday')}
   <div><div class="big"><img src="img/m-port-quinlan.webp" alt="">${man(4000, low, 4000)}</div>
    <p class="line">${low >= 4000 ? '<b>A full house: 4,000.</b>' : `<b>Count on ${n(low)}.</b> Every Saturday there has sold out, so the rest may well come.`}</p></div>
   <div class="who" style="grid-column:1/-1;margin-top:0" role="group" aria-label="Who sets Saturday’s price"><button data-by="karl" aria-pressed="${S.by === 'karl'}">Karl sets it: ${pr(W.satKarl)}</button><button data-by="road" aria-pressed="${S.by === 'road'}">Same as the road</button><button data-by="me" aria-pressed="${S.by === 'me'}">I set it</button></div></section>`;
}
function file(k, i) {
  const m = MEN[k], a = S.act[k], big = 300, scale = Math.max(m.out[1], m.in[1]);
  if (a === 'kept') return `<div class="one"><img src="img/${m.pic}.webp" alt=""><p><b>${m.kind === 'out' ? 'You kept him.' : 'You passed.'}</b> Karl won’t bring up ${m.name} again for a month, unless something changes.</p><button class="link" data-undo="${k}">Undo</button></div>`;
  const bar = ([l, v], cls) => `<div><span>${l}</span><em><i class="${cls}" style="width:${(v / scale * 100).toFixed(1)}%"><u>$${n(v)}<small> a week</small></u></i></em></div>`;
  return `<article class="file ${i ? 'small' : ''}" data-tab="${m.tab}"><span class="clip"></span><img class="pic" src="img/${m.pic}.webp" alt="">
   ${a === 'done' ? `<div class="stamp ${m.kind === 'in' ? 'in' : ''}">${m.done}</div>` : ''}
   <h3>${m.name}</h3><p class="w">${m.w}</p><div class="two">${bar(m.out, '')}${bar(m.in, 'in')}</div>
   <p class="why">${m.why}</p><p class="but">${a === 'done' ? `<b>${m.after}</b>` : m.but}</p>
   <div class="acts">${a === 'done' ? `<button data-undo="${k}">Undo</button>` : `${m.act ? `<button class="do ${m.kind === 'in' ? 'in' : ''}" data-do="${k}">${m.act}</button>` : ''}${m.keep ? `<button data-keep="${k}">${m.keep}</button>` : ''}`}<button class="plain" data-say="In the game this opens his file.">His file</button></div></article>`;
}
function letter() {
  const ans = S.tv;
  return `<article class="letter"><div class="lh"><i>6</i>Channel 6<small>WHCV · Port Quinlan</small></div>
   <p>Half an hour of your wrestling, live from the Monday card, free to anybody with a set in Port Quinlan, Millbrook or Fairview. Thirteen weeks, from March 31. You choose what goes on.</p>
   <div class="deal"><div><b>$400</b>a week, we pay you</div><div><b>$600</b>a week to make it</div><div><b>$2,600</b>the trial costs you</div></div>
   <p>At the end of week 26 we look at your last six broadcasts. If we keep you, it’s $900 a week.</p>
   ${ans ? `<div class="stamp ${ans === 'yes' ? 'in' : ''}">${ans === 'yes' ? 'Accepted' : 'Declined'}</div>` : ''}
   <div class="acts">${ans ? '<button data-tv="">Undo</button>' : '<button class="do in" data-tv="yes">Accept the trial</button><button data-tv="no">Decline: they won’t ask for a year</button>'}</div></article>
  <div class="one"><img src="img/bruno.webp" alt=""><p><b>Karl would let Don Bruno go.</b> 49¢ back for every dollar he’s paid.</p><button class="link" data-say="Opens the file you see in the first week of this sketch.">Look</button></div>
`;
}
const wade = (R, W) => `<div class="one"><img src="img/wade.webp" alt=""><p><b>Sam Wade’s deal ends ${W.due}.</b> He draws ${R.sp[6]}, and he’s on $131 a week and 2.7¢ of each gate dollar.</p><button class="link" data-say="In the game this opens his file.">Look</button></div>`;
function promised(R) {
  const p = R.points + Object.entries(S.act).reduce((a, [k, v]) => a + (v === 'done' ? MEN[k].pts : 0), 0);
  return `<div class="left"><p><b>${Math.round(p)}¢ of each gate dollar is promised to them.</b> You can promise ${Math.floor(75 - p)}¢ more.</p><div class="bar"><i style="width:${p}%"></i><u style="width:${75 - p}%"></u></div><div class="lab"><span>promised</span><span>the most you can promise: 75¢</span></div></div>`;
}
function draw() {
  $$('.steps button').forEach((b) => b.setAttribute('aria-current', String(b.dataset.w === week)));
  if (week === 'today') { $('#game').innerHTML = `<div class="today"><p>The Office as it is, in the first of these weeks. The figures are the same ones.</p><img src="img/today.webp" alt="Today’s Office page: rows of small text, two price fields and a small Talent button."></div>`; return; }
  const R = window.REAL[week], W = WEEKS[week], out = Object.values(S.act).includes('done') || S.price !== W.karl || S.by !== 'karl' || S.tv;
  $('#game').innerHTML = `<div class="mast"><div><div class="crest">PQW</div><div class="t"><b>Port Quinlan Wrestling</b><span>Week <b style="display:inline;font:inherit;font-weight:700">${R.week}</b> · ${W.dates}</span></div><div class="m cash"><small>Cash</small><b>${usd(R.cash)}</b></div><div class="m" style="margin-left:0"><small>Before the Lamplight Classic</small><b>${W.before}</b></div><div class="go">${out ? 'Confirm office changes' : week === 'letter' ? 'Answer Channel 6' : 'Call the main event'}<small>${out ? 'Confirm them to go on' : week === 'letter' ? 'Then on to the cards' : 'Pick the finish, or book every bout'}</small></div></div></div>
  <div class="tabs">${['Home', 'Card', 'Roster', 'Feuds', 'Circuit', 'Books', 'Inbox', 'Office'].map((t) => `<span class="${t === 'Office' ? 'on' : ''}">${t}</span>`).join('')}</div><div class="rule"></div>
  <main class="office">${money(R)}<div class="door">${road(R, W)}${saturday(R, W)}</div>
   <div class="men"><header><h2>The dressing room</h2><span>${W.head}</span><button class="link" data-say="In the game this opens the Roster.">Your ${R.n}</button><button class="link" data-say="In the game this opens everybody looking for work.">${R.poolN} looking for work</button></header>${week === 'letter' ? letter() : W.files.map(file).join('')}${W.due ? wade(R, W) : ''}${promised(R)}</div></main>`;
}
const say = (t) => { $('.toast')?.remove(); const d = document.createElement('div'); d.className = 'toast'; d.setAttribute('role', 'status'); d.textContent = t; document.body.append(d); setTimeout(() => d.remove(), 2400); };
document.addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset, R = window.REAL[week], W = WEEKS[week];
  const key = Object.entries(d)[0]; let redo = true;
  if (d.w) { week = d.w; if (d.w !== 'today') start(week); history.replaceState(null, '', '#' + week); window.scrollTo(0, 0); }
  else if (d.road) { const p = S.price + Number(d.road); if (at(R, p)) S.price = p; else return; }
  else if (d.set) S.price = Number(d.set);
  else if ('use' in d) S.price = W.karl;
  else if (d.sat) { const p = (S.by === 'road' ? S.price : S.sat) + Number(d.sat); if (!R.sat.some((x) => x.p === p)) return; S.sat = p; S.by = p === W.satKarl ? 'karl' : 'me'; }
  else if (d.by) { if (d.by === 'karl') S.sat = W.satKarl; else if (d.by === 'me' && S.by === 'road') S.sat = S.price; S.by = d.by; }
  else if (d.do) S.act[d.do] = 'done'; else if (d.keep) S.act[d.keep] = 'kept'; else if (d.undo) delete S.act[d.undo];
  else if ('tv' in d) S.tv = d.tv || null;
  else if (d.say) { say(d.say); redo = false; } else redo = false;
  if (redo) { draw(); if (key && !d.w) $(`button[data-${key[0]}="${key[1]}"]`)?.focus({ preventScroll: true }); }
});
const from = location.hash.slice(1); if (WEEKS[from] || from === 'today') week = from;
if (week !== 'today') start(week); draw();

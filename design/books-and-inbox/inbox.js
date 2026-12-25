/* The Inbox as the promoter's desk: you see what each thing is before you read it, and you answer on the paper. */
const BOXES = ['Telephoned', 'Please call', 'Called to see you', 'Will call again'];
const PEN = { tick: '<svg class="tick" viewBox="0 0 30 30" aria-hidden="true"><path d="M4 16c3 2 6 6 7 9C14 15 19 7 28 2"/></svg>', cross: '<svg class="tick" viewBox="0 0 30 30" aria-hidden="true"><path d="M5 5c7 6 13 13 20 20M25 4C18 11 11 18 4 26"/></svg>', ring: '<svg class="ring" viewBox="0 0 200 60" preserveAspectRatio="none" aria-hidden="true"><path d="M30 12C80-2 168 2 188 22s-30 34-92 35S4 48 8 28 60 6 120 5"/></svg>' };
const face = (f) => `<img class="fc" src="img/${f}.webp" alt="" width="44" height="44">`;
const MAIL = {
  pay: { desk: 'now', kind: 'hand', date: 'October 27', from: 'The dressing room', re: 'About our pay', due: 'When you’re ready', label: 'Letter, delivered by hand' },
  price: { desk: 'now', kind: 'memo', date: 'October 27', from: 'Stan Colter', re: 'Ticket prices', due: 'When you’re ready', label: 'Memo on a pin' },
  deal: { desk: 'later', kind: 'contract', date: 'November 3', from: 'Stan Colter', re: 'The Weasel’s contract', due: 'This week', label: 'Contract' },
  slip: { desk: 'other', kind: 'slip', date: 'January 21', from: 'Earl Kruger', re: 'Won’t do the job', due: 'This week', label: 'Telephone message' },
  tv: { desk: 'other', kind: 'post', date: 'March 10', from: 'Channel 6', re: 'A weekly wrestling program', due: 'This week', label: 'Letter by post' },
  wire: { desk: 'other', kind: 'wire', date: 'November 3', from: 'Frank Thorne', re: 'A man you let go', due: '', label: 'Telegram' },
  clip: { desk: 'other', kind: 'clip', date: 'March 23', from: 'The Port Quinlan Courier', re: 'Kowalski has the last word', due: '', label: 'Newspaper clipping' },
};
const OLD = [
  { date: 'October 20', from: 'The dressing room', re: 'About our pay', text: 'The Weasel, Lefty Logan and Sid Tully are working below the going rate.', sign: 'The dressing room' },
  { date: 'October 13', from: 'The Weasel', re: 'About my pay', text: 'Boss,<br><br>You know what I draw. I want a raise.', sign: 'The Weasel' },
  { date: 'October 6', from: 'Stan Colter', re: 'The Weasel’s contract', text: 'You’ll have to decide that week, before I book.', sign: 'S.' },
];
const SINCE = [
  { date: 'October 27', from: 'Stan Colter', re: 'Ticket prices', text: 'I’ve put tickets at $2.00; last week was $2.25.', sign: 'S.' },
  { date: 'October 27', from: 'The dressing room', re: 'About our pay', text: 'The Weasel, Lefty Logan, Sid Tully and The Midnight Condor are working below the going rate.', sign: 'The dressing room' },
];
const REPORT = [['The draw', '“Flash” Earl Radford could draw on Saturday. 621 Drawing Power, now the best on the active list.'], ['“Sunny” Sam Hale and “Red” Gil Boyle', 'A rematch could build the gate, but another week of the same finish could wear it out. “Sunny” Sam Hale won with a dirty finish last time. The feud has run 5 weeks. For fifteen minutes on the road I make it 2.25–3★.'], ['The books', '$186,952.35 on hand. Cash rose $8,099.27 since my last report. Recurring expenses have averaged $14,836.59 a week lately. That’s one good month. The hall wants its rent in the bad ones too.'], ['Port Quinlan · Sat. Nov. 22', '“Sunny” Sam Hale and “Red” Gil Boyle went on last in Port Quinlan. We drew 4,000 and the bout got 3.25 stars. That crowd might go for a fresh challenger.']];
const RAISES = [
  { f: 'weasel', n: 'The Weasel', late: 'Sore. Behind for 12 weeks', no: 'Signs again Nov. 3' },
  { f: 'lefty-logan', n: 'Lefty Logan', late: 'Behind for 2 weeks', lo: 1, hi: 11 },
  { f: 'sid-tully', n: 'Sid Tully', late: 'Behind for 2 weeks', lo: 2, hi: 32 },
  { f: 'midnight-condor', n: 'The Midnight Condor', late: 'Behind for 1 week', lo: 0, hi: 35 },
];
const TELL = [['Pay him $908', 'Usually keeps the booked finish. He can still go off-script. That’s 48% of the $1,896 the card should draw.'], ['Change the finish', 'He won’t take this loss; the result changes.'], ['Lean on him', 'Whether he folds depends on your standing in the dressing room and his pride.'], ['Call his bluff', 'Keep the finish. He may double-cross you in the ring.']];
const DESKS = [['now', 'Your week 44'], ['later', 'A week later'], ['other', 'Other mail']];
const DAY = { now: ['October', '27', 'Monday'], later: ['November', '3', 'Monday'], other: ['1952', '4', 'other kinds'] };

const POSTMARK = '<svg class="mark" viewBox="0 0 170 74" aria-hidden="true"><g fill="none" stroke="#22242c" stroke-width="2"><circle cx="37" cy="37" r="33"/><circle cx="37" cy="37" r="21"/><path d="M74 16q12-7 24 0t24 0 24 0 22 0M74 28q12-7 24 0t24 0 24 0 22 0M74 40q12-7 24 0t24 0 24 0 22 0M74 52q12-7 24 0t24 0 24 0 22 0"/></g><path id="pmk" d="M37 37m-25 0a25 25 0 1 1 50 0" fill="none"/><text font-family="Jost" font-size="9.6" fill="#22242c"><textPath href="#pmk" startOffset="3">PORT QUINLAN</textPath></text><text x="37" y="35" text-anchor="middle" font-family="Jost" font-size="10" fill="#22242c">MAR 10</text><text x="37" y="47" text-anchor="middle" font-family="Jost" font-size="10" fill="#22242c">1952</text></svg>';
const LOOK = {
  hand: () => '<span class="env byhand"><i class="flap"></i><span class="ink big">The Boss</span><small class="ink">by hand</small></span>',
  memo: () => '<span class="note-sheet"><i class="pin"></i><b>Inter-office memorandum</b><em>RE: Ticket prices</em><u></u><u></u><u class="s"></u><span class="ink s-in">S.</span></span>',
  contract: () => '<span class="deal-back"><i class="clipm"></i><span class="tag ink">This week. S.</span><b>Agreement</b><em>Port Quinlan Wrestling<br>and<br>Lou Tolliver, “The Weasel”</em></span>',
  slip: () => '<span class="pink"><b>While you were out</b><span class="ink">Earl Kruger</span><em>☒ Telephoned</em><u></u><u></u></span>',
  post: () => `<span class="env post"><i class="flap"></i><span class="corner"><b>Channel 6</b>WHCV-TV<br>1529 Broad Street</span><span class="addr">Port Quinlan Wrestling<br>Memorial Hall<br>Port Quinlan</span><span class="stamp"><b>3¢</b></span>${POSTMARK}</span>`,
  wire: () => '<span class="wire-f"><b>Telegram</b><i>=PORT QUINLAN WRESTLING=</i><i>HAVE SIGNED</i></span>',
  clip: () => '<span class="news"><b>Ernie Kowalski has the last word</b><u></u><u></u><u></u><u class="s"></u></span>',
};
const foot = (done, off, quiet) => `<div class="foot"><button class="ctaP" id="ib-done" ${off ? 'disabled' : ''}>${done}</button><button class="lk" id="ib-back">${quiet ?? 'Leave it for now'}</button></div>`;
const PAPER = {
  pay: (a) => { const on = RAISES.filter((r, i) => a.ticks?.includes(i)); return `<article class="typed-l"><p class="dt">October 27, 1952</p><p>The Weasel, Lefty Logan, Sid Tully and The Midnight Condor are working below the going rate.</p><p class="sgn">The dressing room</p>
    <fieldset class="raises"><legend>Raises for one year</legend>${RAISES.map((r, i) => r.no ? `<div class="rz off">${face(r.f)}<span><b>${r.n}</b><small>${r.late}</small></span><span class="r">${r.no}</span><i></i></div>` : `<button class="rz" role="checkbox" aria-checked="${!!a.ticks?.includes(i)}" data-tick="${i}">${face(r.f)}<span><b>${r.n}</b><small>${r.late}</small></span><span class="r">$${r.lo} to $${r.hi} a week more</span><i class="box">${a.ticks?.includes(i) ? PEN.tick : ''}</i></button>`).join('')}</fieldset>
    <p class="tot" role="status">${on.length ? `${on.length === 1 ? 'One raise' : `${['', '', 'Two', 'Three'][on.length]} raises`}: $${on.reduce((s, r) => s + r.lo, 0)} to $${on.reduce((s, r) => s + r.hi, 0)} a week more, from the night the week runs.` : 'Tick a box to give the raise.'}</p>${foot('Send it back signed', !on.length)}</article>`; },
  price: (a) => `<article class="memo-l"><header><b>Inter-office memorandum</b><span>Port Quinlan Wrestling</span></header><dl><dt>To:</dt><dd>The Boss</dd><dt>From:</dt><dd>Stan Colter</dd><dt>Date:</dt><dd>October 27, 1952</dd><dt>Re:</dt><dd>Ticket prices</dd></dl><p>I’ve put tickets at $2.00; last week was $2.25.</p><p class="ink s-in">S.</p>
    <div class="circ" role="radiogroup" aria-label="Your answer">${['Keep $2.00', 'Go back to $2.25'].map((t, i) => `<button role="radio" aria-checked="${a.ring === i}" data-ring="${i}">${t}${a.ring === i ? PEN.ring : ''}</button>`).join('')}</div><p class="tot" role="status">${a.ring === undefined ? 'Circle the one you want.' : a.ring ? 'Tickets go back to $2.25.' : 'Tickets stay at $2.00.'}</p>${foot('Send it back to Stan', a.ring === undefined)}</article>`,
  deal: (a) => `<article class="legal ${a.torn ? 'torn' : ''}"><aside class="stan"><i class="clipm"></i><p class="ink">Sign him. We can carry it. He seems sour on the promotion.</p><p class="ink">S.</p></aside><h3>Agreement</h3><p>between <b>Port Quinlan Wrestling</b> and <b>Lou Tolliver</b>, billed as <b>The Weasel</b>, for fifty-two weeks. His old deal runs out this week.</p>
    <table><thead><tr><th></th><th>A week</th><th>Points</th></tr></thead><tbody><tr><th scope="row">His deal now</th><td>$129</td><td>1.99</td></tr><tr><th scope="row">What he asks</th><td>$202</td><td>2.01</td></tr><tr class="you"><th scope="row">What you’ll pay</th><td><label><span class="sr">Dollars a week</span>$<input id="dl-g" inputmode="numeric" value="${a.g ?? 202}" size="4"></label></td><td><label><span class="sr">Points</span><input id="dl-p" inputmode="decimal" value="${a.p ?? '2.01'}" size="4"></label></td></tr></tbody></table>
    <p class="tot" id="dl-say" role="status"></p><p class="line"><button id="ib-done" class="signhere"><span>Sign here</span></button><small>For Port Quinlan Wrestling</small></p>
    <div class="foot"><button class="lk red" id="dl-tear">Tear it up and let him go</button><button class="lk" id="ib-back">Leave it for now</button></div><p class="quiet">Torn up, he works this week as advertised, on his old deal, and leaves at the end of it.</p></article>`,
  slip: (a) => `<article class="pink-l"><h3>While you were out</h3><p class="ln">For <span class="ink">The Boss</span> Date <span class="ink">1/21</span></p><p class="ln">M <span class="ink">Earl Kruger</span></p><p class="ln">Of <span class="ink">the dressing room</span></p><ul class="bx">${BOXES.map((b, i) => `<li>${i ? '☐' : '☒'} ${b}</li>`).join('')}</ul><p class="ink msg">Won’t do the job. Wants to talk.</p><p class="quiet">Saturday’s third bout in Port Quinlan: Earl Kruger loses clean to Art Logan.</p>
    <div class="tell" role="radiogroup" aria-label="What to tell him"><h4>Tell him</h4>${TELL.map(([t, w], i) => `<button role="radio" aria-checked="${a.tell === i}" data-tell="${i}"><i class="box">${a.tell === i ? PEN.cross : ''}</i><span><b>${t}</b><small>${w}</small></span></button>`).join('')}</div><p class="ink stan-q">“He’s always done business before. I’d call his bluff.” Tex Marsh</p>${foot('Send word', a.tell === undefined)}</article>`,
  tv: (a) => `<article class="typed-l station"><header><b>Channel 6</b><span>WHCV-TV</span><small>1529 Broad Street · Port Quinlan · FRanklin 6-8024</small></header><p class="dt">March 10, 1952</p><p>Dear Sir:</p><p>Your crowds in Port Quinlan have caught our attention, and we should like to put your wrestling on Channel 6.</p><p>Beginning the week of March 31, we would carry half an hour of your wrestling each week, live from the opening night of your week’s card, free to viewers in Port Quinlan, Millbrook and Fairview. Your office would bear the cost of production, $600 a week, and we would pay you $400 a week while we try the program.</p><p>If we renew, we will pay you $900 a week. We need your answer this week.</p><p class="cl">Very truly yours,</p><p class="sgn">Russ Graves</p><p class="cl">Station Manager</p>
    <div class="card-r" role="radiogroup" aria-label="Reply card"><small>Detach and return</small>${['We’ll do it', 'No, thank you'].map((t, i) => `<button role="radio" aria-checked="${a.tv === i}" data-tv="${i}"><i class="box">${a.tv === i ? PEN.cross : ''}</i>${t}</button>`).join('')}</div>${foot('Mail the card', a.tv === undefined)}</article>`,
  wire: () => `<article class="wire-l"><header><b>Telegram</b><small>1952 NOV 3 AM 9 14<br>PQ 041=HIGH DESERT 3 914A=</small></header><p>=PORT QUINLAN WRESTLING PORT QUINLAN=</p><p>HAVE SIGNED THE WEASEL STOP</p><p>HE WORKS FOR US FROM THIS DATE STOP</p><p>=FRANK THORNE HIGH DESERT OFFICE=</p>${foot('File it', false, 'Put it back')}</article>`,
  clip: () => `<article class="news-l"><header><b>The Port Quinlan Courier</b><span>March 23, 1952</span></header><h3>Ernie Kowalski has the last word</h3><p>Kowalski won it clean in Port Quinlan after 20 minutes. The Iron Cobra has been asked for a reply and is still thinking.</p>${foot('File it', false, 'Put it back')}</article>`,
};
const STAMP = { pay: (a) => `${a.ticks.length} raised`, price: (a) => (a.ring ? 'Back to $2.25' : 'Kept $2.00'), deal: (a) => (a.torn ? 'Let go' : Number(a.g) < 202 || Number(a.p) < 2.01 ? `Offered $${a.g}` : 'Signed'), slip: (a) => TELL[a.tell][0], tv: (a) => (a.tv ? 'Declined' : 'Accepted'), wire: () => 'Filed', clip: () => 'Filed' };

function inbox(el) {
  const st = { desk: 'now', open: null, side: null, ans: {}, done: [] }, still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const waiting = () => Object.keys(MAIL).filter((k) => MAIL[k].desk === st.desk && !st.done.includes(k));
  const spiked = () => st.done.filter((k) => MAIL[k].desk === st.desk);
  const piece = (k, small) => { const m = MAIL[k]; return `<button class="piece k-${m.kind} ${small ? 'small' : ''}" id="ib-${k}" data-open="${k}" aria-label="${m.label}: ${m.re}, from ${m.from}, ${m.date}.${m.due ? ` Needs your answer: ${m.due.toLowerCase()}.` : ''}"><span class="obj" aria-hidden="true">${LOOK[m.kind]()}</span><span class="cap" aria-hidden="true"><b>${m.re}</b><span>${m.from} · ${m.date}</span>${m.due ? `<em class="${m.due === 'This week' ? 'hot' : ''}">${m.due}</em>` : ''}</span></button>`; };
  const old = (o, i) => `<li><button class="oldl" data-old="${i}"><b>${o.re}</b><span>${o.from} · ${o.date}</span></button></li>`;
  const readOld = (o) => `<article class="typed-l"><p class="dt">${o.date}, 1952</p><p>${o.text}</p><p class="sgn">${o.sign}</p><div class="foot"><button class="lk" id="ib-back">Put it back in the drawer</button></div></article>`;
  const report = () => `<article class="memo-l rep"><header><b>Stan’s report</b><span>October 27, 1952</span></header>${REPORT.map(([t, x]) => `<h4>${t}</h4><p>${x}</p>`).join('')}<p class="ink s-in">S.</p><div class="foot"><button class="lk" id="ib-back">Close the folder</button></div></article>`;
  const draw = (focus) => {
    const W = waiting(), S = spiked(), d = DAY[st.desk], o = st.open, oldies = st.desk === 'other' ? [] : st.desk === 'later' ? [...SINCE, ...OLD] : OLD;
    const paper = o === 'report' ? report() : typeof o === 'number' ? readOld(oldies[o]) : o ? PAPER[o](st.ans[o] ?? {}) : '';
    el.innerHTML = `<div class="desk"><header class="dhead"><div class="plate"><b>Port Quinlan Wrestling</b><span>Office of the Promoter</span></div><div class="which" role="group" aria-label="Whose desk">${DESKS.map(([k, t]) => `<button data-desk="${k}" aria-pressed="${st.desk === k}">${t}</button>`).join('')}</div><div class="cal" role="img" aria-label="${st.desk === 'other' ? 'Kinds of mail' : `${d[2]}, ${d[0]} ${d[1]}, 1952`}"><small>${d[0]}</small><b>${d[1]}</b><small>${d[2]}</small></div></header>
      <div class="dgrid"><section class="blot ${o !== null ? 'reading' : ''}" aria-label="On the desk"><i class="cr a"></i><i class="cr b"></i><i class="cr c"></i><i class="cr d"></i><span class="dry a ink" aria-hidden="true">Stan Colter</span><span class="dry b ink" aria-hidden="true">$2.25</span>
        <h2>${W.length ? (W.some((k) => MAIL[k].due) ? `${['', 'One needs', 'Two need', 'Three need', 'Four need'][W.filter((k) => MAIL[k].due).length]} your answer` : 'Nothing needs an answer') : 'The desk is clear'}</h2>
        ${o !== null ? `<div class="tray">${W.filter((k) => k !== o).map((k) => piece(k, true)).join('')}</div><div class="open">${paper}</div>` : `<div class="lay n${W.length}">${W.map((k) => piece(k)).join('')}${W.length ? '' : '<p class="clear">Run the week when you’re ready.</p>'}</div>`}</section>
      <aside class="rail" aria-label="Files"><div class="spike"><span class="needle" aria-hidden="true">${S.map((_, i) => `<i style="--i:${i}"></i>`).join('')}</span><div><h3>Answered</h3>${S.length ? `<ul>${S.map((k) => `<li><b>${MAIL[k].re}</b><span class="st">${STAMP[k](st.ans[k] ?? {})}</span><button class="lk" data-undo="${k}">Take it back<span class="sr"> (${MAIL[k].re})</span></button></li>`).join('')}</ul>` : '<p>Your answers go on the spike until the week runs.</p>'}</div></div>
        ${st.desk === 'other' ? '' : '<button class="folder" id="ib-folder"><span class="tabf">Reports</span><b>Stan’s reports</b><span>Two, the last on October 27</span></button>'}
        ${oldies.length ? `<div class="drawer"><button id="ib-drawer" aria-expanded="${st.side === 'drawer'}"><span class="lab">October 1952</span><i aria-hidden="true"></i><span>${oldies.length === 5 ? 'Five' : 'Three'} letters</span></button>${st.side === 'drawer' ? `<ul>${oldies.map(old).join('')}</ul>` : ''}</div>` : ''}</aside></div></div>`;
    el.querySelectorAll('.sgn').forEach((s) => s.setAttribute('aria-label', s.textContent));
    if (o === 'deal') dealSay();
    if (focus) el.querySelector(focus)?.focus({ preventScroll: true });
  };
  const dealSay = () => { const g = el.querySelector('#dl-g'), p = el.querySelector('#dl-p'), say = el.querySelector('#dl-say'); const G = Number(g.value), P = Number(p.value); (st.ans.deal ??= {}).g = g.value; st.ans.deal.p = p.value;
    say.textContent = !G || !P ? 'Write in both figures.' : G >= 202 && P >= 2.01 ? 'His figure. $73 a week more than now, and he signs.' : G === 182 && P === 1.91 ? 'Less than he asks. The office reckons he’d take it somewhere between 44% and 76% of the time.' : 'Less than he asks. The office’s odds that he takes it go here.'; };
  const set = (k, patch, focus) => { st.ans[k] = { ...(st.ans[k] ?? {}), ...patch }; draw(focus); };
  el.addEventListener('input', (e) => { if (e.target.id === 'dl-g' || e.target.id === 'dl-p') dealSay(); });
  el.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b || b.disabled) return; const d = b.dataset, o = st.open;
    if (d.desk) { st.desk = d.desk; st.open = null; st.side = null; draw(`[data-desk="${d.desk}"]`); }
    else if (d.open) { const go = () => { st.open = d.open; draw(); const p = el.querySelector('.open'); p.tabIndex = -1; p.focus({ preventScroll: true }); if (innerWidth < 900) p.scrollIntoView({ block: 'start' }); }; if (still) go(); else { b.classList.add('slit'); setTimeout(go, 330); } }
    else if (d.tick) { const t = st.ans.pay?.ticks ?? [], i = Number(d.tick); set('pay', { ticks: t.includes(i) ? t.filter((x) => x !== i) : [...t, i].sort() }, `[data-tick="${i}"]`); }
    else if (d.ring) set('price', { ring: Number(d.ring) }, `[data-ring="${d.ring}"]`);
    else if (d.tell) set('slip', { tell: Number(d.tell) }, `[data-tell="${d.tell}"]`);
    else if (d.tv) set('tv', { tv: Number(d.tv) }, `[data-tv="${d.tv}"]`);
    else if (d.undo) { st.done = st.done.filter((k) => k !== d.undo); if (d.undo === 'deal') st.ans.deal = {}; draw(`#ib-${d.undo}`); }
    else if (d.old) { st.open = Number(d.old); draw('#ib-back'); }
    else if (b.id === 'ib-folder') { st.open = 'report'; draw('#ib-back'); }
    else if (b.id === 'ib-drawer') { st.side = st.side ? null : 'drawer'; draw('#ib-drawer'); }
    else if (b.id === 'ib-back') { st.open = null; draw(MAIL[o] ? `#ib-${o}` : typeof o === 'number' ? '#ib-drawer' : '#ib-folder'); }
    else if (b.id === 'dl-tear' || b.id === 'ib-done') { const tear = b.id === 'dl-tear'; if (tear) (st.ans.deal ??= {}).torn = true; const art = el.querySelector('.open article'); if (tear) art.classList.add('torn'); else if (o === 'deal' && !still) setTimeout(() => art.classList.add('sent'), 750); else art.classList.add('sent'); if (b.id === 'ib-done' && o === 'deal') b.innerHTML = '<svg viewBox="0 0 120 30" width="170" height="40" aria-hidden="true"><path d="M4 22c6-14 10-17 12-12s-4 14 2 9 8-15 12-13-3 13 3 10 6-9 9-8 1 7 5 6 5-6 8-6 0 6 4 5 7-8 11-7-1 8 5 6c5-2 9-7 14-8 4 0 2 5 8 3s9-5 14-5" fill="none" stroke="#1f2f66" stroke-width="1.7" stroke-linecap="round"/></svg>';
      const end = () => { st.done.push(o); st.open = null; const n = waiting()[0]; draw(n ? `#ib-${n}` : `[data-undo="${o}"]`); }; still ? end() : setTimeout(end, tear ? 700 : o === 'deal' ? 1150 : 420); }
  });
  draw();
}

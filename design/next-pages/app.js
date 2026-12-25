/* The six pages of the sketch. Facts come from data.js; the words are the sketch's own. */
/* global P, PAIRS, HALLS, EPS */
{
  const $ = (q, e = document) => e.querySelector(q), $$ = (q, e = document) => [...e.querySelectorAll(q)];
  const num = (n) => n.toLocaleString('en-US'), cash = (n) => `${n < 0 ? '−' : ''}$${num(Math.abs(Math.round(n)))}`;
  const MON = ['Jan.', 'Feb.', 'March', 'April', 'May', 'June', 'July', 'Aug.', 'Sept.', 'Oct.', 'Nov.', 'Dec.'], DAYS = { Mon: 0, Tue: 1, Wed: 2, Thu: 3, Fri: 4, Sat: 5 };
  const when = (week, day) => { const d = new Date(Date.UTC(1951, 11, 31 + 7 * (week - 1) + DAYS[day])); return `${MON[d.getUTCMonth()]} ${d.getUTCDate()}`; };
  const SHORT = { C0004: 'Burke', C0006: 'Sam Wade', C0009: 'Wilder', C0010: 'Pruitt', C0014: 'Novak', C0016: 'Brandenhoff', C0017: 'Otto Wade', C0018: 'Baker', C0021: 'Jansen', C0022: 'Kowalski', C0024: 'Cobra', C0028: 'Barlow', C0030: 'Gladiator', C0031: 'Bruno', C0072: 'Decker' };
  const nm = (i) => P[i].n.replace(/"([^"]+)"/, '“$1”'), sh = (i) => SHORT[i], idOf = (name) => Object.keys(P).find((i) => P[i].n === name);
  const head = (i, c = '') => `<img class="face ${c}" alt="" src="img/${i}-h.webp">`, bust = (i) => `<img alt="" src="img/${i}-b.webp">`;
  const minus = (g) => g.replace(/-/g, '−'), q = (x) => String(x).replace(/\.?0+$/, '');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---- the road -------------------------------------------------------------
  const STOPS = [
    { id: 'port-quinlan', n: 'Port Quinlan', hall: 'Memorial Hall', day: 'Mon', long: 'Monday', every: 'Mondays and big Saturdays', dot: [625, 324], b: [525, 180, 225], p: [38.8, 44.2], like: 'Loves a running feud. Hates new blood.', stop: 'Home office, Mondays and big Saturdays. A tugboat’s horn carries inside whenever the street doors open.', crew: 'The freight lift sticks halfway up whenever two trunks ride together. Send the ring canvas first.' },
    { id: 'millbrook', n: 'Millbrook', hall: 'Armory', day: 'Tue', long: 'Tuesday', every: 'Tuesdays', dot: [990, 372], b: [885, 228, 232], p: [76.6, 49.6], like: 'Loves to see a face win. Hates big names.', stop: 'Tuesdays on the National Guard drill floor. Every dropped chair rings off the rafters.', crew: 'The sergeant locks the doors at eleven sharp, finished or not. Strip the canvas the minute the bell rings.' },
    { id: 'fairview', n: 'Fairview', hall: 'Sports Arena', day: 'Wed', long: 'Wednesday', every: 'Wednesdays', dot: [792, 603], b: [812, 470, 230], p: [63.4, 77.6], like: 'Loves a card with little talk. Hates to see a face win.', stop: 'Wednesdays at the Route 9 roller rink. The metal ceiling hums right along with the bell.', crew: 'Keep the rink rail bolts in the coffee tin behind the organ booth. Lose one and the owner bills us.' },
    { id: 'cedar-falls', n: 'Cedar Falls', hall: 'Legion Hall', day: 'Thu', long: 'Thursday', every: 'Thursdays', dot: [419, 561], b: [172, 424, 230], p: [13.6, 72.4], like: 'Loves a fight. Hates a card with little talk.', stop: 'Thursdays at the veterans’ post on Main. The ceiling is low and the ringside rows press against the apron.', crew: 'Loop each lamp chain over an iron hook, so nobody takes a bulb to the skull.' },
    { id: 'lone-pine', n: 'Lone Pine', hall: 'Grange Hall', day: 'Fri', long: 'Friday', every: 'Fridays', dot: [346, 254], b: [205, 96, 228], p: [9.6, 35.2], like: 'Loves a fight. Hates big names.', stop: 'Fridays, the smallest room on the circuit. Everyone sits on benches and the floor groans under every step.', crew: 'There’s no dressing room, only the pantry. Shift the flour bin so a wrestler has room to lace up.' },
  ];
  const fullName = (s) => (s.id === 'studio' ? 'Channel 6' : `${s.n} ${s.hall}`);
  const ROUND = [...STOPS, { id: 'studio', n: 'Channel 6', hall: 'the studio', long: 'On the air', every: 'on the air' }];
  let lens = 'house', aired = true, at = 1;
  const last = (s) => HALLS[s.id].nights.at(-1);
  const lensLine = (s) => {
    const h = HALLS[s.id], n = last(s), share = n[2] / n[3];
    if (lens === 'house') return `<span class="bar ${share === 1 ? 'full' : ''}"><i style="width:${100 * share}%"></i></span><span class="v">${share === 1 ? `Sold out, ${num(n[2])}` : `${num(n[2])} of ${num(n[3])}`}</span>`;
    if (lens === 'money') return `<span class="v ${h.net < 0 ? 'lose' : 'win'}">${cash(h.net)} since January</span><span class="v">${h.net < 0 ? 'Loses' : 'Makes'} ${cash(Math.abs(h.net / h.nights.length))} a night</span>`;
    return `<span class="v">${s.like}</span>`;
  };
  // The station: a stand-in for a painting.
  const station = `<svg class="tv" x="0" viewBox="0 0 190 190" aria-hidden="true"><g stroke="#e8dcc0" stroke-width="2.4" fill="none"><path d="M118 122 L132 14 L146 122 M121 98 L143 98 M124 76 L140 76 M127 52 L137 52 M121 98 L140 76 M143 98 L124 76 M124 76 L137 52 M140 76 L127 52"/></g><circle cx="132" cy="11" r="5" fill="#e2332b"><animate attributeName="opacity" values="1;.25;1" dur="1.8s" repeatCount="indefinite"/></circle><path d="M20 172 L20 112 L104 112 L104 122 L164 122 L164 172 Z" fill="#8d4634" stroke="#15232f" stroke-width="3"/><path d="M14 112 L110 112 L110 104 L14 104 Z" fill="#d9c9a2" stroke="#15232f" stroke-width="3"/><rect x="50" y="138" width="24" height="34" fill="#f1c45b" stroke="#15232f" stroke-width="2"/><g fill="#f6d680" stroke="#15232f" stroke-width="2"><rect x="28" y="124" width="14" height="17"/><rect x="82" y="124" width="14" height="17"/><rect x="114" y="134" width="16" height="14"/><rect x="138" y="134" width="16" height="14"/></g><circle cx="62" cy="92" r="17" fill="#14203c" stroke="#e8dcc0" stroke-width="3"/><text x="62" y="101" text-anchor="middle" fill="#f4e8cf" font-family="BSD" font-weight="900" font-size="25">6</text><path d="M8 174 L176 174" stroke="#33452c" stroke-width="7" stroke-linecap="round"/></svg>`;
  const ROAD = 'M625 324 C720 318 850 372 990 372 C905 430 835 415 800 470 S735 550 792 603 C725 618 700 530 625 560 S485 612 419 561 C430 480 402 400 372 330 S352 285 346 254';

  function drawMap() {
    $('#v-map').innerHTML = `<div class="map">
      <svg class="road" viewBox="0 0 1280 798" aria-hidden="true"><path d="${ROAD}" fill="none" stroke="#fdf3d8" stroke-width="15" stroke-linecap="round"/><path id="rd" d="${ROAD}" fill="none" stroke="#b1312a" stroke-width="8.5" stroke-linecap="round"/><path class="tv ${aired ? '' : 'off'}" d="M640 318 C780 270 880 214 968 178" fill="none" stroke="#fdf3d8" stroke-width="6" stroke-dasharray="3 13" stroke-linecap="round"/></svg>
      ${STOPS.map((s) => `<img class="bld" alt="" src="img/m-${s.id}.webp" style="left:${s.b[0] / 12.8}%;top:${s.b[1] / 7.98}%;width:${s.b[2] / 12.8}%">`).join('')}
      <div class="tv ${aired ? '' : 'off'}" style="position:absolute;left:74.5%;top:5.5%;width:12.4%">${station.replace('class="tv"', '')}</div>
      ${STOPS.map((s, i) => `<span class="dot" style="left:${s.dot[0] / 12.8}%;top:${s.dot[1] / 7.98}%">${i + 1}</span>`).join('')}
      <svg class="road" viewBox="0 0 1280 798" aria-hidden="true"><g id="car"><image href="img/car.webp" x="-46" y="-40" width="92"/></g></svg>
      ${STOPS.map((s, i) => `<button class="plate" id="plate-${s.id}" data-stop="${i}" style="left:${s.p[0]}%;top:${s.p[1]}%"><em>${s.long}</em><b>${s.n}</b>${lensLine(s)}</button>`).join('')}
      <button class="plate tv ${aired ? '' : 'off'}" data-stop="5" style="left:56.2%;top:8.4%"><em>Live, most Mondays</em><b>Channel 6</b><span class="v">${lens === 'money' ? 'Costs you $200 a week' : lens === 'house' ? 'Averaging 19.5' : 'Wants an audience of 20.5'}</span></button>
    </div>
    <div class="side"><h1>The Tidewater Circuit</h1>
      <p class="mute">Week 9 · Feb. 25–March 1, 1952. Press a town to go inside.</p>
      <fieldset><legend>Show me</legend>${[['house', 'Last week’s houses'], ['money', 'What each town makes'], ['like', 'What they like']].map(([k, w]) => `<button class="sec" data-lens="${k}" aria-pressed="${lens === k}">${w}</button>`).join('')}</fieldset>
      <div class="wk"><p style="font-weight:700;margin-bottom:4px">This week’s road</p>${STOPS.map((s, i) => `<button data-stop="${i}"><b>${s.day}</b><span>${s.n}</span><s>${when(9, s.day)}</s></button>`).join('')}</div>
      <button class="sec" id="aired" aria-pressed="${aired}">${aired ? 'With Channel 6' : 'Before Channel 6'}</button>
      <p class="note">The station joins the map once it carries you. This building is a stand-in for a painted one. Its figures are from June.</p></div>`;
    drive(0, true);
  }
  let carAt = 0, raf = 0;
  function drive(stop, jump) {
    const path = $('#rd'), car = $('#car'); if (!path || !path.getTotalLength) return;
    const len = path.getTotalLength();
    const near = (d) => { let b = 0, m = 1e9; for (let l = 0; l <= len; l += 4) { const p = path.getPointAtLength(l), k = (p.x - d[0]) ** 2 + (p.y - d[1]) ** 2; if (k < m) { m = k; b = l; } } return b; };
    const to = near(STOPS[stop].dot), from = jump ? to : carAt, t0 = performance.now(), ms = Math.min(1400, 300 + Math.abs(to - from) * 1.1);
    const put = (l, dir) => { const p = path.getPointAtLength(l); car.setAttribute('transform', `translate(${p.x} ${p.y - 14}) scale(${dir} 1)`); carAt = l; };
    cancelAnimationFrame(raf);
    if (jump || reduced) return put(to, 1);
    const step = (t) => { const k = Math.min(1, (t - t0) / ms), e = k < .5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2, l = from + (to - from) * e, a = path.getPointAtLength(Math.max(0, l - 3)), b = path.getPointAtLength(Math.min(len, l + 3)); put(l, (b.x - a.x) * Math.sign(to - from || 1) < 0 ? -1 : 1); if (k < 1) raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step);
  }

  // ---- the row of stops, shared by the halls and the studio --------------------
  const chev = (d) => `<svg viewBox="0 0 14 26" width="15" height="28" aria-hidden="true"><path d="${d < 0 ? 'M12 2 L3 13 L12 24' : 'M2 2 L11 13 L2 24'}" fill="none" stroke="#e0ae4d" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  const stopsNav = (i) => { const a = ROUND[(i + 5) % 6], b = ROUND[(i + 1) % 6];
    return `<div class="hnav"><button class="go" data-stop="${(i + 5) % 6}" id="go-prev">${chev(-1)}<span><b>${a.n}</b><small>${a.long}</small></span></button>
      <div class="stops" role="group" aria-label="Every stop">${ROUND.map((s, k) => `<button data-stop="${k}" ${k === i ? 'aria-current="true"' : ''} aria-label="${s.n}">${s.id === 'studio' ? `<span style="width:34px">${station.replace('class="tv"', '')}</span>` : `<img alt="" src="img/m-${s.id}.webp">`}<span>${s.n}</span></button>`).join('')}</div>
      <button class="go r" data-stop="${(i + 1) % 6}" id="go-next"><span><b>${b.n}</b><small>${b.long}</small></span>${chev(1)}</button></div>`; };

  // ---- a hall ---------------------------------------------------------------
  let night = null;
  const FIN = { clean: 'clean', dirty: 'by cheating', dq: 'by disqualification' };
  function drawHall() {
    const s = STOPS[at], h = HALLS[s.id], N = h.nights, k = night ?? N.length - 1, n = N[k], best = Math.max(...N.map((x) => x[2] / x[3]));
    const w = idOf(n[8]), l = idOf(n[8] === n[6] ? n[7] : n[6]), first = N.findIndex((x) => x[2] / x[3] === best);
    $('#v-hall').innerHTML = stopsNav(at) + `<div class="hall"><div>
        <div class="room"><img alt="The ring in the middle of ${fullName(s)}, with last week’s crowd in the chairs" src="img/h-${s.id}.webp"><div class="cap"><h1>${fullName(s)}</h1><p>${s.stop}</p></div></div>
        <div class="hd" style="margin-top:12px"><h2>Every night since January</h2><i></i><span>${num(h.paid)} paid, ${cash(h.net)} ${h.net < 0 ? 'lost' : 'made'}</span></div>
        <div class="bars" style="grid-template-columns:repeat(${N.length},1fr)">${N.map((x, i) => `<button data-night="${i}" aria-pressed="${i === k}" class="${i === first ? 'best' : ''}" aria-label="${when(x[0], x[1])}, ${num(x[2])} of ${num(x[3])}"><b>${num(x[2])}</b><span class="col"><i style="height:${100 * x[2] / x[3]}%"></i></span><s>${when(x[0], x[1])}</s></button>`).join('')}</div>
      </div>
      <div class="stack">
        <div class="pan"><h2>${k === N.length - 1 ? 'Last time here' : 'That night'}, ${when(n[0], n[1])}</h2>
          <div class="big3"><div><b>${num(n[2])}</b><small>of ${num(n[3])} seats</small></div><div><b>${cash(n[4])}</b><small>at the gate</small></div><div><b class="${n[5] < 0 ? 'dn' : 'up'}">${cash(n[5])}</b><small>${n[5] < 0 ? 'lost' : 'kept'}</small></div></div>
          <div class="duo2">${head(w)}${head(l)}<p>${sh(w)} beat ${sh(l)} ${FIN[n[9]]}. <b class="gold">${q(n[10])}★</b></p></div></div>
        <div class="pan"><h2>What they like</h2><p style="font-size:18px">${s.like}</p><p class="mute" style="margin-top:4px">Read after four nights here. Champion never tells you.</p></div>
        <div class="pan"><h2>Next, ${when(9, s.day)}</h2><p>Barlow and Brandenhoff finished on Saturday. This would be the first week without them on top.</p></div>
        <div class="pan"><h2>From the crew</h2><p>${s.crew}</p></div>
        <button class="sec" data-v="map">Back to the map</button>
      </div></div>`;
  }

  // ---- the studio -------------------------------------------------------------
  const NEED = 20.5, KIND = { match: 'Matches', brawl: 'Brawls', faceoff: 'Face-offs' };
  const avg = (a) => a.reduce((x, y) => x + y, 0) / a.length;
  const by = {}; for (const e of EPS) for (const i of e[7]) (by[i] ??= []).push(e[3]);
  const LIKES = Object.entries(by).filter(([, a]) => a.length > 1).map(([i, a]) => [i, avg(a), a.length]).sort((a, b) => b[1] - a[1]);
  const kinds = Object.keys(KIND).map((k) => [k, avg(EPS.filter((e) => e[4] === k).map((e) => e[3])), EPS.filter((e) => e[4] === k).length]);
  let booth = false, beat = 0, cam = 'wide', kept = null;
  const A = 'C0016', B = 'C0028';
  const BEATS = [
    ['wide', 'Good evening from Memorial Hall. Count Gunther von Brandenhoff and Buster Barlow tonight, and neither of them brought flowers.'],
    [B, 'That’s Buster Barlow. Thirty-nine years old, and his face has been present for all of them.'],
    [A, 'The Count has just told the front row what he thinks of them. I won’t repeat it. This goes into homes.'],
    ['wide', 'The Count has both arms around him, and the referee is asking Barlow if he’d like to go home. He would not.'],
  ];
  const SHOTS = ['h-port-quinlan', 'tv-lockup', 'tv-strike', 'tv-hold'], one = () => (beat < 4 ? SHOTS[beat] : kept ? 'tv-cheat' : 'tv-nearfall');
  const monitor = (c) => (c === 'wide'
    ? `<div class="pic on wide"><img class="bg" alt="" src="img/${one()}.webp"></div>`
    : `<div class="pic on close"><img alt="" src="img/${c}-b.webp"></div>`);
  function drawStudio() {
    const best = Math.max(...EPS.map((e) => e[3]));
    const floor = `<div class="studio floor"><div>
        <div class="set"><img alt="A cameraman, the station’s announcer with a microphone, and a wrestler in a robe beside the ring" src="img/studio.webp">
          <button class="pin" data-thing="booth" style="left:17%;top:8%"><span class="live"><i></i></span>Watch from the booth</button><button class="pin" data-thing="mic" style="left:46%;top:62%">The microphone</button><button class="pin" data-thing="light" style="left:29%;top:26%">The red light</button>
          <div class="cap"><h1>Channel 6</h1><p id="thing-said">Thirteen weeks of the trial are done. The station wants an audience of 20.5 and you’re averaging 19.5.</p></div></div>
        <div class="things">
          <div class="thing"><div class="sheet"><b>Monday, June 9</b><table><tr><td>8:30</td><td>Fred Becker says good evening</td></tr><tr><td>8:33</td><td>The refrigerator</td></tr><tr><td>8:35</td><td>Brandenhoff and Barlow</td></tr><tr><td>8:57</td><td><s>Get off the air!</s></td></tr><tr><td>9:00</td><td>The puppets</td></tr></table></div></div>
          <div class="thing"><div class="photo"><img alt="Memorial Hall from the first camera position" src="img/h-port-quinlan.webp"><span>First night on the air, March 31. Wilder and Barlow, face to face. 23.0.</span></div></div>
          <div class="thing"><div class="cue" style="height:158px;margin:5px">Look at the camera, not at the other fella</div></div>
          <div class="thing fr"><svg viewBox="0 0 110 180" aria-hidden="true"><rect x="16" y="6" width="78" height="160" rx="16" fill="#eee7d6" stroke="#14203c" stroke-width="3"/><path d="M16 56 H94" stroke="#14203c" stroke-width="3"/><rect x="26" y="66" width="7" height="42" rx="3.5" fill="#9aa3b5" stroke="#14203c" stroke-width="2"/><rect x="26" y="26" width="7" height="22" rx="3.5" fill="#9aa3b5" stroke="#14203c" stroke-width="2"/><path d="M52 22 h30" stroke="#a32c28" stroke-width="6"/><rect x="24" y="166" width="12" height="9" fill="#14203c"/><rect x="74" y="166" width="12" height="9" fill="#14203c"/></svg><span>The sponsor’s. It’s plugged in.</span></div>
        </div></div>
      <div class="stack">
        <div class="pan"><h2>Who the camera likes</h2><ul class="likes">${LIKES.map(([i, a, c]) => `<li class="${a >= NEED ? 'over' : ''}">${head(i)}<span>${nm(i)}<span class="track" style="display:block;margin-top:4px"><i style="width:${100 * a / 30}%"></i><u style="left:${100 * NEED / 30}%"></u></span></span><b>${a.toFixed(1)}<small>${c} times on</small></b></li>`).join('')}</ul><p class="mute" style="font-size:14px">The line is 20.5, what the station wants.</p></div>
        <div class="pan"><h2>What works on the air</h2><div class="big3">${kinds.map(([k, a, c]) => `<div><b class="${a >= NEED ? 'up' : 'dn'}">${a.toFixed(1)}</b><small>${KIND[k]}, ${c}</small></div>`).join('')}</div></div>
        <button class="cta" data-thing="booth">Watch June 9 from the booth</button>
      </div></div>`;
    const b = BEATS[Math.min(beat, BEATS.length - 1)], done = beat >= BEATS.length;
    const boothHtml = `<div class="booth"><div><div class="pgm">${monitor(cam)}<div class="lower"><span>${cam === 'wide' ? 'Memorial Hall' : nm(cam)}</span></div></div>
        <div class="said" style="margin-top:12px;text-align:center"><b>Fred Becker:</b> “${done ? (kept ? 'The Count has both hands on the rope, and the referee is looking at the cheap seats.' : 'One, two, three, and good night. Here are the puppets.') : b[1]}”</div></div>
      <div class="stack"><div class="hd"><h2><span class="live"><i></i>On the air</span></h2><i></i><span>June 9, 8:${[35, 41, 48, 57, 58][beat]}</span></div>
        <div class="cams">${[['wide', 'Camera 1'], [A, 'Camera 2'], [B, 'Camera 3']].map(([c, w]) => `<button data-cam="${c}" aria-pressed="${c === cam}"><img alt="" class="${c === 'wide' ? '' : 'face'}" src="img/${c === 'wide' ? one() : `${c}-b`}.webp"><span>${w}</span></button>`).join('')}</div>
        <p class="note">Cut between the cameras as you like. It’s for looking, and changes nothing in the result.</p>
        <div class="beats">${BEATS.map((_, i) => `<i class="${i <= beat ? 'on' : ''}"></i>`).join('')}</div>
        ${beat === 3 ? '<div class="pan"><h2>They’re running long</h2><p>The match is still going, and the half-hour is up in ninety seconds.</p><div style="display:grid;gap:8px;margin-top:10px"><button class="cta" data-keep="1">Stay with it</button><button class="sec" data-keep="0">Tell them to wrap it up</button></div></div>' : done ? `<div class="pan"><h2>${kept ? 'The folks at home saw the finish' : 'Off on time'}</h2><p>${kept ? '<b class="gold">25.3</b>, the best night of the trial. The station says, “Eleven telephone calls, and only two were about the refrigerator.”' : 'You called for a quick finish, and it was over before the puppets. Nobody will call it a classic.'}</p></div>` + '<button class="sec" id="again">Watch it again</button>' : '<button class="cta" id="beat-next">Go on</button>'}
        <div class="pan"><h2>What you’d hear</h2><p>The floor manager counting you in, the hall behind Fred Becker, and the station’s four notes at the end.</p></div>
        <button class="sec" data-thing="floor">Back to the studio floor</button></div></div>`;
    $('#v-studio').innerHTML = stopsNav(5) + `<div class="${booth ? 'boothing' : ''}">${floor}${boothHtml}</div>`;
  }
  const THING = { mic: 'Six face-offs averaged 17.6. A man with a microphone gets fewer sets turned on than two men fighting.', light: 'When it’s lit, you’re in 23 living rooms out of every hundred with a set. On June 9 it was 25.' };

  // ---- the full card -----------------------------------------------------------
  const CARD = [
    { s: 'Main event', a: 'C0016', b: 'C0028', w: 'C0016', f: 'by disqualification', m: 20, lo: '2.75', hi: '3.75', heat: 1.32, st: 'Two out of three falls', talk: 1, why: ['Sold as Last Word, a strong fit. The crowd buys it from the first week.', 'The Count gets himself thrown out, so Barlow is still owed one.', 'He talks for three minutes afterward, which is part of the heat.'] },
    { s: 'Semi', a: 'C0009', b: 'C0006', w: 'C0009', f: 'by cheating', m: 17, lo: '2', hi: '3', heat: 1.14, st: 'One fall', talk: 1, why: ['Sold as Cut Him Down to Size, a strong fit.', 'Wilder has the size and the bigger name, 626 to 209.', 'He talks for three minutes afterward.'] },
    { s: 'Third', a: 'C0024', b: 'C0018', w: 'C0024', f: 'clean', m: 15, lo: '1.75', hi: '2.25', heat: 1.04, st: 'One fall', why: ['The bigger name wins, 579 to 394.', 'Nothing between them yet. They’d make a feud: Baker is a face the crowd will get behind.'] },
    { s: 'Fourth', a: 'C0017', b: 'C0022', w: 'C0017', f: 'clean', m: 15, lo: '1.75', hi: '2.25', heat: 1.11, st: 'One fall', why: ['Your second-biggest name beats the only giant you have.', 'Kowalski grades an A for Talk, and nobody has handed him a microphone.'] },
    { s: 'Fifth', a: 'C0030', b: 'C0021', w: 'C0030', f: 'clean', m: 6, lo: '1.5', hi: '2', heat: 1.01, st: 'One fall', rush: 9, why: ['Six minutes is short for these two. Karl would book nine, and you have thirteen free.'] },
    { s: 'Opener', a: 'C0004', b: 'C0010', w: 'C0004', f: 'clean', m: 8, lo: '1.25', hi: '1.5', heat: 1.04, st: 'One fall', why: ['Eight minutes to get people into their seats.'] },
  ];
  let sel = 0;
  function drawCard() {
    const c = CARD[sel], used = CARD.reduce((t, x) => t + x.m + (x.talk ? 3 : 0), 0), free = 100 - used, order = [5, 4, 3, 2, 1, 0];
    $('#v-card').innerHTML = `<div class="cbar"><h1>This week’s card</h1><span class="mute">Tues. Jan. 1 to Fri. Jan. 4, four towns</span><button class="chip"><b>$1.50</b> a ticket</button><span class="chip">Winning over <b>nobody yet</b></span><span class="mute off">Novak and Bruno are off</span><button class="cta">Approve and run</button></div>
      <div class="hero"><div class="pair"><span class="slot">${c.s}</span><div>${bust(c.a)}${c.w === c.a ? '<span class="won">Wins</span>' : ''}</div><div class="fl">${bust(c.b)}</div><div class="bill"><b>${nm(c.a)}</b><em>vs</em><b>${nm(c.b)}</b></div></div>
        <div class="say"><h2>${sh(c.w)} wins ${c.f}</h2><p>${c.st}, ${c.m} minutes</p>
          <div class="fx"><div><b>${c.lo}–${c.hi}★</b><small>how good</small></div><div><b>1.00 → ${c.heat.toFixed(2)}</b><small>heat</small></div><div><b>${P[c.a].p} · ${P[c.b].p}</b><small>Drawing Power</small></div></div>
          <ul class="why">${c.why.map((x) => `<li><span>${x}</span></li>`).join('')}</ul>
          <div class="acts"><button class="cta" style="font-size:18px;min-height:44px">Change this match</button>${c.rush && c.m < c.rush ? `<button class="sec" id="give">Give them the 3 minutes</button>` : ''}<button class="sec">Somebody talks</button></div></div></div>
      <div class="night"><div class="hd"><h2>The night, first bell to last</h2><i></i><span>${used} of 100 minutes booked</span></div>
        <div class="tl">${order.map((i) => { const x = CARD[i]; return `<button data-m="${i}" aria-pressed="${i === sel}" style="flex:0 0 ${x.m}%" title="${x.s}, ${x.m} minutes">${x.m < 8 ? x.m : `${x.s} ${x.m}`}</button>${x.talk ? `<button class="talk" data-m="${i}" style="flex:0 0 3%" title="${nm(x.w)} talks, 3 minutes" aria-label="${nm(x.w)} talks, 3 minutes">3</button>` : ''}`; }).join('')}<span class="free">${free} free</span></div></div>
      <div class="rest">${CARD.map((x, i) => `<button class="mt" data-m="${i}" aria-pressed="${i === sel}"><span class="ph"><img class="${x.w === x.a ? '' : 'out'}" alt="" src="img/${x.a}-b.webp"><img class="${x.w === x.b ? '' : 'out'}" alt="" src="img/${x.b}-b.webp"><em>${x.s}</em></span><span class="tx"><b>${sh(x.a)} vs ${sh(x.b)}</b><span>${sh(x.w)}, ${x.f.replace('by disqualification', 'DQ')}, ${x.m} min</span><span>${x.lo}–${x.hi}★ · heat ${x.heat.toFixed(2)}</span>${x.rush && x.m < x.rush ? '<span class="flag">Rushed</span>' : ''}${x.talk ? '<span class="gold">Talks after</span>' : ''}</span></button>`).join('')}</div>`;
  }

  // ---- start a feud -------------------------------------------------------------
  const KEYS = { size: 'Cut Him Down to Size', lastWord: 'Last Word', oldGuard: 'The Old Guard' }, FIT = { strong: 'Strong fit', fair: 'Fair fit', weak: 'Weak fit' };
  const pairOf = (a, b) => PAIRS.find((p) => (p.a === a && p.b === b) || (p.a === b && p.b === a));
  const WHO = Object.keys(P).filter((i) => !P[i].x).sort((a, b) => P[b].p - P[a].p), IDEAS = [['C0017', 'C0028'], ['C0016', 'C0018'], ['C0022', 'C0024']];
  let who = 'C0017', foe = 'C0028', story = null;
  const foesOf = (i) => PAIRS.filter((p) => p.a === i || p.b === i).map((p) => [p.a === i ? p.b : p.a, p]).sort((x, y) => y[1].h[7] - x[1].h[7]);
  function drawFeud() {
    const p = pairOf(who, foe), foes = foesOf(who).slice(0, 6), top = p.k.find((k) => k[1] === 'strong') ?? p.k.find((k) => k[1] === 'fair') ?? p.k[0], chosen = story ?? top[0];
    const same = P[who].s === P[foe].s, hero = P[foe].s === 'face' ? foe : who, vil = hero === foe ? who : foe;
    const X = (w) => 46 + (w - 1) * 57, Y = (v) => 128 - (Math.min(3.1, v) - 1) * 52;
    const line = p.h.map((v, i) => `${i ? 'L' : 'M'}${X(i + 1)} ${Y(v)}`).join(' ');
    const plan = same ? `Two ${P[who].s}s: the crowd has nobody to get behind, so it grows slowly.` : p.r === 'escape' ? `${sh(vil)} keeps escaping until ${sh(hero)} wins clean on Feb. 23.` : p.r === 'trade' ? `They trade wins until ${sh(hero)} takes the last one on Feb. 23.` : `${sh(vil)} holds the upper hand until ${sh(hero)} wins on Feb. 23.`;
    $('#v-feud').innerHTML = `<div class="wall"><h1>Who’s it about?</h1><p class="mute">Pick one. His best opponents come up beside him.</p>
        <ul>${WHO.map((i) => `<li><button data-who="${i}" aria-pressed="${i === who}" aria-label="${nm(i)}, ${P[i].s}, ${P[i].p}"><img alt="" src="img/${i}-h.webp"><i class="${P[i].s === 'heel' ? 'heel' : 'fc'}">${P[i].s}</i><span>${sh(i)}</span></button></li>`).join('')}</ul>
        <div class="ideas"><p style="font-weight:700">Karl Colter would start one of these</p>${IDEAS.map(([a, b]) => `<button data-idea="${a} ${b}">${head(a)}${head(b)}<span>${sh(a)} and ${sh(b)}<br><small>heat ${pairOf(a, b).h[7].toFixed(2)} by Feb. 23</small></span></button>`).join('')}</div></div>
      <div class="fmain"><div class="vs">
        <div class="pair"><div>${bust(who)}</div><div class="fl">${bust(foe)}</div><div class="bill"><b>${nm(who)}</b><em>vs</em><b>${nm(foe)}</b></div></div>
        <div class="about">${p.k.map(([k, f]) => `<button data-story="${k}" aria-pressed="${k === chosen}"><b>${KEYS[k]}</b><span class="fit ${f}">${FIT[f]}</span></button>`).join('')}</div>
        <div class="curve"><div class="hd"><h2>How hot it gets</h2><i></i><span>${q(Math.round(p.lo * 4) / 4)}–${q(Math.round(p.hi * 4) / 4)}★ as a main event</span></div>
          <svg viewBox="0 0 700 158" role="img" aria-label="Heat from 1.00 now to ${p.h[7].toFixed(2)} on Feb. 23">${[1, 2, 3].map((v) => `<path d="M46 ${Y(v)} H690" stroke="#33406b"/><text x="36" y="${Y(v) + 5}" fill="#b9c1d6" font-size="14" text-anchor="end" font-family="PS">${v}</text>`).join('')}
            ${[[4, 'Jan. 26'], [8, 'Feb. 23'], [12, 'March 22']].map(([w, t]) => `<path d="M${X(w)} 14 V128" stroke="${w === 8 ? '#e0ae4d' : '#56648f'}" stroke-dasharray="3 5" stroke-width="2"/><text x="${w === 12 ? 692 : X(w)}" y="150" fill="${w === 8 ? '#e0ae4d' : '#b9c1d6'}" font-size="14" text-anchor="${w === 12 ? 'end' : 'middle'}" font-family="PS">${t}${w === 4 ? ', too soon' : w === 8 ? ', settle it' : ', or hold on'}</text>`).join('')}
            <path d="${line}" fill="none" stroke="#ef8478" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${X(8)}" cy="${Y(p.h[7])}" r="8" fill="#e0ae4d" stroke="#0f162b" stroke-width="3"/><text x="${X(8) - 14}" y="${Y(p.h[7]) - 10}" fill="#f4e8cf" font-family="BSD" font-weight="900" font-size="26" text-anchor="end">${p.h[7].toFixed(2)}</text></svg></div>
        <div class="start"><p><b>Karl:</b> “${(p.w[0] ?? 'I don’t see it yet.').replace(/"([^"]+)"/g, '‘$1’')} ${plan}”</p><button class="cta" style="flex:none">Start this feud</button></div></div>
      <div class="opp"><div class="hd"><h2>Best against ${sh(who)}</h2></div>${foes.map(([i, x]) => `<button data-foe="${i}" aria-pressed="${i === foe}">${head(i)}<span><b>${nm(i)}</b><small>${P[i].s}, ${P[i].p} · ${FIT[(x.k.find((k) => k[1] === 'strong') ?? x.k.find((k) => k[1] === 'fair') ?? x.k[0])[1]].toLowerCase()}</small></span><strong>${x.h[7].toFixed(2)}</strong></button>`).join('')}
        <p class="note">Heat by Saturday, Feb. 23, the first date you could settle it. Champion shows the order and the reasons, not the numbers.</p><button class="sec">See all 13</button></div></div>`;
  }

  // ---- the roster ----------------------------------------------------------------
  let cmp = [], sort = 'p';
  const G = (g) => `<span class="gr g${'FDCBA'.indexOf(g[0])}">${minus(g)}</span>`, rank = (g) => 'FDCBA'.indexOf(g[0]) * 3 + (g[1] === '+' ? 2 : g[1] === '-' ? 0 : 1);
  const tier = (i) => (P[i].p >= 450 ? 0 : P[i].p >= 200 ? 1 : 2);
  function drawRoster() {
    const rows = [...WHO].sort((a, b) => (sort === 'p' ? P[b].p - P[a].p : sort === 'age' ? P[a].age - P[b].age : sort === 'end' ? P[a].end - P[b].end : rank(P[b][sort]) - rank(P[a][sort])));
    const th = (k, w, c = '') => `<th class="${c}" ${sort === k ? 'aria-sort="descending"' : ''}><button data-sort="${k}" style="font-weight:700;min-height:28px">${w}${sort === k ? ' ▾' : ''}</button></th>`;
    const shape = ['On top', 'Middle', 'Early'].map((w, t) => `<b>${w}</b>${['heel', 'face'].map((s) => `<span class="cell">${WHO.filter((i) => tier(i) === t && P[i].s === s).map((i) => head(i)).join('')}</span>`).join('')}`).join('');
    const line = (label, f, best) => { const v = cmp.map(best), m = Math.max(...v); return `<div><dt>${label}</dt><dd>${cmp.map((i, k) => `<span class="${v[k] === m && v.filter((x) => x === m).length === 1 ? 'best' : ''}" style="justify-self:start;padding:1px 4px">${f(i)}</span>`).join('')}</dd></div>`; };
    const side = cmp.length > 1
      ? `<div class="pan cmp" style="--n:${cmp.length}"><h2>Side by side</h2><div class="heads">${cmp.map((i) => `<div><img alt="" src="img/${i}-b.webp"><b>${nm(i)}</b></div>`).join('')}</div><dl>${line('Drawing Power', (i) => `<b class="b" style="font-size:22px">${P[i].p}</b>`, (i) => P[i].p)}${line('Ring', (i) => G(P[i].r), (i) => rank(P[i].r))}${line('Talk', (i) => G(P[i].t), (i) => rank(P[i].t))}${line('Look', (i) => G(P[i].l), (i) => rank(P[i].l))}${line('Age', (i) => P[i].age, (i) => -P[i].age)}${line('Weekly guarantee', (i) => P[i].pay, (i) => -Number(P[i].pay.slice(1)))}${line('Deal ends', (i) => when(P[i].end, 'Sat'), (i) => P[i].end)}</dl><button class="sec" id="cmp-x">Put them back</button></div>`
      : `<div class="pan"><h2>The shape of it</h2><div class="shape"><span></span><small class="mute">Heels</small><small class="mute">Faces</small>${shape}</div></div>
         <div class="pan"><h2>What’s missing</h2><ul class="holes"><li>Four of your five biggest names are heels. Ernie Kowalski is the only face up there.</li><li>Nine of 14 are 35 or older. Under 30, you have The Gladiator and Don Bruno.</li><li>Only Kowalski and Barlow grade better than a C+ for Talk.</li></ul></div>
         <p class="note">Press a name to open his card. Tick two or three to set them side by side.</p>`;
    const months = [[1, 'January'], [6, 'February'], [10, 'March'], [15, 'April'], [19, 'May'], [23, 'June'], [27, 'July'], [32, 'August'], [36, 'September'], [40, 'October'], [45, 'November'], [49, 'December']];
    $('#v-roster').innerHTML = `<div><div class="hd"><h2>Whose deal is up, and when</h2><i></i><span>14 wrestlers, $3,279 a week in guarantees</span></div>
        <div class="year">${months.map(([w, m]) => `<span class="mo" style="left:${(w - 1) / 52 * 100}%">${m.slice(0, 3)}</span>`).join('')}${WHO.map((i) => `<button class="who ${P[i].p > 550 ? 'top' : ''}" data-cmp="${i}" style="left:${Math.min(97.5, P[i].end / 52 * 100)}%" title="${nm(i)}, ${when(P[i].end, 'Sat')}" aria-label="${nm(i)}’s deal ends ${when(P[i].end, 'Sat')}">${head(i)}</button>`).join('')}</div>
        <p class="note" style="margin-bottom:6px">Your three biggest draws are ringed in gold. Professor Wilder’s deal is up on April 26, the day of a big show.</p>
        <table class="rt"><thead><tr><th>Wrestler</th><th class="hide">Style</th>${th('p', 'Drawing Power')}${th('r', 'Ring')}${th('t', 'Talk')}${th('l', 'Look')}${th('age', 'Age', 'hide')}<th class="hide">Where he’s headed</th><th aria-label="Compare"></th></tr></thead>
        <tbody>${rows.map((i) => `<tr aria-selected="${cmp.includes(i)}"><td><button class="nm" data-cmp="${i}">${head(i)}<span>${nm(i)}</span></button></td><td class="hide mute">${P[i].st}, ${P[i].s}</td><td><span class="pw"><span class="num">${P[i].p}</span><i style="width:${P[i].p / 6.5}%"></i></span></td><td>${G(P[i].r)}</td><td>${G(P[i].t)}</td><td>${G(P[i].l)}</td><td class="num hide">${P[i].age}</td><td class="hide mute">${/past/.test(P[i].prog) ? 'Past his peak' : /near/.test(P[i].prog) ? 'At his peak' : `Could reach ${minus(P[i].pot.split(' to ')[1])}`}</td><td><input type="checkbox" data-tick="${i}" ${cmp.includes(i) ? 'checked' : ''} aria-label="Compare ${nm(i)}" style="width:20px;height:20px;accent-color:#e0ae4d"></td></tr>`).join('')}</tbody></table></div>
      <div class="stack">${side}</div>`;
  }

  // ---- moving about -----------------------------------------------------------------
  const DRAW = { map: drawMap, hall: drawHall, studio: drawStudio, card: drawCard, feud: drawFeud, roster: drawRoster, ...window.MORE({ STOPS, num, when, nm, head, bust, sh }) };
  let now = 'map';
  function show(v, quiet) {
    now = DRAW[v] ? v : 'map';
    for (const b of $$('.steps button')) b.toggleAttribute('aria-current', false), b.dataset.v === now && b.setAttribute('aria-current', 'page');
    for (const s of $$('.view')) s.classList.toggle('on', s.id === `v-${now}`);
    $('.steps [aria-current]').scrollIntoView({ block: 'nearest', inline: 'center' });
    DRAW[now](); if (!quiet) { scrollTo(0, 0); if (location.hash.slice(1) !== now) history.replaceState(null, '', `#${now}`); }
  }
  const goStop = (i) => { night = null; if (i === 5) { booth = false; show('studio'); } else { at = i; show('hall'); } };
  const again = (sel2) => { DRAW[now](); $(sel2)?.focus({ preventScroll: true }); };
  document.addEventListener('click', (e) => {
    const t = e.target.closest('button,input'); if (!t) return; const d = t.dataset;
    if (d.v) return show(d.v);
    if (d.stop !== undefined) { const was = t.id; goStop(Number(d.stop)); if (was) $(`#v-${now} #${was}`)?.focus({ preventScroll: true }); return; }
    if (d.lens) { lens = d.lens; return again(`[data-lens=${lens}]`); }
    if (t.id === 'aired') { aired = !aired; return again('#aired'); }
    if (d.night) { night = Number(d.night); return again(`[data-night="${night}"]`); }
    if (d.thing === 'booth') { booth = true; beat = 0; cam = 'wide'; kept = null; return again('#beat-next'); }
    if (d.thing === 'floor') { booth = false; return again('[data-thing=booth]'); }
    if (d.thing) { $('#thing-said').textContent = THING[d.thing]; return; }
    if (d.cam) { cam = d.cam; return again(`[data-cam="${cam}"]`); }
    if (t.id === 'beat-next') { beat++; if (cam === BEATS[beat - 1][0]) cam = BEATS[beat][0]; return again(beat === 3 ? '[data-keep="1"]' : '#beat-next'); }
    if (d.keep) { kept = d.keep === '1'; beat = 4; cam = 'wide'; return again('#again'); }
    if (t.id === 'again') { beat = 0; cam = 'wide'; return again('#beat-next'); }
    if (d.m !== undefined) { sel = Number(d.m); return again(`.${t.classList.contains('mt') ? 'mt' : 'tl'} [data-m="${sel}"], .mt[data-m="${sel}"]`); }
    if (t.id === 'give') { CARD[4].m = 9; CARD[4].why = ['Nine minutes, the length Karl would book. Ten minutes are still free.']; return again('.mt[data-m="4"]'); }
    if (d.who) { who = d.who; foe = foesOf(who)[0][0]; story = null; return again(`[data-who=${who}]`); }
    if (d.foe) { foe = d.foe; story = null; return again(`[data-foe=${foe}]`); }
    if (d.idea) { [who, foe] = d.idea.split(' '); story = null; return again(`[data-idea="${d.idea}"]`); }
    if (d.story) { story = d.story; return again(`[data-story=${story}]`); }
    if (d.sort) { sort = d.sort; return again(`[data-sort=${sort}]`); }
    if (d.tick || d.cmp) { const i = d.tick ?? d.cmp; cmp = cmp.includes(i) ? cmp.filter((x) => x !== i) : [...cmp, i].slice(-3); return again(`[data-tick=${i}]`); }
    if (t.id === 'cmp-x') { cmp = []; return again('[data-tick]'); }
  });
  document.addEventListener('pointerover', (e) => { const t = e.target.closest?.('#v-map [data-stop]'); if (t && Number(t.dataset.stop) < 5) drive(Number(t.dataset.stop)); });
  document.addEventListener('focusin', (e) => { const t = e.target.closest?.('#v-map [data-stop]'); if (t && Number(t.dataset.stop) < 5) drive(Number(t.dataset.stop)); });
  document.addEventListener('keydown', (e) => {
    if (!/^Arrow(Left|Right)$/.test(e.key) || e.altKey || e.metaKey || e.ctrlKey || (now !== 'hall' && now !== 'studio')) return;
    e.preventDefault(); const i = now === 'studio' ? 5 : at; goStop((i + (e.key === 'ArrowRight' ? 1 : 5)) % 6);
  });
  let sx = null, sy = 0;
  document.addEventListener('touchstart', (e) => { sx = e.target.closest('.room, .set') ? e.touches[0].clientX : null; sy = e.touches[0].clientY; }, { passive: true });
  document.addEventListener('touchend', (e) => { if (sx === null) return; const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy; sx = null; if (Math.abs(dx) > 50 && Math.abs(dx) > 2 * Math.abs(dy)) { const i = now === 'studio' ? 5 : at; goStop((i + (dx < 0 ? 1 : 5)) % 6); } });
  addEventListener('hashchange', () => show(location.hash.slice(1)));
  show(location.hash.slice(1) || 'map', true);
}

// Home, with the week's card set and not yet run: the print on the wall, the promoter's own notes beside it.
(() => {
  const { P, q, $, nm, sh, head, bust, level } = window.K;
  // Weeks 8 and 14 of the same career, read off the game's own finished card. b: [winner, loser, finish, minutes, stars low, high, heat now, after, power, pencil]
  const HALL = {
    'Port Quinlan': ['Port Quinlan Memorial Hall', 'Water Street at Pier Road', 4000, 'pq'], Millbrook: ['Millbrook Armory', '', 2500, 'mb'], Fairview: ['Fairview Sports Arena', '', 1800, 'fv'],
    'Cedar Falls': ['Cedar Falls Legion Hall', '', 1200, 'cf'], 'Lone Pine': ['Lone Pine Grange Hall', '', 600, 'lp'],
  };
  const WEEKS = {
    8: {
      head: 'Saturday’s poster is up', line: 'Four towns first, then Port Quinlan on February 23.', undo: 'Undo: Brandenhoff vs Barlow',
      big: {
        when: 'Saturday night · February 23', town: 'Port Quinlan', price: '$1.50', tag: 'Words are cheap. Who backs them up?', semi: 'Baker has a score to settle.',
        b: [['C0016', 'C0028', 'clean', 21, 3, 4.5, 3.03, 1.45, 13, 'ends it, the way they want'], ['C0018', 'C0030', 'clean', 18, 2.25, 3.75, 2.63, 1.67, 9, 'ends it'], ['C0006', 'C0009', 'clean', 17, 2, 3, 1.75, 1.33, 31, 'ends it, most to gain'],
          ['C0017', 'C0022', 'clean', 18, 1.75, 2.5, 1.31, 1.42, 6], ['C0024', 'C0021', 'clean', 12, 1.5, 2, 1.09, 1.18, 1], ['C0010', 'C0031', 'clean', 12, 1.25, 1.75, 1.24, 1.35, 0, 'biggest climb']],
        foot: ['At least 3,163 of 4,000 seats', 'At least $4,745 at the gate'], known: ['4,000 seats at $1.50', 'Main event 21 minutes'],
      },
      road: {
        price: '$1.25',
        b: [['C0028', 'C0016', 'DQ', 17, 2.75, 4.25, 3.03, 1.45, 13, 'the story waits'], ['C0018', 'C0030', 'dirty', 16, 2.25, 3.25, 2.63, 1.67, 8], ['C0006', 'C0009', 'dirty', 15, 1.75, 2.75, 1.75, 1.33, 33, 'most to gain'],
          ['C0017', 'C0022', 'clean', 17, 1.75, 2.5, 1.31, 1.42, 4], ['C0024', 'C0021', 'clean', 10, 1.5, 2, 1.09, 1.18, 0], ['C0010', 'C0031', 'clean', 10, 1.25, 1.75, 1.24, 1.35, 0, 'biggest climb']],
        stops: [['Millbrook', 'Tues. Feb. 19', '2,099–2,500', 'They’ll love Brandenhoff against Barlow.', 1], ['Fairview', 'Wed. Feb. 20', '1,053–1,483', 'They’ll love how little talk there is.', 1], ['Cedar Falls', 'Thurs. Feb. 21', '568–799', 'Too little talk for them.', -1], ['Lone Pine', 'Fri. Feb. 22', '231–326', 'They’ll love Brandenhoff against Barlow.', 1]],
        foot: ['3,951–5,108 over the four nights'], known: ['Four nights at $1.25'],
      },
    },
    14: {
      head: 'Your card is in the windows', line: 'Five towns, March 31 to April 4. Four weeks to the next big show.', undo: 'Undo: Wade vs Barlow',
      road: {
        price: '$1.25',
        b: [['C0017', 'C0028', 'DQ', 17, 2.75, 4.25, 2.68, 3.01, 17, 'moves the story on'], ['C0018', 'C0016', 'dirty', 17, 2.25, 3.25, 2.25, 2.71, 18, 'biggest climb'], ['C0010', 'C0009', 'dirty', 14, 1.75, 2.25, 1.21, 1.31, 67, 'most to gain'],
          ['C0022', 'C0030', 'clean', 16, 1.75, 2.25, 1.02, 1.05, 5], ['C0006', 'C0021', 'clean', 9, 1.25, 1.5, 1.03, 1.06, -1]],
        stops: [['Port Quinlan', 'Mon. March 31', '2,860–4,000', 'They’ll love Wade against Barlow.', 1], ['Millbrook', 'Tues. April 1', '1,787–2,500', 'They’ll love Brandenhoff against Baker.', 1], ['Fairview', 'Wed. April 2', '1,323–1,800', 'They won’t like Brandenhoff against Baker.', -1], ['Cedar Falls', 'Thurs. April 3', '663–934', 'Little on the bill for them.', -1], ['Lone Pine', 'Fri. April 4', '288–405', 'Little on the bill for them.', -1]],
        foot: ['6,921–9,639 over the five nights'], known: ['Five nights at $1.25'], mic: [['C0009', 'C0010'], ['C0016', 'C0018'], ['C0017', 'C0028']],
      },
    },
  };
  let wk = 8, side = 'big', stop = 0;
  const at = (h) => Math.max(0, Math.min(1, Math.log(h) / Math.log(6)));
  const print = (i) => `<span class="ht"><img alt="" src="img/${i}-b.webp"></span>`;
  const nice = (i) => nm(i).replace(/^Count Gunther von /, 'Count Gunther von&nbsp;');

  // A window card is small: a long title gives way to its initial, as the printer set it.
  const bill = (i) => nm(i).replace('Count Gunther von Brandenhoff', 'Count von Brandenhoff');

  function poster(d) {
    const [h, st] = HALL[d.town], [m, s, ...r] = d.b;
    return `<button class="poster" aria-label="The wall poster. Press for the Show File."><span class="pres">Port Quinlan Wrestling presents</span><span class="word">Wrestling</span><span class="when">${d.when}</span><span class="where"><b>${h}</b> ${st}</span>
      <span class="pmain"><i class="lab">Main event</i><span class="faces">${print(m[0])}${print(m[1])}<em>vs</em></span><span class="names"><b>${nice(m[0])}</b><b>${nice(m[1])}</b></span><q>${d.tag}</q></span>
      <span class="psemi">${print(s[0])}<span><i class="lab">Semi-main event</i><b>${nm(s[0])} <em>vs</em> ${nm(s[1])}</b><q>${d.semi}</q></span>${print(s[1])}</span>
      <span class="prel"><i class="lab">Also on the card</i>${r.map((x) => `<b>${nm(x[0])} <em>vs</em> ${nm(x[1])}</b>`).join('')}</span>
      <span class="pfoot"><b>Admission ${d.price}</b><span>Doors open 7:30. First bout 8:30 P.M.<br>Card subject to change</span></span></button>`;
  }
  const card = (d, s, big) => {
    const [h, , , c] = HALL[s[0]], m = d.b[0], [a, b] = [m[0], m[1]];
    return `<span class="wcard ${c}${big ? ' large' : ''}"><span class="imp"><b>${h}</b>${s[1]}</span><span class="word">Wrestling</span><span class="faces">${print(a)}${print(b)}<em>vs</em></span><span class="names"><b>${big ? nice(a) : bill(a)}</b><b>${big ? nice(b) : bill(b)}</b></span>${big ? `<span class="prel">${d.b.slice(1).map((x) => `<b>${nm(x[0])} <em>vs</em> ${nm(x[1])}</b>`).join('')}</span>` : `<small>${q[d.b.length - 1]} other bouts</small>`}<span class="adm">Admission ${d.price}</span></span>`;
  };
  const windows = (d, skip) => d.stops.map((s, k) => (k === skip ? '' : `<button class="win" data-k="${k}">${card(d, s)}<span class="under">${level() === 'champion' ? '' : `<b>${s[2]}<small> expected</small></b>`}<span class="${s[4] > 0 ? 'good' : 'bad'}">${s[3]}</span></span></button>`)).join('');

  function pad(w) {
    const d = w[side] ?? w.road, est = level() !== 'champion', two = w.big && w.road;
    const row = (x, k) => {
      const [a, b, f, min, lo, hi, now, after, sp, mark] = x, end = after < now, said = f === 'DQ' ? 'by DQ' : f;
      return `<li><button class="${k ? '' : 'first'}${est ? '' : ' plain'}"><span class="who">${head(a)}${head(b, 'lost')}</span><span class="call"><b><i class="ring">${sh(a)}</i> over ${sh(b).replace(/^The /, 'the ')}</b><small>${said}, ${min} minutes</small></span><i class="pencil">${mark && (est || !/climb|gain/.test(mark)) ? mark : mark && !est && /^ends/.test(mark) ? 'ends it' : ''}</i>
        ${est ? `<span class="st" title="How good">${q.star(lo).replace('★', '')}–${q.star(hi)}</span><span class="ht2" title="Heat"><span>${now.toFixed(2)} → <b>${after.toFixed(2)}</b></span><i class="${end ? 'down' : 'upw'}" style="--a:${at(Math.min(now, after)) * 100}%;--b:${at(Math.max(now, after)) * 100}%"></i></span><span class="sp" title="Drawing Power">${sp > 0 ? `+${sp}` : sp < 0 ? `−${-sp}` : '0'}</span>` : ''}</button></li>`;
    };
    return `<section class="pad" aria-label="Your notes"><div class="bind"><h2>Your notes</h2>${two ? `<span class="tabs" role="group"><button data-s="big" aria-pressed="${side === 'big'}">Saturday</button><button data-s="road" aria-pressed="${side === 'road'}">On the road</button></span>` : ''}</div>
      ${est ? '<p class="cols"><span>Who wins</span><span></span><span>How good</span><span>Heat</span><span>Drawing Power</span></p>' : ''}<ul>${d.b.map(row).join('')}</ul>
      ${d.mic ? `<p class="mic"><b>On the microphone</b> ${d.mic.map(([a, b]) => `${sh(a)} on ${sh(b)}`).join(', ')}.</p>` : ''}
      <p class="sum">${(est ? d.foot : d.known).map((x) => `<b>${x}</b>`).join('')}</p></section>`;
  }
  const ad = () => `<button class="ad"><span class="from">In Friday’s Courier</span><span class="paper"><b>Wrestling</b><i>Saturday Night, 8:30</i><u>Memorial Hall</u><strong>Count G. von Brandenhoff<br><small>vs.</small> Buster Barlow</strong><i>Five other bouts</i><span>General admission $1.50. Doors open 7:30.</span></span></button>`;

  window.HOMEPAGE = {
    set(w) { wk = w; side = w === 8 ? 'big' : 'road'; stop = 0; },
    draw() {
      const w = WEEKS[wk] ?? WEEKS[8], d = w.big;
      $('#v-home').innerHTML = `<div class="top"><h1>${w.head}</h1><p>${w.line}</p><span class="grow"></span><button class="sec">Change the card</button><button class="cta">Approve &amp; run</button></div><p class="undo"><button class="lk">${w.undo}</button></p>
        <div class="wall ${d ? 'sat' : 'five'}"><div class="shop">${d ? poster(d) + ad() : `<button class="win one">${card(w.road, w.road.stops[stop], true)}</button><p class="under solo">${level() === 'champion' ? '' : `<b>${w.road.stops[stop][0]}: ${w.road.stops[stop][2]}<small> expected</small></b>`}<span class="${w.road.stops[stop][4] > 0 ? 'good' : 'bad'}">${w.road.stops[stop][3]}</span></p>`}</div>
        <div class="mine">${pad(w)}<div class="street"><div class="hd"><h2>${d ? 'In the windows this week' : 'The other windows'}</h2><i></i><span>Press a town</span></div><div class="wins">${windows(w.road, d ? -1 : stop)}</div></div></div></div>`;
    },
  };
  document.addEventListener('click', (e) => {
    const t = e.target.closest('#v-home [data-s]'), k = e.target.closest('#v-home .win[data-k]');
    if (t) side = t.dataset.s; else if (k && !WEEKS[wk].big) stop = Number(k.dataset.k); else return;
    window.HOMEPAGE.draw();
  });
  void bust; void P;
})();

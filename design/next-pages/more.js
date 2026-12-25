/* Two more pages: the promotion's own file, and where the game's ticket goes. Facts are the same career's (data.js, README.md). */
/* global P, HALLS */
window.MORE = ({ STOPS, num, when, nm, head, bust, sh }) => {
  const $ = (q, e = document) => e.querySelector(q);
  // The promotion's mark: one drawing, with less on it when it's small. Its colors and letters are the promotion's own.
  const seal = (size, id) => (size < 72
    ? `<svg class="seal" width="${size}" height="${size}" viewBox="0 0 100 100" role="img" aria-label="Port Quinlan Wrestling"><circle cx="50" cy="50" r="49" fill="#1c2742"/><circle cx="50" cy="50" r="44" fill="none" stroke="#f1e8d4" stroke-width="3"/><circle cx="50" cy="50" r="38" fill="#8c2b2e"/><text x="50" y="64" text-anchor="middle" font-family="BSD" font-weight="900" font-size="40" fill="#f8ecd0">PQW</text></svg>`
    : `<svg class="seal" width="${size}" height="${size}" viewBox="0 0 400 400" role="img" aria-label="Port Quinlan Wrestling"><defs><path id="${id}t" d="M200 200 m-158 0 a158 158 0 0 1 316 0"/><path id="${id}b" d="M200 200 m-172 0 a172 172 0 0 0 344 0"/></defs>
      <circle cx="200" cy="200" r="198" fill="#1c2742"/><circle cx="200" cy="200" r="190" fill="none" stroke="#f1e8d4" stroke-width="4"/><circle cx="200" cy="200" r="138" fill="#8c2b2e" stroke="#f1e8d4" stroke-width="5"/>
      <g font-family="BSD" font-weight="800" font-size="36" letter-spacing="3.2" fill="#f1e8d4"><text text-anchor="middle"><textPath href="#${id}t" startOffset="50%">PORT QUINLAN WRESTLING</textPath></text><text text-anchor="middle" font-size="29"><textPath href="#${id}b" startOffset="50%">SINCE 1946</textPath></text></g>
      <path d="M170 116h60l58 116H112Z" fill="#e0ae4d" opacity=".32"/><path d="M197 62h6v22h-6Z" fill="#f1e8d4"/><path d="M160 118c0-24 18-36 40-36s40 12 40 36Z" fill="#e0ae4d"/><path d="M168 118h64c-6 12-20 16-32 16s-26-4-32-16Z" fill="#fff6dc"/>
      <text x="200" y="262" text-anchor="middle" font-family="BSD" font-weight="900" font-size="128" fill="#f8ecd0">PQW</text><path d="M96 286h208M120 302h160" stroke="#e0ae4d" stroke-width="5"/></svg>`);

  // ---- 7. the company -----------------------------------------------------------------
  const nights = Object.entries(HALLS).flatMap(([t, h]) => h.nights.map((n) => ({ t, week: n[0], day: n[1], paid: n[2], seats: n[3], a: n[6], b: n[7], stars: n[10] })));
  const id = (name) => Object.keys(P).find((i) => P[i].n === name), town = (t) => STOPS.find((s) => s.id === t).n;
  const bestOne = nights.slice().sort((x, y) => y.stars - x.stars || x.week - y.week)[0], most = nights.slice().sort((x, y) => y.paid - x.paid || x.week - y.week)[0];
  const men = Object.keys(P).filter((i) => P[i].p).sort((a, b) => P[b].p - P[a].p), top = men[0];
  const stars = (x) => '★'.repeat(Math.floor(x)) + ({ 0.25: '¼', 0.5: '½', 0.75: '¾' }[x % 1] ?? '');
  function company() {
    $('#v-company').innerHTML = `<div class="letter">
      <header><div class="who">${seal(148, 'lh')}<div><h1>Port Quinlan Wrestling</h1><p class="since">Promoting wrestling on the Tidewater Circuit since 1946</p></div></div>
        <dl class="officers">${[['Hank Abbott', 'Promoter'], ['Karl Colter', 'Booker'], ['Fred Becker', 'Announcer'], ['Vera Pryce', 'Bookkeeper']].map(([n, j]) => `<div><dt>${n}</dt><dd>${j}</dd></div>`).join('')}</dl></header>
      <div class="row5">${STOPS.map((s, i) => { const n = HALLS[s.id].nights.at(-1), full = n[2] === n[3];
        return `<button data-stop="${i}"><img alt="" src="img/m-${s.id}.webp"><b>${s.n}</b><span>${s.every === 'Mondays and big Saturdays' ? 'Mondays, big Saturdays' : s.every}</span><i class="house ${full ? 'full' : ''}"><u style="width:${100 * n[2] / n[3]}%"></u></i><span>${full ? `Sold out, ${num(n[3])}` : `${num(n[2])} of ${num(n[3])}`}</span></button>`; }).join('')}</div>
      <p class="hist">PQW made its name on weeknight cards in five towns. In the smaller halls, the same fans sit ringside every week and remember who cheated whom. Port Quinlan gets the big Saturday cards, and the Lamplight Classic is where the promotion settles its biggest score of the year.</p></div>
    <div class="wall">
      <figure class="frame"><button data-soon="${nm(top)}’s file"><span class="ph one">${bust(top)}</span></button><figcaption><em>Biggest draw</em><b>${sh(top)}</b><span>${P[top].p} Drawing Power</span></figcaption></figure>
      <figure class="frame"><button data-soon="That night’s paper"><span class="ph two">${bust(id(bestOne.a))}${bust(id(bestOne.b))}</span></button><figcaption><em>Best match</em><b>${sh(id(bestOne.a))} and ${sh(id(bestOne.b))}</b><span><i class="st">${stars(bestOne.stars)}</i> ${town(bestOne.t)}, ${when(bestOne.week, bestOne.day)}</span></figcaption></figure>
      <figure class="frame hallf"><button data-stop="${STOPS.findIndex((s) => s.id === most.t)}"><span class="ph hallp"><img alt="" src="img/h-${most.t}.webp"></span></button><figcaption><em>Biggest crowd</em><b>${num(most.paid)} paid</b><span>${town(most.t)}, ${when(most.week, most.day)}, and every show there since</span></figcaption></figure>
      <figure class="poster"><div><small>Port Quinlan Memorial Hall</small><strong>Lamplight<br>Classic</strong><span>Saturday, December 20</span></div><figcaption><em>Next</em><b>42 weeks to go</b><span>Where the year’s grudge gets settled</span></figcaption></figure>
      <div class="men"><p><b>Fourteen men on the payroll</b><span>Press a face for his file</span></p><div>${men.map((i) => `<button data-soon="${nm(i)}’s file" title="${nm(i)}">${head(i)}</button>`).join('')}</div></div>
    </div>
    <aside class="marks"><div><p><b>Today, two marks at once</b></p><span class="old1">PQW</span><span class="old2">PQW</span></div><div><p><b>Drawn: one, at every size</b></p>${seal(80, 'mk')}${seal(48)}${seal(30)}</div>
      <p class="note">It takes the promotion’s own colors and letters, so a company you open yourself gets one too. Once there’s a belt, the champion takes the first frame.</p><button class="sec" data-v="map">The circuit</button></aside>`;
  }

  // ---- 8. the ticket ------------------------------------------------------------------
  const holes = (x, y0, n, step, r, fill) => Array.from({ length: n }, (_, i) => `<circle cx="${x}" cy="${y0 + i * step}" r="${r}" fill="${fill}"/>`).join('');
  // Under about 24 px the edge holes close up, so the small one keeps a notch on each side and a bigger P.
  const tick = (size, back = '#14203c', round = 0) => (size <= 24
    ? `<svg width="${size}" height="${size}" viewBox="0 0 32 32" aria-hidden="true"><path d="M1 4h30v8.6a3.6 3.6 0 0 0 0 6.8V28H1v-8.6a3.6 3.6 0 0 0 0-6.8Z" fill="#f4e8cf"/><rect x="4.6" y="6.4" width="22.8" height="19.2" fill="#b5372c"/><text x="16" y="25" text-anchor="middle" font-family="BSD" font-weight="900" font-size="23" fill="#fff6e2">P</text></svg>`
    : `<svg width="${size}" height="${size}" viewBox="0 0 512 512" aria-hidden="true"><rect width="512" height="512" rx="${round}" fill="${back}"/><g transform="rotate(-10 256 256)"><rect x="62" y="106" width="388" height="300" fill="#f4e8cf"/>${holes(62, 130, 7, 42, 13, back)}${holes(450, 130, 7, 42, 13, back)}<rect x="96" y="130" width="320" height="252" fill="#b5372c"/><text x="256" y="378" text-anchor="middle" font-family="BSD" font-weight="900" font-size="306" fill="#f4e8cf">P</text></g></svg>`);
  let torn = false, loading = 0, timer = 0;
  const wide = () => `<button class="wide ${torn ? 'torn' : ''}" id="tear" aria-label="${torn ? 'Put the ticket back' : 'Press any key'}"><span class="main"><b>PAYOFF</b></span><span class="stub"><b>${torn ? 'Admit one' : 'Press any key'}</b></span></button>`;
  function ticket() {
    $('#v-ticket').innerHTML = `<div class="door"><img alt="" src="img/title.webp">${wide()}<p>${torn ? 'The stub comes off, and the walk to the Armory begins. Press again to put it back.' : 'The first thing you see. Press it: somebody at the door tears your ticket.'}</p></div>
    <div class="uses">
      <section><h2>The browser tab</h2><div class="tabs"><span class="tab"><i class="p0">P</i>Payoff<s>today</s></span><span class="tab on">${tick(16)}Payoff<s>drawn</s></span></div><p class="note">At 16 pixels it keeps one notch a side and a bigger P.</p></section>
      <section><h2>A phone’s home screen</h2><div class="phone"><span></span><span class="app">${tick(62, '#14203c', 112)}<small>Payoff</small></span><span></span></div><p class="note">There’s no icon for this today, so a phone uses a picture of the page.</p></section>
      <section class="send"><h2>When somebody sends the link</h2><div class="card"><div class="og"><img alt="" src="img/title.webp"><span class="mini"><b>PAYOFF</b></span><em>Every feud. Every card. Every crowd.</em></div><p><b>Payoff · a wrestling promotion sim</b><small>payoffwrestling.com</small></p></div></section>
      <section><h2>While it loads</h2><button class="load" id="load" aria-label="Show it loading">${tick(74)}<span class="punch">${Array.from({ length: 8 }, (_, i) => `<i class="${i < loading ? 'on' : ''}"></i>`).join('')}</span></button><p class="note">A hole for each part of the hall that’s ready. Only if you’d wait more than a second. Press to see it.</p></section>
      <section><h2>Credits and About</h2><div class="cred"><span class="mini"><b>PAYOFF</b></span><p>AI wrote Payoff’s code, painted its pictures and made its music. A person decided what the game should be, tested it and chose what stayed.</p></div><p class="note">The same ticket heads both pages, over the words already there.</p></section>
    </div>`;
  }
  document.addEventListener('click', (e) => {
    const t = e.target.closest('button'); if (!t) return;
    if (t.id === 'tear') { torn = !torn; ticket(); $('#tear').focus({ preventScroll: true }); }
    if (t.id === 'load') { clearInterval(timer); loading = 0; ticket(); $('#load').focus({ preventScroll: true }); timer = setInterval(() => { loading++; const x = document.querySelectorAll('.punch i'); if (!x.length || loading > 8) return clearInterval(timer); x[loading - 1].classList.add('on'); }, 260); }
    if (t.dataset.soon) { const old = $('.toast'); if (old) old.remove(); document.body.insertAdjacentHTML('beforeend', `<p class="toast" role="status">Opens ${t.dataset.soon}</p>`); setTimeout(() => $('.toast')?.remove(), 1800); }
  });
  return { company, ticket };
};

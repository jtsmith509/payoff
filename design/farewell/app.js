const $ = (s, r = document) => r.querySelector(s), STEPS = ['The last paper', 'The wall', 'Everybody', 'The lights', 'To keep'];
let who = LONG, at = 0, timers = [];
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const img = (n, alt = '') => `<img src="img/${n}.webp" alt="${alt}">`;

const views = [
  () => { const p = who.paper; return `<article class="paper">
    <div class="mast"><span>${p.day}</span><h1>The Port Quinlan Courier</h1><span>${who.price}</span></div>
    <p class="over">${p.over}</p><h2>${p.head}</h2>
    <div class="cols"><div class="pic"><figure>${img(p.pic, p.cap)}<figcaption>${p.cap}</figcaption></figure><div class="box"><h3>${p.box[0]}</h3><p>${p.box[1]}</p></div></div>
      <div class="lead">${p.lead.map((x) => `<p>${x}</p>`).join('')}</div>
      <div class="side">${p.side.map(([h, t, l]) => `<section><h3>${h}</h3><p>${t}</p><button class="rec">${l} ›</button></section>`).join('')}</div></div>
  </article>`; },
  () => `<section class="wall ${who.wall.length === 1 ? 'one' : ''}"><h2 class="sr">The office wall</h2><div class="hang">${Array.from({ length: 8 }, (_, i) => {
    const f = who.wall[i];
    return f ? `<button class="frame" data-f="${i}" style="--i:${i}"><span class="wood">${img(f.pic)}</span><span class="plate">${f.y}</span><span class="tag"><b>${f.t}</b><small>${f.s}</small></span></button>` : '<span class="nail" aria-hidden="true"></span>';
  }).join('')}</div></section>`,
  () => { const p = who.people, b = p.booker; return `<section class="crew"><div class="big">${p.big.map(([i, n, y, c, l]) => `<button class="who">${img(i)}<span class="wt"><b>${n}</b><em>${y} · ${c} matches</em><span>${l}</span></span></button>`).join('')}</div>
    <div class="small">${p.small.map(([i, n, c]) => `<button class="mini">${img(i)}<b>${n}</b><em>${c}</em></button>`).join('')}</div>
    ${p.rest ? `<p class="rest">${p.rest} <button class="lnk">All forty ›</button></p>` : ''}
    <div class="booker">${img(b.pic)}<div><p class="say">“${b.words}”</p><p class="by">${b.name}<em>${b.role}</em></p></div></div></section>`; },
  () => `<section class="lights"><div class="sign" id="sign">${img('marquee-close')}${img('marquee-close-ladder')}${img('marquee-close-crate')}<div class="face">${who.marquee.map((l, r) => `<p class="ln l${r}" aria-label="${l}">${[...l].map((c, i) => c === ' ' ? '<i class="sp"></i>' : `<i>${c}</i>`).join('')}</p>`).join('')}</div><span class="dark"></span></div><p class="after" id="after"></p></section>`,
  () => { const k = who.keep; return `<section class="keep"><article class="sheet"><p class="k-top">The whole of it</p><h2>${who.name}</h2><p class="k-span">${k.span}</p>
    <table><thead><tr>${k.cols.map((c) => `<th scope="col">${c}</th>`).join('')}</tr></thead><tbody>${k.rows.map((r) => `<tr>${r.map((c, i) => i ? `<td data-h="${k.cols[i]}">${c}</td>` : `<th scope="row">${c}</th>`).join('')}</tr>`).join('')}</tbody></table>
    ${k.did ? `<div class="did">${k.did.map(([h, t]) => `<section><h3>${h}</h3><p>${t}</p></section>`).join('')}</div>` : ''}
    <dl>${k.foot.map(([n, l]) => `<div><dt>${l}</dt><dd>${n}</dd></div>`).join('')}</dl></article>
    <div class="acts"><p>Kept in Load Game, with the last paper and the wall.</p><button class="sec">Save it as a picture</button><button class="sec">Print it</button><button class="sec">Open the archive</button><button class="sec">Export the career</button></div></section>`; },
];
const NEXT = () => ['Look at the wall', 'Say goodbye to everybody', 'Turn out the lights', 'Take the page with you', 'Start a new promotion'];

function takeDown() {
  const sign = $('#sign'), out = $('#after'); if (!sign) return;
  const letters = [...sign.querySelectorAll('.l1 i:not(.sp)'), ...sign.querySelectorAll('.l0 i:not(.sp)')];
  const done = () => { sign.classList.add('out'); out.innerHTML = `${who.name}, ${who.keep.span}. <button class="lnk" id="again">Watch it again</button>`; $('#again').onclick = () => show(3); };
  if (still()) { letters.forEach((l) => l.classList.add('down')); done(); return; }
  // Each letter falls into the crate at the foot of the ladder.
  const box = sign.getBoundingClientRect(), each = Math.min(150, 5200 / letters.length);
  letters.forEach((l, i) => { const b = l.getBoundingClientRect(); l.style.setProperty('--dx', `${box.left + box.width * (.185 + (i % 5) * .014) - b.left}px`); l.style.setProperty('--dy', `${box.top + box.height * .8 - b.top}px`); l.style.setProperty('--r', `${(i * 47) % 90 - 45}deg`); });
  letters.forEach((l, i) => timers.push(setTimeout(() => l.classList.add('down'), 1300 + i * each)));
  timers.push(setTimeout(done, 1300 + letters.length * each + 900));
}
function show(n) {
  timers.forEach(clearTimeout); timers = []; at = n;
  $('#stage').innerHTML = views[n](); $('#stage').className = 's' + n; scrollTo(0, 0);
  $('.dots').innerHTML = STEPS.map((s, i) => `<li><button data-s="${i}"${i === n ? ' aria-current="step"' : ''}>${s}</button></li>`).join('');
  document.querySelectorAll('[data-c]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.c === who.key)));
  $('#next').textContent = NEXT()[n]; $('#skip').hidden = n > 3; $('#foot').textContent = n === 2 ? who.people.booker.why : n === 1 && who === SHORT ? 'One frame for every year it lasted. The other nails were already in.' : '';
  if (n === 3) takeDown();
  history.replaceState(null, '', `#${who.key}-${n}`);
}
addEventListener('click', (e) => {
  const c = e.target.closest('[data-c]'), s = e.target.closest('[data-s]'), f = e.target.closest('[data-f]');
  if (c) { who = c.dataset.c === 'long' ? LONG : SHORT; show(0); }
  if (s) show(Number(s.dataset.s));
  if (f) { const w = who.wall[f.dataset.f], d = $('#night'); d.innerHTML = `${img(w.pic)}<div class="nt"><p class="when">${w.d[0]}</p><h2>${w.t}</h2><p class="when">${w.d[1]}</p><p>${w.d[2]}</p><div class="nb"><button class="sec">Read that night’s paper</button><button class="cta" id="shut">Back to the wall</button></div></div>`; d.showModal(); $('#shut').onclick = () => d.close(); }
});
$('#night').addEventListener('click', (e) => { if (e.target === e.currentTarget) e.currentTarget.close(); });
$('#next').onclick = () => { if (at === 4) { who = LONG; show(0); } else show(at + 1); };
$('#skip').onclick = () => show(4);
const [h, n] = location.hash.slice(1).split('-'); who = h === 'short' ? SHORT : LONG; show(Number(n) || 0);

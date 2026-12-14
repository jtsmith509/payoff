// Home-screen mockup: same layout, two looks. Reads window.__hmArt (data URIs). Sets window.__hmBuild(look).
(() => {
  const A = window.__hmArt;
  const spark = (pts, w = 120, h = 34) => {
    const mx = Math.max(...pts), mn = Math.min(...pts);
    const xy = pts.map((v, i) => `${(i / (pts.length - 1)) * w},${h - 3 - ((v - mn) / (mx - mn || 1)) * (h - 6)}`).join(' ');
    return `<svg class="hm-spark" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true"><polyline points="${xy}" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${w}" cy="${xy.split(' ').pop().split(',')[1]}" r="3" fill="currentColor"/></svg>`;
  };
  const cols = (vals, w = 132, h = 40) => {
    const mx = Math.max(...vals), bw = w / vals.length;
    return `<svg class="hm-cols" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true">${vals.map((v, i) => { const bh = Math.max(3, (v / mx) * (h - 2)); return `<rect x="${i * bw + 1.5}" y="${h - bh}" width="${bw - 3}" height="${bh}" rx="2" class="${i === vals.length - 1 ? 'now' : ''}"/>`; }).join('')}</svg>`;
  };
  const up = (t) => `<b class="hm-up">${t}<span>▲</span></b>`;
  const navItems = [['Home', '⌂', 1], ['Card', '▤'], ['Roster', '☺'], ['Feuds', '⚔'], ['Circuit', '◎'], ['Books', '▥'], ['Inbox', '✉', 0, 3], ['Office', '☖']];
  const nav = navItems.map(([n, ic, on, badge]) => `<a class="hm-tab${on ? ' on' : ''}"><i>${ic}</i><span>${n}</span>${badge ? `<em>${badge}</em>` : ''}</a>`).join('');
  const phoneNav = [['Home', '⌂', 1], ['Card', '▤'], ['Roster', '☺'], ['Feuds', '⚔'], ['More', '☰', 0, 3]].map(([n, ic, on, badge]) => `<a class="hm-tab${on ? ' on' : ''}"><i>${ic}</i><span>${n}</span>${badge ? `<em>${badge}</em>` : ''}</a>`).join('');

  window.__hmBuild = (look) => `
<div id="hm" class="lk-${look}" style="--stock:url(${A.stock})">
  <header class="hm-top">
    <div class="hm-brand"><span class="hm-crest">HCW</span><div><b>Harbor City Wrestling</b><small>Week 40 · Sept. 29–Oct. 4, 1952</small></div></div>
    <div class="hm-stats">
      <div class="hm-stat"><small>Cash</small><b>$98,557</b></div>
      <div class="hm-stat"><small>Prestige</small>${up('C+')}</div>
      <div class="hm-stat hm-hide-s"><small>Lamplight Classic</small><b>12 wk</b></div>
    </div>
    <button class="hm-run hm-run-top">Run the week <span>▶</span></button>
  </header>
  <nav class="hm-nav">${nav}</nav>
  <main class="hm-grid">
    <section class="hm-hero" style="--bg:url(${A.arena})">
      <div class="hm-hero-kick"><span>Saturday night</span> Oct. 4 · Harbor City arena · 4,000 seats</div>
      <div class="hm-face">
        <figure><img src="${A.baron}" alt=""><figcaption><small>Heel · Power</small><b>Baron Helmut von Rosenau</b></figcaption></figure>
        <div class="hm-vs">VS</div>
        <figure><img src="${A.harv}" alt=""><figcaption><small>Face · Power</small><b>Harv Hogan</b></figcaption></figure>
      </div>
      <div class="hm-hero-foot">
        <div class="hm-chips">
          <div><small>Feud heat</small>${up('1.56')}</div>
          <div><small>Tickets</small><b>$1.75</b></div>
          <div><small>Forecast</small><b>2,754 – full</b></div>
        </div>
        <div class="hm-acts"><button class="hm-btn ghost">Let the booker finish</button><button class="hm-btn main">Book the card</button></div>
      </div>
    </section>
    <aside class="hm-calls">
      <h2>This week's calls <em>3</em></h2>
      <article class="hm-call">
        <img src="${A.baronHead}" alt="">
        <div><b>The Baron wants a raise</b><p>Short 8 weeks of pay. He's your top draw.</p>
        <div class="hm-mini"><button class="hm-btn small main">Give the raise</button><button class="hm-btn small ghost">Hold</button></div></div>
      </article>
      <article class="hm-call">
        <i class="hm-ic">$</i>
        <div><b>December budget</b><p>Nothing set for the Lamplight Classic yet.</p>
        <div class="hm-mini"><button class="hm-btn small ghost">Open</button></div></div>
      </article>
      <article class="hm-call">
        <i class="hm-ic">¢</i>
        <div><b>Ticket prices</b><p>Road $1.75 · Saturday $1.75. The office's picks.</p>
        <div class="hm-mini"><button class="hm-btn small ghost">Keep</button><button class="hm-btn small ghost">Change</button></div></div>
      </article>
    </aside>
    <section class="hm-tile hm-star">
      <h3>Top star</h3>
      <div class="hm-row"><img src="${A.baronHead}" alt=""><div><b class="hm-name">The Baron</b><div class="hm-big">678</div><small>Star Power</small> ${up('+24')}</div></div>
      ${spark([540, 556, 571, 590, 602, 611, 633, 640, 654, 678])}
    </section>
    <section class="hm-tile hm-feud">
      <h3>Hottest feud</h3>
      <div class="hm-pair"><img src="${A.wes}" alt=""><span>vs</span><img src="${A.lefty}" alt=""></div>
      <b class="hm-name">Wes Oakes vs Lefty Graves</b>
      <div class="hm-heat"><i style="width:66%"></i></div><small>Heat 1.65</small> ${up('+0.4')}
    </section>
    <section class="hm-tile hm-gate">
      <h3>The gate</h3>
      <div class="hm-big">$12,057</div><small>a week, lately</small> ${up('6%')}
      ${cols([9.1, 10.2, 9.8, 11.0, 10.6, 11.4, 11.9, 12.1])}
    </section>
    <section class="hm-tile hm-classic">
      <h3>Lamplight Classic</h3>
      <img class="hm-belt" src="${A.belt}" alt="">
      <div class="hm-big">12 <small>weeks</small></div>
      <p>No headliner yet. Two feuds could carry it.</p>
      <button class="hm-btn small ghost">Plan December</button>
    </section>
    <section class="hm-tile hm-courier">
      <h3>The Courier</h3>
      <img class="hm-photo" src="${A.ring}" alt="">
      <b class="hm-head">Hogan: “The Baron's reign ends Saturday”</b>
    </section>
  </main>
  <div class="hm-phonebar"><button class="hm-run">Run the week <span>▶</span></button><nav>${phoneNav}</nav></div>
</div>`;
})();

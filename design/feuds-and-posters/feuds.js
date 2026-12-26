// The Feuds tab, drawn. Every heat, result, crowd and date comes from one played career (see README.md).
(() => {
  const { $, q, nm, sh, head, bust, day, sat, monday, level } = window.K;
  const F = window.FEUDS, blind = () => level() === 'champion';
  const TITLE = { size: 'Cut Him Down to Size', last: 'Last Word', guard: 'The Old Guard' };
  const BIG = [4, 8, 12, 17, 21, 25];
  // What each running feud says in the two weeks shown. `fc`: where Karl would settle it and how hot he has it by then.
  const NOW = {
    8: {
      next: 8, feuds: [
        { k: 'count-barlow', kind: 'last', want: 'A clean finish settles it, whoever wins.', last: 'Last week Barlow took it two falls to one, the third one dirty.', stale: 11, fc: [8, 3.03], ready: 1, on: 'Main event all week and on Saturday',
          h: 'Settle it Saturday', p: 'The crowd tires of it the week of March 10. The big show after this one is March 22.', act: 'See Saturday’s match' },
        { k: 'baker-glad', kind: 'size', want: 'The crowd wants to see Baker beat him clean.', last: 'Last week they went the 20-minute limit. Nobody has won in four weeks.', stale: 14, fc: [12, 3.34], ready: 1, on: 'Semi-final all week and on Saturday',
          h: 'Save it for March 22', p: 'It’s still climbing. Until that night, nobody wins clean.', more: 'Karl has it at about 3.34 by then.', act: 'See this week’s match' },
        { k: 'sam-wilder', kind: 'size', want: 'The crowd wants to see Wade beat him clean.', last: 'Last week Wade beat him dirty.', stale: 11, fc: [8, 1.75], ready: 1, on: 'Third match all week and on Saturday',
          h: 'Settle it Saturday', p: 'The crowd tires of it the week of March 10. The big show after this one is March 22.', act: 'See Saturday’s match' },
        { k: 'ernie-cobra', kind: 'last', want: 'A clean finish settles it, whoever wins.', last: 'They went the 30-minute limit two weeks ago and haven’t met since.', stale: 16, fc: [12, 2.12], ready: 0, on: 'Not booked this week',
          h: 'Put them back on the card', p: 'They aren’t booked this week. An argument needs a promo between them most weeks.', act: 'Book this feud', go: 1 },
        { k: 'pruitt-bruno', kind: 'guard', want: 'The crowd wants to see Bruno beat him clean.', last: 'Pruitt has won every time, and every time clean.', stale: 17, fc: [17, 2.19], ready: 0, on: 'Opener all week and on Saturday',
          h: 'Keep Bruno waiting', p: 'His clean win is the finish. The first night it could come is March 22.', act: 'See this week’s match' }],
      settled: [], leads: [['C0017', 'C0021', 'Their styles fit: Wade should make Jansen’s comeback land.', '2–3¼★'], ['C0014', 'C0021', 'Power against speed.', '1½–2½★']],
    },
    14: {
      next: 17, feuds: [
        { k: 'wade-barlow', kind: 'size', want: 'The crowd wants to see Barlow beat him clean.', last: 'Last week Wade took it two falls to one in all five towns, the third one dirty.', stale: 20, fc: [17, 3.18], ready: 1, on: 'Not booked yet this week',
          h: 'Save it for April 26', p: 'It’s ready now, and still climbing. Until that night, nobody wins clean.', more: 'Karl has it at about 3.18 by then.', act: 'Book this feud', go: 1 },
        { k: 'count-baker', kind: 'size', want: 'The crowd wants to see Baker beat him clean.', last: 'Last week they went the 20-minute limit in all five towns.', stale: 21, fc: [21, 3.73], ready: 0, on: 'Not booked yet this week',
          h: 'Give it one more week', p: 'Four weeks together and it’s ready to settle. This one has had three.', act: 'Book this feud', go: 1 },
        { k: 'wilder-pruitt', kind: null, want: '', last: 'Wilder beat him clean two weeks ago in Port Quinlan. They haven’t met since.', stale: 22, fc: [21, 1.53], ready: 0, on: 'Not booked yet this week',
          h: 'Say what it’s about', p: 'It has heat and no story. Give it one, or let it go.', act: 'Pick a story', go: 1, alt: 'Let it go' }],
      settled: [
        ['ernie-cobra', 'C0022', 'C0024', 12, 'Ran The Iron Cobra out of town in 19 minutes.'],
        ['count-barlow', 'C0016', 'C0028', 8, 'Beat Barlow clean in 31 minutes.'],
        ['baker-glad', 'C0018', 'C0030', 8, 'Beat The Gladiator clean after four weeks of draws.'],
        ['sam-wilder', 'C0006', 'C0009', 8, 'Beat Professor Wilder clean.']],
      leads: [['C0006', 'C0030', 'Already at 1.11, and nobody has declared it.', '2–3¼★', 'Already warm, and nobody has declared it.'], ['C0022', 'C0030', 'The best match among the men who are free.', '2¼–3¼★']],
    },
  };
  let week = 14, main = null, spot = null, table = false;
  const wk = () => NOW[week === 'none' ? 14 : week], num = () => (week === 'none' ? 14 : week);
  const rowsOf = (x) => F[x.k].rows.filter((r) => r.w < num() && !r.end), heatOf = (x) => rowsOf(x).at(-1).h, idle = (x) => rowsOf(x).at(-1).w < num() - 1;
  const prevOf = (x) => rowsOf(x).at(-1).from;
  // The game's own letter for heat: fifteen even bands, 6 at the top.
  const grade = (h) => Math.min(100, (100 * Math.log(Math.max(1, h))) / Math.log(6)), BAND = ['F−', 'F', 'F+', 'D−', 'D', 'D+', 'C−', 'C', 'C+', 'B−', 'B', 'B+', 'A−', 'A', 'A+'];
  const letter = (h) => BAND[Math.min(14, Math.floor(grade(h) / (100 / 15)))];
  const moved = (x) => (idle(x) ? 0 : heatOf(x) - prevOf(x));
  const trend = (x) => (idle(x) ? '<span class="dn">▼ cooling</span>' : moved(x) > 0.004 ? `<span class="up">▲${blind() ? ' rising' : ` ${moved(x).toFixed(2)}`}</span>` : '<span class="mute">holding</span>');

  // ---- the gauge: a boiler's brass dial. The bright arc is what last week added.
  const at = (g, r) => { const t = ((-135 + g * 2.7) * Math.PI) / 180; return [60 + r * Math.sin(t), 60 - r * Math.cos(t)].map((v) => v.toFixed(1)); };
  const arc = (a, b, r) => `M${at(a, r)} A${r} ${r} 0 ${(b - a) * 2.7 > 180 ? 1 : 0} 1 ${at(b, r)}`;
  function gauge(x, big) {
    const h = heatOf(x), g = grade(h), p = grade(prevOf(x)), deg = -135 + g * 2.7;
    const marks = ['F', 'D', 'C', 'B', 'A'].map((l, i) => { const [cx, cy] = at(10 + i * 20, 32); return `<text x="${cx}" y="${Number(cy) + 3.6}" text-anchor="middle" font-size="10.5">${l}</text>`; }).join('');
    const ticks = [0, 20, 40, 60, 80, 100].map((v) => `<path d="M${at(v, 40)} L${at(v, 46)}" stroke="#2a2018" stroke-width="1.6"/>`).join('');
    return `<svg class="gauge" viewBox="0 0 120 120" role="img" aria-label="Heat ${blind() ? letter(h) : h.toFixed(2)}${idle(x) ? ', cooling' : ', rising'}">
      <defs><radialGradient id="br" cx=".35" cy=".3" r=".9"><stop offset="0" stop-color="#f6dc92"/><stop offset=".55" stop-color="#b8862f"/><stop offset="1" stop-color="#5b3d12"/></radialGradient></defs>
      <circle cx="60" cy="60" r="58" fill="url(#br)"/><circle cx="60" cy="60" r="51" fill="#f4ecd6" stroke="#4a3210" stroke-width="1.5"/>
      <path d="${arc(80, 100, 43)}" stroke="#c0392f" stroke-width="5" fill="none"/><path d="${arc(0, 100, 46)}" stroke="#2a2018" stroke-width="1" fill="none"/>${ticks}
      ${idle(x) || g - p < 0.6 ? '' : `<path d="${arc(p, g, 43)}" stroke="#e8553f" stroke-width="7" fill="none"/>`}
      <g font-family="BSD" font-weight="800" fill="#2a2018">${big ? marks : ''}</g>
      <g transform="rotate(${deg.toFixed(1)} 60 60)"><path d="M57.6 66 L60 15 L62.4 66 Z" fill="#a32c28"/><circle cx="60" cy="60" r="5.5" fill="#2a2018"/></g>
      <text x="60" y="${big ? 93 : 96}" text-anchor="middle" font-family="BSD" font-weight="900" font-size="${big ? 20 : 27}" fill="#1b1410">${blind() ? letter(h) : h.toFixed(2)}</text></svg>`;
  }

  // ---- the road: every week it has run, who won, and the night it could end
  const what = (r) => (!r.win ? `nobody won in ${r.min} minutes` : `${sh(r.win)} won ${r.falls ? `two falls to ${r.falls.endsWith('0') ? 'none' : 'one'}, the last one ` : ''}${{ clean: 'clean', dirty: 'dirty', dq: 'by disqualification' }[r.f]}`);
  function road(x) {
    const rows = rowsOf(x), n = num(), first = rows[0].w, end = Math.max(x.stale + 0.9, (BIG.find((b) => b > x.stale - 1) ?? 0) + 0.4, x.fc[0] + 0.6), top = Math.max(heatOf(x), blind() ? 0 : x.fc[1]) + 0.28;
    const X = (w) => ((w - first + 0.5) / (end - first + 0.5)) * 100, Y = (h) => 100 - ((h - 1) / (top - 1)) * 82 - 8;
    const pts = []; rows.forEach((r, i) => { if (i && r.w - rows[i - 1].w > 1) pts.push([r.w - 1, r.from]); pts.push([r.w, r.h]); });
    const now = heatOf(x), line = pts.map(([w, h], i) => `${i ? 'L' : 'M'}${X(w)} ${Y(h)}`).join(' '), [lw] = pts.at(-1);
    const sx = X(x.stale) - 50 / (end - first + 0.5), shows = BIG.filter((b) => b >= n && b < end), pick = spot ?? rows.at(-1).w, r = rows.find((v) => v.w === pick) ?? rows.at(-1);
    return `<div class="road"><div class="hd"><h3>${n - first === 1 ? 'One week so far' : `${q[n - first] ?? n - first} weeks so far`}</h3><i></i><span>${day(monday(first))} to now<b class="tip">. Press a face.</b></span></div>
      <div class="plot"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <rect x="${sx}" y="0" width="${100 - sx}" height="100" class="staleband"/>
          <path d="${line} L${X(lw)} 100 L${X(pts[0][0])} 100 Z" class="under"/><path d="M${X(n)} 0 V100" class="today"/>
          ${shows.map((b) => `<path d="M${X(b)} 0 V100" class="show${b === shows.find((s) => x.ready || s > n) ? ' first' : ''}"/>`).join('')}
          ${blind() || x.fc[0] < n ? '' : `<path d="M${X(lw)} ${Y(now)} L${X(x.fc[0])} ${Y(x.fc[1])}" class="maybe"/>`}<path d="${line}" class="hot"/></svg>
        ${rows.map((v) => `<button class="pt${v.w === r.w ? ' on' : ''}${v.big ? ' bigd' : ''}${v.win ? '' : ' two'}" data-wk="${v.w}" style="left:${X(v.w)}%;top:${Y(v.h)}%" aria-pressed="${v.w === r.w}" aria-label="Week ${v.w}, ${day(monday(v.w))}: ${what(v)}">${v.win ? head(v.win) : head(F[x.k].a) + head(F[x.k].b)}</button>`).join('')}
        ${shows.map((b) => `<span class="flag${b === shows.find((s) => x.ready || s > n) ? ' first' : ''}${X(b) > 88 ? ' edge' : ''}" style="left:${X(b)}%">${b === n ? 'This Saturday' : day(sat(b))}</span>`).join('')}
        <span class="stl" style="left:${sx}%">Stale</span><span class="nowl" style="left:${X(n)}%">Now</span></div>
      <p class="cap"><b>${r.big ? day(sat(r.w)) : `Week of ${day(monday(r.w))}`}</b> ${r.big ? `at the big show in ${r.town}` : r.nights === 5 ? 'in all five towns' : `in ${r.nights} towns`}: ${what(r)}. <span class="mute">${q.star(r.st)}${r.big ? ` before ${r.att.toLocaleString('en-US')}` : ` on the last night`}.</span> <button class="lk">Open the match</button></p><p class="quiet"><button class="lk">Take it over from Karl</button><button class="lk">Pin a plan</button><button class="lk">Drop it</button></p></div>`;
  }

  function mainPanel(x) {
    const f = F[x.k], a = f.a, b = f.b, hot = [...wk().feuds].sort((p, r) => heatOf(r) - heatOf(p))[0] === x;
    return `<article class="fmainp" aria-label="${nm(a)} and ${nm(b)}">
      <div class="pair duel"><div>${bust(a)}</div><div class="fl">${bust(b)}</div>${hot ? '<span class="slot">Hottest</span>' : ''}
        <div class="dial">${gauge(x, true)}<p>${trend(x)}</p></div>
        <div class="bill"><b>${nm(a)}</b><em></em><b>${nm(b)}</b></div></div>
      <div class="tell"><div class="story"><h2>${x.kind ? TITLE[x.kind] : 'No story yet'}</h2><p>${x.want ? `${x.want} ` : ''}${x.last}</p><p class="mute on">${x.on}</p></div>
        <div class="todo"><span class="when">This week</span><h2>${x.h}</h2><p>${x.p}${x.more && !blind() ? ` ${x.more}` : ''}</p><div class="acts"><button class="cta">${x.act}</button>${x.alt ? `<button class="sec">${x.alt}</button>` : ''}</div></div></div>
      ${road(x)}</article>`;
  }
  const railCard = (x) => { const f = F[x.k]; return `<button class="rc" data-feud="${x.k}" aria-label="${nm(f.a)} and ${nm(f.b)}: ${x.h}"><span class="two">${bust(f.a)}${bust(f.b).replace('<img', '<img class="flip"')}<i>${gauge(x, false)}</i></span><span class="tx"><b>${sh(f.a)} and ${sh(f.b)}</b><small>${x.kind ? TITLE[x.kind] : 'No story yet'} · ${trend(x)}</small><strong>${x.h}</strong></span></button>`; };
  const settledRow = () => { const s = week === 'none' ? NOW[14].settled : wk().settled; return s.length ? `<section class="done"><div class="hd"><h2>Settled</h2><i></i><span>Press one to open the night</span></div><ul>${s.map(([k, w, l, on, say]) => `<li><button><span class="ph">${bust(w)}${head(l, 'beat')}</span><b>${sh(w)}</b><small>${say}</small><small class="mute">${day(sat(on))} · ${q.star(F[k].rows.at(-1).st)}</small></button></li>`).join('')}</ul></section>` : ''; };
  const leadBox = (wide) => `<section class="leads${wide ? ' wide' : ''}"><div class="hd"><h2>Who’s next?</h2><i></i></div>${wk().leads.map(([a, b, say, st, hush]) => `<button class="ld"><span class="two">${wide ? bust(a) + bust(b).replace('<img', '<img class="flip"') : head(a) + head(b)}</span><span class="tx"><b>${sh(a)} and ${sh(b)}</b><small>${blind() && hush ? hush : say}${blind() ? '' : ` A first match around ${st}.`}</small></span><em>Start</em></button>`).join('')}</section>`;

  function tableView() {
    const rows = [...wk().feuds].sort((p, r) => heatOf(r) - heatOf(p));
    return `<div class="tb"><div class="find"><input type="search" aria-label="Find a wrestler" placeholder="Find a wrestler">${['Ready to settle', 'Going stale', 'On the card', 'Settled'].map((t) => `<button class="chip">${t}</button>`).join('')}</div>
      <table class="rt"><thead><tr><th>Feud</th><th>Heat</th><th>What it’s about</th><th>Weeks</th><th>Could end</th><th>Stale from</th><th>Last time</th><th>This week</th></tr></thead><tbody>${rows.map((x) => { const f = F[x.k], l = rowsOf(x).at(-1); return `<tr><td><button class="nm" data-feud="${x.k}">${head(f.a)}${head(f.b)}<span>${nm(f.a)}<br>${nm(f.b)}</span></button></td><td class="num"><b class="b">${blind() ? letter(heatOf(x)) : heatOf(x).toFixed(2)}</b> ${trend(x)}</td><td>${x.kind ? TITLE[x.kind] : '<span class="dn">No story yet</span>'}</td><td class="num">${rowsOf(x).length}</td><td>${x.ready ? (num() === wk().next ? 'This Saturday' : day(sat(wk().next))) : day(sat(BIG.find((b) => b > num() && b >= (num() === 8 ? 12 : 17))))}</td><td>${day(monday(x.stale))}</td><td>${what(l)[0].toUpperCase() + what(l).slice(1)}</td><td>${x.on}</td></tr>`; }).join('')}</tbody></table></div>`;
  }

  function draw() {
    const n = wk().feuds.length, none = week === 'none', order = [...wk().feuds].sort((p, r) => heatOf(r) - heatOf(p)), x = order.find((v) => v.k === main) ?? order[0];
    $('#v-feuds').innerHTML = `<header class="top"><h1>Feuds</h1><p>${none ? 'Nobody is feuding' : `${q[n]} running`}. The next big show is ${wk().next === num() ? 'this Saturday' : day(sat(wk().next))} in Port Quinlan.</p><span class="grow"></span>
        ${none ? '' : `<button class="sec" id="f-table" aria-pressed="${table}">${table ? 'As pictures' : 'As a table'}</button>`}<button class="cta">Start a feud</button></header>
      ${none ? `<div class="empty">${leadBox(true)}<p class="note">With nobody feuding, the page opens on the best two pairs and one press starts either.</p></div>${settledRow()}`
        : table ? tableView() : `<div class="fgrid">${mainPanel(x)}<aside class="rail${n > 3 ? ' tight' : ''}">${order.filter((v) => v !== x).map(railCard).join('')}${leadBox(false)}</aside></div>${settledRow()}`}`;
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b || !b.closest('#v-feuds')) return;
    if (b.id === 'f-table') { table = !table; draw(); $('#f-table')?.focus(); }
    else if (b.dataset.feud) { main = b.dataset.feud; spot = null; table = false; draw(); window.scrollTo({ top: 0, behavior: 'smooth' }); }
    else if (b.dataset.wk) { spot = Number(b.dataset.wk); draw(); $(`#v-feuds [data-wk="${spot}"]`)?.focus(); }
  });
  window.FEUDPAGE = { draw, set(w) { week = w; main = null; spot = null; table = false; draw(); } };
})();

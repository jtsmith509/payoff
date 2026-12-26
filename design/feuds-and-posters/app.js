// Shared words and the sketch's own switches.
(() => {
  const P = window.PEOPLE, SHORT = { C0004: 'Burke', C0006: 'Sam Wade', C0009: 'Wilder', C0010: 'Pruitt', C0014: 'Novak', C0016: 'Brandenhoff', C0017: 'Otto Wade', C0018: 'Baker', C0021: 'Jansen', C0022: 'Kowalski', C0024: 'The Cobra', C0028: 'Barlow', C0030: 'The Gladiator', C0031: 'Bruno' };
  const MON = ['Jan.', 'Feb.', 'March', 'April', 'May', 'June', 'July', 'Aug.', 'Sept.', 'Oct.', 'Nov.', 'Dec.'];
  let lv = 'veteran', view = 'feuds', wk = 14;
  const stars = (v) => { const w = Math.floor(v), f = { 0: '', 25: '¼', 50: '½', 75: '¾' }[Math.round((v - w) * 100)]; return `${w || !f ? w : ''}${f}★`; };
  const q = Object.assign(['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight'], { star: stars });
  const monday = (w) => new Date(Date.UTC(1951, 11, 31 + (w - 1) * 7)), sat = (w) => new Date(+monday(w) + 5 * 864e5);
  window.K = {
    P, q, monday, sat, $: (s) => document.querySelector(s), level: () => lv,
    nm: (i) => P[i].n.replace(/"([^"]+)"/, '“$1”'), sh: (i) => SHORT[i],
    head: (i, c = '') => `<img class="face ${c}" alt="" src="img/${i}-h.webp">`, bust: (i) => `<img alt="" src="img/${i}-b.webp">`,
    day: (d) => `${MON[d.getUTCMonth()]} ${d.getUTCDate()}`,
  };
  const PAGES = () => (view === 'feuds' ? window.FEUDPAGE : window.HOMEPAGE);
  const paint = () => {
    document.querySelectorAll('.view').forEach((v) => v.classList.toggle('on', v.id === `v-${view}`));
    document.querySelectorAll('.steps [data-v]').forEach((b) => (b.dataset.v === `${view}:${wk}` ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')));
    document.querySelectorAll('.steps [data-lv]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lv === lv)));
    (view === 'feuds' ? window.FEUDPAGE : window.HOMEPAGE).draw();
  };
  document.addEventListener('click', (e) => {
    const b = e.target.closest('.steps button'); if (!b) return;
    if (b.dataset.lv) lv = b.dataset.lv;
    else { const [v, w] = b.dataset.v.split(':'); view = v; wk = w === 'none' ? w : Number(w); PAGES().set(wk); window.scrollTo(0, 0); }
    paint();
  });
  document.addEventListener('DOMContentLoaded', () => { const [v, w, l] = location.hash.slice(1).split(':'); if (v) view = v; if (w) wk = w === 'none' ? w : Number(w); if (l) lv = l; PAGES().set(wk); paint(); });
})();

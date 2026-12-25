const toast = document.getElementById('toast'); let gone;
const tell = (t) => { toast.textContent = t; toast.classList.add('on'); clearTimeout(gone); gone = setTimeout(() => toast.classList.remove('on'), 3200); };
document.addEventListener('click', (e) => { const a = e.target.closest('[data-say]'); if (a) { e.preventDefault(); tell(a.dataset.say); } });
const drawnOnce = new Set(), DRAW = { books, inbox };
function show(v, push) {
  if (!DRAW[v]) v = 'books';
  document.querySelectorAll('.view').forEach((s) => s.classList.toggle('on', s.id === 'v-' + v));
  document.querySelectorAll('.steps button').forEach((b) => (b.dataset.v === v ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')));
  if (!drawnOnce.has(v)) { drawnOnce.add(v); DRAW[v](document.getElementById('v-' + v)); }
  if (push) { try { history.replaceState(null, '', '#' + v); } catch { /* a framed page may refuse */ } scrollTo(0, 0); }
}
document.querySelectorAll('.steps button').forEach((b) => b.addEventListener('click', () => show(b.dataset.v, true)));
document.addEventListener('click', (e) => { const a = e.target.closest('.jump a'); if (a) { e.preventDefault(); document.querySelector(a.getAttribute('href')).scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); } });
addEventListener('hashchange', () => show(location.hash.slice(1)));
show(location.hash.slice(1));

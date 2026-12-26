import type { CloseLines } from '../career-close';
import { h, type Child } from '../dom';
import { count, money, times, type Farewell } from '../farewell';

interface Options {
  name: string; close: CloseLines; archive(): void; download(button: HTMLButtonElement): void;
}

/** Use the same lines as the printed page. Canvas needs neither network access nor an SVG foreignObject. */
function picture(name: string, span: string, lines: string[]) {
  const c = document.createElement('canvas');
  c.width = 1500;
  const ctx = c.getContext('2d')!;
  ctx.font = '26px "Public Sans", sans-serif';
  const wrapped: string[] = [];
  for (const s of lines) {
    let line = '';
    for (const word of s.split(' ')) {
      if (ctx.measureText(line + ' ' + word).width > 1340) { wrapped.push(line); line = ''; }
      line = line ? line + ' ' + word : word;
    }
    wrapped.push(line);
  }
  c.height = 285 + wrapped.length * 40;
  ctx.fillStyle = '#f4ecd6';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.strokeStyle = '#1c2742';
  ctx.lineWidth = 4;
  ctx.strokeRect(24, 24, c.width - 48, c.height - 48);
  ctx.fillStyle = '#a2312a';
  ctx.font = '800 74px "Big Shoulders Display", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(name.toUpperCase(), 750, 116, 1360);
  ctx.fillStyle = '#1c2742';
  ctx.font = '700 32px "Public Sans", sans-serif';
  ctx.fillText(span, 750, 174);
  ctx.textAlign = 'left';
  wrapped.forEach((line, i) => {
    ctx.font = (/^19\d\d /.test(line) ? '700 ' : '') + '26px "Public Sans", sans-serif';
    ctx.fillText(line, 76, 234 + i * 40, 1340);
  });
  const link = document.createElement('a');
  link.href = c.toDataURL('image/png');
  link.download = 'payoff-farewell.png';
  link.click();
}

export function keepPage(f: Farewell, o: Options, open: (title: string, lines: Child) => void) {
  const { close, name } = o;
  const cols = ['Year', f.rows.some(r => r.hasClassic) ? 'The Classic' : 'Biggest house', f.folded ? 'Champion at the close' : 'Champion at year’s end', 'Gate', 'In the bank'];
  const foot = [[count(f.shows.length), 'shows'], [count(f.tickets), 'paid to get in'], [count(f.full), 'full houses'], [count(f.settled), 'feuds settled'], [count(f.people.length), 'wrestlers']];
  const lines: string[] = [];
  const body = f.rows.map(r => {
    const detail = [times(r.shows.length, 'show') + ' · ' + count(r.paid) + ' tickets · profit ' + money(r.profit),
      r.best && 'Best match · ' + r.best + ' official', r.arrived.length && 'In · ' + r.arrived.join(', '), r.left.length && 'Out · ' + r.left.join(', ')].filter(Boolean) as string[];
    const cells = [r.head, r.champion, money(r.gate), money(r.end)];
    lines.push(r.label + ' · ' + r.head + ' · Champion ' + r.champion + ' · Gate ' + cells[2] + ' · Cash ' + cells[3], ...detail, '');
    return [h('tr', {}, h('th', { scope: 'row' }, h('button', { 'aria-label': 'Books for ' + r.label, onclick: () => open(r.label, detail.map(s => h('p', {}, s))) }, r.label)),
      cells.map((s, i) => h('td', { 'data-h': cols[i + 1] }, s))),
      h('tr', { class: 'fw-line' }, h('td', { colspan: 5 }, detail.join(' · ')))];
  });
  if (f.folded) lines.push('What did it · ' + f.loss + f.opened, 'What was working · ' + f.good, '');
  lines.push(foot.map(([n, t]) => n + ' ' + t).join(' · '));
  return h('section', { class: 'fw-keep' }, h('article', { class: 'fw-sheet' }, h('p', {}, 'The whole of it'), h('h2', {}, name), h('p', {}, f.span),
    h('table', {}, h('thead', {}, h('tr', {}, cols.map(x => h('th', { scope: 'col' }, x)))), h('tbody', {}, body)),
    f.folded && h('div', { class: 'fw-did' }, h('section', {}, h('h3', {}, 'What did it'), h('p', {}, f.loss + f.opened)), f.good && h('section', {}, h('h3', {}, 'What was working'), h('p', {}, f.good))),
    h('dl', {}, foot.map(([n, t]) => h('div', {}, h('dt', {}, t), h('dd', {}, n))))),
    h('div', { class: 'fw-acts' }, h('p', {}, 'Kept in Load Game, with the last paper and the wall.'),
      h('button', { class: 'fw-sec', id: 'fw-picture', onclick: () => picture(name, f.span, lines) }, 'Save it as a picture'),
      h('button', { class: 'fw-sec', onclick: () => window.print() }, 'Print it'),
      h('button', { class: 'fw-sec', id: 'close-archive', onclick: o.archive }, 'Open the archive'),
      h('button', { class: 'fw-sec', id: 'close-export', onclick: (e: Event) => o.download(e.currentTarget as HTMLButtonElement) }, 'Export the career'),
      h('details', { id: 'close-earned' }, h('summary', {}, close.dateLine), h('p', {}, close.title),
        close.earned.length ? h('ul', {}, close.earned.map(s => h('li', {}, s))) : h('p', {}, 'No wins earned since this promotion began.'))));
}

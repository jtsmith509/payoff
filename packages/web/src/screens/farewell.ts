import { paperName } from '@payoff/media';
import { dateFull, dayName, nightDate } from '../civil';
import type { CloseLines } from '../career-close';
import { h, type Child } from '../dom';
import { atHall, byline, count, farewell, money, result, stars, times, type Bout, type Farewell, type Player, type Show } from '../farewell';
import { nameIn } from '../report';
import { artBase } from '../finish-load';
import type { Save } from '../save';
import { keepPage } from './keepsake';

const steps = ['The last paper', 'The wall', 'Everybody', 'The lights', 'To keep'];
const next = ['Look at the wall', 'Say goodbye to everybody', 'Turn out the lights', 'Take the page with you', 'Start a new promotion'];
interface Options {
  game: Save; close: CloseLines; name: string; motion: boolean;
  picture(b: Bout): Node; face(id: string): Node; arena(): string;
  go(step: number): void; archive(): void; download(button: HTMLButtonElement): void; start(): void; menu(): void;
}
const text = (line: string) => h('p', {}, line);
const day = (s: Show) => dayName(s.date) + ', ' + dateFull(s.date);
const house = (s: Show) => day(s) + ' · ' + atHall(s.night) + ' · ' + count(s.night.attendance) + ' of ' + count(s.night.capacity);
const marks = (m: Bout['m']) => [times(m.minutes, 'minute'), m.official !== null && stars(m.official) + ' official', m.critic !== null && stars(m.critic) + ' critic'].filter(Boolean).join(' · ');
const link = (label: string, onclick: () => void) => h('button', { class: 'fw-link', onclick }, label + ' ›');

function sign(f: Farewell, o: Options) {
  const still = !o.motion || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const face = h('div', { class: 'fw-face' });
  const lines = [o.name, f.folded ? 'Closed' : f.champion ? 'Champion ' + f.champion : f.span];
  const board = h('div', { class: 'fw-sign', role: 'img', 'aria-label': lines.join(' · ') },
    ['marquee-4061a17c', 'ladder-667ba205', 'crate-2c4d9e3c'].map(file => h('img', { alt: '', src: artBase(location, 'intro') + file + '.webp' })),
    face, h('span', { class: 'fw-dark' }));
  const after = h('p', { class: 'fw-after' }, o.name + ', ' + f.span + '. ', still ? null : link('Watch it again', () => o.go(3)));
  const out = () => { board.classList.add('out'); face.replaceChildren(); after.hidden = false; };
  if (still) out();
  else {
    after.hidden = true;
    for (const line of lines) face.append(h('p', {}, [...line].map(c => h('i', { class: c === ' ' ? 'fw-space' : '' }, c))));
    void document.fonts.ready.then(() => requestAnimationFrame(() => {
      if (!board.isConnected) return;
      const box = board.getBoundingClientRect();
      for (const line of face.children) {
        if (line.scrollWidth > box.width * .95) (line as HTMLElement).style.fontSize = parseFloat(getComputedStyle(line).fontSize) * box.width * .94 / line.scrollWidth + 'px';
      }
      const letters = [...face.querySelectorAll<HTMLElement>('i:not(.fw-space)')].reverse();
      const gap = Math.min(150, 5200 / letters.length);
      letters.forEach((l, i) => {
        const b = l.getBoundingClientRect();
        const dx = box.left + box.width * (.185 + (i % 5) * .014) - b.left, dy = box.top + box.height * .8 - b.top;
        const fall = l.animate([{ transform: 'none' }, { transform: 'translateY(1.4cqw)', offset: .22 }, { opacity: 1, offset: .9 },
          { transform: 'translate(' + dx + 'px,' + dy + 'px) rotate(' + ((i * 47) % 90 - 45) + 'deg) scale(.42)', opacity: 0 }],
        { duration: 750, delay: 1300 + i * gap, easing: 'cubic-bezier(.45,.05,.75,.6)', fill: 'forwards' });
        if (i === letters.length - 1) fall.onfinish = out;
      });
    }));
  }
  return h('section', { class: 'fw-lights' }, board, after);
}

export function farewellPage(o: Options) {
  const g = o.game, f = farewell(g), at = g.farewell ?? 0;
  const { name, close } = o;
  const dialog = h('dialog', { 'aria-labelledby': 'fw-topic' }) as HTMLDialogElement;
  function open(title: string, body: Child, photo?: Node) {
    const back = h('button', { class: 'fw-cta', onclick: () => dialog.close() }, 'Back to ' + (at === 2 ? 'Everybody' : steps[at]!.toLowerCase()));
    dialog.replaceChildren(...(photo ? [photo] : []), h('div', { class: 'fw-note' }, h('h2', { id: 'fw-topic', tabindex: -1 }, title), body, back));
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
    dialog.querySelector('h2')!.focus({ preventScroll: true });
  }
  const bill = (s: Show) => open(atHall(s.night), [text(house(s)), ...s.night.matches.map(m => h('p', {}, h('b', {}, result(m) + '.'), ' ', marks(m))),
    text('Gate ' + money(s.night.gate))]);
  const read = (s: Show) => h('button', { id: 'fw-bill', class: 'fw-sec', onclick: () => bill(s) }, 'Read that night’s record');
  const player = (p: Player) => open(p.name, [text(times(p.matches, 'match') + ' · ' + times(p.wins, 'win') + ' · ' + times(p.mains, 'main event')),
    ...[...new Set([p.first, p.best, p.last])].map(b => link(dateFull(b.date) + ' · ' + result(b.m), () => bill(b)))]);
  function paper() {
    const { last, best, biggest, champion, crown, rise, feud, champ } = f;
    const scene = crown ?? best;
    const pair = feud[0], finish = feud.at(-1);
    const side = (head: string, story: string, label: string, show: () => void) => h('section', {}, h('h3', {}, head), text(story), link(label, show));
    const first = g.reports[0], lastDay = f.folded ? dayName(nightDate(f.week, 'Sat')) : 'Friday';
    const lastLine = last ? day(last) + ' in ' + last.night.town + '. ' + count(last.night.attendance) + ' paid to see the last show.' : close.title + ' · ' + close.dateLine;
    const champLine = champion ? champion + ' is the champion.' + (champ && f.record ? ' The record here was ' + f.record + (champ.matches === 1 ? ' match.' : ' matches.') : '') : '';
    const record = f.rows.map(r => text(r.label + ' · ' + times(r.shows.length, 'show') + ' · gate ' + money(r.gate) + ' · profit ' + money(r.profit) + ' · cash ' + money(r.end)));
    const people = g.world.promotion?.roster.flatMap(id => {
      const name = nameIn(g.world, id);
      return name === id ? [] : [name];
    });
    return h('article', { class: 'fw-paper' },
      h('header', {}, h('span', {}, lastDay + ', ', h('span', { id: 'close-date' }, close.dateLine)), h('h1', {}, paperName(g.world.towns[0]?.name ?? 'Port Quinlan')), h('span', {}, 'Five cents')),
      h('p', { class: 'fw-over' }, name + (f.folded ? ' closes after ' + times(f.week, 'week') : ' runs its last show')),
      h('h2', {}, f.headline),
      h('div', { class: 'fw-cols' },
        h('div', { class: 'fw-pic' }, scene && h('figure', {}, o.picture(scene), h('figcaption', {},
          atHall(scene.night) + ', ' + dateFull(scene.date) + '. ' + result(scene.m) + (scene.belt ? ' for the belt.' : '.'), ' ', link('The card', () => bill(scene)))),
        h('div', { class: 'fw-box' }, h('h3', {}, 'Here at the finish'), text(people?.length ? people.join(', ') + '.' : lastLine),
          rise && link(rise.p.name + ' came furthest', () => open('The biggest rise in Drawing Power', [text(rise.p.name + ' went from ' + count(rise.start) + ' in the week of ' + dateFull(nightDate(rise.initial, 'Sat')) + ' to a peak of ' + count(rise.peak.sp) + ' in the week of ' + dateFull(nightDate(rise.peak.week, 'Sat')) + '.'), link('The match record', () => player(rise.p))])))),
        h('div', { class: 'fw-lead' }, text(name + ' ran ' + times(f.shows.length, 'show') + ' and sold ' + count(f.tickets) + ' tickets. ' + lastLine),
          last && link('The last night', () => bill(last)),
          f.folded && text(f.loss), champion && text(champLine), champ && link('The champion’s record', () => player(champ)),
          first && text(f.folded ? f.good : count(f.full) + ' times they sold every seat in the hall. The management will have no trouble getting one now.')),
        h('div', { class: 'fw-side' },
          biggest && side(count(biggest.night.attendance) + ' at ' + atHall(biggest.night), dateFull(biggest.date) + '. Nobody drew a bigger crowd here.', 'The biggest house', () => bill(biggest)),
          best && side(best.night.town + ' got the best match', result(best.m) + ' on ' + dateFull(best.date) + '. ' + stars(best.m.official!) + ' on the official card.', 'The match', () => bill(best)),
          pair && finish ? side(pair.m.a + ' and ' + pair.m.b + ' met ' + times(feud.length, 'time'), 'The longest feud by meetings. On ' + dateFull(finish.date) + ', ' + result(finish.m) + '.', 'Their record',
            () => open('On the same bill', feud.map(b => link(dateFull(b.date) + ' · ' + b.night.town + ' · ' + result(b.m), () => bill(b)))))
            : side(f.opening === undefined ? 'The accounts' : money(f.opening) + ' to start with', f.end === undefined ? close.dateLine : money(f.end) + ' at the close.', 'The Books', () => open('The Books', record)))));
  }
  function wall() {
    return h('section', { class: 'fw-wall', style: 'background-image:radial-gradient(70% 90% at 50% 30%,#0000,#0a1210b0),url(' + artBase(location, 'halls') + 'wallpaper.4d192c20.webp)' },
      h('div', { class: 'fw-hang' }, Array.from({ length: 8 }, (_, i) => {
        const frame = f.wall[i];
        if (!frame) return h('span', { class: 'fw-nail', 'aria-hidden': 'true' });
        const { bout, show } = frame;
        const onclick = () => open(frame.text, [show && text(house(show)), bout && text(marks(bout.m)),
          text(frame.sub), bout?.m.blowoff && text('The feud ended that night.'), show && read(show)], bout && o.picture(bout));
        return h('button', { class: 'fw-frame', style: '--i:' + i, onclick },
          h('span', { class: 'fw-wood' }, bout ? o.picture(bout) : h('span', {}, show ? atHall(show.night) : frame.year)),
          h('span', { class: 'fw-plate' }, frame.year), h('span', { class: 'fw-tag' }, h('b', {}, frame.text), h('small', {}, frame.sub)));
      })));
  }
  function crew() {
    const person = (p: Player, i: number) => {
      const first = p.first.date.getUTCFullYear(), last = p.last.date.getUTCFullYear();
      const span = first === last ? String(first) : first + '–' + String(last).slice(-2);
      const face = h('span', { class: 'fw-facepic' }, p.first.m.ids ? o.face(p.id) : p.name[0]);
      const n = count(p.matches);
      return h('button', { class: i < 6 ? 'fw-who' : 'fw-mini', onclick: () => player(p) }, face,
        h('span', {}, h('b', {}, p.name), h('em', {}, i < 6 ? span + ' · ' + n + (p.matches === 1 ? ' match' : ' matches') : n), i < 6 ? byline(p, i) : null));
    };
    const cards = f.people.slice(0, 18).map(person);
    const extra = f.people.length - 18;
    return h('section', { class: 'fw-people', style: 'background-image:linear-gradient(#080b1566,#080b15ad),' + o.arena() },
      h('div', { class: 'fw-crew' }, h('div', { class: 'fw-big' }, cards.slice(0, 6)), h('div', { class: 'fw-small' }, cards.slice(6)),
        extra > 0 && h('p', { class: 'fw-rest' }, '…and ' + extra + ' more. ', link('All ' + count(f.people.length), () => open('Everybody', f.people.map(p => link(p.name + ' · ' + count(p.matches), () => player(p)))))),
        h('div', { class: 'fw-booker' }, f.staff && h('span', { class: 'fw-facepic' }, o.face(f.staff)),
          h('div', {}, text('“' + f.words + '”'), h('b', {}, f.booker ?? 'The booker'), ' · Booker, ' + times(f.shows.length, 'show')))));
  }
  const views = [paper, wall, crew, () => sign(f, o), () => keepPage(f, o, open)];
  return h('section', { id: 'promotion-close', 'aria-label': name },
    h('div', { class: 'fw-top' }, h('button', { onclick: o.menu }, 'Main menu'),
      h('nav', { 'aria-label': 'Farewell' }, steps.map((s, i) => h('button', { 'data-farewell': i, 'aria-current': at === i ? 'step' : null, onclick: () => o.go(i) }, s)))),
    h('h2', { id: 'desk-title', class: 'visually-hidden verdict', tabindex: -1 }, steps[at]),
    h('div', { class: 'fw-stage' }, views[at]!()),
    h('footer', { class: 'fw-bar' }, at < 4 && h('button', { id: 'fw-skip', onclick: () => o.go(4) }, 'Skip to the keepsake'),
      at === 1 && f.wall.length === 1 && text('One frame for every year it lasted. The other nails were already in.'),
      h('button', { class: 'fw-cta', id: at === 4 ? 'close-new' : 'fw-next', onclick: at === 4 ? o.start : () => o.go(at + 1) }, next[at])),
    dialog);
}

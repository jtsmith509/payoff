import { h } from './dom';
import { matchupList } from './matchup-warnings';
import { heatWords } from './pair-heat';
import { corner, heatMark, moveFace, type Face } from './wrestler-wall';

export interface MatchOption {
  a: string; b: string; names: string; score: number; stars?: string; /** Jobber's likeliest rating, for the tooltip. */ about?: string;
  minutes: number; prog: boolean; canEnd: boolean; warning: string | null;
  hf: { now: number; after: number } | null;
  plan?: { rank: number; label: string }; pick?: string; booked?: boolean;
  /** The feud Feuds calls the hottest (I488). It may be booked already, and then no tile says so. */ hottest?: boolean;
}
interface Filters { champion: boolean; hide: boolean; feuds: boolean; heat: boolean }

export function matchChoices(rows: MatchOption[], filters: Filters) {
  const { champion, hide, feuds, heat } = filters;
  const ranked = [...rows].sort(champion
    ? (p, q) => Number(q.prog) - Number(p.prog) || p.names.localeCompare(q.names)
    : (p, q) => q.score - p.score);
  const { eligible, shown, hidden } = matchupList(ranked, hide, champion, 25);
  const top = !champion && eligible[0];
  const tags = (m: MatchOption) => [
    m.plan?.label, m.pick && `${m.pick}’s pick`, m.canEnd && 'Can end tonight',
    top === m && 'Best on paper', m.hottest && 'Hottest feud',
  ].filter((s): s is string => !!s);
  const wall = shown.filter(m => !feuds || m.prog);
  if (!champion) wall.sort(heat
    ? (p, q) => (q.hf?.after ?? 0) - (p.hf?.after ?? 0)
    : (p, q) => Number(!!tags(q).length) - Number(!!tags(p).length));
  // A booked or promised match can be outside the top 25. Preserve the order of its two names.
  const first = rows.find(m => m.booked)
    ?? eligible.filter(m => m.plan).sort((p, q) => p.plan!.rank - q.plan!.rank)[0]
    ?? eligible.find(m => m.pick) ?? wall[0];
  return { rows: wall, first, tags, hidden, count: eligible.length };
}

interface Wall {
  matches: MatchOption[]; people: Face[];
  champion: boolean; hide: boolean; motion: boolean;
  head: (id: string) => Node; bust: (id: string) => Node;
  book: (a: string, b: string) => void; remember: (hide: boolean) => void;
  reason: (m: MatchOption) => string;
  wear: (m: MatchOption) => string | null; file: (m: MatchOption) => { link: HTMLElement; card: HTMLElement } | null;
}

export function matchWall(w: Wall): HTMLElement {
  const people = new Map(w.people.map(p => [p.id, p]));
  const filters: Filters = { champion: w.champion, hide: w.hide, feuds: false, heat: false };
  const heat = (m: MatchOption) => heatWords(m.hf, m.prog, w.champion);
  const ring = h('div', { class: 'ww-ring', id: 'mu-ring', 'aria-live': 'polite', 'aria-atomic': 'true' });
  const tools = h('div', { class: 'mu-tools' });
  const status = h('div', { class: 'mu-status', role: 'status' });
  const grid = h('div', { class: 'mu-grid', role: 'toolbar', 'aria-labelledby': 'mu-heading' });
  const more = h('button', { type: 'button', id: 'mu-more' });
  const action = (id: string, label: string, on: boolean, go: () => void) =>
    h('button', { id, type: 'button', 'aria-pressed': String(on), onclick: () => {
      go(); expanded = false; draw(); document.getElementById(id)?.focus({ preventScroll: true });
    } }, label);
  let choices = matchChoices(w.matches, filters);
  let selected = choices.first, expanded = false;
  const show = () => {
    const m = selected;
    if (!m) { delete ring.dataset.a; delete ring.dataset.b; ring.replaceChildren(); return; }
    ring.dataset.a = m.a; ring.dataset.b = m.b;
    const words = heat(m), tags = choices.tags(m), wear = w.wear(m), file = w.file(m);
    ring.replaceChildren(corner(people.get(m.a), 'left', w.bust),
      h('div', { class: 'ww-versus' },
        tags.length > 0 && h('div', { class: 'mu-tags' }, tags.map(tag => h('span', { class: 'mu-tag' }, tag))),
        h('strong', { class: 'ww-vs', 'aria-hidden': 'true' }, 'VS'),
        m.stars && h('strong', { class: 'mu-stars', title: m.about }, m.stars),
        words && h('div', { class: 'mu-heat' }, 'Heat ', h('b', {}, words.line,
          heatMark(words))),
        h('div', { class: 'mu-mins' }, `${m.minutes} minutes`),
        h('div', { class: 'mu-reason' }, w.reason(m), wear && h('div', { class: 'mu-wear' }, wear)),
        file && [file.link, file.card],
        m.warning && h('b', { class: 'mu-warning' }, m.warning),
        h('button', { id: 'mu-book', type: 'button', onclick: () => w.book(m.a, m.b) }, 'Book this match')),
      corner(people.get(m.b), 'right', w.bust));
  };
  let buttons: HTMLElement[] = [];
  const tab = (el: HTMLElement) => { for (const b of buttons) b.tabIndex = b === el ? 0 : -1; };
  const tile = (m: MatchOption) => {
    const a = people.get(m.a)!, b = people.get(m.b)!, tags = choices.tags(m), words = heat(m);
    const label = [a.name, a.side, 'against ' + b.name, b.side, m.stars, words && 'Heat ' + words.line, words?.change?.said,
      ...tags, m.warning].filter(Boolean).join(', ');
    const el = h('button', { type: 'button', id: `match-${m.a}-${m.b}`, class: 'mu-tile', 'aria-label': label,
      'aria-pressed': String(selected === m), 'data-feud': String(m.prog), 'data-warning': m.warning,
      onfocus: () => tab(el),
      onclick: (e: MouseEvent) => {
        selected = m;
        tab(el);
        for (const button of buttons) button.setAttribute('aria-pressed', String(button === el));
        show();
        if (!e.detail) ring.querySelector<HTMLElement>('#mu-book')?.focus({ preventScroll: true });
        const box = ring.getBoundingClientRect();
        if (box.top < 72 || box.bottom > window.innerHeight - 72)
          ring.scrollIntoView({ block: 'start', behavior: e.detail && w.motion ? 'smooth' : 'instant' });
      } },
    h('span', { class: 'mu-pair', 'aria-hidden': 'true' },
      h('span', { class: 'ww-head' }, w.head(m.a)), h('span', { class: 'ww-head' }, w.head(m.b)),
      h('i', { class: 'mu-tag' }, 'VS'), tags[0] && h('span', { class: 'mu-tag' }, m.plan ? 'Your plan' : tags[0]),
      m.warning && h('span', { class: 'ww-flag' }, '!')),
    (m.stars || words?.tile) && h('span', { class: 'mu-numbers' }, h('span', { title: m.about }, m.stars), words?.tile && h('span', {}, 'Heat ' + words.tile, heatMark(words))),
    h('span', { class: 'mu-names' }, a.name, h('br'), h('em', {}, 'vs '), b.name));
    return el;
  };
  const draw = () => {
    choices = matchChoices(w.matches, filters);
    const { rows, count, hidden } = choices;
    if (!selected || (filters.hide && selected.warning && !selected.booked)) selected = choices.first;
    show();
    tools.replaceChildren(...(w.champion ? [] : [
      action('mu-rating', 'Best rating', !filters.heat, () => { filters.heat = false; }),
      action('mu-sort-heat', 'Most heat', filters.heat, () => { filters.heat = true; }),
    ]), action('matchups-chip-feuds', 'Feuds only', filters.feuds, () => { filters.feuds = !filters.feuds; }),
    action('hide-matchup-warnings', 'Hide warnings', filters.hide, () => { filters.hide = !filters.hide; w.remember(filters.hide); }));
    status.textContent = [filters.hide && `${hidden} hidden`, !rows.length && 'No matchup fits these filters.',
      !filters.feuds && rows.length && (w.champion ? `All ${count} pairings` :
        `Best ${Math.min(count, 25)} of ${count}${rows.length > 25 ? ' plus every running feud' : ''}`)].filter(Boolean).join(' · ');
    buttons = (expanded ? rows : rows.slice(0, 10)).map(tile);
    grid.replaceChildren(...buttons);
    const entry = buttons.find(el => el.getAttribute('aria-pressed') === 'true') ?? buttons[0];
    if (entry) tab(entry);
    more.hidden = rows.length <= 10;
    more.setAttribute('aria-expanded', String(expanded));
    more.textContent = expanded ? 'Show fewer' : `Show ${rows.length - 10} more ${rows.length === 11 ? 'match' : 'matches'}`;
  };
  tools.addEventListener('keydown', e => {
    if (e.key !== 'Escape' || !filters.feuds) return;
    e.preventDefault();
    tools.querySelector<HTMLButtonElement>('#matchups-chip-feuds')?.click();
  });
  grid.addEventListener('keydown', e => {
    const columns = getComputedStyle(grid).gridTemplateColumns.split(' ').length;
    const next = moveFace(buttons.indexOf(e.target as HTMLElement), e.key, columns, [buttons.length]);
    if (next !== null) { e.preventDefault(); buttons[next]?.focus(); }
  });
  more.addEventListener('click', () => {
    expanded = !expanded; draw();
    if (expanded) buttons[10]?.focus();
    else more.focus();
  });
  draw();
  return h('div', { id: 'matchups', tabindex: -1 }, ring,
    h('div', { class: 'ww-heading' }, h('strong', { id: 'mu-heading' }, 'Or book another match'), tools),
    status, grid, more, h('div', { class: 'mu-note' }, w.champion
      ? 'Feuds first, then by name. The booker keeps the ratings and heat forecast private.'
      : 'The booker estimates ratings at the suggested length, and heat after the week with a clean finish. The number beside it is the change. Pick wrestlers for anyone else.'));
}

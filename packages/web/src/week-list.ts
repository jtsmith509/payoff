/** The pending week's public decisions. Deliberately no World, scouting grades or simulated outcome. */
import type { Card, MatchBooking, SegmentBooking, WeekAnswers, WeekCards } from '@payoff/engine';
import type { Plan } from './plans';
import { namesFor } from './contracts';

type Terms = { guarantee: number; points: number };
type Which = 'loop' | 'big';
export type WeekSource = { kind: 'office' | 'feuds' | 'plans' | 'town' } | { kind: 'letter'; key: string }
  | { kind: 'bout' | 'promo'; which: Which; id?: string };
export interface WeekListInput {
  answers: WeekAnswers;
  prices: { where: string; before: number; after: number; towns: number; staff?: boolean }[];
  deals: { id: string; deal?: Terms; old?: Terms; leaving?: true }[];
  /** Salary talks (D253): an offer has been answered by the time it's listed, except on the letter still open. */
  talks?: boolean;
  pending?: string | null;
  pool: readonly { id: string; ask?: Terms }[];
  term: number;
  points: (x: number) => string;
  station?: string;
  office?: (string | null)[];
  plans: Plan[];
  previous: Plan[];
  plan: (p: Plan) => string;
  town?: { before: string; now: string; next?: string };
  cards: WeekCards;
  proposal?: WeekCards;
  mine: (m: MatchBooking, base: Card | undefined, which: Which) => boolean;
  result: (m: MatchBooking) => string;
  name: (id: string) => string;
  booker: string;
}
type Line = { source: WeekSource; text: string };
const price = (n: number) => '$' + (n / 100).toFixed(2);
const count = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;
const office = { kind: 'office' } as const;

/** Repeat only the part that changes. A new opponent still gets both complete pairings. */
function changed(from: string, to: string): string {
  if (!from || from === to) return to;
  const a = from.split(' · '), b = to.split(' · '), same: string[] = [];
  while (a.length > 1 && b.length > 1 && a[0] === b[0]) { same.push(a.shift()!); b.shift(); }
  return [...same, a.join(' · ') + ' → ' + b.join(' · ')].join(' · ');
}

export function weekList(x: WeekListInput) {
  const { name, answers, cards, town } = x, o = answers.owner;
  const rows: Line[] = [], counts = new Map<string, number>(), staff: string[] = [];
  const add = (label: string, source: WeekSource, text: string) => {
    rows.push({ source, text });
    counts.set(label, (counts.get(label) ?? 0) + 1);
  };
  const terms = (t?: Terms) => t ? `$${(t.guarantee / 100).toLocaleString('en-US')} a week · ${x.points(t.points)} pts` : '';
  let stays = 0;
  for (const p of x.prices) {
    if (p.before === p.after) { stays += p.towns; continue; }
    const text = `${p.where} ${price(p.before)} → ${price(p.after)}`;
    if (p.staff) staff.push(`Office · ${text}.`);
    else add('price', office, text);
  }
  for (const id of namesFor(o, 'hire')) {
    const ask = x.pool.find(r => r.id === id)?.ask;
    add('signing', office, `Sign ${name(id)}` + (ask ? ` · ${x.term} weeks · ${terms(ask)}` : ''));
  }
  for (const id of namesFor(o, 'release')) {
    const deal = x.deals.find(r => r.id === id)?.deal;
    add('release', office, `Release ${name(id)}` + (deal ? ` · ${terms(deal)}` : ''));
  }
  for (const [key, a] of Object.entries(answers.renewals ?? {})) {
    const id = key.slice('renewal:'.length).split('/')[0]!, row = x.deals.find(r => r.id === id);
    if (x.talks && a.kind === 'counter') {
      if (key === x.pending) continue;
      const was = row?.old ? ` · ${terms(row.old)}` : '';
      add('renewal', { kind: 'letter', key }, a.last === 'let_go' ? `Let ${name(id)} go${was}` : row?.leaving ? `${name(id)} walked out${was}`
        : `Sign ${name(id)}${was}${was ? ' → ' : ' · '}${terms(row?.deal ?? a)} · ${a.weeks ?? x.term} weeks`);
      continue;
    }
    const old = row?.old && (a.kind !== 'accept' || terms(row.old) !== terms(row.deal)) ? ` · ${terms(row.old)}` : '';
    const next = a.kind === 'counter' ? a : row?.deal;
    const text = a.kind === 'let_go' ? `Let ${name(id)} go${old}`
      : `${a.kind === 'counter' ? 'Offer' : 'Renew'} ${name(id)}${old}` + (next ? `${old ? ' → ' : ' · '}${terms(next)} · ${x.term} weeks` : ' at the asking price');
    add('renewal', { kind: 'letter', key }, text);
  }
  if (o?.television && x.station) add('station', office, o.television === 'off' ? `Leave ${x.station} after this week`
    : `${o.television === 'accept' ? 'Accept' : 'Decline'} ${x.station}’s offer`);
  for (const text of x.office ?? []) if (text) add('office change', office, text);
  for (const kind of ['declare', 'drop'] as const) {
    for (const f of cards.feuds?.[kind] ?? []) if (f.by === 'owner') {
      add('feud', { kind: 'feuds' }, `${kind === 'declare' ? 'Start' : 'End'} feud · ${name(f.a)} and ${name(f.b)}`);
    }
  }
  for (const p of x.previous) if (!x.plans.some(q => q.id === p.id)) add('plan', { kind: 'plans' }, 'Unpin · ' + x.plan(p));
  for (const p of x.plans) {
    const previous = x.previous.find(q => q.id === p.id);
    if (!previous || x.plan(previous) !== x.plan(p)) add('plan', { kind: 'plans' }, previous ? x.plan(previous) + ' → ' + x.plan(p) : x.plan(p));
  }
  if (town && (town.now !== town.before || town.next !== undefined)) {
    add('town', { kind: 'town' }, 'Win over · ' + (town.before === town.now ? town.now : `${town.before} → ${town.now}`)
      + (town.next ? ` → ${town.next} next week` : ''));
  }

  const adjustments: string[] = [];
  let other = 0;
  for (const which of ['loop', 'big'] as const) {
    const card = cards[which], base = x.proposal?.[which];
    if (!card) continue;
    const night = which === 'loop' ? 'Road' : 'Saturday';
    const bout = (m: MatchBooking) => `${m.wrestlers.map(name).join(' vs ')} · ${x.result(m)} · ${m.minutes} min${m.title ? ' · title' : ''}${m.blowoff ? ' · blowoff' : ''}`;
    for (const m of card.matches) {
      const before = base?.matches.find(b => b.id === m.id);
      if (!x.mine(m, base, which)) {
        other++;
        if (before && before.minutes !== m.minutes && before.wrestlers.every(id => m.wrestlers.includes(id))) {
          adjustments.push(`${night} · ${m.wrestlers.map(name).join(' vs ')} · ${before.minutes} min → ${m.minutes} min`);
        }
        continue;
      }
      add('bout', { kind: 'bout', which, id: m.id }, `${night} · ${changed(before ? bout(before) : '', bout(m))}`);
    }
    const promo = (s: SegmentBooking, c: Card) => {
      const at = s.at, pos = at && ('before' in at ? at.before : at.after);
      const n = pos && c.matches.findIndex(m => m.id === pos);
      const place = typeof n === 'number' && n >= 0 ? `${at && 'after' in at ? 'after' : 'before'} bout ${n + 1}` : '';
      return [name(s.wrestlerId), s.targetId ? 'on ' + name(s.targetId) : '', s.focus === 'self' ? 'self' : s.focus,
        s.tone === 'heat' ? 'boos' : s.tone === 'over' ? 'cheers' : '', place].filter(Boolean).join(' · ');
    };
    for (const s of card.segments ?? []) {
      const old = base?.segments?.find(p => p.id === s.id);
      const from = base && old ? promo(old, base) : '';
      const to = promo(s, card);
      if (!base || from === to) continue;
      add('promo', { kind: 'promo', which, id: s.id }, `${night} · Promo · ${changed(from, to)}`);
    }
    if (base) for (const s of base.segments ?? []) if (!card.segments?.some(p => p.id === s.id)) {
      add('promo', { kind: 'promo', which }, `${night} · Cut promo · ${promo(s, base)}`);
    }
  }
  if (other) {
    const rest = other === 1 ? 'the other bout' : 'the other ' + count(other, 'bout');
    staff.unshift(`${x.booker} books ${counts.has('bout') ? rest : count(other, 'bout')}.`);
  }
  if (stays) staff.push(`Prices stay in ${count(stays, 'town')}.`);
  const summary = [...counts].map(([key, n]) => key === 'bout' && n > 1 ? `${n} of your bouts` : count(n, key));
  return { rows, adjustments, staff: staff.join(' ') || 'All the bouts and prices are yours.',
    summary: rows.length ? 'This week: ' + summary.join(', ') : 'You haven’t changed anything this week.' };
}

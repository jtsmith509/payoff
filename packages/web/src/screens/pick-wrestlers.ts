import { bookerShort } from '../hub/model';
import { heatWords } from '../pair-heat';
import { type Face, wrestlerWall } from '../wrestler-wall';
import { slotTitle, Cap, grade } from './formatters';
import { type OwnerRosterEntry, type AssistCard, type BookerView, type BoutPlan, type BoutForecast, type HeatForecast, type feudOptions, suggestBout } from '@payoff/engine';
import type { Build } from './feud-actions';
import { board as page } from './board-page';

/** Each view works from the same open slot. Keep the roster order for forecasts. */
export interface PairPicker {
  roster: BookerView['roster'];
  reservedBy: ReadonlyMap<string, number>;
  size: number;
  sideOf: ReadonlyMap<string, BookerView['roster'][number]['alignment']>;
  usable(a: string, other: string): boolean;
  cur: BoutPlan;
  projectPair(): (pair: readonly [string, string]) => { f: BoutForecast; minutes: number } | null;
  assist: AssistCard;
  b: Build;
  feuds: ReturnType<typeof feudOptions>;
  warningFor(a: string, other: string): string | null;
  cleanHeat(pair: readonly [string, string], f: BoutForecast): HeatForecast | null;
  pickPair(a: string, other: string): void;
  /** The same match on last week's road card, by name; and the pair's file, with the link that opens it (I475). */
  wear(a: string, other: string): string | null;
  file(pair: readonly [string, string]): { link: HTMLElement; card: HTMLElement } | null;
}

export function wallPeople(
  { roster, reservedBy, size, sideOf, usable }: PairPicker,
  first?: string,
  pairing?: (a: string, id: string) => Face['match'],
): Face[] {
  // Use Talent's estimates. The office also knows the wrestlers who can't work this card.
  const entries = new Map<string, OwnerRosterEntry>();
  for (const r of page.deskRoster()?.entries ?? []) entries.set(r.id, r);
  for (const r of page.lastOwnerView?.roster ?? []) if (r.status === 'away') entries.set(r.id, r);
  for (const r of roster) if (!entries.has(r.id)) entries.set(r.id, { ...r, status: 'active' });
  return [...entries.values()].map(r => {
    const id = r.id, at = reservedBy.get(id), apart = page.notOpponent(id, first);
    const feud = page.game!.world.relationships.find(x => x.program && (x.a === id || x.b === id));
    const unavailable = at !== undefined ? slotTitle(at, size) : !sideOf.has(id)
      ? r.status === 'active' ? 'Hurt' : Cap(page.statusWord(id, r.status))
      : apart ? Cap(apart) : undefined;
    return {
      id, name: page.nameOf(id), group: page.mixedGame() ? Cap(page.divisionWords[page.divOfId(id)]) : '',
      age: r.age, style: page.styleShort(id), side: Cap(sideOf.get(id) ?? r.alignment ?? '—'),
      power: r.starPower, ring: grade(r.est.physicality), talk: grade(r.est.storytelling), look: grade(r.est.persona),
      feud: feud?.program ? `Feud with ${page.nameOf(feud.a === id ? feud.b : feud.a)}, week ${feud.program.weeks}` : null,
      unavailable, change: at === undefined ? undefined : () => (document.getElementById(`slot-${at}-edit`) ?? document.getElementById(`slot-${at}`))?.focus(),
      match: first && usable(first, id) ? pairing?.(first, id) : undefined,
    };
  });
}

export function pickWrestlers(picker: PairPicker, set: (patch: BoutPlan | null) => void): HTMLElement {
  const { cur, projectPair, sideOf, assist, b, feuds, warningFor, cleanHeat, pickPair } = picker;
  const first = cur.wrestlers?.[0] ?? cur.one;
  const project = first ? projectPair() : null;
  const order = [...sideOf.keys()];
  const choice = first && !page.blind()
    ? suggestBout(assist, b.slots.map((s, k) => k === b.active ? { one: first } : s), b.active, page.C)?.wrestlers?.find(id => id !== first)
    : undefined;
  const pairing = (a: string, id: string) => {
    const prog = feuds.find(q => page.pairKeyOf(q.a, q.b) === page.pairKeyOf(a, id));
    const line = prog ? `Their feud is in week ${prog.weeks}.` : undefined;
    const warning = warningFor(a, id);
    const pair = order.indexOf(a) < order.indexOf(id) ? [a, id] as const : [id, a] as const;
    const prediction = project!(pair);
    const heat = prediction ? heatWords(cleanHeat(pair, prediction.f), !!prog, page.blind()) : null;
    if (page.blind()) return { warning, why: line, heat };
    return { warning, why: line ?? page.noFeudLine(a, id), heat, stars: prediction ? page.starRangeShort(prediction.f) : undefined,
      choice: id === choice ? Cap(bookerShort(page.bookerName())) : undefined };
  };
  return wrestlerWall({
    people: wallPeople(picker, first, pairing), first, second: cur.wrestlers?.[1], head: id => page.face(id, 72), bust: page.bustOf, motion: page.motionOn(),
    pick: id => {
      page.focusAfter = `wall-face-${id}`;
      set({ one: id });
      requestAnimationFrame(() => {
        document.querySelector('.ww-ring')?.scrollIntoView({ block: 'nearest', behavior: page.motionOn() ? 'smooth' : 'instant' });
        const foe = document.querySelector('#wall-choice') && document.querySelector('.ww-right .ww-info strong')?.textContent;
        if (foe) page.announce(`${page.nameOf(id)} against ${foe}, the booker’s pick.`);
      });
    },
    reset: () => { page.focusAfter = 'wrestler-wall'; set(null); },
    book: pickPair, wear: picker.wear, file: (a, id) => picker.file([a, id]),
  });
}

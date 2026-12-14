import type { Call, FrameFacts, HubFacts, View } from './facts';

/** Whole dollars from cents, as the masthead's own `dollars()` in main.ts words it. */
const dollars = (cents: number) => `$${Math.round(cents / 100).toLocaleString('en-US')}`;

/** The promotion's Prestige on the top bar; a dash with no promotion (a fold) or no number. */
export const prestigeText = (p: number | null): string => (p === null || !Number.isFinite(p) ? 'Prestige —' : `Prestige ${Math.max(0, Math.round(p)).toLocaleString('en-US')}`);

export type ChangeDir = 'up' | 'down' | 'flat';
/** A change figure with its arrow (colour never carries it alone). Rounding the delta is the caller's. */
export function changeMark(delta: number | null): { text: string; dir: ChangeDir } | null {
  if (delta === null) return null;
  if (delta > 0) return { text: `▲ ${delta}`, dir: 'up' };
  if (delta < 0) return { text: `▼ ${-delta}`, dir: 'down' };
  return { text: '—', dir: 'flat' };
}

const TABS: ReadonlyArray<{ view: View; label: string }> = [
  { view: 'home', label: 'Home' }, { view: 'card', label: 'Card' }, { view: 'roster', label: 'Roster' },
  { view: 'feuds', label: 'Feuds' }, { view: 'circuit', label: 'Circuit' }, { view: 'books', label: 'Books' },
  { view: 'inbox', label: 'Inbox' }, { view: 'office', label: 'Office' },
];
const PHONE_TABS: View[] = ['home', 'card', 'roster', 'feuds'];
const MORE: View[] = ['circuit', 'books', 'inbox', 'office'];

export interface FrameModel {
  cash: string;
  prestige: string;
  countdown: FrameFacts['countdown'];
  tabs: Array<{ view: View; label: string; badge: number | null; current: boolean }>;
  phoneTabs: View[];
  more: View[];
  tabsHidden: boolean;
}

export function frameModel(f: FrameFacts): FrameModel {
  // Only Home counts (the answers owed); the Inbox carries no count, since mail never needs an answer.
  const badge = (view: View): number | null => (view === 'home' && f.owed > 0 ? f.owed : null);
  return {
    cash: dollars(f.cash),
    prestige: prestigeText(f.prestige),
    countdown: f.countdown,
    tabs: TABS.map((t) => ({ ...t, badge: badge(t.view), current: t.view === f.view })),
    phoneTabs: [...PHONE_TABS],
    more: [...MORE],
    tabsHidden: f.results || f.review,
  };
}

export type BigState = 'office-first' | 'call' | 'building' | 'locked' | 'mine' | 'booker';
export type Tile =
  | { kind: 'star'; id: string; name: string; power: number }
  | { kind: 'feud'; aId: string; bId: string; aName: string; bName: string; heat: number; change: ReturnType<typeof changeMark> }
  | { kind: 'gate'; line: string; weeks: readonly number[]; change: ReturnType<typeof changeMark> }
  | { kind: 'date'; label: string; weeks: number; headliner: boolean }
  | { kind: 'goal'; line: string }
  | { kind: 'courier'; title: string; photo: string | null };
export interface HubModel {
  big: { state: BigState; owedTitle: string | null };
  tiles: Tile[];
  empty: string | null;
}

function bigState(f: HubFacts): BigState {
  if (f.step === 'renewal' || f.step === 'recovery' || f.step === 'owner') return 'office-first';
  if (f.call === 'booker') return 'booker';
  if (f.call === 'called') return 'locked';
  if (f.call === 'mine') return 'mine';
  return f.call === 'building' ? 'building' : 'call';
}

export function hubModel(f: HubFacts, calls: readonly Call[]): HubModel {
  const tiles: Tile[] = [];
  if (f.star) tiles.push({ kind: 'star', ...f.star });
  if (f.feud) tiles.push({ kind: 'feud', aId: f.feud.aId, bId: f.feud.bId, aName: f.feud.aName, bName: f.feud.bName, heat: f.feud.heat, change: changeMark(f.feud.delta) });
  if (f.gate) tiles.push({ kind: 'gate', line: f.gate.line, weeks: f.gate.weeks, change: changeMark(f.gate.delta) });
  if (f.goal) tiles.push({ kind: 'goal', line: f.goal.line });
  else if (f.date) tiles.push({ kind: 'date', ...f.date });
  if (f.courier) tiles.push({ kind: 'courier', ...f.courier });
  return {
    big: { state: bigState(f), owedTitle: f.owedTitle },
    tiles,
    empty: calls.length === 0 ? 'Nothing needs you this week. The office has it in hand.' : null,
  };
}

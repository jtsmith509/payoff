import { PAYROLL, worthALook, type OwnerRosterEntry, type OwnerView } from '@payoff/engine';
import { allowanceLine, roomLine, type Room, type ShownAllowance } from '../allowance-copy';
import { namesFor, type RosterMoves } from '../contracts';
import { h } from '../dom';
import { emptyList, sinceLastWeek, stretchLine } from '../free-agents';
import { TALENT_SORT_DEFAULTS } from '../list-sort';
import type { TalentView } from '../talent-views';
import { board as page } from './board-page';
import { cellText, dollars, pointsText } from './formatters';
import { simTable, type SimCol } from './table';

type FreeRow = { r: OwnerRosterEntry; name: string };

/** Values shared with the roster and the selected wrestler's panel for this render. */
interface FreeAgentTable {
  office: OwnerView | null;
  canSign: boolean;
  moves: RosterMoves | null;
  figures: { remaining: number } | null;
  al: ShownAllowance | undefined;
  allowanceUntil: string | null;
  room: Room | null;
  shownView: TalentView;
  inView(key: string): boolean;
  wrestlerCell(r: OwnerRosterEntry, name: string, phoneRow?: boolean): HTMLElement;
  styleCol(): SimCol<FreeRow>;
  divCols(): SimCol<FreeRow>[];
  gradeCols(): SimCol<FreeRow>[];
  divFilters(): Array<{ key: string; label: string; group: string; test(x: FreeRow): boolean }>;
  listingOf(r: OwnerRosterEntry): { reason: string; leaves: string | null } | null;
  action(kind: 'hire', id: string, row: boolean): HTMLElement | null;
  pick(key: string): void;
  dropTalentPick(): void;
}

export function freeAgents({
  office, canSign, moves, figures, al, allowanceUntil, room, shownView, inView, wrestlerCell,
  styleCol, divCols, gradeCols, divFilters, listingOf, action, pick, dropTalentPick,
}: FreeAgentTable): HTMLElement {
  const pool = office?.pool ?? [], market = office?.market;
  const agents: FreeRow[] = pool.map((r) => ({ r, name: r.name ?? page.nameOf(r.id) }));
  let body = simTable<FreeRow>('free-agents', agents, [
    { key: 'name', label: 'Wrestler', sort: (x, y) => (y.name < x.name ? 1 : -1), cell: (x) => wrestlerCell(x.r, x.name) },
    { key: 'side', label: 'Side', title: 'Face or heel; a newcomer\'s side is settled at the debut', cell: (x) => x.r.alignment ?? h('span', { class: 'note' }, '—') },
    styleCol(),
    ...divCols(),
    { key: 'age', label: 'Age', cls: 'r num', sort: (x, y) => (x.r.age ?? 0) - (y.r.age ?? 0), cell: (x) => String(x.r.age ?? '—') },
    ...gradeCols(),
    ...(agents.some((x) => x.r.ask) ? [
      { key: 'ask', label: 'Weekly ask', title: `The weekly guarantee asked for ${PAYROLL[1].TERM} weeks`, cls: 'r num',
        sort: (x: FreeRow, y: FreeRow) => (x.r.ask?.guarantee ?? 0) - (y.r.ask?.guarantee ?? 0), cell: (x: FreeRow) => x.r.ask ? dollars(x.r.ask.guarantee) : '—' },
      { key: 'points', label: 'Points', cls: 'r num',
        sort: (x: FreeRow, y: FreeRow) => (x.r.ask?.points ?? 0) - (y.r.ask?.points ?? 0), cell: (x: FreeRow) => x.r.ask ? pointsText(x.r.ask.points) + ' pts' : '—' },
    ] : []),
    ...(al ? [{ key: 'charge', label: 'Allowance used', title: 'What the signing draws from the opening allowance', cls: 'r num', sort: (x: FreeRow, y: FreeRow) => (al.charges[x.r.id] ?? 0) - (al.charges[y.r.id] ?? 0), cell: (x: FreeRow) => dollars(al.charges[x.r.id] ?? 0) }] : []),
    ...(canSign ? [{ key: 'move', label: 'Roster', cls: 'pin-act', cell: (x: FreeRow) => action('hire', x.r.id, true) }] : []),
  ], { view: inView, sortView: shownView, sortDefaults: { ...TALENT_SORT_DEFAULTS, contracts: { sort: 'ask', dir: -1 } }, tie: (x) => `${x.name}\u0000${x.r.id}`, sort: 'ring', caption: 'Free agents', empty: market ? emptyList(market) : 'No free agents are waiting this week.', search: (x) => `${x.name} ${x.r.legalName ?? ''}`, filters: [
      ...divFilters(),
      ...(figures ? [
        { key: 'face', label: 'Face', group: 'side', test: (x: FreeRow) => x.r.alignment === 'face' },
        { key: 'heel', label: 'Heel', group: 'side', test: (x: FreeRow) => x.r.alignment === 'heel' },
        { key: 'open', label: 'Available', test: (x: FreeRow) => !!x.r.ask && !namesFor(moves, 'hire').includes(x.r.id) },
        { key: 'fits', label: 'Fits remaining points', test: (x: FreeRow) => !!x.r.ask && (namesFor(moves, 'hire').includes(x.r.id) ? 0 : x.r.ask.points) <= figures.remaining },
        { key: 'low', label: 'Up to $100 a week', test: (x: FreeRow) => !!x.r.ask && x.r.ask.guarantee <= 10000 },
      ] : []),
    ],
    select: { key: (x) => x.r.id, selected: page.talentSelected, pick, hidden: dropTalentPick, shown: (k) => { page.talentShown = new Set(k); } }, rowId: (x) => `free-agents-tr-${x.r.id}`, noMatch: 'No wrestlers match.',
    // On a phone (D227): the name and Sign on line 1, the side, grades, ask and charge on line 2, each the table's own text.
    phone: {
      key: (x) => x.r.id, name: (x) => x.name, title: (x) => wrestlerCell(x.r, x.name, true), skip: ['name'],
      items: (x) => [
        ...((line) => line ? [{ key: 'reason', label: '', text: line.reason }, { key: 'leaves', label: '', text: line.leaves ?? '' }] : [])(listingOf(x.r)),
        // The name already carries the side in the market row.
        { key: 'side', label: '', text: market ? '' : x.r.alignment ?? '' },
        ...gradeCols().filter((c) => ['ring', 'talk', 'look', 'pot'].includes(c.key)).map((c) => ({ key: c.key, label: c.key === 'pot' ? 'Pot' : c.name ?? c.key, text: cellText(c.cell(x)) })),
        ...(x.r.ask ? [{ key: 'ask', label: 'Weekly ask', text: dollars(x.r.ask.guarantee) },
          { key: 'points', label: 'Points', text: pointsText(x.r.ask.points) }] : []),
        ...(al ? [{ key: 'charge', label: 'Allowance used', text: dollars(al.charges[x.r.id] ?? 0) }] : []),
      ],
      actions: x => ({ row: [action('hire', x.r.id, true)], menu: [] }),
    } });
  // What's left while the allowance is open; after it (or in a game without one), the room to hire (Parking lot 70).
  // Said once above the table as a figure; how it works is in the help card (D208).
  const said = al ? h('p', { class: 'ledger-line', id: 'allowance-left' }, allowanceLine(al.left, allowanceUntil!)) : room ? h('p', { class: 'ledger-line', id: 'room-to-hire' }, roomLine(room)) : null;
  if (market && office) {
    const stretch = stretchLine(market.stretch, market.offices[market.stretch.officeId ?? ''] ?? null);
    const changes = sinceLastWeek(market, page.nameOf, office.calendar.week === 1);
    const tip = worthALook(office);
    const missed = page.missedSigning?.week === office.calendar.week ? page.missedSigning.text : null;
    body = h('div', { class: 'stack', style: 'gap: 6px; min-width: 0' },
      stretch ? h('p', { id: 'market-stretch', class: 'ledger-line' }, stretch) : null,
      changes ? h('p', { id: 'market-changes', class: 'note' }, changes) : null,
      missed ? h('p', { id: 'market-missed', class: 'warn' }, missed) : null,
      tip && !namesFor(moves, 'hire').includes(tip) ? h('p', { id: 'market-pick' }, h('b', {}, "Booker’s pick"), ' · ', page.nameOf(tip)) : null, body);
  }
  if (said) body = h('div', { class: 'stack' }, said, body);
  return body;
}

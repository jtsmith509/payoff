import type { PairReason } from '../booker-main';
import type { loadPinnedConstants } from '@payoff/constants';
import type { calendarOf, OwnerRosterEntry, OwnerView, weeksToward } from '@payoff/engine';
import type { Attraction, Cents, OwnerDecisions, PromotionProfile, Pronouns, Town, WrestlerProfile } from '@payoff/engine';
import type { Background } from '../cast-biographies';
import type { TownDraw } from '../presence';
import type { Keepsake, PayCheck } from '../paper';
import type { Difficulty, Save } from '../save';
import type { RosterMoves } from '../contracts';
import type { MarkKind, markDetail } from '../marks';
import type { Potential } from '../potential';
import type { UnderpayFix } from '../underpay-copy';
import type { RaiseSaid } from '../raise-desk';
import type { OwnerDraft } from './television-bids';
import type { Build, FeudPage } from './feud-actions';
import type { BookerView, BoutForecast, Card, Decision, Division, FeudRoute, HeatForecast, PremiseKind, ProgramPremise, RoutePick, StepResult, WeekAnswers, WeekCards, World } from '@payoff/engine';
import type { FeudDesk } from '../feud-table';
import type { fitOf } from '../fit';
import type { HelpSection } from '../help-copy';
import type { FeudForm } from './feuds';
import type { PictureCard } from '../cards';
import type { Child } from '../dom';
import type { PanelKey, StepKind, View } from '../hub/facts';
import type { WeekReport } from '../report';
import type { MemoNight } from '../bookkeeper';

export type FeudProgram = Parameters<typeof weeksToward>[0];
export type CardsDecision = Extract<Decision, { kind: 'cards' }>;

/** Live values and actions shared by the boards. The page connects these once, before its first render. */
export interface BoardPage extends FeudPage, TalentPage {
  notOpponent(id: string, other: string | undefined): string | null;
  readonly divisionWords: Record<Division, string>;
  noFeudLine(a: string, b: string): string;
  starRangeShort(f: BoutForecast): string;
  bustOf(id: string): Node;
  motionOn(): boolean;
  toClassic(pv: BookerView, a: string, b: string, week: number, end: number): { start: number } | null;
  tvTag(a: string, b: string, week: number): string | null;
  readonly freshnessWords: Record<'building' | 'ready' | 'peaking' | 'stale', string>;
  hideMatchupWarnings: boolean;
  readonly C: ReturnType<typeof loadPinnedConstants>;
  readonly lastOwnerView: OwnerView | null;
  calendarWeek(week: number): ReturnType<typeof calendarOf>;
  pairKeyOf(a: string, b: string): string;
  nameOf(id: string | null | undefined): string;
  towardBlowoff(p: FeudProgram): number;
  /** His reasons about the Classic for the proposed cards (I489); none on Champion. */
  decemberReasons(d: CardsDecision): Record<'loop' | 'big', PairReason[]>;
  blind(): boolean;
  deskRoster(): { entries: OwnerRosterEntry[]; available: Set<string> } | null;
  weekLabel(week: number, withYear?: boolean): string;
  calledOn(kind: 'declare' | 'drop', a: string, b: string): boolean;
  feudEndWeek(): number;
  buildWeek(week: number): string;
  byEnd(): string;
  feudOutlook(program: NonNullable<FeudProgram>): { now: boolean; december: boolean; stale: boolean; atTentpole: number };
  matchesOwed(p: FeudProgram): number;
  atEnd(): string;
  step: StepResult | null;
  view: View;
  feudOpen: string | null;
  feudTake: FeudForm | null;
  /** The Feuds tab as a table (I532), as he left it; the pictures otherwise. */
  feudTable: boolean;
  /** A feud's match this week, opened on the Card tab: Saturday's first when `big`. */
  toFeudMatch(a: string, b: string, big: boolean): void;
  /** The pair whose match is being called this week, while the call is all the Card tab shows. */
  callPair(): string | null;
  /** The town a night of the circuit is in, by its place in the week. */
  townAt(index: number): string | undefined;
  /** Start a feud (I529): the pair, the wrestler it's about, all his opponents shown, and the list of every pair open. */
  feudStart: { form: FeudForm | null; who?: string; all?: boolean; list?: boolean } | null;
  readonly bookerFeuds: { week: number; feuds: WeekCards['feuds'] };
  readonly shortlistBack: string | null;
  noClassic(): boolean;
  classicWeek(): number;
  horizon(): number;
  forecastBout(d: { view: BookerView }, kind: Card['kind'], pair: readonly [string, string], at: number, size: number, minutes: number): BoutForecast | null;
  deskTries(world: World, desk: FeudDesk, cards?: WeekCards): FeudDesk[];
  stepScripted(world: World, answers: WeekAnswers): StepResult;
  pairFaces(a: string, b: string, size?: number): HTMLElement;
  shortName(id: string): string;
  setPremise(a: string, b: string, v: PremiseKind | 'none' | null): void;
  starRange(f: BoutForecast): string;
  programNow(a: string, b: string): FeudProgram;
  ic(name: string, size?: number): HTMLElement;
  wkNo(week: number): string;
  classicShort(): string;
  divOfId(id: string): Division;
  canMeet(a: string, b: string): boolean;
  classic(): string;
  spanOf(week: number): string;
  showWords(week: number): string;
  who(id: string, name?: string): HTMLElement;
  decemberOpen(): boolean;
  premiseChosen(a: string, b: string): PremiseKind | null;
  routePick(view: BookerView, a: string, b: string, premise?: ProgramPremise | null): RoutePick;
  afterScriptChange(note?: string): void;
  endOptions(a: string, b: string): number[];
  reschedulePlan(id: string): { end: number } | { why: string };
  addScript(a: string, b: string, start: number, end: number, headliner?: boolean, route?: FeudRoute): void;
  heatAfter(d: CardsDecision, pair: readonly [string, string], bookings: readonly { card: 'loop'; stars: number; finish: 'clean'; blowoff: false }[], promo: null): HeatForecast | null;
  loopNightsOf(week: number): number;
  startedView(view: BookerView, a: string, b: string, start: number): BookerView;
  removeScript(id: string): void;
  routeLabel(route: FeudRoute, lead: string): string;
  routeReason(pick: RoutePick, end: number): string;
  boutLink(week: number, id: string, linkId: string, label?: string, day?: string): HTMLElement;
  rescheduleScript(id: string): void;
  setRoute(id: string, route: FeudRoute): void;
  shortlistBackLink(): HTMLElement | null;
  pairFit(view: BookerView, pair: readonly [string, string]): ReturnType<typeof fitOf> | null;
  strayPairs(): Set<string>;
  helpCard(id: string, label: string, sections: readonly HelpSection[]): HTMLElement;
  readonly openDetails: Set<string>;
  booksTowns: string[] | null;
  /** The visit a bookkeeper's memo opened the Books on. */
  booksMemoNight: MemoNight | undefined;
  recordScope: 'season' | 'all';
  sceneSvg(draw: () => string, cls: string): HTMLElement;
  announce(text: string): void;
  visitPrice(r: WeekReport, n: WeekReport['nights'][number]): number;
  raw(markup: string, cls: string): HTMLElement;
  fillStrip(capacity: number, fill: number | null, bracket: readonly [number, number] | null, label: string, week?: number): HTMLElement;
  scorecard(): boolean;
  face(id: string, size?: number): HTMLElement;
  firstReveal(key: string): boolean;
  startWhenSeen(el: HTMLElement): HTMLElement;
  openFile(tab: 'books'): void;
  openShow(week: number, back: string): void;
  openDate(week: number): Date;
  skipReveal(root: ParentNode): void;
  dated(week: number): string;
  championLine(): string | null;
  payrollTable(): HTMLElement | null;
  /** A wrestler's check, and the slip that says what it paid for; `pre` goes before the IDs where a page shows them beside a file (I520). */
  payCheck(c: PayCheck, pre?: string): HTMLElement;
  paySlip(c: PayCheck, pre?: string, caption?: string): HTMLElement;
  tvBooks(): HTMLElement | null;
  drawsPanel(): HTMLElement | null;
  showWord(kind: string): string;
  venueLink(townId: string | undefined, town: string, bid: string, small?: boolean): Child;
  cardFront(card: PictureCard, cls?: string): HTMLElement;
  cardsLink(card: PictureCard, bid: string, text: string): HTMLElement;
  wallAttrs(): { class: string; style: string };
}

type Deal = NonNullable<OwnerRosterEntry['deal']>;

/** The roster and its offer sheet read the current Office and any edits still on the desk. */
interface TalentPage {
  talentTab: 'roster' | 'free' | 'other';
  talentSelected: string | null;
  talentShown: Set<string>;
  talentOpen: boolean;
  talentRefocus: boolean;
  rosterPlace: { key: string; top: number } | null;
  pendingRoster: { moves: RosterMoves; focus: string } | null;
  readonly missedSigning: { week: number; text: string } | null;
  readonly heldCards: { loop?: Build; big?: Build; draft?: WeekCards; proposal: WeekCards } | null;
  readonly panel: PanelKey | null;
  readonly playing: boolean;
  set panelOpener(id: string | null);
  readonly noPotential: Potential;
  readonly recordShort: Record<string, string>;
  readonly tradeHelp: HelpSection;
  ageOf(id: string): number;
  profileOf(id: string): WrestlerProfile | null;
  backgroundOf(id: string): (Background & { authored: boolean }) | null;
  attractionOf(id: string): Attraction | null;
  attractionDates(a: Attraction, week: number): string;
  drawsNow(): TownDraw[];
  townById(id: string | undefined): Town | undefined;
  bookerName(): string;
  flatPay(g: Save): Cents | null;
  cardPrintings(id: string): HTMLElement | null;
  filePayItem(item: Keepsake, sid: string, latest: boolean): HTMLElement;
  whoByName(name: string): Child;
  level(): Difficulty;
  weekOfficeDraft(d: Extract<Decision, { kind: 'owner' }>): OwnerDraft;
  ownerDraftOf(o: OwnerDecisions): OwnerDraft;
  setDraft(key: string, value: unknown, rerender?: boolean): void;
  actionBar(spec: { where: 'roster'; status: Child; actions: Child[] }, id?: string): HTMLElement;
  changeAnswer(key: string, reviewOrder?: boolean): void;
  reopenOffice(): void;
  /** Set the owner's own cap on points, or take it off (I525). */
  setPointsCap(points: number | null, focus: string): void;
  landOn(): void;
  stepBefore(mine: StepKind): boolean;
  pro(id: string): Pronouns;
  bandRank(v: number): number;
  tradeLine(deal?: Pick<Deal, 'traded'>): HTMLElement | null;
  potentialFor(id: string, world?: World, entry?: OwnerRosterEntry | null): Potential | null;
  styleShort(id: string): string;
  mixedGame(): boolean;
  shortWeeks(deal?: Deal): number;
  underpaidCell(r: OwnerRosterEntry): HTMLElement | string;
  dropPanel(): void;
  statusWord(id: string, status: string): string;
  dealText(r: OwnerRosterEntry, mark?: boolean): string;
  bookedThisWeek(): Set<string>;
  mark(kind: MarkKind, detail?: Parameters<typeof markDetail>[1], quiet?: boolean, inControl?: boolean): HTMLElement;
  worthText(deal: Deal, id: string): string;
  openPay(id: string, week: number, back: string): void;
  shortOf(deal: Deal): 'no' | 'short' | 'sore';
  profile(): PromotionProfile;
  stepElsewhere(tab: 'card' | 'office', id?: string): HTMLElement;
  detailsBox(id: string, summary: string, children: Child[]): HTMLElement;
  sheetNow(): boolean;
  underpaidNow(r: OwnerRosterEntry, wk: number): { state: NonNullable<UnderpayFix> | 'none'; renewalWeek: string | undefined };
  /** How closely a raise's cost is told: to the dollar under salary talks, where he names his figure (D257). */
  payLevel(): Difficulty;
  /** How a man's own answer on a raise stands, under salary talks. */
  raiseSaidOf(id: string): RaiseSaid;
  openRaiseLetter(id: string): (() => void) | null;
}

export let board: BoardPage;
export function connectBoards(page: BoardPage): void { board = page; }

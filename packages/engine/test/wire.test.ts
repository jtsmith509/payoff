/**
 * The wire and the richer facts (Parking lot 73, D205): a rival office that signed one of your men wires the news;
 * a jump with no named office stays the booker's memo. Mail about a man carries his age, and a deal when it was
 * signed, so the paper can say so without making anything up. The stations' call letters belong to no real station.
 */
import { describe, expect, it } from 'vitest';
import { constantsHash, loadPinnedConstants } from '@payoff/constants';
import {
  DEFAULT_HOOKS, ENGINE_VERSION, RULESET_VERSION, STANDARD_SCENARIO, ageAt, bidOffers, channelSix, createDraftWorld, discloseFacts, generateDraftPool,
  generateWorld, officeDraft, routeFacts, tick, type Fact, type SimEvent, type World,
} from '../src/index';

const c = loadPinnedConstants();
const id = (seed: number) => ({ seed, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(c) });
const pool = generateDraftPool(id(2), c, { recipe: 2 });
const world = createDraftWorld(pool, officeDraft(pool, 'weak'), c);
const man = world.promotion!.roster[0]!;
const withMan = (w: World, patch: Record<string, unknown>) => ({ ...w, wrestlers: { ...w.wrestlers, [man]: { ...w.wrestlers[man]!, ...patch } } }) as World;
const run = (w: World) => tick(w, { constants: c, hooks: { ...DEFAULT_HOOKS, ownerDecisions: (a) => ({ ...DEFAULT_HOOKS.ownerDecisions(a), release: null, hire: null }) } });
const contact = world.contacts[0]!;
const ageNow = (week: number) => Math.floor(ageAt(world.characters[man]!, week));

describe('a jump comes by wire when an office signed him', () => {
  it('one item on the telegram, from that office\'s promoter, and no memo', () => {
    const r = run(withMan(world, { pendingDeparture: true, leaving: 'jumped', jumpedTo: contact.id }));
    const items = r.world.inbox.filter((it) => it.claim === 'jumped');
    expect(items.map((it) => it.channel)).toEqual(['telegram']);
    expect(items[0]!.sender).toBe(contact.id);
    expect(items[0]!.names[contact.id]).toBe(contact.name);
    expect(items[0]!.content).toMatchObject({ wrestlerId: man, office: contact.office, promoter: contact.name, officeId: contact.id, age: ageNow(items[0]!.occurredWeek) });
  });
  it('a jump with no named office stays the booker\'s memo', () => {
    const r = run(withMan(world, { pendingDeparture: true, leaving: 'jumped' }));
    const items = r.world.inbox.filter((it) => it.claim === 'jumped');
    expect(items.map((it) => it.channel)).toEqual(['office_memo']);
    expect(items[0]!.sender).toBe(world.promotion!.staff.booker.id);
  });
  it('routing alone: the office decides the channel', () => {
    const fact = (content: Record<string, unknown>): Fact => ({
      id: 'E7.1', eventRef: 'E7', week: 9, day: null, phase: 'start_of_week', townId: null, showId: null, matchOccurrence: null, claim: 'jumped', subjects: ['W1'],
      witnesses: [], crowd: false, audience: 'office', roles: ['owner'], recipients: [], basis: 'records', source: null, inCharacter: false, content,
    });
    const to = { id: 'O', roles: ['owner' as const], bookerId: 'B', incidents: new Set<string>(), nameOf: (x: string) => ({ W1: 'Sid', X3: 'Walt Draper', B: 'Bob' } as Record<string, string>)[x] };
    expect(routeFacts([fact({ wrestlerId: 'W1', office: 'the Lakeshore office', promoter: 'Walt Draper', officeId: 'X3' })], to).map((it) => [it.channel, it.sender])).toEqual([['telegram', 'X3']]);
    expect(routeFacts([fact({ wrestlerId: 'W1' })], to).map((it) => [it.channel, it.sender])).toEqual([['office_memo', 'B']]);
  });
});

describe('the facts carry what the world knows', () => {
  it('a retirement, its refund and the vacated belt carry his age', () => {
    const champ = { ...world, promotion: { ...world.promotion!, title: world.promotion!.title ? { ...world.promotion!.title, holder: man } : world.promotion!.title } } as World;
    const r = run(withMan(champ, { pendingRetirement: true }));
    const facts = discloseFacts(r.events);
    const week = r.events.find((e) => e.type === 'retirement')!.week;
    for (const claim of ['retirement', 'allowance_refund'] as const) expect(facts.find((f) => f.claim === claim)!.content.age).toBe(ageNow(week));
    if (world.promotion!.title) expect(facts.find((f) => f.claim === 'title_vacated')!.content.age).toBe(ageNow(week));
  });
  it('a deal says when it was signed', () => {
    const e: SimEvent = { id: 'E3', seq: 3, week: 12, day: null, phase: 'start_of_week', townId: null, showId: null, type: 'deal', participants: ['O', 'W1'], payload: { kind: 'ending', key: 'W1/1', wrestlerId: 'W1', endsWeek: 16, guarantee: 60_000, points: 2, trend: 'same', signedWeek: 3 } } as unknown as SimEvent;
    expect(discloseFacts([e])[0]!.content.signedWeek).toBe(3);
    // A world on personal deals (D175), every deal ending four weeks after the week it ticks: the booker's heads-up.
    const dealt = generateWorld(id(4), c, { economy: { version: 1 } });
    const r = run({ ...dealt, wrestlers: Object.fromEntries(Object.entries(dealt.wrestlers).map(([k, x]) => [k, x.deal ? { ...x, deal: { ...x.deal, endsWeek: dealt.week + 1 + 4 } } : x])) } as World);
    const ending = discloseFacts(r.events).filter((f) => f.claim === 'deal' && f.content.kind === 'ending');
    expect(ending.length).toBeGreaterThan(0);
    for (const f of ending) expect(f.content.signedWeek).toBe(dealt.wrestlers[f.content.wrestlerId as string]!.deal!.signedWeek);
  });
});

/** Every call sign a real US station is known to have held (web search, 2026-12-11; D205). */
const REAL_CALL_SIGNS = ['WHCT', 'WRVL', 'WGRT', 'KSPN', 'WNHV', 'KMLD', 'WTRB', 'WELM', 'KWLO', 'WBRK', 'WKHC', 'WCFL', 'WMRH', 'WPAD', 'WKHB', 'WHRX', 'WPDQ', 'WGTQ', 'WKHZ', 'WMHQ', 'WGHQ', 'KSPJ', 'WHBJ', 'WHZR', 'KSQN', 'WTJB', 'WEJM', 'KWJB', 'WBJF', 'WKJH', 'KQSP', 'WEQM', 'WBQK', 'WXHC', 'WBZF', 'WQHC', 'WBXF'];
/** The letters before 0.62.0, three of which no real station held and stay. */
const OLD = ['WHCT', 'WKHC', 'WMBK', 'WFVT', 'WCFL', 'WMRH', 'WPAD', 'WRVL', 'WGRT', 'KSPN', 'WNHV', 'KMLD', 'WTRB', 'KCDR', 'WELM', 'KWLO', 'WBRK'];
const KEPT = ['WMBK', 'WFVT', 'KCDR'];

describe('call letters', () => {
  const towns = ['T-A', 'T-B', 'T-C', 'T-D', 'T-E'];
  const offers = bidOffers(towns, 'T-M');
  const signs = [channelSix(towns).callSign, ...offers.flatMap((o) => [...o.stations, ...o.counters.flatMap((k) => k.terms.stations ?? [])].map((s) => s.callSign))];
  it('no station has a real station\'s letters, and only the three clear ones are kept', () => {
    expect(signs.filter((s) => REAL_CALL_SIGNS.includes(s))).toEqual([]);
    expect([...new Set(signs.filter((s) => OLD.includes(s)))].sort()).toEqual([...KEPT].sort());
    expect(new Set(signs).size).toBe(17);
    for (const s of signs) expect(s).toMatch(/^[WK][A-Z]{3}$/);
  });
});

/**
 * The interaction map (D182): its declarations stay true to the formula registry and the engine's exports, and the
 * map it computes reads them correctly.
 */
import { describe, expect, it } from 'vitest';
import * as engine from '../src/index';
import { buildRegistry } from '../src/index';
import { LINKS, MACHINERY, VARIABLES, declarationProblems, interactionMap, readVar, renderInteractionsMarkdown, type Link, type VarId } from '../src/registry/interactions-entry';

const registry = buildRegistry();
const entries = new Map(registry.list().map((e) => [e.id, e] as const));

describe('the declarations', () => {
  it('have no unknown variables, duplicates or empty links', () => {
    expect(declarationProblems()).toEqual([]);
  });
  it('declare every registry entry exactly once, as a link or as machinery', () => {
    const declared = [...LINKS.filter((l) => !l.id.startsWith('module:')).map((l) => l.id), ...MACHINERY];
    expect([...declared].sort()).toEqual([...entries.keys()].sort());
  });
  it('read each entry by an input it takes (named in its boundary cases; an optional one in at least one)', () => {
    const wrong: string[] = [];
    for (const l of LINKS.filter((x) => !x.id.startsWith('module:'))) {
      const e = entries.get(l.id)!;
      const inputs = new Set(e.boundaryCases.flatMap((b) => (b.input && typeof b.input === 'object' ? Object.keys(b.input as object) : [])));
      for (const r of l.reads) if (typeof r !== 'string' && !inputs.has(r[1])) wrong.push(`${l.id} reads ${r[0]} by ${r[1]}, which it doesn't take`);
    }
    expect(wrong).toEqual([]);
  });
  it('name a real engine export for each mechanism outside the registry', () => {
    const missing = LINKS.filter((l) => l.id.startsWith('module:') && !(l.id.slice(7) in engine)).map((l) => l.id);
    expect(missing).toEqual([]);
  });
  it('leave no variable unconnected', () => {
    const used = new Set<VarId>(LINKS.flatMap((l) => [...l.reads.map(readVar), ...l.writes]));
    expect((Object.keys(VARIABLES) as VarId[]).filter((x) => !used.has(x))).toEqual([]);
  });
});

describe('the map', () => {
  const tiny: Link[] = [
    { id: 'a', reads: ['w.persona'], writes: ['n.quality'] },
    { id: 'b', reads: ['n.quality'], writes: ['n.stars'] },
    { id: 'c', reads: ['n.stars'], writes: ['p.exponent'] },
    { id: 'd', reads: ['p.exponent'], writes: ['b.pairing'], booker: true },
  ];
  const m = new Map(interactionMap(tiny).map((x) => [x.id, x] as const));
  it('what a variable changes directly, and what it reaches by the shortest chain', () => {
    const p = m.get('w.persona')!;
    expect(p.direct).toEqual([{ link: 'a', writes: ['n.quality'] }]);
    expect(p.reach.map((r) => r.target)).toEqual(['n.stars', 'p.exponent', 'b.pairing']);
    expect(p.reach.at(-1)!.path).toEqual(['w.persona', 'n.quality', 'n.stars', 'p.exponent', 'b.pairing']);
    expect(p.reach.at(-1)!.links).toEqual(['a', 'b', 'c', 'd']);
  });
  it('how it reaches a booking: read by the booker, through a chain, or never', () => {
    expect(m.get('p.exponent')!.booking.how).toBe('booker');
    expect(m.get('w.persona')!.booking).toMatchObject({ how: 'through', path: ['w.persona', 'n.quality', 'n.stars', 'p.exponent'] });
    expect(m.get('t.buzz')!.booking.how).toBe('never');
  });
  it('on the real declarations: a hidden grade reaches the booking through the booker\'s estimates; the heat exponent he reads', () => {
    const real = new Map(interactionMap().map((x) => [x.id, x] as const));
    expect(real.get('p.exponent')!.booking.how).toBe('booker');
    expect(real.get('w.physicality')!.booking).toMatchObject({ how: 'through', path: ['w.physicality', 'w.estimates'] });
    // A town's buzz moves the crowd, and the crowd's size moves the records he reads.
    expect(real.get('t.buzz')!.booking).toMatchObject({ how: 'through' });
    expect(real.get('t.buzz')!.booking.path!.at(0)).toBe('t.buzz');
  });
  it('renders every variable', () => {
    const md = renderInteractionsMarkdown();
    for (const v of Object.values(VARIABLES)) expect(md).toContain(`### ${v.name}`);
  });
});

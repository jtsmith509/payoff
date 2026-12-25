import { describe, expect, it } from 'vitest';
import * as schema from '../../constants/src/schema';
import * as blocked from '../../engine/src/gen/naming/blocked-names';
import { CULTURES } from '../../engine/src/gen/naming/cultures';
import { tiered } from '../../engine/src/gen/naming/random';
import { liftNames, packTables, standIn, tableText } from '../art/page-tables';
import * as booker from '../src/booker-line-list';
import * as cast from '../src/cast-biographies';
import * as lives from '../src/lives';
import * as cards from '../src/office-card-list';
import * as paper from '../src/paper-stories';
import * as station from '../src/station-line-list';

// The page carries its longest lists squeezed (I505). What it reads back has to be what the files say.
describe('the page’s long lists, squeezed', () => {
  it('come back word for word, key for key', async () => {
    const { text, standIns } = await packTables();
    const back = (JSON.parse(text) as unknown[]).slice(0, -1);
    expect(back).toEqual([lives, paper, cast, schema, cards, station, booker, blocked].map((m) => ({ ...m })));
    // The order of a list's keys is kept too: the constants are read in it.
    expect(JSON.stringify(back)).toBe(JSON.stringify([lives, paper, cast, schema, cards, station, booker, blocked]));
    expect([...standIns.keys()].map((f) => f.split('/').slice(-3).join('/')))
      .toEqual(['web/src/lives.ts', 'web/src/paper-stories.ts', 'web/src/cast-biographies.ts', 'constants/src/schema.ts', 'web/src/office-card-list.ts', 'web/src/station-line-list.ts', 'web/src/booker-line-list.ts', 'gen/naming/blocked-names.ts']);
  });

  it('gives everybody the same names to be born with (I522)', async () => {
    const { text, names } = await packTables(), specs = (JSON.parse(text) as { names: string[] }[]).at(-1)!.names;
    const pools = specs.map((s) => JSON.stringify(tiered(s)));
    const all = Object.values(CULTURES).flatMap((c) => [c.male, c.female, c.surnames]);
    for (const pool of all) expect(pools).toContain(JSON.stringify(pool));
    // Seven files: eighteen heritages with three lists each, and the two everyday lists.
    expect([names.size, specs.length]).toEqual([7, all.length + 2]);
    expect([...names.values()].join('')).not.toMatch(/Kowalski|Harold/);
    const { specs: two, code } = liftNames('const A = tiered(`Ann  Bo\n | Cy`), B = tiered(`Di`);', 4, 9);
    expect(two).toEqual(['Ann Bo | Cy', 'Di']);
    expect(code).toContain('const A = tiered(NAMES[4]), B = tiered(NAMES[5]);');
    expect(() => liftNames("const A = tiered(`Ann`), B = tiered('Bo');", 0, 9)).toThrow();
  });

  it('are asked for by the same names', () => {
    expect(standIn(2, ['LIVES', 'MORE_TRADES'])).toBe("import { TABLES } from './page-tables';\nexport const { LIVES, MORE_TRADES } = TABLES[2];\n");
  });

  it('refuses anything a page of text can’t carry', () => {
    expect(() => tableText('x.ts', { A: ['fine'], b: () => 1 })).toThrow(/x\.ts.*b/);
    expect(() => tableText('x.ts', { A: { when: undefined } })).toThrow(/x\.ts.*A/);
    expect(() => tableText('x.ts', { A: [Number.NaN] })).toThrow(/x\.ts.*A/);
    expect(tableText('x.ts', { A: ['fine', { b: null }] })).toBe('{"A":["fine",{"b":null}]}');
  });
});

import { describe, expect, it } from 'vitest';
import * as schema from '../../constants/src/schema';
import * as blocked from '../../engine/src/gen/naming/blocked-names';
import { packTables, standIn, tableText } from '../art/page-tables';
import * as cast from '../src/cast-biographies';
import * as lives from '../src/lives';
import * as cards from '../src/office-card-list';
import * as road from '../src/road-stories';

// The page carries its longest lists squeezed (I505). What it reads back has to be what the files say.
describe('the page’s long lists, squeezed', () => {
  it('come back word for word, key for key', async () => {
    const { text, standIns } = await packTables();
    const back = JSON.parse(text) as unknown[];
    expect(back).toEqual([lives, road, cast, schema, cards, blocked].map((m) => ({ ...m })));
    // The order of a list's keys is kept too: the constants are read in it.
    expect(JSON.stringify(back)).toBe(JSON.stringify([lives, road, cast, schema, cards, blocked]));
    expect([...standIns.keys()].map((f) => f.split('/').slice(-3).join('/')))
      .toEqual(['web/src/lives.ts', 'web/src/road-stories.ts', 'web/src/cast-biographies.ts', 'constants/src/schema.ts', 'web/src/office-card-list.ts', 'gen/naming/blocked-names.ts']);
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

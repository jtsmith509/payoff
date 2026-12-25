/**
 * The page's longest lists of words and figures, squeezed (I505): the wrestlers' lives, the road's stories, the named cast's
 * backgrounds, the constants' table, and since I520 the office's cards and the names nobody may be given. They are nothing but text, so the build lifts them out of the script, packs them
 * together as one block and leaves a stand-in that reads each list back under the same name. The files stay the source.
 */
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';

const web = join(dirname(fileURLToPath(import.meta.url)), '..');
const FILES = ['src/lives.ts', 'src/road-stories.ts', 'src/cast-biographies.ts', '../constants/src/schema.ts', 'src/office-card-list.ts', '../engine/src/gen/naming/blocked-names.ts'].map((f) => join(web, f));

/** One file's lists as text. A function, a gap or a number text can't write would be lost on the way, so it stops the build. */
export function tableText(file: string, lists: Readonly<Record<string, unknown>>): string {
  for (const [name, list] of Object.entries(lists)) {
    const text = JSON.stringify(list) as string | undefined;
    if (text === undefined || !isDeepStrictEqual(JSON.parse(text), list)) throw new Error(`${file}: ${name} is more than text, so the page can't carry it squeezed (I505)`);
  }
  return JSON.stringify(lists);
}

/** What the script holds in a file's place. */
export const standIn = (at: number, names: readonly string[]): string =>
  `import { TABLES } from './page-tables';\nexport const { ${names.join(', ')} } = TABLES[${at}];\n`;

export async function packTables(): Promise<{ text: string; standIns: Map<string, string> }> {
  const texts: string[] = [], standIns = new Map<string, string>();
  for (const [i, file] of FILES.entries()) {
    const lists = { ...(await import(file) as Record<string, unknown>) };
    texts.push(tableText(file, lists));
    standIns.set(file, standIn(i, Object.keys(lists)));
  }
  return { text: `[${texts.join(',')}]`, standIns };
}

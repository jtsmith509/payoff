/**
 * The page's longest lists of words and figures, squeezed (I505): the wrestlers' lives, the paper's stories, the named cast's
 * backgrounds, the constants' table, since I520 the office's cards and the names nobody may be given,
 * since I534 the station's and the booker's lines, and since I546 the paper's last ones. They are nothing but text, so the build lifts them out of the script, packs them
 * together as one block and leaves a stand-in that reads each list back under the same name. The files stay the source.
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';
import ts from 'typescript';

const web = join(dirname(fileURLToPath(import.meta.url)), '..');
const FILES = ['src/lives.ts', 'src/paper-stories.ts', 'src/cast-biographies.ts', '../constants/src/schema.ts', 'src/office-card-list.ts', 'src/station-line-list.ts', 'src/booker-line-list.ts', 'src/last-line-list.ts', '../engine/src/gen/naming/blocked-names.ts'].map((f) => join(web, f));

// The names people are born with (I522): each file's pools are text inside `tiered(...)`, so only that text is lifted.
const NAMES = ['american', 'asian-american', 'british-isles', 'central-european', 'index', 'scandinavian-jewish', 'southern-european'].map((f) => join(web, `../engine/src/gen/naming/cultures/${f}.ts`));

/** A file's `tiered` texts, with the breaks between names as single spaces, and the file asking for them by number from `first`. */
export function liftNames(source: string, first: number, at: number): { specs: string[]; code: string } {
  const specs: string[] = [], code = source.replace(/tiered\(`([^`$\\]*)`\)/g, (_, names: string) => `tiered(NAMES[${first + specs.push(names.trim().replace(/\s+/g, ' ')) - 1}])`);
  if (!specs.length || /tiered\((?!NAMES\[)/.test(code.replace(/\/\*[\s\S]*?\*\//g, ''))) throw new Error("a list of names the page can't carry squeezed (I522)");
  return { specs, code: `import { TABLES } from ${JSON.stringify(join(web, 'src/page-tables'))};\nconst NAMES = TABLES[${at}].names;\n${code}` };
}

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

// Mixed files (I527). Only the named initializers travel as data. The city builder,
// the random picks and the code around the tables stay in their original modules.
const PARTS = {
  '../engine/src/gen/naming/cities.ts': ['TABLE'],
  '../engine/src/gen/naming/ring-names.ts': ['WEST', 'NICKNAMES', 'TITLES'],
  '../engine/src/gen/faces.ts': ['FACES'],
  'src/places.ts': ['BUILDINGS'],
  'src/air-words.ts': ['MOMENT_WORDS'],
  'src/art.ts': ['ICONS', 'GLYPHS', 'SIGN_GLYPHS'],
};

/** Read only plain literals and earlier lists in the same file (WEST in ring names).
 * Refuse new expressions instead of evaluating code or quietly dropping a field. */
function liftLists(file: string, keys: string[], at: number) {
  const source = readFileSync(file, 'utf8'), tree = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true);
  const lists: Record<string, unknown> = {};
  function read(e: ts.Expression): unknown {
    if (ts.isStringLiteralLike(e)) return e.text;
    if (ts.isNumericLiteral(e)) return Number(e.text);
    if (e.kind === ts.SyntaxKind.TrueKeyword || e.kind === ts.SyntaxKind.FalseKeyword) return e.kind === ts.SyntaxKind.TrueKeyword;
    if (ts.isIdentifier(e) && Object.hasOwn(lists, e.text)) return lists[e.text];
    if (ts.isArrayLiteralExpression(e)) return e.elements.map(read);
    if (ts.isObjectLiteralExpression(e)) return Object.fromEntries(e.properties.map(p => {
      if (!ts.isPropertyAssignment(p) || ts.isComputedPropertyName(p.name)) throw new Error(file + ': expected a named field');
      return [p.name.text, read(p.initializer)];
    }));
    throw new Error(file + ': expected plain data at ' + e.getText());
  }
  let code = `import { TABLES } from ${JSON.stringify(join(web, 'src/page-tables'))};\n`, start = 0;
  for (const s of tree.statements) if (ts.isVariableStatement(s)) for (const d of s.declarationList.declarations) {
    const key = d.name.getText();
    if (!keys.includes(key) || !d.initializer) continue;
    // Keep Object.freeze around a table that was frozen.
    const x = d.initializer, e = ts.isCallExpression(x) && x.expression.getText() === 'Object.freeze' ? x.arguments[0]! : x;
    lists[key] = read(e);
    code += source.slice(start, e.getStart()) + `TABLES[${at}].${key}`;
    start = e.end;
  }
  if (Object.keys(lists).length !== keys.length) throw new Error(file + ': missing list');
  return { lists, code: code + source.slice(start) };
}

export async function packTables(): Promise<{ text: string; standIns: Map<string, string>; names: Map<string, string> }> {
  const texts: string[] = [], standIns = new Map<string, string>(), names = new Map<string, string>(), specs: string[] = [];
  for (const [i, file] of FILES.entries()) {
    const lists = { ...(await import(file) as Record<string, unknown>) };
    texts.push(tableText(file, lists));
    standIns.set(file, standIn(i, Object.keys(lists)));
  }
  for (const file of NAMES) {
    const lifted = liftNames(readFileSync(file, 'utf8'), specs.length, FILES.length);
    specs.push(...lifted.specs);
    names.set(file, lifted.code);
  }
  const data = { names: specs };
  for (const [path, keys] of Object.entries(PARTS)) {
    const file = join(web, path), { lists, code } = liftLists(file, keys, FILES.length);
    Object.assign(data, lists);
    names.set(file, code);
  }
  texts.push(tableText('names', data));
  return { text: `[${texts.join(',')}]`, standIns, names };
}

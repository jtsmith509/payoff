/**
 * The page's own words about television fit 1952 (Parking lot 73's deferred interface words): a 1952 wrestling
 * program went out live (videotape came in 1956), so nothing on the page is "taped"; the station's tryout weeks are
 * its trial broadcasts, not auditions; what it pays during them is the station's fee, not a pilot fee; and a week's
 * television is a broadcast, not an episode. Every string the page can show is read out of its source, comments aside.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';

const MODERN = /\b(auditions?|tap(?:e|es|ed|ing)|pilot fees?|episodes?)\b/i;
const root = join(__dirname, '..', '..');
const files = [
  ...readdirSync(join(root, 'web', 'src')).filter((f) => f.endsWith('.ts')).map((f) => join(root, 'web', 'src', f)),
  join(root, 'engine', 'src', 'play', 'scenario.ts'),
];

/** Include single-word labels, template parts and JSX text as well as whole sentences. */
function shownStrings(file: string): string[] {
  const src = ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true);
  const out: string[] = [];
  const visit = (n: ts.Node) => {
    if (ts.isStringLiteral(n) || ts.isJsxText(n) || ts.isNoSubstitutionTemplateLiteral(n) || ts.isTemplateHead(n) || ts.isTemplateMiddle(n) || ts.isTemplateTail(n)) {
      out.push(n.text);
    }
    n.forEachChild(visit);
  };
  visit(src);
  return out;
}

describe('the page\'s television words fit 1952', () => {
  it('no string the page shows says taped, audition, pilot fee or episode', () => {
    const found = files.flatMap((f) => shownStrings(f).filter((s) => /\s/.test(s) && MODERN.test(s)).map((s) => `${f.split('/').slice(-2).join('/')}: ${s.trim().slice(0, 90)}`));
    expect(found).toEqual([]);
  });
});

// Q111. Include the nested views, accessible names, table abbreviations and both engine sources of player copy.
it('calls a wrestler’s ability to sell tickets Drawing Power or DP', () => {
  const web = join(root, 'web', 'src');
  const sources = [
    ...readdirSync(web, { recursive: true, encoding: 'utf8' }).filter(f => /\.(?:tsx?|html|css)$/.test(f)).map(f => join(web, f)),
    join(root, 'engine', 'src', 'play', 'scenario.ts'),
    join(root, 'engine', 'src', 'sim', 'crowd.ts'),
  ];
  const old = (s: string) => /\bstar\s+power\b/i.test(s) || /\bSP\b/.test(s);
  const found = sources.flatMap(file => {
    const copy = /\.tsx?$/.test(file) ? shownStrings(file)
      : readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\/|<!--[\s\S]*?-->/g, '').split('\n');
    return copy.filter(old).map(s => `${file.slice(root.length + 1)}: ${s.trim().slice(0, 100)}`);
  });
  expect(found).toEqual([]);
});

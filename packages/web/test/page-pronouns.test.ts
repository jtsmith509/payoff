/**
 * A wrestler on the page can be in either division (backlog 34), so the page never hard-codes "his" or "her" for one:
 * it takes the wrestler's own words (`pro(id)`) or says it without a pronoun. This reads every string the page can show
 * out of its source, as the era-words test does, for the phrases the TV Bids plans once wrote about their wrestler.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';

const FIXED = /\b(his|her) (bouts?|interviews?)\b|\bin his $/i;
const src = join(__dirname, '..', 'src');
const files = readdirSync(src).filter((f) => f.endsWith('.ts')).map((f) => join(src, f));

function shownStrings(file: string): string[] {
  const sf = ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true);
  const out: string[] = [];
  const visit = (n: ts.Node) => {
    if (ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n) || ts.isTemplateHead(n) || ts.isTemplateMiddle(n) || ts.isTemplateTail(n)) {
      if (/\s/.test(n.text)) out.push(n.text);
    }
    n.forEachChild(visit);
  };
  visit(sf);
  return out;
}

describe('the page names a wrestler\'s bout without a fixed pronoun', () => {
  it('no string the page shows says "his bout", "her interview" or "in his …"', () => {
    const found = files.flatMap((f) => shownStrings(f).filter((s) => FIXED.test(s)).map((s) => `${f.split('/').pop()}: ${s.trim().slice(0, 90)}`));
    expect(found).toEqual([]);
  });
});

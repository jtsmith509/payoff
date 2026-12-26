/** A brace lost in a merge puts every rule after it inside the rule before: the page's own styles must open and close in pairs (I470). */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const read = (f: string): string => readFileSync(fileURLToPath(new URL(f, import.meta.url)), 'utf8');
/** Comments and quoted text gone, the lines kept: what's left has only the braces that open and close rules. */
const plain = (css: string): string => css.replace(/\/\*[\s\S]*?\*\/|"[^"\n]*"|'[^'\n]*'/g, (x) => x.replace(/[^\n]/g, ''));
/** The first line, counted from 1, where a new section starts while a rule before it is still open; null when all is well. */
function leftOpen(css: string): number | null {
  const lines = css.split('\n'), bare = plain(css).split('\n');
  let depth = 0;
  for (let i = 0; i < bare.length; i++) {
    if (depth !== 0 && /^\/\*/.test(lines[i]!)) return i + 1;
    depth += (bare[i]!.match(/\{/g) ?? []).length - (bare[i]!.match(/\}/g) ?? []).length;
    if (depth < 0) return i + 1;
  }
  return depth === 0 ? null : lines.length;
}

describe('the page\'s styles', () => {
  it('close every rule they open, section by section', () => {
    const page = read('../src/page.html');
    for (const [, css] of page.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)) expect(leftOpen(css!)).toBeNull();
    expect(leftOpen(read('../src/ui/frame.css'))).toBeNull();
  });
  it('would notice a brace lost between two sections', () => {
    expect(leftOpen('@media (max-width: 9px) {\n  a { top: 0 }\n\n/* Next. */\nb { top: 0 }')).toBe(4);
    expect(leftOpen('a { content: "}" }\n/* { */\nb { top: 0 }')).toBeNull();
  });
});

import { createRequire } from 'node:module';
import { describe, expect, it } from 'vitest';

const { parseHeaders, safeDecode } = createRequire(import.meta.url)('../scripts/site-server.cjs') as {
  parseHeaders: (text: string) => Record<string, Record<string, string>>;
  safeDecode: (s: string) => string | null;
};

describe('site-server (the test servers\' shared helpers)', () => {
  it('parseHeaders: blocks by path, indented lines only, comments and blank lines skipped, CRLF stripped', () => {
    const text = '# the site\r\n/*\r\n  X-A: one\r\n  Content-Security-Policy: default-src \'none\'; img-src data: \'self\'\r\n\r\n# finish files\r\n/finishes/*\r\n  Cache-Control: public, max-age=1\r\n  # not a header\r\n';
    expect(parseHeaders(text)).toEqual({
      '/*': { 'X-A': 'one', 'Content-Security-Policy': "default-src 'none'; img-src data: 'self'" },
      '/finishes/*': { 'Cache-Control': 'public, max-age=1' },
    });
  });

  it('parseHeaders: an indented line before any path belongs to nothing', () => {
    expect(parseHeaders('  X-A: one\n/x\n  Y: 2\n')).toEqual({ '/x': { Y: '2' } });
  });

  it('safeDecode: a plain or escaped name decodes; a malformed escape gives null instead of throwing', () => {
    expect(safeDecode('a%20b.webp')).toBe('a b.webp');
    expect(safeDecode('%E0%A4%A')).toBeNull();
    expect(safeDecode('100%')).toBeNull();
  });
});

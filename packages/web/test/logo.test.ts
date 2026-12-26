/** The game's mark (I526): one drawing, its holes cut out and its letters traced, and the pictures made from it. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { loadingTicket, LOADING_HOLES, punched, ticketMain, ticketSquare, ticketStub, ticketTab, TICKET_MAIN, TICKET_STUB } from '../src/logo';

const png = (file: string): [number, number] => {
  const b = readFileSync(new URL(`../public/${file}`, import.meta.url));
  return [b.readUInt32BE(16), b.readUInt32BE(20)];
};

describe('the ticket', () => {
  it('punches the same holes down both sides, all inside the card', () => {
    const d = punched(924, 392, 18, 54), side = (cmds: string): number[] => [...cmds.matchAll(/V([\d.]+)a18/g)].map((m) => Number(m[1]));
    const [right, left] = d.split('H0').map(side) as [number[], number[]];
    expect(right).toHaveLength(7);
    // Going down the right side a hole starts at its top; coming back up the left it starts at its foot.
    expect(right.map((y) => y + 18)).toEqual([...left].reverse().map((y) => y - 18));
    expect(Math.min(...right)).toBeGreaterThan(0);
    expect(Math.max(...left)).toBeLessThan(392);
    expect(d.endsWith('Z')).toBe(true);
  });

  it('fits the holes to any card, one at least', () => {
    expect(punched(40, 30, 5, 100)).toBe('M0 0H40V10a5 5 0 0 0 0 10V30H0V20a5 5 0 0 0 0 -10Z');
  });

  it('needs no typeface: every letter is an outline', () => {
    for (const art of [ticketMain(), ticketStub(), ticketSquare(), ticketSquare(null), ticketTab()]) {
      expect(art).not.toMatch(/<text|font-|undefined|NaN/);
      expect(art.match(/<svg/g)).toHaveLength(1);
    }
    expect(ticketMain().match(/<path/g)).toHaveLength(2 + 'PAYOFF'.length);
  });

  it('is one ticket: the halves are the same height and share their holes', () => {
    expect(TICKET_MAIN[1]).toBe(TICKET_STUB[1]);
    const rows = (art: string): string[] => [...art.matchAll(/V(\d+)a18/g)].map((m) => m[1]!);
    expect(rows(ticketMain())).toEqual(rows(ticketStub()));
  });

  it('counts eight holes in while the page arrives, and says so to a reader', () => {
    const html = loadingTicket(1234);
    expect(html.match(/<i><\/i>/g)).toHaveLength(LOADING_HOLES);
    expect(html).toContain('data-size="1234"');
    expect(html).toContain('Loading the office…');
  });

  it('comes in the sizes the page asks for', () => {
    expect(png('icon-32.png')).toEqual([32, 32]);
    expect(png('apple-touch-icon.png')).toEqual([180, 180]);
    expect(png('og.png')).toEqual([1200, 630]);
    expect(png('og-demo.png')).toEqual([1200, 630]);
  });
});

import { describe, expect, it } from 'vitest';
import { billFromReport, venueOf, type ShowBill } from '../src/bill';
import type { WeekReport } from '../src/report';
import { paintPoster, posterFilename } from '../src/poster';

const bill: ShowBill = {
  v: 1, kind: 'big', week: 47, date: '1952-11-22', town: 'Port Quinlan', townId: 'T-A', capacity: 4000,
  price: 225, promotion: 'Port Quinlan Wrestling', short: 'PQW', slogan: 'On the circuit', advertised: true,
  venue: venueOf('T-A', 'Port Quinlan'),
  bouts: [{ id: 'private-id', ids: ['a', 'b'], a: 'The Condor', b: 'Sid Tully', title: 'For the vacant championship',
    attraction: true, stip: 'Steel cage', premise: 'Can anyone stop the Condor?', moves: { a: 'Not for printing' } }],
};

// A deliberately wide face. Exercise the same layout as the browser, including the reserved margins.
function printed(b: ShowBill, proof = false) {
  const rows: string[] = [];
  const ctx = {
    font: '', fillRect() {}, save() {}, restore() {},
    measureText(s: string) {
      const size = Number(this.font.match(/([.\d]+)px/)![1]);
      return { width: s.length * size * 0.8, actualBoundingBoxAscent: size * 0.8, actualBoundingBoxDescent: size * 0.2 };
    },
    fillText(s: string, x: number, y: number, width?: number) {
      const m = this.measureText(s), half = Math.min(width ?? Infinity, m.width) / 2;
      expect(x - half).toBeGreaterThanOrEqual(20);
      expect(x + half).toBeLessThanOrEqual(1180);
      expect(y - m.actualBoundingBoxAscent).toBeGreaterThanOrEqual(20);
      expect(y + m.actualBoundingBoxDescent).toBeLessThanOrEqual(1580);
      rows.push(s);
    },
  };
  paintPoster(ctx as unknown as CanvasRenderingContext2D, b, proof, []);
  return rows.join(' ').toLowerCase();
}

describe('the public printing', () => {
  it('prints one announced bout with vacant title, attraction, stipulation and billing', () => {
    const text = printed(bill, true);
    for (const line of ['proof', 'for the vacant championship', 'steel cage', 'special attraction', 'can anyone stop the condor?',
      'supporting bouts to be announced', 'admission $2.25', 'november 22, 1952', 'printed with payoff wrestling · payoffwrestling.com']) expect(text).toContain(line);
    expect(text).not.toMatch(/private-id|not for printing|4000/);
  });
  it('fits the long names and every supporting bout of a full Classic without results', () => {
    const full = { ...bill, kind: 'tentpole' as const, event: 'Port Quinlan Lamplight Classic',
      bouts: Array.from({ length: 9 }, (_, i) => ({ ...bill.bouts[0]!, a: 'The Very Long Name of the Midnight Condor ' + i,
        b: 'A'.repeat(80) + i, winner: 'SECRET', finish: 'dirty', forecast: 'PRIVATE' })) };
    const text = printed(full);
    for (const x of full.bouts) {
      expect(text).toContain(x.a.toLowerCase());
      expect(text).toContain(x.b.toLowerCase());
    }
    expect(text).not.toMatch(/secret|dirty|private|proof/);
    expect(posterFilename(full)).toBe('port-quinlan-wrestling-port-quinlan-lamplight-classic-1952-11-22.png');
    expect(posterFilename({ ...bill, promotion: '../Club / *' })).toBe('club-port-quinlan-1952-11-22.png');
  });
  it('labels an older reconstructed card without supplying a result or inventing billing', () => {
    const rep = { week: 47, nights: [{ kind: 'big', town: bill.town, townId: bill.townId, capacity: 4000,
      matches: [{ a: 'Sid Tully', b: 'Abe Slade', winner: 'SECRET', finish: 'dirty' }] }] } as unknown as WeekReport;
    const old = billFromReport(rep, { date: bill.date, price: bill.price, promotion: bill.promotion, short: bill.short })!;
    expect(printed(old)).toContain('reconstructed');
    expect(printed(old)).not.toMatch(/secret|dirty|championship|proof|supporting bouts to be announced/);
  });
});

/**
 * The closed Office's report (audit pass 2): what the Office settled this week, as a stamped report, one row per thing
 * that was decided and none for what wasn't. Pure, so the order and the empty cases are pinned.
 */
import { describe, expect, it } from 'vitest';
import { officeReportRows } from '../src/office-report';

describe('the Office report', () => {
  it('only the tickets: one row', () => {
    expect(officeReportRows({ tickets: '$1.50 on the road' })).toEqual([{ label: 'Tickets', text: '$1.50 on the road' }]);
  });
  it('everything settled: the rows in the Office\'s order', () => {
    const rows = officeReportRows({ tickets: '$1.50', signed: 'Sid Tully', released: 'Bob Kane', turned: ['Ann Lee'], raises: ['Joe Moe', 'Al Roe'],
      december: '$2,000 production', announced: 'The belt', television: 'Accepted' });
    expect(rows.map((r) => r.label)).toEqual(['Tickets', 'Signed', 'Released', 'Turned', 'Raises', 'December', 'Announced', 'Television']);
    expect(rows.find((r) => r.label === 'Raises')?.text).toBe('Joe Moe, Al Roe');
  });
  it('empty lists and blank strings give no row', () => {
    expect(officeReportRows({ tickets: '$1.50', turned: [], raises: [], signed: '' }).map((r) => r.label)).toEqual(['Tickets']);
  });
});

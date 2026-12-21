import { describe, expect, it } from 'vitest';
import { gateLead } from '../src/gate-lead';

describe("Channel 6's gate goal, once the renewal is settled", () => {
  const base = { week: 38, goal: 950000, price: 250, capacity: 4000, forecast: '3,600–4,000 of 4,000' as string | null };

  it('names the goal, what a sellout grosses at this price, the paid house needed and the forecast', () => {
    expect(gateLead(base)).toBe('Gross at least $9,500 at the Week 38 show. Sat. Sept. 20 · at $2.50 a sellout grosses $10,000 · 3,800 paid needed · forecast 3,600–4,000 of 4,000');
  });

  it('says a sellout falls short at this price, and gives no house needed', () => {
    const t = gateLead({ ...base, price: 225 });
    expect(t).toContain('a sellout grosses $9,000, short of $9,500');
    expect(t).not.toContain('paid needed');
  });

  it('on Hard, with no forecast, ends at the house needed', () => {
    const t = gateLead({ ...base, forecast: null });
    expect(t.endsWith('3,800 paid needed')).toBe(true);
    expect(t).not.toContain('forecast');
  });
});

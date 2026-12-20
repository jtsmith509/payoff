/**
 * The Television Bids on paper (D197, step 4): the networks' letters as the office receives them, week by week; the
 * Saturday listings with the show in its slot; the accountant's report on what television paid.
 */
import { describe, expect, it } from 'vitest';
import { loadPinnedConstants } from '@payoff/constants';
import { offerTerms, type BidsState, type Television } from '@payoff/engine';
import { BIDS } from '../src/scenarios';
import { accountantRows, bidsLetters, choiceLetters, counterLetter, listings, LOCAL_SLOT, offerLetter, slotStart, type LetterContext } from '../src/bidspaper';

const C = loadPinnedConstants();
const { world } = BIDS.start(3, C, undefined, { economy: { version: 1 }, style: BIDS.style!, presence: true, moves: true });
const bids = world.bids!;
const ctx: LetterContext = { saturday: (wk) => `Saturday of week ${wk}`, monday: (wk) => `Monday of week ${wk}`, town: (id) => id, term: (o, t) => offerTerms(bids, o).counters.find((c) => c.id === t)?.label ?? t, local: 'Channel 6', localCall: 'WXYZ', to: { name: 'Port Quinlan Wrestling', building: 'the Armory', town: 'Port Quinlan' }, taken: new Set() };

describe('The Television Bids on paper', () => {
  it('writes each offer letter from its terms', () => {
    const ch = offerLetter(bids, 'challenger', ctx), nw = offerLetter(bids, 'network', ctx);
    expect(ch).toMatchObject({ id: 'bids-offer-challenger', week: 40, channel: 'tv_letter', masthead: 'The Keystone Television Network' });
    expect(ch.body).toContain('a full hour, Saturday 7:00–8:00 p.m., for two bouts and an interview, on our three stations: WHQZ Port Quinlan, WMBK Millbrook and WFVT Fairview.');
    expect(ch.body).toContain('We guarantee 26 weeks at $1,100 a week');
    expect(ch.body).toContain('one point (a fourth station, in Cedar Falls, or a fee of $1,350 a week)');
    expect(ch.body).toMatch(/answer by Saturday of week 41\.$/);
    expect(nw.body).toContain('a half-hour, Saturday 11:00–11:30 p.m., for one bout and an interview, on our twelve stations: WZHC Port Quinlan, WPAJ Port Adair and ten more stations in cities where you have never run.');
  });
  it('each letter is on its sender\'s letterhead, signed, dated, in the words of 1952 (Parking lot 73)', () => {
    const b: BidsState = { ...bids, counter: { offer: 'network', term: 'slot', week: 40, bar: 22.5, score: 20, agreed: false }, chosen: { offer: 'challenger', week: 41, answered: true } };
    const all = bidsLetters(b, 50, ctx);
    expect(all.length).toBeGreaterThan(4);
    for (const l of all) {
      expect(l.paper.kind, l.id).toBe('letter');
      expect(l.paper.letterhead.name, l.id).toBe(l.id === 'bids-local' ? 'Channel 6' : l.masthead);
      expect(l.paper.signature, l.id).toBe(l.paper.signer);
      expect(l.paper.title, l.id).toBe(l.id === 'bids-local' ? 'Station Manager' : 'Vice President, Programs');
      expect(l.paper.date, l.id).toBe(`Monday of week ${l.week}`);
      expect(l.headline, l.id).toBe(l.paper.subject);
      expect(JSON.stringify(l.paper), l.id).not.toMatch(/\btap(e|ed|es|ing)\b|pilot fee|audition|loop|episode/i);
    }
    // One signer per network, the same in every letter it sends.
    const by = (id: string) => new Set(all.filter((l) => l.id.endsWith(id)).map((l) => l.paper.signer));
    expect(by('challenger').size).toBe(1);
  });
  it('answers a counter only once it is answered, and keeps "p.m." whole', () => {
    const out: BidsState = { ...bids, counter: { offer: 'network', term: 'slot', week: 40, bar: 22.5 } };
    expect(counterLetter(out, ctx)).toBeNull();
    const no = counterLetter({ ...out, counter: { ...out.counter!, score: 20.68, agreed: false } }, ctx)!;
    expect(no).toMatchObject({ week: 41, masthead: 'The Meridian Broadcasting Company', headline: 'Your request' });
    expect(no.body).toContain('your request for the earlier slot, Saturday 10:00–10:30 p.m.: Channel 6\'s audience since our letter has averaged 20.68, against the 22.50 we looked for, and we cannot agree to it.');
    const yes = counterLetter({ ...out, counter: { ...out.counter!, score: 23.1, agreed: true } }, ctx)!;
    expect(yes.headline).toBe('Your request is agreed');
  });
  it('sends the chosen network\'s welcome, the other\'s regrets and Channel 6\'s word after the answer', () => {
    const took = choiceLetters({ ...bids, chosen: { offer: 'challenger', week: 40, answered: true } }, ctx);
    expect(took.map((l) => l.id)).toEqual(['bids-welcome-challenger', 'bids-regret-network', 'bids-local']);
    expect(took.every((l) => l.week === 41)).toBe(true);
    expect(took[0]!.body).toContain('Our first broadcast is Saturday of week 41, at 7:00–8:00 p.m.');
    expect(took[0]!.body).toContain('Our 26 weeks are guaranteed through Saturday of week 66');
    expect(took[2]).toMatchObject({ masthead: 'Channel 6', headline: 'Our thanks' });
    const lapsed = choiceLetters({ ...bids, chosen: { offer: 'local', week: 41, answered: false } }, ctx);
    expect(lapsed.map((l) => l.id)).toEqual(['bids-regret-challenger', 'bids-regret-network', 'bids-local']);
    expect(lapsed[0]!.body).toMatch(/^We did not hear from you by Saturday of week 41/);
    expect(lapsed[2]).toMatchObject({ masthead: 'Channel 6', headline: 'We are glad to keep you' });
  });
  it('files the letters by the week they came, newest first', () => {
    const b: BidsState = { ...bids, counter: { offer: 'network', term: 'slot', week: 40, bar: 22.5, score: 20, agreed: false }, chosen: { offer: 'network', week: 41, answered: true } };
    expect(bidsLetters(b, 39, ctx)).toEqual([]);
    expect(bidsLetters(b, 40, ctx).map((l) => l.id)).toEqual(['bids-offer-challenger', 'bids-offer-network']);
    expect(bidsLetters(b, 41, ctx)[0]!.id).toBe('bids-counter');
    expect(bidsLetters(b, 42, ctx).slice(0, 3).map((l) => l.id)).toEqual(['bids-welcome-network', 'bids-regret-challenger', 'bids-local']);
  });
  it('lists the show in its slot among the evening\'s programmes', () => {
    expect([slotStart('Saturday 7:00–8:00 p.m.'), slotStart('Saturday 11:00–11:30 p.m.'), slotStart('evening')]).toEqual([19 * 60, 23 * 60, null]);
    const hour = listings({ start: 19 * 60, minutes: 60 }, { title: 'Wrestling', note: 'from Port Quinlan' });
    const ours = hour.filter((r) => r.ours);
    expect(ours).toEqual([{ start: 1140, time: '7:00', title: 'Wrestling', note: 'from Port Quinlan', ours: true }]);
    // The hour pushes out the half-hours it covers, and the evening keeps its order.
    expect(hour.map((r) => r.time)).toEqual(['6:00', '6:15', '6:30', '7:00', '8:00', '9:00', '9:30', '10:00', '11:00', '11:15', '11:30']);
    const local = listings(LOCAL_SLOT, { title: 'Wrestling', note: '' });
    expect(local.find((r) => r.ours)!.time).toBe('6:30');
    expect(local.some((r) => r.title === 'Polka Party')).toBe(false);
  });
  it('reports what television paid, deal by deal, with the guaranteed weeks', () => {
    const ep = (week: number) => ({ week }) as unknown as Television['episodes'][number];
    const left = { ...world.tv!, episodes: [ep(39), ep(40)] } as Television;
    const net = { ...world.tv!, fee: 110_000, production: 75_000, network: { id: 'challenger', name: 'the Keystone Television Network', stations: [], slot: offerTerms(bids, 'challenger').slot, weeks: 26 }, episodes: [41, 42, 43].map(ep) } as unknown as Television;
    const rows = accountantRows({ bids: { ...bids, left, chosen: { offer: 'challenger', week: 40, answered: true } }, tv: net, after: { weeks: 15, net: 15 * 35_000 }, local: 'Channel 6' });
    expect(rows.map((r) => [r.key, r.cents])).toEqual([
      ['local-fees', world.tv!.fee], ['local-production', -world.tv!.production],
      ['network-fees', 3 * 110_000], ['network-production', -3 * 75_000],
      ['after', 15 * 35_000], ['net', world.tv!.fee - world.tv!.production + 3 * 35_000 + 15 * 35_000]]);
    expect(rows[0]!.label).toBe('Channel 6\'s fees, 1 broadcast');
    expect(rows[2]!.label).toBe('The Keystone Television Network\'s fees, 3 broadcasts');
    // Staying local: Channel 6 alone, nothing owed after.
    const stay = accountantRows({ bids, tv: { ...world.tv!, episodes: [ep(40), ep(41)] } as Television, after: { weeks: 0, net: 0 }, local: 'Channel 6' });
    expect(stay.map((r) => r.key)).toEqual(['local-fees', 'local-production', 'net']);
  });
});

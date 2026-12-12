/**
 * Harbor City on a Saturday night (D152): the arena's crowd states, its pixel signs and the two-ink portraits.
 */
import { afterEach, describe, expect, it } from 'vitest';
import { courierPhotoSvg, harborVenueSvg, sectionShares, portraitSvg, setPaintedSource, signLetters, signWidth, smallHallSvg, inkPortraitSvg, marqueeName, pixelText, pixelWidth, STRONG_HOUSE, venueCrowd, venueState, type VenueState } from '../src/art';
import { archiveWeek } from '../src/year';
import type { WeekReport } from '../src/report';

const scene = (state: VenueState, fill: number, key = 'w43') => harborVenueSvg({ key, state, fill, top: 'HCW WRESTLING', bill: 'WEASEL VS CALDER', label: 'the arena' });
const people = (svg: string) => (svg.match(/<g class="pv-people">(.*?)<\/g><\/svg>$/s)?.[1]?.match(/fill="#b98a6b"/g) ?? []).length;

describe('the arena\'s crowd (D152)', () => {
  it('judges the crowd against the hall\'s own seats: a sellout only when it sold out', () => {
    expect(venueState(4000, 4000)).toBe('sellout');
    expect(venueState(600, 600)).toBe('sellout');
    expect(venueState(3999, 4000)).toBe('strong');
    expect(venueState(Math.ceil(4000 * STRONG_HOUSE), 4000)).toBe('strong');
    expect(venueState(2489, 4000)).toBe('light');
    expect(venueState(0, 0)).toBe('light');
  });

  it('puts more people outside as the night goes better, and a full house more than any other', () => {
    const counts = [venueCrowd('light', 0.1), venueCrowd('light', 0.6), venueCrowd('strong', STRONG_HOUSE), venueCrowd('strong', 0.99), venueCrowd('sellout', 1)];
    for (let k = 1; k < counts.length; k++) expect(counts[k]).toBeGreaterThan(counts[k - 1]!);
    expect(people(scene('light', 0.3))).toBe(venueCrowd('light', 0.3));
    expect(people(scene('sellout', 1))).toBe(venueCrowd('sellout', 1));
  });

  it('draws the same night the same way, and hangs SOLD OUT only on a sellout', () => {
    expect(scene('strong', 0.8)).toBe(scene('strong', 0.8));
    expect(scene('strong', 0.8, 'w47')).not.toBe(scene('strong', 0.8));
    const placard = '#b8322a';
    expect(scene('sellout', 1)).toContain(placard);
    for (const s of ['before', 'light', 'strong'] as const) expect(scene(s, 0.9)).not.toContain(placard);
    // the doors stand open on the lobby only when the crowd is in
    expect(scene('strong', 0.8)).toContain('#ffd99c');
    expect(scene('light', 0.4)).not.toContain('fill="#ffd99c"');
    // the reveal's hooks are there for the page to animate
    expect(scene('before', 0)).toContain('class="pv-bulbs"');
    expect(scene('before', 0)).toContain('class="pv-walk"');
    expect(scene('sellout', 1)).toContain('role="img" aria-label="the arena"');
  });
});

describe('the pixel signs', () => {
  it('sets text in 3×5 glyphs, a pixel between letters', () => {
    expect(pixelWidth('ARENA')).toBe(19);
    expect(pixelText('I', 0, 0, '#fff')).toBe('<g fill="#fff"><rect x="0" y="0" width="3" height="1"/><rect x="1" y="1" width="1" height="1"/><rect x="1" y="2" width="1" height="1"/><rect x="1" y="3" width="1" height="1"/><rect x="0" y="4" width="3" height="1"/></g>');
  });
  it('bills a wrestler by the last word of the ring name, without quotes', () => {
    expect(marqueeName('"Steady" Sam Calder')).toBe('CALDER');
    expect(marqueeName('The Weasel')).toBe('WEASEL');
  });
});

describe('the print objects', () => {
  it('maps a portrait onto two inks, and the paper photographs both wrestlers', () => {
    const p = inkPortraitSvg('w1', 64, { alignment: 'heel' }, '#1f3a5f', '#efe6d2');
    expect(p).toContain('feColorMatrix type="saturate" values="0"');
    expect(p).toContain('tableValues="0.122 0.937"');
    const photo = courierPhotoSvg([{ id: 'w1' }, { id: 'w2' }], 'Photograph: A and B');
    expect(photo.match(/<filter /g)).toHaveLength(2);
    expect(photo).toContain('aria-label="Photograph: A and B"');
  });
});

describe('an archived week', () => {
  it('keeps the wrestlers\' IDs (D162), dropping the card\'s match ID and the other per-bout details', () => {
    const rep = { week: 1, label: 'w', nights: [{ day: 'Sat', town: 'T', kind: 'big', attendance: 1, capacity: 2, gate: 3, matches: [{ id: 'M1', slot: 'main', a: 'A', b: 'B', winner: 'A', finish: 'clean', minutes: 10, blowoff: false, critic: 3, official: 3, broken: false, ids: ['a', 'b'] }] }], cancelled: [], cashBefore: 0, cashAfter: 0, budget: null, folded: false, items: [], feudsEnded: [] } as unknown as WeekReport;
    expect(archiveWeek(rep).nights[0]!.matches[0]).toMatchObject({ ids: ['a', 'b'] });
    expect(archiveWeek(rep).nights[0]!.matches[0]).not.toHaveProperty('id');
  });
});

describe('New Game\'s scenes (D154)', () => {
  it('widens the arena to the right for a title, and adds snow only when asked, leaving the night itself unchanged', () => {
    const plain = scene('before', 0, 'road');
    const wide = harborVenueSvg({ key: 'road', state: 'before', fill: 0, top: 'THE LAMPLIGHT', bill: 'CLASSIC', label: 'x', width: 250, snow: true });
    expect(wide).toContain('viewBox="0 0 250 90"');
    expect(wide).toContain('class="pv-snow"');
    expect(plain).not.toContain('pv-snow');
    // the people stand where they did: the snow draws from the generator after them
    expect(harborVenueSvg({ key: 'road', state: 'before', fill: 0, top: 'HCW WRESTLING', bill: 'WEASEL VS CALDER', label: 'the arena', snow: true }).startsWith(plain.replace(/<\/svg>$/, ''))).toBe(true);
  });

  it('draws the sandbox\'s small hall the same way every time, empty, with one window lit', () => {
    const hall = smallHallSvg({ key: 'sandbox-year', label: 'the hall', width: 250, snow: true });
    expect(hall).toBe(smallHallSvg({ key: 'sandbox-year', label: 'the hall', width: 250, snow: true }));
    expect(hall).toContain('viewBox="0 0 250 90"');
    expect(hall).toContain('aria-label="the hall"');
    expect(hall).not.toContain('pv-people');
    expect((hall.match(/fill="#ffe3a3"/g) ?? []).length).toBe(2); // the lit window and its spill on the lot
    expect(smallHallSvg({ key: 'sandbox-year', label: 'the hall' })).not.toContain('pv-snow');
  });
});

describe('the Classic\'s sign lettering (D154)', () => {
  const night = (top: string, bill: string, sign?: boolean) => harborVenueSvg({ key: 'road', state: 'before', fill: 0, top, bill, label: 'x', ...(sign ? { sign } : {}) });

  it('can draw both of the marquee\'s words, and fits them on the panel', () => {
    for (const w of ['LAMPLIGHT', 'CLASSIC']) expect(signLetters(w)).toBe(true);
    expect(signWidth('LAMPLIGHT')).toBe(61);
    expect(signWidth('LAMPLIGHT')).toBeLessThanOrEqual(62);
  });

  it('draws the taller marquee only when asked and when it can, and leaves every other night as it was', () => {
    const big = night('LAMPLIGHT', 'CLASSIC', true);
    expect(big).not.toBe(night('LAMPLIGHT', 'CLASSIC'));
    expect(big).toContain('<rect x="46" y="35" width="70" height="24"');
    // a bill the lettering can't draw falls back to the 3×5 font, exactly as without the option
    expect(night('HCW WRESTLING', 'WEASEL VS CALDER', true)).toBe(night('HCW WRESTLING', 'WEASEL VS CALDER'));
    expect(night('HCW WRESTLING', 'WEASEL VS CALDER')).toContain('<rect x="46" y="42" width="70" height="17"');
  });
});


describe('painted portraits (BACKLOG 76)', () => {
  afterEach(() => setPaintedSource(null));
  const weasel = () => setPaintedSource((id) => (id === 'C0004' ? { key: 'weasel', head: 'data:h', bust: 'data:b' } : null));
  it('a small face shows the head, a large one the bust from the top, in the same round frame', () => {
    weasel();
    const small = portraitSvg('C0004', 28);
    expect(small).toContain('data-portrait="weasel"');
    expect(small).toContain('href="data:h"');
    expect(small).toContain('aria-hidden="true"');
    const big = portraitSvg('C0004', 128, {}, 'The Weasel');
    expect(big).toContain('href="data:b"');
    expect(big).toContain('preserveAspectRatio="xMidYMin slice"');
    expect(big).toContain('aria-label="The Weasel"');
    expect(portraitSvg('C0005', 28)).not.toContain('<image');
  });
  it('the ink print keeps its opening tag for its callers and tones the painting', () => {
    weasel();
    const ink = inkPortraitSvg('C0004', 112, {}, '#000000', '#ffffff');
    expect(ink.startsWith('<svg class="ink-portrait"')).toBe(true);
    expect(ink).toContain('viewBox="0 0 64 64"');
    expect(ink).toContain('data-portrait="weasel"');
    expect(ink).toContain('href="data:b"');
    expect(ink).toMatch(/filter="url\(#ink\d+\)"/);
  });
  it('every painted face has its own ids', () => {
    weasel();
    const ids = (svg: string) => [...svg.matchAll(/id="([^"]+)"/g)].map((m) => m[1]);
    const a = [...ids(portraitSvg('C0004', 28)), ...ids(inkPortraitSvg('C0004', 112, {}, '#000000', '#ffffff'))];
    const b = [...ids(portraitSvg('C0004', 28)), ...ids(inkPortraitSvg('C0004', 112, {}, '#000000', '#ffffff'))];
    expect(new Set([...a, ...b]).size).toBe(a.length + b.length);
  });
  it('with no source, today\'s drawing', () => {
    setPaintedSource(null);
    expect(portraitSvg('C0004', 28)).not.toContain('<image');
    expect(inkPortraitSvg('C0004', 112, {}, '#000000', '#ffffff')).not.toContain('<image');
  });
});

describe('the arena\'s sections (BACKLOG 76, scenes)', () => {
  const at = (attendance: number) => sectionShares({ key: 'night-1', attendance, capacity: 4000, label: 'x' });
  it('is empty with nobody in', () => {
    expect(at(0)).toEqual({ ringside: 0, side: 0, far: 0, sro: false, cheer: false });
  });
  it('fills every section, stands a row and cheers at a sellout', () => {
    expect(at(4000)).toEqual({ ringside: 1, side: 1, far: 1, sro: true, cheer: true });
  });
  it('fills ringside first: at half a house ringside is near full and the far stand isn\'t', () => {
    const h = at(2000);
    expect(h.ringside).toBeGreaterThanOrEqual(0.95);
    expect(h.far).toBeLessThan(1);
    expect(h.far).toBeLessThan(h.ringside);
  });
  it('never empties a section as the house grows', () => {
    const steps = [0, 1000, 2000, 3000, 4000].map(at);
    for (let k = 1; k < steps.length; k++) {
      for (const s of ['ringside', 'side', 'far'] as const) expect(steps[k]![s]).toBeGreaterThanOrEqual(steps[k - 1]![s]);
    }
  });
});

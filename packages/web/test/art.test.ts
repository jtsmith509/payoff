/**
 * Port Quinlan on a Saturday night (D152): the arena's crowd states, its pixel signs and the two-ink portraits.
 */
import { afterEach, describe, expect, it } from 'vitest';
import { arenaInsideSvg, classicPosterSvg, roadSceneSvg, courierPhotoSvg, harborVenueSvg, marqueeSwapSvg, sectionShares, setSceneSource, titleArtSvg, portraitSvg, setPaintedSource, signLetters, signWidth, smallHallSvg, inkPortraitSvg, marqueeName, pixelText, pixelWidth, STRONG_HOUSE, venueCrowd, venueState, type PosterInfo, type VenueState } from '../src/art';
import { archiveWeek } from '../src/year';
import { fakeSource } from './scene-fixture';
import type { WeekReport } from '../src/report';

const scene = (state: VenueState, fill: number, key = 'w43') => harborVenueSvg({ key, state, fill, top: 'PQW WRESTLING', bill: 'WEASEL VS CALDER', label: 'the arena' });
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

describe('the Lamplight Classic bill', () => {
  afterEach(() => setSceneSource(null));
  const bill: PosterInfo = {
    promotion: 'Port Quinlan Wrestling', short: 'PQW', town: 'Port Quinlan', event: 'Lamplight Classic',
    date: 'Saturday, December 20', hall: 'Port Quinlan Memorial Hall',
  };
  const booked = { ...bill, main: ['The Weasel', 'Sam Calder'] as const };

  it.each(['painted', 'flat'])('prints every wide line in cream on the %s sheet, even before booking', (stock) => {
    if (stock === 'painted') setSceneSource(fakeSource);
    for (const info of [bill, booked]) {
      const svg = classicPosterSvg(info, 'wide');
      const lines = [...svg.matchAll(/<text ([^>]*)>([^<]*)<\/text>/g)];
      expect(lines.map(m => m[2])).toEqual([
        'PQW PRESENTS', 'PORT QUINLAN', 'LAMPLIGHT CLASSIC', 'SATURDAY, DECEMBER 20 · PORT QUINLAN MEMORIAL HALL',
        ...(info.main ? ['MAIN EVENT', 'THE WEASEL', 'VS', 'SAM CALDER'] : ['MAIN EVENT TO BE ANNOUNCED']),
      ]);
      for (const [, attrs, line] of lines) expect(attrs, line).toContain('fill="#f1e6cf"');
      expect(svg).not.toContain('fill="#c6a15b"');
      expect(svg).toMatch(/<path [^>]*stroke="#c6a15b"/);
    }
  });

  it('washes the painted sheet in oxblood beneath the wide lettering and harbour, leaving the flat paper alone', () => {
    const flat = classicPosterSvg(booked, 'wide');
    expect(flat).toContain('<rect width="1000" height="300" fill="#582a33"/>');
    expect(flat).toContain('stroke-dasharray');
    const wash = '<rect width="1000" height="300" fill="#582a33" opacity=".25"/>';
    expect(flat).not.toContain(wash);
    setSceneSource(fakeSource);
    const svg = classicPosterSvg(booked, 'wide');
    const start = svg.indexOf(wash);
    expect(start).toBeGreaterThan(svg.indexOf('fill="url(#cs-wide-'));
    expect(start).toBeLessThan(svg.indexOf('<text '));
    expect(start).toBeLessThan(svg.indexOf('class="poster-skyline"'));
  });

  it('prints a custom promotion’s own name on the wide bill', () => {
    const svg = classicPosterSvg({ ...booked, promotion: 'Cove & Pier Wrestling', short: 'CPW' }, 'wide');
    expect(svg).toContain('>COVE &amp; PIER WRESTLING PRESENTS</text>');
    expect(svg).not.toContain('PQW');
  });

  it('keeps the gold title and stamp on the tall result and the oxblood initials on the calendar tile', () => {
    setSceneSource(fakeSource);
    const tall = classicPosterSvg({ ...booked, result: { line: 'The Weasel wins', stars: '★★★' } }, 'tall');
    expect(tall).toContain('viewBox="0 0 600 800"');
    expect(tall).not.toContain('fill="#582a33" opacity=".25"');
    for (const word of ['LAMPLIGHT', 'MAIN EVENT', 'RESULT']) {
      expect(tall).toMatch(new RegExp('<text [^>]*fill="#c6a15b"[^>]*>' + word + '</text>'));
    }
    const tile = classicPosterSvg(booked, 'tile');
    expect(tile).toContain('viewBox="0 0 60 44"');
    expect(tile).toMatch(/<text [^>]*fill="#582a33"[^>]*>PQW<\/text>/);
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
    expect(harborVenueSvg({ key: 'road', state: 'before', fill: 0, top: 'PQW WRESTLING', bill: 'WEASEL VS CALDER', label: 'the arena', snow: true }).startsWith(plain.replace(/<\/svg>$/, ''))).toBe(true);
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
    expect(night('PQW WRESTLING', 'WEASEL VS CALDER', true)).toBe(night('PQW WRESTLING', 'WEASEL VS CALDER'));
    expect(night('PQW WRESTLING', 'WEASEL VS CALDER')).toContain('<rect x="46" y="42" width="70" height="17"');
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

describe('the Saturday night, painted (BACKLOG 76, scenes)', () => {
  afterEach(() => setSceneSource(null));
  const classic = (width: number) => harborVenueSvg({ key: 'ng', state: 'before', fill: 0, top: 'LAMPLIGHT', bill: 'CLASSIC', label: 'x', width, snow: true });
  const swap = (right: { was: string; now?: string }) => marqueeSwapSvg({ key: 'w12', top: 'PQW WRESTLING', left: { was: 'BULL MORAN' }, right, label: 'x' });
  const arena = (attendance: number, belt = false) => arenaInsideSvg({ key: 'w43', attendance, capacity: 4000, label: 'x', belt });

  it('draws today\'s pixels without a source', () => {
    const before = [classic(400), swap({ was: 'KRUGER', now: 'HALE' }), arena(2100), titleArtSvg()];
    setSceneSource(() => null);
    expect([classic(400), swap({ was: 'KRUGER', now: 'HALE' }), arena(2100), titleArtSvg()]).toEqual(before);
    for (const svg of before) expect(svg).not.toContain('painted');
  });

  it('titleArtSvg(\'tall\') draws the title-tall scene in a 680 × 510 box, titleArtSvg() is the strip unchanged', () => {
    setSceneSource((id) => { const s = fakeSource(id); return s && { ...s, base: `data:${id}` }; });
    const tall = titleArtSvg('tall');
    expect(tall).toContain('class="title-art painted tall"');
    // 680 × 510 units, the top 8 cut so the slice centres near the painting's 53% (BACKLOG 92).
    expect(tall).toContain('viewBox="0 8 680 502"');
    expect(tall).toContain('preserveAspectRatio="xMinYMid slice"');
    expect(tall).toContain('<image href="data:title-tall" x="0" y="0" width="680" height="510"');
    expect(tall.match(/<image/g)).toHaveLength(1);
    const strip = titleArtSvg();
    expect(strip).toBe(titleArtSvg('strip'));
    expect(strip).toContain('class="title-art painted"');
    expect(strip).toContain('viewBox="60 200 680 180"');
    expect(strip).toContain('<image href="data:title"');
    // No tall painting: the strip.
    setSceneSource((id) => (id === 'title-tall' ? null : fakeSource(id)));
    expect(titleArtSvg('tall')).toBe(titleArtSvg());
  });

  it('paints the title as the whole painting, sliced from the left so a narrow box keeps the ring', () => {
    setSceneSource(fakeSource);
    const svg = titleArtSvg();
    expect(svg).toContain('class="title-art painted"');
    expect(svg).toContain('viewBox="60 200 680 180"');
    expect(svg).toContain('preserveAspectRatio="xMinYMid slice"');
    expect(svg.match(/<image/g)).toHaveLength(1);
    expect(svg).toContain('<image href="data:base" x="60" y="200" width="680" height="180"');
  });

  it('paints the Classic\'s street in snow, the bulbs, two walkers and the bill on the marquee', () => {
    setSceneSource(fakeSource);
    const svg = classic(400);
    expect(svg).toContain('painted');
    expect(svg).toContain('href="data:snow"');
    expect(svg.match(/class="pv-bulbs"/g)).toHaveLength(1);
    expect(svg.match(/class="pv-walk"/g)).toHaveLength(2);
    expect(svg).toMatch(/class="scene-words"[^>]*>LAMPLIGHT</);
    expect(svg).toMatch(/class="scene-words"[^>]*>CLASSIC</);
    expect(svg).toContain('class="pv-snow"');
    expect(svg).toContain('viewBox="0 0 400 90"');
  });

  it('keeps the marquee in the frame at the narrow crop, and wider than the painting draws pixels', () => {
    setSceneSource(fakeSource);
    const narrow = classic(160);
    expect(narrow).toContain('viewBox="0 0 160 90"');
    for (const m of narrow.matchAll(/<text x="([\d.]+)"/g)) expect(Number(m[1])).toBeLessThan(160);
    expect(classic(401)).not.toContain('painted');
    expect(harborVenueSvg({ key: 'k', state: 'before', fill: 0, top: 'PQW', bill: 'A VS B', label: 'x' })).not.toContain('pv-snow');
  });

  it('puts the new name up a letter at a time on the close-up, with the ladder, the crate and the arm', () => {
    setSceneSource(fakeSource);
    const svg = swap({ was: 'KRUGER', now: 'HALE' });
    expect(svg).toContain('marquee-swap painted');
    const fresh = [...svg.matchAll(/class="scene-words mq-new"[^>]*style="--i:(\d+)"/g)].map((m) => m[1]);
    expect(fresh).toEqual(['0', '1', '2', '3']);
    expect(svg).toContain('--n:4');
    expect(svg.match(/class="mq-old"/g)).toHaveLength(1);
    expect(svg).toContain('href="data:ladder"');
    expect(svg).toMatch(/<image class="mq-crate" href="data:crate"/);
    expect(svg).toMatch(/<image class="mq-hand" href="data:arm"[^>]*style="--w:[\d.]+px"/);
    const plain = swap({ was: 'KRUGER' });
    for (const c of ['mq-new', 'mq-old', 'mq-crate', 'mq-hand', 'data:ladder']) expect(plain).not.toContain(c);
    expect(plain).toMatch(/>K<\/text>/);
  });

  it('fills the arena by section: ringside full, the far stand part-masked, no standing row', () => {
    setSceneSource(fakeSource);
    const svg = arena(2100);
    expect(svg).toContain('arena-inside');
    expect(svg).toContain('painted');
    expect(svg).toContain('href="data:base"');
    expect(svg).toMatch(/<g class="ai-g0" data-share="1\.00"><image/);
    const far = /<g class="ai-g3" data-share="(0\.\d\d)" mask="url\(#([\w-]+)\)">/.exec(svg);
    expect(far).not.toBeNull();
    expect(Number(far![1])).toBeLessThan(1);
    expect(svg).toContain(`<mask id="${far![2]}"`);
    expect(svg).not.toContain('ai-sro');
    expect(svg).toContain('class="ai-dim"');
    expect(svg).toContain('class="ai-ring"');
  });

  it('stands a row and cheers at a sellout, shows the belt on a crowning night, and gives every copy its own masks', () => {
    setSceneSource(fakeSource);
    const full = arena(4000);
    expect(full).toMatch(/<image class="ai-sro"/);
    expect(full).toMatch(/<image class="ai-cheer"/);
    expect(full).toContain('class="ai-flash"');
    expect(full).not.toContain('<mask');
    expect(arena(0)).not.toContain('ai-g0');
    expect(arena(2100, true)).toMatch(/<image class="ai-belt"/);
    const ids = [arena(2100), arena(2100), arena(2100)].map((s) => /<mask id="([\w-]+)"/.exec(s)![1]);
    expect(new Set(ids).size).toBe(3);
  });
});

describe('the road and the hall, painted (BACKLOG 76, scenes)', () => {
  afterEach(() => setSceneSource(null));
  const road = (snow: boolean) => roadSceneSvg({ key: 'w50', day: 'Wednesday', town: 'Cedar Falls', label: 'x', snow });
  const hall = (snow: boolean, width = 400) => smallHallSvg({ key: 'sb', label: 'x', width, snow });
  const photo = () => courierPhotoSvg([{ id: 'W-1' }, { id: 'W-2' }], 'x');

  it('draws today\'s pixels without a source', () => {
    const ids = (svg: string) => svg.replace(/\b(cp|ink|pc)\d+/g, '$1#');
    const before = [road(true), hall(true), photo()].map(ids);
    expect([road(true), hall(true), photo()].map(ids)).toEqual(before);
    for (const svg of before) expect(svg).not.toContain('painted');
  });

  it('drives the car up to the route sign in December snow', () => {
    setSceneSource(fakeSource);
    const svg = road(true);
    expect(svg).toContain('road-scene painted');
    expect(svg).toContain('viewBox="0 0 200 48"');
    expect(svg).toContain('href="data:snow"');
    expect(svg).toMatch(/<g class="rd-car"><image class="rd-beam" href="data:beam"[^>]*\/><image href="data:car"/);
    expect(svg).toMatch(/>WEDNESDAY</);
    expect(svg).toMatch(/>CEDAR FALLS</);
    expect(road(false)).toContain('href="data:base"');
  });

  it('the painted sign names the day, the town and the hall (Ringside A06)', () => {
    const boxed = (id: string) => { const sc = fakeSource(id); return sc && id === 'road' ? { ...sc, text: { route: { ...sc.text.route!, box: [0, 0, 40, 30] as [number, number, number, number] } } } : sc; };
    setSceneSource(boxed);
    const lines = (svg: string) => [...svg.matchAll(/<text[^>]*class="scene-words[^"]*"[^>]*>([^<]*)<\/text>/g)].map((m) => m[1]);
    const svg = roadSceneSvg({ key: 'w5', day: 'Tuesday', town: 'Ashton', hall: 'Grange Hall', label: 'On the road: Tuesday in Ashton, Grange Hall' });
    expect(lines(svg)).toEqual(['TUESDAY', 'ASHTON', 'GRANGE HALL']);
    const long = roadSceneSvg({ key: 'w5', day: 'Tuesday', town: 'Ashton', hall: 'Municipal Auditorium of the Valley', label: 'x' });
    expect(long).toMatch(/<text[^>]*textLength="[^"]+"[^>]*>MUNICIPAL AUDITORIUM OF THE VALLEY<\/text>/);
    expect(lines(roadSceneSvg({ key: 'w5', day: 'Tuesday', town: 'Ashton', label: 'x' }))).toEqual(['TUESDAY', 'ASHTON']);
  });

  it('the pixel road ignores the hall: its sign keeps two lines', () => {
    const v = { key: 'w5', day: 'Tuesday', town: 'Ashton', label: 'x' };
    expect(roadSceneSvg({ ...v, hall: 'Grange Hall' })).toBe(roadSceneSvg(v));
  });

  it('puts the civic hall\'s words on its sign and board, snow only in December', () => {
    setSceneSource(fakeSource);
    const svg = hall(true);
    expect(svg).toContain('hall-scene painted');
    for (const w of ['CIVIC HALL', 'OPENING', 'NIGHT']) expect(svg).toContain(`>${w}</text>`);
    expect(svg).toContain('href="data:snow"');
    expect(svg).toContain('class="pv-snow"');
    expect(hall(false)).not.toContain('pv-snow');
    expect(hall(false, 401)).not.toContain('painted');
  });

  it('sets the Courier\'s two faces over the painted ring, without the drawn ropes', () => {
    setSceneSource(fakeSource);
    const svg = photo();
    expect(svg).toContain('courier-photo painted');
    const ring = svg.indexOf('href="data:base"'), first = svg.indexOf('<svg x=');
    expect(ring).toBeGreaterThan(-1);
    expect(first).toBeGreaterThan(ring);
    expect(svg.match(/<svg x=|scale\(-1 1\)/g)!.length).toBeGreaterThanOrEqual(2);
    expect(svg).not.toContain('stroke-width="2"');
    expect(svg).toContain('url(#cp');
  });
});

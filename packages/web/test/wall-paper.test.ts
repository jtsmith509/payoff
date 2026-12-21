/**
 * The wall and the paper (BACKLOG 76, scenes batch 4): the office wall, the champion's frame, the clipping's apron, the
 * Classic's sheet and skyline and the cards' stock draw as the paintings when the page carries them, and as before
 * when it doesn't.
 */
import { afterEach, describe, expect, it } from 'vitest';
import { championPhotoSvg, classicPosterSvg, classicSkylineSvg, clippingPhotoSvg, setSceneSource, wallPlaceSvg, type PosterInfo } from '../src/art';
import { cardFrontSvg, openingSeries, type CardSubject } from '../src/cards';
import { fakeSource } from './scene-fixture';

afterEach(() => setSceneSource(null));

const poster: PosterInfo = { promotion: 'Port Quinlan Wrestling', short: 'PQW', town: 'Port Quinlan', event: 'Lamplight Classic', date: 'Saturday, December 20', hall: '4,000 seats', main: ['Lefty Logan', 'Bob Tully'] };

describe('the office wall', () => {
  it('is the painted bare place, and the belt hanging from the nail once it is announced', () => {
    setSceneSource(fakeSource);
    const bare = wallPlaceSvg(false, 'A bare place');
    expect(bare).toContain('wall-place painted');
    expect(bare).toContain('href="data:base"');
    expect(bare).toContain('viewBox="0 0 100 134"');
    expect(bare).toContain('aria-label="A bare place"');
    const belt = wallPlaceSvg(true, 'The belt');
    expect(belt).toContain('href="data:belt"');
    expect(belt).not.toContain('href="data:base"');
  });

  it('is drawn as before without the paintings', () => {
    expect(wallPlaceSvg(true, 'x')).not.toContain('painted');
    expect(wallPlaceSvg(true, 'x')).toContain('<ellipse');
  });
});

describe('the champion\'s photograph', () => {
  it('sets the sepia portrait in the frame\'s window, the belt across it, the frame over both and the name on the plate', () => {
    setSceneSource(fakeSource);
    const svg = championPhotoSvg('W-1', {}, 'Photograph: Lefty Logan', 'Lefty Logan');
    expect(svg).toContain('champion-photo painted');
    const portrait = svg.indexOf('class="ink-portrait"'), belt = svg.indexOf('href="data:belt"'), frame = svg.indexOf('href="data:base"');
    expect(portrait).toBeGreaterThan(-1);
    expect(belt).toBeGreaterThan(portrait);
    expect(frame).toBeGreaterThan(belt);
    // the portrait fills the window (20, 24, 60 × 80), cropped at the sides
    expect(svg).toMatch(/<svg class="ink-portrait" x="20" y="24" width="60" height="80" preserveAspectRatio="xMidYMin slice"/);
    expect(svg).toContain('>LEFTY LOGAN</text>');
    // the flash still fires once, inside the window, under the frame
    const flash = svg.indexOf('class="ch-flash"');
    expect(flash).toBeGreaterThan(portrait);
    expect(flash).toBeLessThan(frame);
    // the painting is cut to the frame (4, 12, 92 × 118) so its wallpaper never shows over the wall's: two frames side by
    // side meet the one wallpaper, and the frame swings from the nail on its wire as the drawn one did
    const clip = svg.match(/<clipPath id="(cf\d+)"><rect x="4" y="12" width="92" height="118"\/><\/clipPath>/);
    expect(clip).not.toBeNull();
    expect(svg).toContain(`<g clip-path="url(#${clip![1]})"><image href="data:base"`);
    const swing = svg.indexOf('<g class="ch-frame">');
    expect(swing).toBeGreaterThan(-1);
    expect(swing).toBeLessThan(portrait);
    expect(svg).toMatch(/<path class="ch-wire" d="M12\.7 12\.4 50 4\.6 87\.3 12\.4"/);
    // the painted nail stays put outside the swing, cut to its head
    const nail = svg.match(/<clipPath id="(cn\d+)"><circle cx="50" cy="3\.85" r="1\.9"\/><\/clipPath>/);
    expect(nail).not.toBeNull();
    expect(svg.lastIndexOf(`<g clip-path="url(#${nail![1]})"><image href="data:base"`)).toBeGreaterThan(svg.indexOf('</g>', svg.indexOf('LEFTY LOGAN')));
    // each photograph has its own clip ids
    expect(championPhotoSvg('W-2', {}, 'x', 'y').match(/id="(cf\d+)"/)![1]).not.toBe(clip![1]);
  });

  it('is drawn as before without the paintings, the plate left plain', () => {
    const svg = championPhotoSvg('W-1', {}, 'x', 'Lefty Logan');
    expect(svg).not.toContain('painted');
    expect(svg).toContain('class="ch-frame"');
    expect(svg).not.toContain('LEFTY LOGAN');
  });
});

describe('the clipping', () => {
  it('sets the two heads over the painted apron, the whole photograph in greyscale', () => {
    setSceneSource(fakeSource);
    const svg = clippingPhotoSvg('k', [{ id: 'W-1' }, { id: 'W-2' }]);
    expect(svg).toContain('clip-photo painted');
    const apron = svg.indexOf('href="data:base"');
    expect(apron).toBeGreaterThan(-1);
    expect(svg.indexOf('<svg x=')).toBeGreaterThan(apron);
    expect(svg).not.toContain('fill="#d9d4c8"');
    expect(svg).toMatch(/<g style="filter: grayscale\(1\)[^"]*"><image href="data:base"/);
  });
});

describe('the Lamplight Classic\'s paper', () => {
  it('prints the poster on the painted sheet with the painted skyline at its foot, both sizes', () => {
    setSceneSource(fakeSource);
    for (const v of ['tall', 'wide'] as const) {
      const svg = classicPosterSvg(poster, v);
      expect([v, svg.includes('poster-svg painted')]).toEqual([v, true]);
      expect(svg).toMatch(/<pattern id="cs-[a-z]+-\d+" width="256" height="256" patternUnits="userSpaceOnUse"><image href="data:base"/);
      expect(svg).toMatch(/fill="url\(#cs-[a-z]+-\d+\)"/);
      // the skyline is the painting, not the drawn blocks and water lines
      expect(svg.match(/href="data:base"/g)!.length).toBe(2);
      expect(svg).not.toContain('stroke-dasharray');
      // every word is still set in type
      for (const w of ['LAMPLIGHT', 'LEFTY LOGAN', 'BOB TULLY']) expect([v, w, svg.includes(w)]).toEqual([v, w, true]);
    }
    // the tall poster's skyline sits on the inner border, full width
    expect(classicPosterSvg(poster, 'tall')).toContain('x="14" y="686.85" width="572" height="99.15"');
    // the wide poster's skyline sits under the two columns, centred, below the date line
    expect(classicPosterSvg(poster, 'wide')).toContain('x="238.08" y="190" width="553.85" height="96"');
  });

  it('keeps the calendar tile and the result stamp', () => {
    setSceneSource(fakeSource);
    expect(classicPosterSvg(poster, 'tile')).not.toContain('data:base');
    expect(classicPosterSvg({ ...poster, result: { line: 'Logan wins', stars: '***' } }, 'tall')).toContain('>RESULT</text>');
  });

  it('puts the painted skyline at the foot of the deluxe bill', () => {
    setSceneSource(fakeSource);
    const svg = classicSkylineSvg();
    expect(svg).toContain('sf-skyline painted');
    expect(svg).toContain('<image href="data:base" x="0" y="0" width="600" height="104"');
    setSceneSource(null);
    expect(classicSkylineSvg()).not.toContain('<image');
  });
});

describe('the picture cards', () => {
  it('print on the painted stock when the page passes it, and on plain cream when it doesn\'t', () => {
    const subject: CardSubject = { id: 'a', name: 'Lefty Logan', line: 'Technician', from: 'Pittsburgh, Pennsylvania', height: '6 ft 1 in', weight: '228 lb', pitch: ['One.', 'Two.'], portrait: { alignment: 'face', masked: false, age: 29 } };
    const [c] = openingSeries([], { week: 17, series: 1, date: '1952-04-26', venue: 'Port Quinlan Armory', town: 'Port Quinlan' }, [subject], []);
    const plain = cardFrontSvg(c!, '<g/>', 'Card');
    expect(plain).not.toContain('<image');
    const stock = cardFrontSvg(c!, '<g/>', 'Card', 'data:stock');
    expect(stock).toMatch(/<pattern id="pcs\d+" width="256" height="256" patternUnits="userSpaceOnUse"><image href="data:stock"/);
    expect(stock).toMatch(/<rect width="128" height="176" rx="5" fill="url\(#pcs\d+\)"\/>/);
  });
});

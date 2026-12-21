import { describe, expect, it } from 'vitest';
import { parlorFor, parlorSvg } from '../src/parlor';
import type { WeekTv } from '../src/report';
import { fakeSource } from './scene-fixture';

type Ep = NonNullable<WeekTv['episode']>;
const episode = (interview: string | null): Ep => ({
  day: 'Tue', town: 'Port Quinlan', pickedBy: 'owner', bout: null, interview: interview ? { name: interview, talk: 60 } : null,
  audience: 5, production: 400, rights: 600,
});
const wk = (week: number, ep: Ep | null, slot?: string) => ({ week, tv: { station: 'Channel 6', ...(slot ? { slot } : {}), ...(ep ? { episode: ep } : {}) } });

describe('the couple at home (the Regulars, spec §2)', () => {
  it('watch the first broadcast', () => {
    expect(parlorFor([wk(10, episode(null))], 10)).toEqual({ why: 'first-broadcast', station: 'Channel 6', guest: null });
    expect(parlorFor([wk(10, episode('Bull Moran'))], 10)).toEqual({ why: 'first-broadcast', station: 'Channel 6', guest: 'Bull Moran' });
  });

  it('stay away from a second broadcast without an interview', () => {
    expect(parlorFor([wk(10, episode(null)), wk(11, episode(null))], 11)).toBeNull();
  });

  it('watch the first interview in a slot, after broadcasts without one', () => {
    const rs = [wk(10, episode(null), 'Saturday 6:30'), wk(11, episode(null), 'Saturday 6:30'), wk(12, episode('Bull Moran'), 'Saturday 6:30')];
    expect(parlorFor(rs, 12)).toEqual({ why: 'first-interview', station: 'Channel 6', guest: 'Bull Moran' });
  });

  it('stay away from a second interview in the same slot', () => {
    const rs = [wk(10, episode(null), 'Saturday 6:30'), wk(11, episode('Bull Moran'), 'Saturday 6:30'), wk(12, episode('Kid Kruger'), 'Saturday 6:30')];
    expect(parlorFor(rs, 12)).toBeNull();
  });

  it('watch the first interview in a new slot', () => {
    const rs = [wk(10, episode('Bull Moran'), 'Saturday 6:30'), wk(11, episode(null), 'Saturday 7:00'), wk(12, episode('Kid Kruger'), 'Saturday 7:00')];
    expect(parlorFor(rs, 12)).toEqual({ why: 'first-interview', station: 'Channel 6', guest: 'Kid Kruger' });
  });

  it('stay away from a week without a broadcast', () => {
    expect(parlorFor([wk(10, null)], 10)).toBeNull();
    expect(parlorFor([{ week: 10 }], 10)).toBeNull();
    expect(parlorFor([wk(10, episode(null))], 11)).toBeNull();
  });

  it('keeps the station on a flat set without an image while the painting is unavailable', () => {
    const scene = { ...fakeSource('tv-parlor')!, base: '' };
    const card = parlorSvg({ scene, station: 'Channel 6', portrait: null });
    expect(card).toContain('>Channel 6</text>');
    expect(card).not.toContain('<image');
    expect(card).not.toContain('tv-parlor painted');
  });

  it('draw the station card in the tube without a portrait, the guest with one, and nothing remote or out of its time', () => {
    const scene = fakeSource('tv-parlor')!;
    const card = parlorSvg({ scene, station: 'Channel 6', portrait: null });
    expect(card).toMatch(/<clipPath id="tube[\w-]*">/);
    expect(card).toContain('>Channel 6</text>');
    expect(card).not.toContain('PORT QUINLAN');
    expect(card).not.toContain('WHCV');
    expect(card).not.toContain('id="guest"');
    const guest = parlorSvg({ scene, station: 'Channel 6', portrait: 'data:image/webp;base64,AAAA' });
    expect(guest).toContain('<image class="tv-guest" href="data:image/webp;base64,AAAA"');
    expect(guest).toContain('preserveAspectRatio="xMidYMid slice"');
    expect(guest).not.toContain('>Channel 6</text>');
    for (const svg of [card, guest]) {
      expect(svg).toContain('href="data:base"');
      expect(svg).not.toMatch(/https?:/);
      expect(svg).not.toMatch(/\b(live|recorded|episode)\b/i);
    }
  });
});

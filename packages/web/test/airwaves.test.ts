/** The radio between two tunes, and Channel 6 around its broadcast (I535). */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AIR_LINES, heardOnAir, radioLine, rememberAir, stationLine, stationMoment, type RadioFacts, type StationFacts } from '../src/airwaves';
import { venueOf } from '../src/bill';

const day: RadioFacts = { big: null, road: true, classicSoon: false, lobby: false, hour: 14 };
const show: StationFacts = { minutes: 12, audience: 15, before: 18, bar: 20.5 };
const ids = (f: RadioFacts, times: number) => {
  const last: Record<string, number> = {}, out: string[] = [];
  for (let n = 1; n <= times; n++) { const x = radioLine(f, last); if (!x) break; out.push(x.id); last[x.id] = n; }
  return out;
};

describe('the radio', () => {
  it('says only what is true that week', () => {
    const everything = (f: Partial<RadioFacts>) => new Set(ids({ ...day, ...f }, 30));
    expect(everything({})).toEqual(new Set(['radio-road', 'radio-house', 'radio-craft', 'radio-fair']));
    const home = everything({ big: { town: 'Port Quinlan', classic: false } });
    expect(home.has('radio-saturday') && home.has('radio-tickets') && !home.has('radio-road') && !home.has('radio-classic')).toBe(true);
    // A Saturday away from home sells tickets, but not at Memorial Hall.
    const away = everything({ big: { town: 'Port Adair', classic: false } });
    expect(away.has('radio-tickets') && !away.has('radio-saturday')).toBe(true);
    // The Classic is sold by name, and for the weeks before it.
    const classic = everything({ big: { town: 'Port Quinlan', classic: true }, classicSoon: true });
    expect(classic.has('radio-classic') && !classic.has('radio-saturday')).toBe(true);
    expect(everything({ classicSoon: true }).has('radio-classic')).toBe(true);
    expect(everything({ lobby: true }).has('radio-lobby')).toBe(true);
    expect(everything({ hour: 22 })).toEqual(new Set(['radio-road', 'radio-house', 'radio-craft', 'radio-fair', 'radio-ten', 'radio-late']));
    expect(everything({ hour: 1 }).has('radio-late')).toBe(true);
    expect(everything({ hour: 9 }).has('radio-ten')).toBe(false);
  });
  it('doesn’t come back to a line until it has said the others', () => {
    const f = { ...day, hour: 22, lobby: true, big: { town: 'Port Quinlan', classic: false } };
    const said = ids(f, 24), n = new Set(said).size;
    expect(n).toBe(8);
    said.forEach((id, i) => { if (i >= n) expect(said[i - n], said.join()).toBe(id); });
    // What's on this week comes before the odds and ends.
    expect(said.slice(0, 2).sort()).toEqual(['radio-saturday', 'radio-tickets']);
  });
});

describe('Channel 6', () => {
  it('speaks once a broadcast, taking the desk, the air and the result in turn', () => {
    expect([0, 1, 2, 3, 4, 5].map(stationMoment)).toEqual(['desk', 'air', 'result', 'desk', 'air', 'result']);
  });
  it('says only what the broadcast did', () => {
    const could = (f: Partial<StationFacts>) => {
      const last: Record<string, number> = {}, out = new Set<string>();
      for (let n = 1; n <= 12; n++) { const x = stationLine('result', { ...show, ...f }, last); out.add(x.id); last[x.id] = n; }
      return out;
    };
    expect(could({})).toEqual(new Set(['tv-picture', 'tv-night']));
    expect(could({ minutes: 21 }).has('tv-thirty')).toBe(true);
    expect(could({ audience: 24, before: 22 }).has('tv-switchboard')).toBe(true);
    expect(could({ audience: 24, before: 26 }).has('tv-switchboard')).toBe(false);
    expect(could({ audience: 24, before: null }).has('tv-switchboard')).toBe(true);
    expect(stationLine('desk', show, {}).id).toBe('tv-ident');
    expect(stationLine('desk', show, { 'tv-ident': 1 }).id).toBe('tv-standby');
    expect(stationLine('air', show, {}).id).toBe('tv-evening');
  });
});

describe('the recordings', () => {
  it('ships every line it can say and nothing else, each from an original on file', () => {
    const dir = join(__dirname, '../art/sounds/air'), index = JSON.parse(readFileSync(join(dir, 'index.json'), 'utf8')) as { id: string; from: string; seconds: number; bytes: number }[];
    expect(new Set(index.map((x) => x.id))).toEqual(new Set(AIR_LINES.map((x) => x.id)));
    expect(new Set(readdirSync(dir).filter((f) => f.endsWith('.mp3')).map((f) => f.slice(0, -4)))).toEqual(new Set(AIR_LINES.map((x) => x.id)));
    for (const x of index) {
      expect(readFileSync(join(dir, x.id + '.mp3')).length, x.id).toBe(x.bytes);
      expect(existsSync(join(__dirname, '../../../design/show-sounds', x.from)), x.from).toBe(true);
      expect(x.seconds, x.id).toBeLessThan(10);
    }
  });
  it('agrees with the hall it names', () => {
    const v = venueOf('T-A', 'Port Quinlan');
    expect([v.name, v.doors]).toEqual(['Port Quinlan Memorial Hall', '7:30']);
    expect(venueOf('T-C', 'Fairview').street).toContain('Route 9');
    expect(AIR_LINES.find((x) => x.id === 'radio-saturday')!.words).toContain('Memorial Hall in Port Quinlan. Doors open at seven thirty.');
  });
});

describe('what has been heard', () => {
  beforeEach(() => { const m = new Map<string, string>(); vi.stubGlobal('localStorage', { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); } }); });
  it('is kept in this browser, in order, and does without a memory', () => {
    rememberAir('radio-road'); rememberAir('tv-ident'); rememberAir('radio-road');
    const h = heardOnAir();
    expect(h['radio-road']).toBeGreaterThan(h['tv-ident']!);
    for (const bad of ['{', 'null', '[1]', '{"radio-road":"x"}']) {
      localStorage.setItem('payoff-on-air', bad);
      expect(heardOnAir()).toEqual({});
      rememberAir('tv-night');
      expect(heardOnAir()['tv-night']).toBe(1);
    }
    vi.stubGlobal('localStorage', { getItem() { throw new Error('refused'); }, setItem() { throw new Error('refused'); } });
    expect(() => rememberAir('radio-road')).not.toThrow();
    expect(heardOnAir()).toEqual({});
  });
});

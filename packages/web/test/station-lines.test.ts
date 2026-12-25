import { describe, expect, it } from 'vitest';
import type { AirReason, AirResult } from '@payoff/engine';
import { STATION_LINES } from '../src/station-line-list';
import { stationLine } from '../src/station-lines';

const REASONS: AirReason[] = ['audience', 'feud', 'star', 'show', 'town'], RESULTS: AirResult[] = ['flop', 'fair', 'good', 'fire'];
const cells = REASONS.flatMap((reason) => RESULTS.map((result) => ({ reason, result }))), all = cells.flatMap((x) => STATION_LINES[x.reason][x.result]);
/** What a career hears, broadcast by broadcast. */
const said = (career: string, aired: { reason: AirReason; result: AirResult; missing?: string }[]) => aired.map((o, i) => stationLine(o, { career, before: aired.slice(0, i) }));

describe('what the station says', () => {
  it('has six lines or more for every result, twelve for the ordinary ones, and never the same line twice', () => {
    for (const { reason, result } of cells) expect(STATION_LINES[reason][result].length, `${reason} ${result}`).toBeGreaterThanOrEqual(result === 'fair' ? 12 : 6);
    expect(new Set(all).size).toBe(all.length);
  });

  it('names only who and where the broadcast has', () => {
    for (const { reason, result } of cells) for (const line of STATION_LINES[reason][result]) {
      expect(line.replace(reason === 'star' ? /\{A\}/g : reason === 'town' ? /\{town\}/g : /$^/, ''), line).not.toMatch(/[{}]/);
      expect(line, line).not.toMatch(/['"]|\s$/);
      expect(line.length, line).toBeLessThanOrEqual(90);
    }
  });

  it('says nothing twice in ten broadcasts, whatever a player keeps putting on', () => {
    for (const reason of REASONS) {
      const heard = said('1|14', Array.from({ length: 48 }, () => ({ reason, result: 'fair' as const })));
      heard.forEach((line, i) => expect(heard.slice(Math.max(0, i - 11), i), `${reason} ${i}`).not.toContain(line));
    }
  });

  it('goes through all it has before it starts over, whatever aired in between', () => {
    const aired = Array.from({ length: 24 }, (_, i) => ({ reason: 'audience' as const, result: i % 3 ? 'fair' as const : 'flop' as const })), heard = said('1|14', aired).filter((_, i) => i % 3 === 0);
    expect(new Set(heard).size).toBe(STATION_LINES.audience.flop.length);
  });

  it('gives two careers a different order, and one career the same line every time it’s asked', () => {
    const aired = Array.from({ length: 12 }, () => ({ reason: 'show' as const, result: 'fair' as const }));
    expect(said('1|14', aired)).not.toEqual(said('2|14', aired));
    expect(said('1|14', aired)).toEqual(said('1|14', aired));
  });

  it('doesn’t count a night somebody never turned up', () => {
    const o = { reason: 'feud' as const, result: 'flop' as const };
    expect(stationLine(o, { career: 'x', before: [{ ...o, missing: 'a' }] })).toBe(stationLine(o, { career: 'x', before: [] }));
  });
});

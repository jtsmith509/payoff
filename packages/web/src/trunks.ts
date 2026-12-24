import { portraitParts, seeded, type PortraitOptions } from './art';

const TRUNKS = ['#1d1d24', '#8a1f22', '#1f3a6b', '#2f5a3a', '#5b2f7a', '#6b4c35'];
/** The colour of a wrestler's trunks in every ring picture: fixed by the wrestler's ID, or the mask's own colour. */
export function trunksOf(id: string, o: PortraitOptions = {}): string {
  const p = portraitParts(id, o);
  return p.masked ? p.mask : TRUNKS[Math.floor(seeded(`gear:${id}`)() * TRUNKS.length)]!;
}

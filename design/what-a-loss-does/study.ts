import { writeFileSync } from 'node:fs';
import { DEFAULT_HOOKS, tick } from '@payoff/engine';
import { loadPinnedConstants } from '@payoff/constants';
import { PROMOTION, NEW_GAME } from '../../web/src/scenarios';
const C = loadPinnedConstants(), [lo, hi, weeks] = process.argv.slice(2, 5).map(Number) as [number, number, number], out = process.argv[5]!;
const rows: unknown[] = [], weekly: unknown[] = [];
for (let s = lo; s <= hi; s++) {
  let w: any = PROMOTION.start(s, C, undefined, { ...NEW_GAME, economy: { version: 2 }, tvOffers: true, style: { featureStyle: 'balanced', rosterStyle: 'mixed' }, premises: 2, presence: true, townMemory: true, styleFit: true, settledMemory: true } as never).world;
  for (let k = 0; k < weeks && w.status === 'running'; k++) {
    const log: any[] = []; (globalThis as any).__sp = log;
    const r: any = tick(w, { constants: C, hooks: DEFAULT_HOOKS } as never);
    const before = w; w = r.world ?? r;
    for (const x of log) rows.push([s, ...x]);
    const sp = Object.values(before.wrestlers).filter((x: any) => before.promotion.roster.includes(x.id)).map((x: any) => x.starPower as number).sort((a, b) => b - a);
    weekly.push([s, k + 1, Math.round(sp[0]!), Math.round(sp.reduce((a, b) => a + b, 0) / sp.length), sp.length, w.promotion?.cash]);
  }
}
writeFileSync(out, JSON.stringify({ rows, weekly })); console.log(lo, hi, rows.length, weekly.length);

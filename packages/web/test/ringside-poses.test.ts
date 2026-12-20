import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { planFlash } from '../src/flash-plan';
import { planFinish, type Fighter, type FinishIndex, type MomentKind } from '../src/finish-plan';
import type { FlashIndex } from '../src/flash-index';

const art = join(__dirname, '../art');
const flashes = JSON.parse(readFileSync(join(art, 'flashes/derived/index.json'), 'utf8')) as FlashIndex;
const index = JSON.parse(readFileSync(join(art, 'finishes/derived/index.json'), 'utf8')) as FinishIndex;
const fighter = (head: string, build: Fighter['build']): Fighter => ({ id: head, head, build, trunks: '#543432' });
const bill = fighter('m-heavy-37p-06', 'heavy'), jake = fighter('m-heavy-u30-06', 'heavy');
const abe = fighter('abe-slade', 'giant'), flash = fighter('flash-radford', 'light');
const condor = fighter('midnight-condor', 'light');
function strike(a: Fighter, b: Fighter) {
  const p = planFlash(flashes.frames.strike, a, b, index.heads, { thin: false, cage: null });
  if (!p.ok) throw Error(p.reason);
  return p.plan;
}
function finish(a: Fighter, b: Fighter, kind: MomentKind = 'decisive') {
  const p = planFinish({ kind, a, b, house: 'strong', cage: false }, index);
  if (!p.ok) throw Error(p.reason);
  return p;
}
describe('in-ring likeness', () => {
  it('selects the strike by both faces, roles and builds, even under different ring names', () => {
    expect(strike({ ...bill, id: 'C0003' }, jake)).toMatchObject({ pose: { scene: 'strike' } });
    for (const p of [strike(jake, bill), strike(bill, flash), strike({ ...bill, build: 'light' }, jake)]) {
      expect(p).not.toHaveProperty('pose');
      expect(p.steps.filter(s => s.op === 'head')).toHaveLength(2);
    }
  });
  it('shows the hold only on the matching submission', () => {
    expect(finish(abe, flash, 'tap').moment).toMatchObject({ pose: { scene: 'tap' } });
    expect(finish(flash, abe, 'tap').moment).not.toHaveProperty('pose');
    expect(finish(abe, flash, 'stoppage').moment).not.toHaveProperty('pose');
  });
  it('raises the actual winner’s hand and leaves a belt, a wave-off and a substitute alone', () => {
    expect(finish(condor, flash).result).toMatchObject({ pose: { scene: 'raise' } });
    expect(finish(condor, bill, 'slam').result).toMatchObject({ pose: { scene: 'raise' } });
    expect(finish(bill, condor).result).not.toHaveProperty('pose');
    for (const kind of ['called_off', 'belt'] as const) expect(finish(condor, bill, kind).result).not.toHaveProperty('pose');
    expect(finish(fighter('w-strong-u30-01', 'strong'), fighter('w-lean-u30-01', 'lean')).result).toMatchObject({ pose: { scene: 'raise' } });
  });
});

it('packs three complete positions for each role, including alternate crowds and the cage in front', async () => {
  const { default: sharp } = await import('sharp');
  const { createHash } = await import('node:crypto');
  const thin = planFlash(flashes.frames.strike, bill, jake, index.heads, { thin: true, cage: null });
  expect(thin.ok && thin.plan.pose?.house).toContain('thin');
  const cage = planFinish({ a: condor, b: flash, house: 'light', cage: true, kind: 'decisive' }, index);
  expect(cage.ok && cage.result.pose?.cage?.file).toMatch(/^cage\./);
  for (const p of [strike(bill, jake), finish(abe, flash, 'tap').moment, finish(condor, flash).result,
    finish(fighter('w-strong-u30-01', 'strong'), fighter('w-lean-u30-01', 'lean')).result]) {
    expect(p.pose).toBeDefined();
    for (const file of [p.pose!.house, ...p.pose!.layers]) {
      const buf = readFileSync(join(art, 'poses/derived', file));
      expect(file).toContain(createHash('sha256').update(buf).digest('hex').slice(0, 8));
      expect(await sharp(buf).metadata()).toMatchObject({ width: 720, height: file === p.pose!.house ? 432 : 1296 });
    }
  }
});

/** Period prose for inbox items [override O91]: each sender says only what his item holds, in his own voice. */
import { describe, expect, it } from 'vitest';
import { DEFAULT_HOOKS, tick, type MatchOutcome, type SimHooks, type World } from '@payoff/engine';
import { paperName, renderItem } from '../src';
import { C, PROMOTION, WRESTLERS, fixtureWorld, hooks } from '../../engine/test/fixtures/territory';

const crossWed: SimHooks['resolveMatch'] = (ctx) => {
  const o: MatchOutcome = DEFAULT_HOOKS.resolveMatch(ctx);
  if (ctx.night.day !== 'Wed' || ctx.indexFromOpener !== ctx.matchCount - 1 || ctx.cardKind !== 'loop') return o;
  const loser = ctx.match.wrestlers[0] === ctx.match.plannedWinner ? ctx.match.wrestlers[1] : ctx.match.wrestlers[0];
  return { ...o, winnerId: null, finish: 'no_contest', starsRaw: 1, offenders: [loser] };
};
const base = fixtureWorld({ wrestlers: WRESTLERS.map((x) => (x.id === 'W08' ? { ...x, doBusiness: 35 } : x)), promotion: { staff: { ...PROMOTION.staff, owner: { ...PROMOTION.staff.owner, archetype: 'old_schooler' } } } });
const world: World = Object.freeze({ ...base, contacts: [{ id: 'X1', name: 'Walt Draper', office: 'the Lakeshore office', honesty: 100, ties: [{ wrestlerId: 'W08', stake: 'friend' as const }] }] });
const a = tick(world, { constants: C, hooks: { ...hooks({ resolveMatch: crossWed }), recoveryDecision: DEFAULT_HOOKS.recoveryDecision } });
const byClaim = (claim: string) => renderItem(a.world.inbox.find((it) => it.claim === claim)!, a.world);
const name = (id: string) => a.world.characters[id]!.name;

describe('voices', () => {
  it('the sports page reports the work as sport: no booked finish, no business talk', () => {
    const r = byClaim('match_result');
    expect(r.masthead).toMatch(/^The .+ (Courier|Gazette|Ledger|Herald|Sentinel|Evening Star|Register|Daily News) · Thursday, /);
    expect(r.headline).toBe('NO DECISION IN MAT FEATURE');
    expect(r.body).toContain('main event');
    expect(r.body).not.toMatch(/booked|finish|job|business|supposed/i);
  });

  it('the booker\'s memo talks business: the planned finish and who broke it', () => {
    const r = byClaim('finish_deviation');
    expect(r.masthead).toMatch(/^Office memo · from /);
    expect(r.body).toContain(`${name('W08')} wouldn't do business`);
    expect(r.body).toMatch(/supposed to go/);
  });

  it('the phone slip records what the outside promoter said, not whether it was true', () => {
    const r = byClaim('outside_account');
    expect(r.masthead).toMatch(/^While you were out · End of the week, /);
    expect(r.headline).toBe(`Walt Draper, the Lakeshore office called re: ${name('W08')}`);
    expect(r.body).toMatch(/Watch .+ He pulled the same stunt on us/); // an honest office, a DB-35 record
    expect(r.body).not.toMatch(/honest|stake|friend/i);
  });

  it('is deterministic and names papers stably', () => {
    expect(JSON.stringify(byClaim('match_result'))).toBe(JSON.stringify(byClaim('match_result')));
    expect(paperName('Harbor City')).toBe(paperName('Harbor City'));
  });
});

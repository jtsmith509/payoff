/**
 * The standard promotion's identity (D128 H1): the December tentpole is the Lamplight Classic (I146), and a world saved
 * while it was still the Winter Classic reads with the new name.
 */
import { describe, expect, it } from 'vitest';
import { HARBOR_CITY_PROFILE, promotionProfile } from '../src';

describe('promotionProfile', () => {
  it('names the tentpole the Lamplight Classic', () => {
    expect(HARBOR_CITY_PROFILE.tentpoleName).toBe('Port Quinlan Lamplight Classic');
    expect(promotionProfile(null)).toBe(HARBOR_CITY_PROFILE);
  });
  it('reads a world saved with the Winter Classic under the new name, and leaves any other profile alone', () => {
    const old = { ...HARBOR_CITY_PROFILE, tentpoleName: 'Harbor City Winter Classic', history: HARBOR_CITY_PROFILE.history.replace('the Lamplight Classic', 'the Winter Classic') };
    const p = promotionProfile({ profile: old });
    expect(p.tentpoleName).toBe('Port Quinlan Lamplight Classic');
    expect(p.history).toContain('the Lamplight Classic');
    expect(p.history).not.toContain('Winter');
    const other = { ...HARBOR_CITY_PROFILE, tentpoleName: 'Riverside Spring Spectacular' };
    expect(promotionProfile({ profile: other })).toBe(other);
  });
});

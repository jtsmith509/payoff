import { expect } from 'vitest';
import { incidentCase } from '../../src/history-trial/fixtures';
import { variants, type Opener } from '../../src/history-trial/layouts';
import { compareCase, prefix } from '../../src/history-trial/oracle';

export async function verifyStore(open: Opener) {
  const { workload } = incidentCase();
  for (const v of variants) {
    const config = { ...v, locator: 'contract' + v.layout + v.interval };
    for (let n = 0; n <= workload.requests.length; n++) {
      const db = await open(config);
      expect(compareCase(prefix(n), await db.inspect())).toEqual([]);
      if (n < workload.requests.length) {
        const req = workload.requests[n]!;
        await expect(db.commit({ ...req, generation: n + 9 })).rejects.toThrow();
        await db.commit(req);
      }
      await db.close();
    }
    const db = await open(config);
    expect(compareCase(prefix(4), await db.inspect(4))).toEqual([]);
    await db.close();
  }
  return { variants: variants.length };
}

import { expect, it } from 'vitest';
import { observer } from '../../src/television/observe';
import { report } from '../../src/television/report';
it('keeps contracted weeks beyond the scenario distinct from cash already posted', async () => {
  const go = await observer(),
    r = report([go('weeks'), go('decline')]);
  const [a, b] = r.paths;
  expect(a!.afterScenario).toEqual({ weeks: 16, net: 1280000 });
  expect(a!.net).toBe(140000);
  expect(b!.net).toBe(0);
  expect(r.coverage.events.find((x) => x.name === 'tv_episode')).toMatchObject({ prior: 0, hits: 3 });
  expect(r.coverage.accounts.find((x) => x.name === 'tv_rights')?.hits).toBe(3);
  expect(r.official).toBe(false);
}, 15000);

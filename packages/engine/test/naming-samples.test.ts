/**
 * Renders docs/naming-samples.md: fixed-seed samples of every naming
 * generator plus measured repetition statistics, for the designer to judge.
 *
 *   WRITE_NAMING_SAMPLES=1 pnpm vitest run packages/engine/test/naming-samples.test.ts
 *
 * rewrites the file. Without the variable the test checks that the committed
 * file is current, like `pnpm check:docs` does for the registry. Lives in the
 * test tree so the engine source stays free of I/O.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { RngStream, seedStream } from '../src/core/rng';
import {
  CULTURES,
  CULTURE_IDS,
  REGIONS,
  REGION_IDS,
  drawCityLoop,
  generateFeudName,
  generatePersonName,
  generatePromotionName,
  generateRingName,
  generateShowName,
  generateStipulation,
  generateTerritoryName,
  generateUniquePersonName,
  generateVenueName,
  type NamingContext,
  type RegionId,
  type RingNameStyle,
} from '../src/gen/naming/index';

const OUT = resolve(dirname(fileURLToPath(import.meta.url)), '../../../docs/naming-samples.md');
const ERA = '1950s' as const;
const ctxOf = (region: RegionId): NamingContext => ({ era: ERA, region });
const stream = (seed: number) => new RngStream(seedStream(seed, 'talent'));
const regionAt = (i: number) => REGION_IDS[i % REGION_IDS.length]!;
const label = (r: RegionId) => REGIONS[r].label;
const pct = (x: number) => `${(100 * x).toFixed(1)}%`;
const N = 30;

function table(header: readonly string[], rows: readonly (readonly (string | number)[])[]): string {
  return [`| ${header.join(' | ')} |`, `|${header.map(() => '---').join('|')}|`, ...rows.map((r) => `| ${r.join(' | ')} |`)].join('\n');
}

function stats(): string {
  const out: string[] = [];
  out.push('## Measured repetition\n');
  out.push('All figures are for men\'s names (the roster), drawn with no uniqueness helper unless stated.\n');

  const cultureRows = CULTURE_IDS.map((id) => {
    const c = CULTURES[id];
    const combos = c.male.size * c.surnames.size;
    const rng = stream(1000);
    const seen = new Set<string>();
    for (let i = 0; i < 10_000; i++) seen.add(generatePersonName(rng, ctxOf('midAtlantic'), { culture: id }).full);
    return [c.label, c.male.size, c.female.size, c.surnames.size, combos.toLocaleString('en-US'), c.americanizedFirstChance ? pct(c.americanizedFirstChance) : '—', seen.size.toLocaleString('en-US')];
  });
  out.push('### Pools by heritage\n');
  out.push('"Distinct in 10,000" counts different full names among 10,000 draws of that heritage alone: frequency weighting makes common names recur, so this is the practical name space, below the raw product.\n');
  out.push(table(['Heritage', 'Male first', 'Female first', 'Surnames', 'Raw male combos', 'Americanized first', 'Distinct in 10,000'], cultureRows));

  const regionRows = REGION_IDS.map((region) => {
    const ctx = ctxOf(region);
    const firstRepeat: number[] = [];
    for (let s = 0; s < 50; s++) {
      const rng = stream(2000 + s);
      const seen = new Set<string>();
      for (;;) {
        const n = generatePersonName(rng, ctx).full;
        if (seen.has(n)) break;
        seen.add(n);
      }
      firstRepeat.push(seen.size + 1);
    }
    firstRepeat.sort((a, b) => a - b);
    let dupes300 = 0;
    {
      const rng = stream(3000);
      const seen = new Set<string>();
      for (let i = 0; i < 300; i++) {
        const n = generatePersonName(rng, ctx).full;
        if (seen.has(n)) dupes300++;
        seen.add(n);
      }
    }
    const rng = stream(4000);
    const seen = new Set<string>();
    for (let i = 0; i < 10_000; i++) seen.add(generatePersonName(rng, ctx).full);
    const surnameCounts = new Map<string, number>();
    const r = stream(5000);
    for (let i = 0; i < 300; i++) {
      const p = generatePersonName(r, ctx);
      surnameCounts.set(p.last, (surnameCounts.get(p.last) ?? 0) + 1);
    }
    const surnameShare = Math.max(...surnameCounts.values());
    return [label(region), firstRepeat[25]!, `${dupes300} (${pct(dupes300 / 300)})`, surnameShare, seen.size.toLocaleString('en-US')];
  });
  out.push('\n### Repetition by region\n');
  out.push('- **Median draws to first repeat**: over 50 seeds, how many people are drawn before the first exact repeat of a full name.');
  out.push('- **Repeats in 300**: exact repeats among 300 people (a 30-year world), with no helper. With `generateUniquePersonName` this is always 0.');
  out.push('- **Top surname in 300**: how many of those 300 share the most common surname.\n');
  out.push(table(['Region', 'Median draws to first repeat', 'Repeats in 300', 'Top surname in 300', 'Distinct in 10,000'], regionRows));

  const rng = stream(6000);
  const taken = new Set<string>();
  for (let i = 0; i < 400; i++) taken.add(generateUniquePersonName(rng, ctxOf('greatLakes'), taken).full);
  out.push(`\nWith the uniqueness helper, 400 Great Lakes people were drawn with ${400 - taken.size} repeats.\n`);
  return out.join('\n');
}

function samples(): string {
  const out: string[] = [];
  const list = (title: string, note: string, items: readonly string[]) => {
    out.push(`\n## ${title}\n`);
    if (note) out.push(`${note}\n`);
    items.forEach((x, i) => out.push(`${i + 1}. ${x}`));
  };

  {
    const rng = stream(1);
    list('People (men)', 'Seed 1, cycling through the regions. Heritage and pattern in brackets.', Array.from({ length: N }, (_, i) => {
      const p = generatePersonName(rng, ctxOf(regionAt(i)));
      return `${p.full} — ${label(regionAt(i))} [${CULTURES[p.culture].label}${p.pattern === 'americanized' ? ', Americanized first name' : ''}]`;
    }));
  }
  {
    const rng = stream(2);
    list('People (women)', 'Seed 2. Women wrestlers, wives, office staff.', Array.from({ length: 15 }, (_, i) => {
      const p = generatePersonName(rng, ctxOf(regionAt(i)), { sex: 'female' });
      return `${p.full} — ${label(regionAt(i))} [${CULTURES[p.culture].label}]`;
    }));
  }
  {
    const rng = stream(3);
    list('Ring names (style drawn by alignment)', 'Seed 3, alternating face and heel. Legal name in brackets when the ring name hides it.', Array.from({ length: N }, (_, i) => {
      const ctx = ctxOf(regionAt(i));
      const p = generatePersonName(rng, ctx);
      const alignment = i % 2 ? 'heel' : 'face';
      const r = generateRingName(rng, ctx, p, { alignment });
      return `${r.display} — ${alignment}, ${r.style}${r.usesLegalName ? '' : ` [${p.full}]`}`;
    }));
  }
  {
    const rng = stream(4);
    const styles: RingNameStyle[] = ['nickname', 'moniker', 'title', 'theNoun', 'masked', 'foreignMenace'];
    list('Ring names by style', 'Seed 4: five of each decorated or gimmick style (heels for the foreign-menace personas).', styles.flatMap((style) =>
      Array.from({ length: 5 }, (_, i) => {
        const ctx = ctxOf(regionAt(i * 2 + styles.indexOf(style)));
        const p = generatePersonName(rng, ctx);
        const alignment = style === 'foreignMenace' || i % 2 ? 'heel' : 'face';
        const r = generateRingName(rng, ctx, p, { alignment, style });
        return `${r.display} — ${style}, ${alignment}, ${label(ctx.region)}`;
      }),
    ));
  }
  {
    const rng = stream(5);
    list('Venues', 'Seed 5. The real city is attached by the caller; the venue name itself never contains it.', Array.from({ length: N }, (_, i) => {
      const region = regionAt(i);
      const loop = drawCityLoop(rng, region);
      const city = loop[i % loop.length]!;
      const v = generateVenueName(rng, ctxOf(region), { tier: city.tier });
      return `${v.name}, ${city.name}, ${city.state} (${city.tier}; seats ${v.capacity[0].toLocaleString('en-US')}–${v.capacity[1].toLocaleString('en-US')})`;
    }));
  }
  {
    const rng = stream(6);
    list('Promotions', 'Seed 6.', Array.from({ length: N }, (_, i) => {
      const p = generatePromotionName(rng, ctxOf(regionAt(i)));
      return `${p.name} (${p.abbreviation}) — ${label(regionAt(i))}`;
    }));
  }
  {
    const rng = stream(7);
    list('Territories', 'Seed 7.', Array.from({ length: N }, (_, i) => `${generateTerritoryName(rng, ctxOf(regionAt(i))).inProse} — ${label(regionAt(i))}`));
  }
  {
    const rng = stream(8);
    list('Annual tentpole shows', 'Seed 8.', Array.from({ length: N }, (_, i) => `${generateShowName(rng, ctxOf(regionAt(i)), { kind: 'tentpole' }).name} — ${label(regionAt(i))}`));
  }
  {
    const rng = stream(9);
    list('Major shows', 'Seed 9.', Array.from({ length: N }, (_, i) => `${generateShowName(rng, ctxOf(regionAt(i)), { kind: 'major' }).name} — ${label(regionAt(i))}`));
    list('Weekly cards', 'Seed 9 (continued).', Array.from({ length: 10 }, (_, i) => generateShowName(rng, ctxOf(regionAt(i)), { kind: 'weekly' }).name));
  }
  {
    const rng = stream(10);
    list('Feuds', 'Seed 10; every third one is given the rivals\' surnames.', Array.from({ length: N }, (_, i) => {
      const ctx = ctxOf(regionAt(i));
      const rivals = i % 3 === 0 ? ([generatePersonName(rng, ctx).last, generatePersonName(rng, ctx).last] as const) : undefined;
      return `${generateFeudName(rng, ctx, rivals ? { rivals } : {}).inProse} — ${label(ctx.region)}`;
    }));
    list('Stipulations', 'Seed 10 (continued).', Array.from({ length: 15 }, (_, i) => `${generateStipulation(rng, ctxOf(regionAt(i)))} — ${label(regionAt(i))}`));
  }
  {
    const rng = stream(11);
    list('Five-town loops', 'Seed 11; two per region. Tiers are approximate 1950 bands.', REGION_IDS.flatMap((region) =>
      [0, 1].map(() => `${label(region)}: ${drawCityLoop(rng, region).map((c) => `${c.name}, ${c.state} (${c.tier})`).join('; ')}`),
    ));
  }
  return out.join('\n');
}

function render(): string {
  return [
    '# Naming samples',
    '',
    '<!-- Generated by packages/engine/test/naming-samples.test.ts. Do not edit by hand. -->',
    '',
    'Fixed-seed output of the naming generator (`packages/engine/src/gen/naming/`, design in [NAMING.md](NAMING.md)), era 1950s, for review.',
    'Regenerate with `WRITE_NAMING_SAMPLES=1 pnpm vitest run packages/engine/test/naming-samples.test.ts`; `pnpm test` fails if this file is stale.',
    '',
    stats(),
    samples(),
    '',
  ].join('\n');
}

describe('naming samples document', () => {
  it('docs/naming-samples.md is current', () => {
    const text = render();
    if (process.env.WRITE_NAMING_SAMPLES) {
      writeFileSync(OUT, text);
      return;
    }
    const current = existsSync(OUT) ? readFileSync(OUT, 'utf8') : '';
    expect(current === text, 'docs/naming-samples.md is stale: run WRITE_NAMING_SAMPLES=1 pnpm vitest run packages/engine/test/naming-samples.test.ts').toBe(true);
  });
});

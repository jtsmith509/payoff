import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { DIFFICULTIES, levelName } from '../src/levels';

it('keeps the three save identifiers and names the level wherever it stands alone', () => {
  expect(DIFFICULTIES.map(d => [d.id, d.title, d.description])).toEqual([
    ['easy', 'Jobber', 'Full forecasts and costs'],
    ['standard', 'Veteran', 'Staff estimates in ranges'],
    ['hard', 'Champion', 'Grades and advice only'],
  ]);
  for (const d of DIFFICULTIES) expect(levelName(d.id)).toBe(d.title + ' level');
  expect(levelName('normal')).toBe('Veteran level');
});

it('defines the level names only in levels.ts, separate from wrestling titles and roster roles', () => {
  const src = join(__dirname, '../src');
  const sources = readdirSync(src, { recursive: true, encoding: 'utf8' }).filter(file => /\.(tsx?|html)$/.test(file));
  const definitions = sources.filter(file => {
    const text = readFileSync(join(src, file), 'utf8');
    return /\b(?:Jobber|Veteran|Champion) level\b|['"](Jobber|Veteran)['"]|\b(?:hard|title):\s*['"]Champion['"]/.test(text);
  });
  expect(definitions).toEqual(['levels.ts']);
});

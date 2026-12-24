/** The dark theme is written twice: for a device that asks for it, and for a player who chooses it. They must stay the same (I468). */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const css = ['../src/page.html', '../src/ui/frame.css'].map((f) => readFileSync(fileURLToPath(new URL(f, import.meta.url)), 'utf8')).join('\n');
const rules = (block: string): string[] => block.replace(/\/\*[\s\S]*?\*\//g, '').split(';').map((x) => x.replace(/\s+/g, ' ').trim()).filter(Boolean).sort();

describe('the dark theme', () => {
  const asked = [...css.matchAll(/@media \(prefers-color-scheme: dark\) \{ :root:not\(\[data-theme="light"\]\) \{([\s\S]*?)\}/g)].map((m) => rules(m[1]!));
  const chosen = [...css.matchAll(/:root\[data-theme="dark"\] \{([\s\S]*?)\}/g)].map((m) => rules(m[1]!));
  it('is the same whether the device asks or the player chooses', () => {
    expect(asked.length).toBeGreaterThan(3);
    expect(chosen).toEqual(asked);
  });
  it('has no rule that follows the device and ignores the choice', () => {
    expect(css.match(/prefers-color-scheme/g)).toHaveLength(asked.length);
  });
});

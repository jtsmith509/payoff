/** The stories in the game are the approved ones, word for word (backlog 129). */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ON_THE_AIR, PAPER_STORIES } from '../src/paper-stories';
import { numberWords, starWords, tell, timesWords, ordinal } from '../src/paper-tell';

const read = (name: string) => readFileSync(new URL(`../../../docs/writing/${name}.md`, import.meta.url), 'utf8');
/** Story number to its approved headline and text, with the changeable parts filled in as they were approved. */
const approved = new Map<number, [string, string]>();
for (const m of read('STORIES').matchAll(/^(\d+)\. \*\*(.+?)\*\* (.+?) \*\(/gm)) approved.set(Number(m[1]), [m[2]!.replace(/\.$/, ''), m[3]!]);
for (const m of read('STORIES-2').matchAll(/^\*\*(\d+)\. (.+?)\*\* *\n(.+?)\n\n\*Runs when/gms)) approved.set(Number(m[1]), [m[2]!.replace(/[[\]]/g, ''), m[3]!.replace(/[[\]]/g, '')]);

const inverse = (say: (n: number) => string, top = 400, step = 1) => new Map(Array.from({ length: top / step + 1 }, (_, i) => [say(i * step).toLowerCase(), i * step]));
const WORDS = inverse(numberWords), TIMES = inverse(timesWords), ORDER = inverse(ordinal), STARS = inverse((n) => starWords(n), 5, 0.25), BARE = inverse((n) => starWords(n, true), 5, 0.25);
const MARK = /\{([#*+]?)(?:([xop0]):)?([a-zA-Z])\}/g, esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const NUMBER = '(?:a hundred(?: and [a-z-]+)?|[a-z]+(?:-[a-z]+)?|[\\d,.]+)';
const shape = (mark: string) => /^\{(?:0:)?[nmkwxyz]\}$/i.test(mark) || mark.startsWith('{#') ? `(${NUMBER})` : mark.startsWith('{x:') ? `(once|twice|${NUMBER} times)` : '(.+?)';
/** Reads the facts back out of an approved story, one reading for each way its [m?if any|if none] can go. */
function facts(template: string, text: string): Record<string, string | number> | null {
  const choices = [...template.matchAll(/\[([a-z])\?([^|\]]*)\|([^\]]*)\]/g)];
  for (let way = 0; way < 2 ** choices.length; way++) {
    let k = 0;
    const v: Record<string, string | number> = {}, marks: string[] = [];
    const flat = template.replace(/\[([a-z])\?([^|\]]*)\|([^\]]*)\]/g, (_, key: string, yes: string, no: string) => { const on = (way >> k++) & 1; if (!on) v[key] = 0; return on ? yes : no; });
    const re = flat.split(/(\{[^}]+\})/).map((part) => { if (!part.startsWith('{')) return esc(part); marks.push(part); return shape(part); }).join('');
    const hit = new RegExp(`^${re}$`, 'i').exec(text);
    if (!hit) continue;
    marks.forEach((mark, i) => {
      const [, pre, how, key] = [...mark.matchAll(MARK)][0]!, got = hit[i + 1]!, low = got.toLowerCase(), at = key!.toLowerCase();
      const n = pre === '#' ? Number(got.replace(/,/g, '')) : pre === '*' ? STARS.get(low) : pre === '+' ? BARE.get(low) : how === 'x' ? TIMES.get(low) : how === 'o' ? ORDER.get(low) : how === 'p' ? Number(got) : how === '0' && low === 'nothing' ? 0 : WORDS.get(low);
      v[at] ??= n ?? got.replace(/^the /, 'The ');
    });
    for (const [, key] of choices) v[key!] ??= 1;
    // What was on the program names people too.
    if (typeof v.c === 'string') for (const phrase of Object.values(ON_THE_AIR).flat()) {
      const on = new RegExp(`^${esc(phrase).replace(/\\\{[ab]\\\}/g, '(.+)')}$`).exec(v.c);
      if (on) for (const [i, key] of ['a', 'b'].entries()) if (on[i + 1]) { const name = on[i + 1]!.replace(/^the /, 'The '); v.c = v.c.replace(on[i + 1]!, name); v[key] = name; }
    }
    return v;
  }
  return null;
}

/** The game calls Professor Steiger "the Professor" the second time. One approved headline used the surname. */
const asTheGame = (n: number, text: string) => (n === 105 ? text.replace(/^Steiger is hurt/, 'The Professor is hurt') : text);

describe('the paper’s stories', () => {
  it('has all 174, and an approved story for each', () => {
    expect(PAPER_STORIES).toHaveLength(174);
    expect([...approved.keys()].sort((a, b) => a - b)).toEqual(PAPER_STORIES.map((_, i) => i + 1));
  });
  it('prints every approved story exactly from its own facts', () => {
    const wrong: unknown[] = [];
    for (const [n, [head, text]] of approved) {
      const [h, t] = PAPER_STORIES[n - 1]!, v = facts(t, text);
      if (!v) { wrong.push([n, 'words differ', t, text]); continue; }
      // A fact only the headline uses, read from the headline.
      for (const [key, x] of Object.entries(facts(h, head) ?? {})) v[key] ??= x;
      const said = tell(n, v);
      if (said.headline !== asTheGame(n, head) || said.story !== asTheGame(n, text)) wrong.push([n, said, head, text]);
    }
    expect(wrong).toEqual([]);
  });
});

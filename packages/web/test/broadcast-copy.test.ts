/** The broadcast desk's words (the text pilot, TEXT-PLAN §4): choices named by what they do, audiences against a target. */
import { describe, expect, it } from 'vitest';
import { choiceTitle, reachText } from '../src/broadcast-copy';

describe('the broadcast desk', () => {
  it('names each choice by what it does', () => {
    expect(choiceTitle('clean')).toBe('Settles a pairing');
    expect(choiceTitle('dirty')).toBe('Settles a pairing');
    expect(choiceTitle('dq')).toBe('Keeps the rematch open');
    expect(choiceTitle('draw')).toBe('Keeps the rematch open');
    expect(choiceTitle(null)).toBe('Interview only');
  });
  it('says whether an audience range reaches the counter week target', () => {
    expect(reachText({ low: 18.4, high: 20.1 }, null)).toBe('18.4–20.1');
    expect(reachText({ low: 18.4, high: 20.1 }, 22.5)).toBe('18.4–20.1, short of 22.5');
    expect(reachText({ low: 21.1, high: 23.4 }, 22.5)).toBe('21.1–23.4, can reach 22.5');
    expect(reachText({ low: 22.6, high: 24 }, 22.5)).toBe('22.6–24.0, clears 22.5');
    expect(reachText({ low: 19, high: 19 }, null)).toBe('19.0');
  });
});

import { describe, expect, it } from 'vitest';
import { cardFaultWords, handoffAlert, plainRejection } from '../src/rejection';

describe('rejection words', () => {
  it('drops the engine prefix and the bout id', () => {
    expect(plainRejection("tick: C26-B-6: Vern Graves's manager hasn't agreed to a loss")).toBe("Vern Graves's manager hasn't agreed to a loss");
    expect(plainRejection('tick: C3-L-1: too long; C3-S2: no speaker')).toBe('Too long. No speaker');
  });
  it('the hand-off alert is a sentence, with no engine words', () => {
    const a = handoffAlert("tick: C26-B-6: Vern Graves's manager hasn't agreed to a loss");
    expect(a).toBe("Vern Graves's manager hasn't agreed to a loss. Nothing was handed off; your cards are as you left them.");
    expect(handoffAlert('The loop card runs 4 minutes over.')).toBe('The loop card runs 4 minutes over. Nothing was handed off; your cards are as you left them.');
  });
});

describe('cardFaultWords: a refused card in names, not ids (the 0.66.0 iPad playtest)', () => {
  const names: Record<string, string> = { C0001: 'Captain Mike Abbott', C0002: 'The Masked Defender', C0003: 'Tiger Doyle', C0004: 'Otto Rourke' };
  const name = (id: string) => names[id] ?? id;
  const loop = { id: 'C5-L', matches: [{ id: 'C5-L-4', wrestlers: ['C0002', 'C0003'] }, { id: 'C5-L-5', wrestlers: ['C0001', 'C0004'] }], segments: [{ id: 'C5-L-S1', wrestlerId: 'C0001' }] } as never;
  it('names the speaker and the bout, and drops the engine prefixes', () => {
    const msg = "tick: illegal card C5-L: C5-L: promo C5-L-S1 is placed after C5-L-4, a bout C0001 isn't in; C5-L: C0004 has two promos on one card";
    const t = cardFaultWords(msg, [loop], name);
    expect(t).toBe("Captain Mike Abbott's promo is placed after The Masked Defender vs Tiger Doyle, a bout Captain Mike Abbott isn't in. Otto Rourke has two promos on one card");
    expect(t).not.toMatch(/C\d|C5-L|illegal card/i);
  });
  it('a planned winner no longer in the bout is named too (Version 232 suite, check 207 refused)', () => {
    const card = { id: 'C5-L', matches: [{ id: 'C5-L-1', wrestlers: ['C0002', 'C0003'], plannedWinner: 'C0004' }] } as never;
    const t = cardFaultWords('tick: illegal card C5-L: C5-L-1: planned winner C0004 is not in the match', [card], name);
    expect(t).toBe('The Masked Defender vs Tiger Doyle: planned winner Otto Rourke is not in the match');
    expect(t).not.toMatch(/C\d/);
  });
  it('an id it doesn\'t know is left as plainRejection would', () => {
    expect(cardFaultWords('tick: C9-B-1: too long', [loop], name)).toBe('Too long');
  });
});

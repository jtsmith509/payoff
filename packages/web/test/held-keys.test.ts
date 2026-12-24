/** One press of Enter or Space does one thing, however long it's held and whatever the page puts under it (I468). */
import { describe, expect, it } from 'vitest';
import { heldPress, type KeyPress } from '../src/held-keys';

const press = (key: string, target: string, repeat = false): KeyPress => ({ key, target, repeat });

describe('a held key', () => {
  it('presses once: the first press always goes through', () => {
    expect(heldPress(null, press('Enter', 'confirm-owner'))).toBe(false);
    expect(heldPress(press('Enter', 'confirm-owner'), press('Enter', 'run-booker'))).toBe(false);
  });
  it('Enter held never presses again, on the same button or the next one', () => {
    const down = press('Enter', 'confirm-owner');
    expect(heldPress(down, press('Enter', 'confirm-owner', true))).toBe(true);
    expect(heldPress(down, press('Enter', 'run-booker', true))).toBe(true);
  });
  it('Space held stays with its own button, and never arms the one that took its place', () => {
    const down = press(' ', 'confirm-owner');
    expect(heldPress(down, press(' ', 'confirm-owner', true))).toBe(false);
    expect(heldPress(down, press(' ', 'run-booker', true))).toBe(true);
    // Held since before the page was listening.
    expect(heldPress(null, press(' ', 'run-booker', true))).toBe(true);
  });
  it('leaves every other key alone', () => {
    expect(heldPress(null, press('ArrowUp', 'price', true))).toBe(false);
    expect(heldPress(press('Enter', 'a'), press('Tab', 'a', true))).toBe(false);
  });
});

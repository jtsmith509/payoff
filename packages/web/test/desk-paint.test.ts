/**
 * The Inbox's painted desk (I540): which pictures a window is sent, that every file named is there, and that they stay
 * within what the brief allowed (Q122).
 */
import { readdirSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import files from '../art/desk/derived/index.json';
import { deskFiles } from '../src/desk-paint';

const DIR = new URL('../art/desk/derived/', import.meta.url);
const weight = (list: readonly string[]) => list.reduce((n, f) => n + statSync(new URL(f, DIR)).size, 0);
const named = (list: readonly string[]) => list.map((f) => f.split('.')[0]!);

describe('the desk in paint', () => {
  it('sends a phone the narrow wood, felt and paper, and none of the things lying about', () => {
    const phone = named(deskFiles(true));
    expect(phone).toEqual(expect.arrayContaining(['walnut-narrow', 'felt-narrow', 'letter-narrow', 'spike', 'folder', 'drawer', 'fold']));
    for (const wide of ['walnut', 'felt', 'letter', 'coffee', 'tickets', 'phone', 'ashtray']) expect(phone).not.toContain(wide);
  });

  it('sends a desktop everything but the narrow ones', () => {
    const desk = named(deskFiles(false));
    expect(desk).toHaveLength(Object.keys(files).length - 3);
    expect(desk.filter((f) => f.endsWith('-narrow'))).toEqual([]);
  });

  it('names every picture in the folder and no other', () => {
    expect(readdirSync(DIR).filter((f) => f.endsWith('.webp')).sort()).toEqual(Object.values(files).sort());
  });

  it('weighs no more than the brief allowed: 400 KB on a desktop, 160 KB on a phone', () => {
    expect(weight(deskFiles(false))).toBeLessThanOrEqual(400_000);
    expect(weight(deskFiles(true))).toBeLessThanOrEqual(160_000);
  });
});

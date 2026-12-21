/** Each promotion's own autosave (Promotion Mode, Task 5). Storage is a small in-memory stand-in with a quota. */
import { beforeEach, describe, expect, it, vi } from 'vitest';

// Count inflates, to see which reads open a whole save (Task 5, fix round 2).
vi.mock('fflate', async (orig) => {
  const m = await orig<typeof import('fflate')>();
  return { ...m,
    inflateSync: (...a: Parameters<typeof m.inflateSync>) => { const g = globalThis as { __inflates?: number }; g.__inflates = (g.__inflates ?? 0) + 1; return m.inflateSync(...a); },
    deflateSync: (...a: Parameters<typeof m.deflateSync>) => { const g = globalThis as { __deflates?: number }; g.__deflates = (g.__deflates ?? 0) + 1; return m.deflateSync(...a); } };
});
const inflates = (): number => (globalThis as { __inflates?: number }).__inflates ?? 0;
const deflates = (): number => (globalThis as { __deflates?: number }).__deflates ?? 0;

function memoryStore(quota = Infinity, wide = false) {
  const m = new Map<string, string>();
  // `wide`: a string with any character past U+00FF costs two bytes a character, as WebKit counts it.
  const cost = (v: string) => (wide && /[\u0100-\uffff]/.test(v) ? v.length * 2 : v.length);
  const used = () => [...m].reduce((n, [k, v]) => n + k.length + cost(v), 0);
  const st = {
    m,
    get length() { return m.size; },
    key: (i: number) => [...m.keys()][i] ?? null,
    getItem: (k: string) => m.get(k) ?? null,
    removeItem: (k: string) => { m.delete(k); },
    setItem: (k: string, v: string) => {
      const was = m.get(k);
      m.delete(k);
      if (used() + k.length + cost(v) > quota) { if (was !== undefined) m.set(k, was); throw new DOMException('full', 'QuotaExceededError'); }
      m.set(k, v);
    },
    setQuota: (q: number) => { quota = q; },
  };
  return st;
}

let st = memoryStore();
type Slots = typeof import('../src/slots');
let S: Slots;
beforeEach(async () => {
  st = memoryStore();
  vi.stubGlobal('window', { localStorage: st });
  vi.resetModules();
  S = await import('../src/slots');
});

const meta = (id: string, o: Partial<import('../src/slots').PromoMeta> = {}) => ({ id, name: 'Port Quinlan Wrestling', year: 1952, week: 3, savedAt: 1000, scenarioId: 'promotion-1952', ...o });
const sandboxSave = (id = 'sandbox-year') => JSON.stringify({ v: 2, engine: '0.67.0', scenario: { id }, world: { week: 12, promotion: { name: 'Lakeside Wrestling' } }, reports: [] });

describe('a promotion\'s own key', () => {
  it('writePromotion then listPromotions returns the meta; readPromotion returns the data without the description line', () => {
    expect(S.writePromotion(meta('p-a'), '{"save":1}')).toBe(true);
    expect(S.listPromotions()).toEqual([meta('p-a')]);
    expect(S.readPromotion('p-a')).toBe('{"save":1}');
    expect(st.getItem(S.PROMO_PREFIX + 'p-a')!.split('\n')[0]).toBe(JSON.stringify(meta('p-a')));
    expect(S.readPromotion('nope')).toBeNull();
  });
  it('lists newest first and deletePromotion removes one', () => {
    S.writePromotion(meta('p-old', { savedAt: 1 }), 'a');
    S.writePromotion(meta('p-new', { savedAt: 9 }), 'b');
    expect(S.listPromotions().map((m) => m.id)).toEqual(['p-new', 'p-old']);
    S.deletePromotion('p-new');
    expect(S.listPromotions().map((m) => m.id)).toEqual(['p-old']);
  });
  it('usePromotion points the autosave at the promotion\'s key; useStory restores AUTO_KEY', () => {
    S.usePromotion('x');
    expect(S.autosaveKey()).toBe(S.PROMO_PREFIX + 'x');
    S.writeAuto('{"g":1}', new Set(), meta('x'));
    expect(S.readAuto()).toBe('{"g":1}');
    expect(S.readPromotion('x')).toBe('{"g":1}');
    expect(S.clearAuto('{"g":1}')).toBe(true);
    expect(S.readAuto()).toBeNull();
    S.useStory();
    expect(S.autosaveKey()).toBe(S.AUTO_KEY);
  });
  it('a test position is in test, a promotion is not', () => {
    S.useAutosave('t1');
    expect(S.backUp('{}')).toBe('test-no-backup');
    S.usePromotion('x');
    S.writeAuto('{"g":1}', new Set(), meta('x'));
    expect(S.backUp('{"g":1}')).not.toBe('test-no-backup');
  });
  it('a full store drops backups to make room, never a promotion key or the wins record', () => {
    S.writePromotion(meta('p-a'), 'x'.repeat(100));
    st.setItem('payoff-wins', '{"schema":1,"wins":{}}');
    st.setItem('payoff-last', S.PROMO_PREFIX + 'p-a');
    const b1 = S.backUp('b'.repeat(1000));
    expect(b1).not.toBeNull();
    st.setQuota([...st.m].reduce((n, [k, v]) => n + k.length + v.length, 0) + 10);
    const b2 = S.backUp('c'.repeat(500));
    // The old backup went to make room; nothing else was droppable, and nothing else was touched.
    expect(b2).not.toBeNull();
    expect(b2).not.toBe(b1);
    expect(st.getItem(S.PROMO_PREFIX + 'p-a')).not.toBeNull();
    expect(st.getItem('payoff-wins')).not.toBeNull();
    expect(st.getItem('payoff-last')).not.toBeNull();
    expect(S.listSlots().filter((m) => m.kind === 'backup').map((m) => m.id)).toEqual([b2]);
    // And when only a promotion is left to drop, the write fails rather than touch it.
    st.setQuota([...st.m].reduce((n, [k, v]) => n + k.length + v.length, 0));
    expect(S.backUp('d'.repeat(5000))).toBeNull();
    expect(st.getItem(S.PROMO_PREFIX + 'p-a')).not.toBeNull();
  });
});

describe('a promotion keeps its own rolling backups', () => {
  it('counts its own backups apart from the story\'s three', () => {
    expect(S.BACKUPS_PROMO).toBe(S.BACKUPS);
    let t = 1_000_000;
    vi.spyOn(Date, 'now').mockImplementation(() => (t += 1000));
    const story = [1, 2, 3, 4].map((n) => S.backUp(`story-${n}`));
    expect(S.listSlots().filter((m) => m.kind === 'backup' && !m.promo)).toHaveLength(S.BACKUPS);
    S.usePromotion('p-a');
    const mine = [1, 2, 3, 4].map((n) => S.backUp(`promo-${n}`));
    const backups = S.listSlots().filter((m) => m.kind === 'backup');
    expect(backups.filter((m) => m.promo === 'p-a').map((m) => m.id).sort()).toEqual(mine.slice(1).sort());
    expect(backups.filter((m) => !m.promo)).toHaveLength(S.BACKUPS);
    expect(story.slice(1).every((id) => backups.some((m) => m.id === id))).toBe(true);
    S.useStory();
    S.backUp('story-5');
    expect(S.listSlots().filter((m) => m.kind === 'backup' && m.promo === 'p-a')).toHaveLength(S.BACKUPS_PROMO);
    vi.restoreAllMocks();
  });
});

describe('last game and return point', () => {
  it('setLast and lastKey round-trip', () => {
    expect(S.lastKey()).toBeNull();
    S.setLast(S.PROMO_PREFIX + 'p-a');
    expect(S.lastKey()).toBe(S.PROMO_PREFIX + 'p-a');
  });
  it('the return point round-trips, and a damaged one reads as none', () => {
    S.setReturn({ id: 'p-a', name: 'Port Quinlan Wrestling', week: 12 });
    expect(S.readReturn()).toEqual({ id: 'p-a', name: 'Port Quinlan Wrestling', week: 12 });
    S.clearReturn();
    expect(S.readReturn()).toBeNull();
    st.setItem(S.RETURN_KEY, '{"id":3}');
    expect(S.readReturn()).toBeNull();
    st.setItem(S.RETURN_KEY, 'nope');
    expect(S.readReturn()).toBeNull();
  });
});

describe('migrateSandboxAutosave', () => {
  it('moves a sandbox-year autosave to a promotion key and names it last', () => {
    st.setItem(S.AUTO_KEY, sandboxSave());
    const id = S.migrateSandboxAutosave(5000);
    expect(id).toMatch(/^p-/);
    expect(st.getItem(S.AUTO_KEY)).toBeNull();
    expect(S.lastKey()).toBe(S.PROMO_PREFIX + id);
    expect(S.readPromotion(id!)).toBe(sandboxSave());
    const [m] = S.listPromotions();
    expect(m).toMatchObject({ id, name: 'Lakeside Wrestling', scenarioId: 'sandbox-year', savedAt: 5000 });
  });
  it('leaves a Road save alone', () => {
    st.setItem(S.AUTO_KEY, sandboxSave('road-to-december'));
    expect(S.migrateSandboxAutosave(5000)).toBeNull();
    expect(st.getItem(S.AUTO_KEY)).toBe(sandboxSave('road-to-december'));
    expect(S.listPromotions()).toEqual([]);
  });
  it('leaves an empty or unreadable autosave alone', () => {
    expect(S.migrateSandboxAutosave(1)).toBeNull();
    st.setItem(S.AUTO_KEY, 'not json');
    expect(S.migrateSandboxAutosave(1)).toBeNull();
    expect(st.getItem(S.AUTO_KEY)).toBe('not json');
  });
  it('a failed write leaves the autosave untouched', () => {
    const text = sandboxSave();
    st.setItem(S.AUTO_KEY, text);
    st.setQuota(S.AUTO_KEY.length + text.length + 20);
    expect(S.migrateSandboxAutosave(5000)).toBeNull();
    expect(st.getItem(S.AUTO_KEY)).toBe(text);
    expect(S.listPromotions()).toEqual([]);
    expect(S.lastKey()).toBeNull();
  });
  it('runs once: a second call finds nothing to move', () => {
    st.setItem(S.AUTO_KEY, sandboxSave());
    expect(S.migrateSandboxAutosave(1)).not.toBeNull();
    expect(S.migrateSandboxAutosave(2)).toBeNull();
  });
});

describe('roomFor', () => {
  it('is true on an empty store and leaves no probe behind', () => {
    expect(S.roomFor(10)).toBe(true);
    expect(st.getItem('payoff-room-probe')).toBeNull();
  });
  it('is false once storage is full, and leaves no probe behind', () => {
    st.setQuota(1000);
    st.setItem('filler', 'x'.repeat(900));
    expect(S.roomFor(500)).toBe(false);
    expect(st.getItem('payoff-room-probe')).toBeNull();
    expect(st.getItem('filler')).not.toBeNull();
  });
  it('is false when storage is blocked', () => {
    vi.stubGlobal('window', { get localStorage(): never { throw new Error('blocked'); } });
    expect(S.roomFor(10)).toBe(false);
  });
});

describe('newPromotionId', () => {
  it('is distinct and shaped p-…', () => {
    const a = S.newPromotionId(), b = S.newPromotionId();
    expect(a).toMatch(/^p-[0-9a-z]+-[0-9a-z]+$/);
    expect(a).not.toBe(b);
  });
});

describe('the career fields a save carries', () => {
  it('keeps a well-formed promotion record, stamp and award, and drops malformed ones', async () => {
    const { careerFields } = await import('../src/save');
    expect(careerFields({ promo: { id: 'p-a1', begun: 5, letter: 'filed', proposal: 'later', junk: 1 }, stamp: { release: 'pm1', at: 7, x: 1 }, award: 'pending' }))
      .toEqual({ promo: { id: 'p-a1', begun: 5, letter: 'filed', proposal: 'later' }, stamp: { release: 'pm1', at: 7 }, award: 'pending' });
    expect(careerFields({ promo: { id: 'p a', begun: 5 }, stamp: { release: 'pm2', at: 7 }, award: 'won' })).toEqual({});
    expect(careerFields({ promo: { id: 'p-a', begun: 'x' } })).toEqual({});
    expect(careerFields({ promo: { id: 'p-a', begun: 5, letter: 'odd', proposal: 'now' } })).toEqual({ promo: { id: 'p-a', begun: 5 } });
  });
});

describe('promotion saves are stored compressed', async () => {
  const { readFileSync } = await import('node:fs');
  const fixture = readFileSync(new URL('../test-browser/fixtures/promo-w415.json', import.meta.url), 'utf8');
  const lone = (s: string) => /[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]/.test(s);

  it('packText/unpackText round-trip the Week 415 save exactly, with no lone surrogates', async () => {
    const { packText, unpackText } = await import('../src/packText');
    const t0 = Date.now();
    const packed = packText(fixture);
    expect(Date.now() - t0).toBeLessThan(2000);
    expect(unpackText(packed)).toBe(fixture);
    expect(lone(packed)).toBe(false);
    // The bound on the Week 415 save: 15 bits to a character, well under a tenth of its plain size.
    expect(packed.length).toBeLessThan(250_000);
    expect(JSON.stringify(packed)).not.toMatch(/\\u(d[89a-f]..)/i);
  });
  it('round-trips BMP and astral characters, empty text and long runs', async () => {
    const { packText, unpackText } = await import('../src/packText');
    for (const s of ['', 'x', 'Zoë — “quoted” ½ 日本語', 'wrestler 🤼 vs 🥇 \u{1F9D1}\u200d\u{1F3A4}', '\u0000\n\r\t{"a":1}', 'ab'.repeat(50_000)]) {
      const p = packText(s);
      expect(unpackText(p)).toBe(s);
      expect(lone(p)).toBe(false);
      for (let i = 0; i < p.length; i++) { const c = p.charCodeAt(i); expect(c < 0xd800 || c > 0xdfff).toBe(true); }
    }
  });
  it('plain JSON reads as it is, and packed text is never valid JSON', async () => {
    const { packText, unpackText } = await import('../src/packText');
    expect(unpackText('{"a":1}')).toBe('{"a":1}');
    expect(() => JSON.parse(packText('{"a":1}'))).toThrow();
  });
  it('a promotion key stores its save packed under a plain description line, and every reader gives plain text back', () => {
    S.writePromotion(meta('p-z'), fixture);
    const raw = st.getItem(S.PROMO_PREFIX + 'p-z')!;
    const [line, ...rest] = raw.split('\n');
    expect(JSON.parse(line!)).toEqual(meta('p-z'));
    expect(rest.join('\n')).not.toContain('{"v"');
    expect(raw.length).toBeLessThan(250_000);
    expect(S.listPromotions()).toEqual([meta('p-z')]);
    expect(S.readPromotion('p-z')).toBe(fixture);
    S.usePromotion('p-z');
    expect(S.readAuto()).toBe(fixture);
    expect(S.autoData(S.PROMO_PREFIX + 'p-z', raw)).toBe(fixture);
    S.writeAuto(fixture + ' ', new Set(), meta('p-z', { week: 4 }));
    expect(st.getItem(S.PROMO_PREFIX + 'p-z')!.length).toBeLessThan(250_000);
    expect(S.readAuto()).toBe(fixture + ' ');
    expect(S.clearAuto(fixture + ' ')).toBe(true);
  });
  it('a plain-JSON promotion key from before this change still reads, and a plain one without a description line too', () => {
    st.setItem(S.PROMO_PREFIX + 'p-old', `${JSON.stringify(meta('p-old'))}\n{"save":1}`);
    expect(S.readPromotion('p-old')).toBe('{"save":1}');
    S.usePromotion('p-old');
    expect(S.readAuto()).toBe('{"save":1}');
    st.setItem(S.PROMO_PREFIX + 'p-bare', '{"save":2}');
    expect(S.readPromotion('p-bare')).toBe('{"save":2}');
  });
  it('a promotion\'s backup is packed and reads back plain; a story backup and a named slot stay plain', () => {
    S.usePromotion('p-z');
    const b = S.backUp(fixture)!;
    expect(st.getItem('payoff-save-' + b)!.length).toBeLessThan(250_000);
    expect(S.readSlot(b)).toBe(fixture);
    expect(S.listSlots().find((m) => m.id === b)?.promo).toBe('p-z');
    S.useStory();
    const s = S.backUp('{"story":1}')!;
    expect(st.getItem('payoff-save-' + s)).toContain('\n{"story":1}');
    S.writeSlot({ id: 'slot-x', kind: 'slot', name: 'N', savedAt: 1 }, fixture);
    expect(st.getItem('payoff-save-slot-x')!.endsWith('\n' + fixture)).toBe(true);
    expect(S.readSlot('slot-x')).toBe(fixture);
  });
  it('the sandbox migration moves a plain save into a packed promotion key', () => {
    st.setItem(S.AUTO_KEY, sandboxSave());
    const id = S.migrateSandboxAutosave(1)!;
    expect(st.getItem(S.PROMO_PREFIX + id)).not.toContain('"scenario"');
    expect(S.readPromotion(id)).toBe(sandboxSave());
  });
  it('the room asked for is twice the packed Week 415 save, to the next 100,000, and promotions keep the usual backups', async () => {
    const { packText } = await import('../src/packText');
    const need = 2 * packText(fixture).length;
    expect(S.PROMO_ROOM).toBe(Math.ceil(need / 100_000) * 100_000);
    expect(S.BACKUPS_PROMO).toBe(S.BACKUPS);
  });
});

describe('fix round 2', async () => {
  const { readFileSync } = await import('node:fs');
  const fixture = readFileSync(new URL('../test-browser/fixtures/promo-w415.json', import.meta.url), 'utf8');

  it('a failed sandbox migration changes nothing: every backup and the autosave stay', () => {
    S.backUp('b'.repeat(2000)); S.backUp('c'.repeat(2000));
    const text = sandboxSave();
    st.setItem(S.AUTO_KEY, text);
    const before = [...st.m].sort();
    st.setQuota([...st.m].reduce((n, [k, v]) => n + k.length + v.length, 0) + 10);
    expect(S.migrateSandboxAutosave(5)).toBeNull();
    expect([...st.m].sort()).toEqual(before);
    expect(S.listSlots().filter((m) => m.kind === 'backup')).toHaveLength(2);
  });

  it('the room probe charges 16-bit text, so an engine that counts two bytes a character is not undercounted', () => {
    st = memoryStore(1500, true);
    vi.stubGlobal('window', { localStorage: st });
    expect(S.roomFor(1000)).toBe(false);
    expect(S.roomFor(700)).toBe(true);
    expect(st.getItem('payoff-room-probe')).toBeNull();
  });

  it('listing promotions opens no save body', () => {
    for (const id of ['p-a', 'p-b', 'p-c']) S.writePromotion(meta(id, { savedAt: id.charCodeAt(2) }), fixture + id);
    const n = inflates();
    expect(S.listPromotions().map((m) => m.id)).toEqual(['p-c', 'p-b', 'p-a']);
    expect(inflates()).toBe(n);
    S.readPromotion('p-a');
    expect(inflates()).toBe(n + 1);
  });

  it('the read right after a write is a cache hit, and a save-sized round (read, write, read) inflates nothing', () => {
    S.usePromotion('p-a');
    S.writeAuto(fixture, new Set(), meta('p-a'));
    const n = inflates();
    expect(S.readAuto()).toBe(fixture);
    S.writeAuto(fixture + ' ', new Set(), meta('p-a'));
    expect(S.readAuto()).toBe(fixture + ' ');
    expect(inflates()).toBe(n);
  });

  it('deleting a promotion also deletes its own backups, and no other game\'s', () => {
    S.usePromotion('p-a'); S.backUp('{"a":1}'); S.backUp('{"a":2}');
    S.usePromotion('p-b'); const b = S.backUp('{"b":1}')!;
    S.useStory(); const sb = S.backUp('{"s":1}')!;
    S.writePromotion(meta('p-a'), '{"a":3}'); S.writePromotion(meta('p-b'), '{"b":3}');
    S.writeSlot({ id: 'slot-n', kind: 'slot', name: 'Named', savedAt: 1, promo: 'p-a' } as never, '{"n":1}');
    S.deletePromotion('p-a');
    expect(S.readPromotion('p-a')).toBeNull();
    expect(S.listSlots().filter((m) => m.promo === 'p-a' && m.kind === 'backup')).toEqual([]);
    expect(S.listSlots().map((m) => m.id).sort()).toEqual([b, sb, 'slot-n'].sort());
    expect(S.readPromotion('p-b')).toBe('{"b":3}');
  });
});

describe('the final fix wave: late-career saves do no avoidable work (F3, F4, F8, F9)', async () => {
  const { readFileSync } = await import('node:fs');
  const fixture = readFileSync(new URL('../test-browser/fixtures/promo-w415.json', import.meta.url), 'utf8');
  const variant = (k: number) => fixture.replace(/^\{/, `{"n":${k},`);

  it('listing slots, and dropping a backup to make room, open no save body (F3a)', () => {
    S.usePromotion('p-a');
    for (const k of [1, 2, 3]) S.backUp(variant(k));
    S.writeSlot({ id: 'slot-plain', kind: 'slot', name: 'Plain', savedAt: 9 }, '{"story":1}');
    const n = inflates();
    expect(S.listSlots().filter((m) => m.kind === 'backup' && m.promo === 'p-a')).toHaveLength(3);
    expect(inflates()).toBe(n);
    // A write that does not fit drops the oldest backup: listing them to choose opens none.
    st.setQuota([...st.m].reduce((a, [k, v]) => a + k.length + v.length, 0) + 1000);
    expect(S.writeSlot({ id: 'slot-new', kind: 'slot', name: 'New', savedAt: 10 }, 'x'.repeat(5000))).toBe(true);
    expect(S.listSlots().filter((m) => m.kind === 'backup')).toHaveLength(2);
    expect(inflates()).toBe(n);
    // Reading one still gives its text back whole.
    const b = S.listSlots().find((m) => m.kind === 'backup')!;
    expect(JSON.parse(S.readSlot(b.id)!).n).toBeGreaterThan(0);
    expect(S.readSlot('slot-plain')).toBe('{"story":1}');
  });

  it('a promotion\'s backup copies the packed body it already stores: no deflate, no inflate (F3b)', () => {
    S.usePromotion('p-a');
    S.writeAuto(fixture, new Set(), meta('p-a'));
    const prev = S.readAuto()!;
    const d = deflates(), n = inflates();
    const b = S.backUp(prev)!;
    expect(deflates()).toBe(d);
    expect(inflates()).toBe(n);
    const body = (v: string) => v.slice(v.indexOf('\n') + 1);
    expect(body(st.getItem('payoff-save-' + b)!)).toBe(body(st.getItem(S.PROMO_PREFIX + 'p-a')!));
    expect(S.readSlot(b)).toBe(fixture);
    // A text the autosave doesn't hold is packed afresh, never swapped for the stored body.
    const c = S.backUp('{"other":1}')!;
    expect(S.readSlot(c)).toBe('{"other":1}');
  });

  it('an unchanged second save deflates nothing, and save() skips it once the other-tab check passes (F3c)', () => {
    S.usePromotion('p-a');
    S.writeAuto(fixture, new Set(), meta('p-a'));
    const d = deflates();
    expect(S.writeAuto(fixture, new Set(), meta('p-a', { savedAt: 2000 }))).toBe(true);
    expect(deflates()).toBe(d);
    expect(S.readAuto()).toBe(fixture);
    // The page's own step: another tab's write stops it first; then the same text is not written again.
    expect(S.saveStep('{"b":1}', '{"a":1}', '{"a":1}')).toBe('other-tab');
    expect(S.saveStep('{"a":1}', '{"a":1}', '{"a":1}')).toBe('unchanged');
    expect(S.saveStep('{"a":1}', '{"a":1}', '{"a":2}')).toBe('write');
    expect(S.saveStep(null, null, '{"a":1}')).toBe('write');
  });

  it('a promotion\'s named save (Save As, an import) is stored packed, lists and reads back identically; a story\'s stays plain (F4)', () => {
    expect(S.packsSlot({ promo: { id: 'p-a' }, scenario: { id: 'promotion-1952' } })).toBe(true);
    expect(S.packsSlot({ scenario: { id: 'promotion-1952' } })).toBe(true);
    expect(S.packsSlot({ scenario: { id: 'sandbox-year' } })).toBe(true);
    expect(S.packsSlot({ scenario: { id: 'road-to-december' } })).toBe(false);
    expect(S.writeSlot({ id: 'slot-late', kind: 'slot', name: 'Week 415', savedAt: 5 }, fixture, new Set(), true)).toBe(true);
    const raw = st.getItem('payoff-save-slot-late')!;
    expect(raw.length).toBeLessThan(250_000);
    expect(JSON.parse(raw.slice(0, raw.indexOf('\n')))).toEqual({ id: 'slot-late', kind: 'slot', name: 'Week 415', savedAt: 5 });
    expect(S.listSlots().map((m) => m.id)).toEqual(['slot-late']);
    expect(S.readSlot('slot-late')).toBe(fixture);
    S.writeSlot({ id: 'slot-road', kind: 'slot', name: 'Road', savedAt: 4 }, '{"story":1}');
    expect(st.getItem('payoff-save-slot-road')!.endsWith('\n{"story":1}')).toBe(true);
  });

  it('a migrated sandbox is described at its week of the year, as a promotion\'s own save describes it (F8)', async () => {
    const { calendarWeek } = await import('@payoff/engine');
    const { civilYear } = await import('../src/civil');
    st.setItem(S.AUTO_KEY, JSON.stringify({ v: 2, engine: '0.67.0', scenario: { id: 'sandbox-year' }, world: { week: 80, promotion: { name: 'Lakeside Wrestling' } }, reports: [] }));
    const id = S.migrateSandboxAutosave(5000)!;
    const c = calendarWeek(81);
    expect(S.listPromotions()[0]).toMatchObject({ id, year: civilYear(c.year), week: c.weekOfYear });
    expect(S.listPromotions()[0]!.week).toBeLessThan(53);
  });

  it('a sandbox loaded from a slot, a backup or a file plays under a promotion key, never the story\'s (F9)', () => {
    const sandbox = { scenario: { id: 'sandbox-year' }, world: {}, run: { id: 'run-s' } };
    const fresh = () => 'p-new';
    // A promotion's own save names its key.
    expect(S.loadKeyFor({ promo: { id: 'p-a' }, scenario: { id: 'promotion-1952' }, world: {} }, { newId: fresh })).toBe(S.PROMO_PREFIX + 'p-a');
    // A story stays in the story's key.
    expect(S.loadKeyFor({ scenario: { id: 'road-to-december' }, world: {} }, { newId: fresh })).toBe(S.AUTO_KEY);
    // A sandbox: the promotion its backup or named save came from; else the promotion open now when it is the same game; else a new one.
    expect(S.loadKeyFor(sandbox, { from: 'p-s', newId: fresh })).toBe(S.PROMO_PREFIX + 'p-s');
    expect(S.loadKeyFor(sandbox, { current: { key: S.PROMO_PREFIX + 'p-s', game: 'run-s' }, newId: fresh })).toBe(S.PROMO_PREFIX + 'p-s');
    expect(S.loadKeyFor(sandbox, { current: { key: S.PROMO_PREFIX + 'p-o', game: 'run-other' }, newId: fresh })).toBe(S.PROMO_PREFIX + 'p-new');
    expect(S.loadKeyFor(sandbox, { current: { key: S.AUTO_KEY, game: 'run-s' }, newId: fresh })).toBe(S.PROMO_PREFIX + 'p-new');
    // A career world is never a sandbox, whatever its scenario says.
    expect(S.loadKeyFor({ scenario: { id: 'sandbox-year' }, world: { career: {} } }, { newId: fresh })).toBe(S.AUTO_KEY);
  });
});

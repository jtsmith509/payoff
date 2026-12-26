import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { constantsHash, loadPinnedConstants } from '@payoff/constants';
import { ENGINE_VERSION, RULESET_VERSION, calendarWeek } from '@payoff/engine';
import { CHANNEL6, NEW_GAME, SCENARIOS, openingEconomy, scenarioIds } from '../src/scenarios';
import { COMPATIBLE_ENGINES, checkSave, savedEditions, saveInfo, saveText } from '../src/save';

const c = loadPinnedConstants();
const id = { engine: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(c),
  scenarioIds: scenarioIds(), compatible: COMPATIBLE_ENGINES, mixed: true };
const read = (path: string) => JSON.parse(readFileSync(path, 'utf8'));

describe('records on the way into Load Game', () => {
  for (const def of SCENARIOS) it(`checks one broken record at a time in ${def.id}`, () => {
    const start = def.start(2, c, undefined, { ...NEW_GAME, economy: openingEconomy(def.id, false)! });
    const raw = JSON.parse(JSON.stringify({ v: 2, engine: ENGINE_VERSION, ...start, reports: [], answers: {},
      answersWeek: start.world.week + 1, draft: null, verdict: null }));
    const w = raw.world;
    expect(checkSave(raw, id)).toMatchObject({ world: { week: w.week } });
    // Mutate one field, check the same entry point Load Game uses, then put it back.
    const reject = (label: string, record: object, key: string | number, ...values: unknown[]) => {
      const before = Object.getOwnPropertyDescriptor(record, key);
      for (const value of values) {
        if (value === undefined) Reflect.deleteProperty(record, key);
        else Reflect.set(record, key, value);
        const result = saveInfo(raw, id, calendarWeek);
        expect.soft(result.status, `${label}/${key}/${String(value)}`).toBe('damaged');
        if (before) Object.defineProperty(record, key, before);
        else Reflect.deleteProperty(record, key);
      }
    };
    if (raw.scenario.moneyGate !== undefined) reject('goal', raw.scenario, 'moneyGate', 'much', null, -1);
    const first = w.towns[0], roster = w.promotion.roster;
    reject('town', w, 'towns', undefined, [], 'none', w.towns.slice(1));
    reject('town', w.towns, 0, null, {}, 'town');
    reject('town', first, 'id', undefined, '', w.towns[1].id, 'unknown');
    reject('town', first, 'capacity', undefined, 'full', Infinity);
    reject('town', first, 'buzz', NaN);
    if (w.townRules) {
      reject('taste', first, 'taste', undefined, {}, true);
      reject('taste', first.taste, 'love', 'unknown', first.taste.hate, 'constructor');
    }
    const key = roster.find((x: string) => w.wrestlers[x].deal);
    const worker = w.wrestlers[key];
    reject('wrestler', w.wrestlers, key, undefined, {}, 2);
    reject('wrestler', roster, 0, '', 'unknown', roster[1]);
    reject('wrestler', worker, 'alignment', 'unknown');
    reject('wrestler', worker.grades.physicality, 'value', -Infinity);
    reject('wrestler', w.characters[key], 'traits', {}, null);
    reject('deal', worker, 'deal', undefined, {}, false);
    reject('deal', worker.deal, 'key', '');
    reject('deal', worker.deal, 'guarantee', undefined, Infinity);
    reject('deal', worker.deal, 'points', 'three');
    if (w.economy?.talks) {
      expect(worker.deal).toMatchObject({ since: w.week, power: worker.starPower });
      reject('deal', worker.deal, 'cut', 'a little', -0.1, 1);
      reject('deal', worker.deal, 'power', NaN, 'big');
      reject('deal', worker.deal, 'since', 'always', 1.5);
    }
    reject('feud', w, 'relationships', undefined, [], 12);
    reject('feud', w.relationships, 0, null, {});
    const rel = w.relationships.find((r: { heat: unknown }) => r.heat);
    reject('feud', rel, 'a', 'unknown');
    reject('feud', rel.heat, 'base', NaN);
    reject('feud', rel, 'program', { startWeek: 1, weeks: 1, how: 'unknown' });
    reject('market', w, 'talentPool', undefined, {});
    if (w.talentPool.length) {
      reject('market', w.talentPool, 0, {});
      reject('market', w.talentPool[0], 'id', 'unknown');
    }
    if (w.outside) {
      reject('market', w.outside, 'cast', undefined, {}, []);
      reject('market', w.outside.cast[0], 'officeId', 'unknown');
      reject('market', w.outside.cast[0].wrestler, 'starPower', NaN);
      reject('market', w.outside.stretch, 'kind', ['ordinary']);
      const packed = JSON.parse(saveText(raw));
      expect(saveInfo(packed, id, calendarWeek).status).toBe('ok');
      packed.world.outside.people.pop();
      expect(saveInfo(packed, id, calendarWeek).status).toBe('damaged');
    }
    if (w.tv) {
      reject('television', w, 'tv', undefined, {}, false);
      reject('television', w.tv, 'status', 'unknown');
      reject('television', w.tv, 'episodes', undefined, [null]);
      reject('television', w.tv.station, 'reach', {}, { 'T-A': NaN });
      reject('television', w.tv, 'reviews', [{ kind: 'unknown' }]);
      if (w.tv.episodes.length) reject('television', w.tv.episodes[0], 'pickedBy', 'unknown');
      // The offers (I439): what a broadcast was for and did, and what it left waiting for a big Saturday.
      const [a, b] = roster;
      const offer = { reason: 'show', form: 'faceoff', names: [a, b], result: 'good', hoped: [0, 0.12], flopChance: 0.16, did: { audience: 22, want: 0.12 },
        show: { week: 3, day: 'Sat', townId: first.id, big: true, wanted: 2100, seats: 4000 }, tickets: { count: 180, cents: 27000 },
        cooled: [{ townId: first.id, popularity: -0.4 }], voices: [{ wrestlerId: a, talk: 0.6 }], moment: { id: 'crowd', answer: 'bold' } };
      const episode = { week: 1, day: 'Fri', townId: first.id, pickedBy: 'owner', bout: null, interview: null, audience: 22, offer };
      const sold = { kind: 'sold', pair: [a, b], lift: 0.12, from: 1, week: 3 };
      const aired = w.tv.episodes;
      w.tv.episodes = [...aired, episode];
      w.tv.waiting = [sold];
      expect(saveInfo(raw, id, calendarWeek).status, 'a broadcast on the offers').toBe('ok');
      reject('broadcast', episode, 'offer', null, {}, 'show');
      reject('broadcast', offer, 'names', undefined, [], [null]);
      reject('broadcast', offer, 'result', 'unknown');
      reject('broadcast', offer, 'did', undefined, { audience: NaN });
      reject('broadcast', offer, 'flopChance', undefined, 'low');
      reject('broadcast', offer, 'show', undefined, { ...offer.show, townId: 'unknown' });
      reject('broadcast', offer, 'cooled', {}, [{ townId: 'unknown', popularity: -1 }], [{ townId: first.id }]);
      reject('broadcast', offer, 'voices', {}, [{ wrestlerId: a }]);
      reject('broadcast', offer, 'moment', {}, { id: 'crowd', answer: 'unknown' });
      reject('broadcast', w.tv, 'waiting', {}, [null]);
      reject('broadcast', sold, 'kind', 'unknown');
      reject('broadcast', sold, 'pair', undefined, [a], [a, '']);
      reject('broadcast', sold, 'lift', NaN);
      reject('broadcast', sold, 'week', 2.5);
      w.tv.episodes = aired;
      delete w.tv.waiting;
    }
    if (w.tvMarket) reject('television', w.tvMarket, 'fee', -Infinity);
    reject('memo', w, 'inbox', undefined, [null], [{}]);
    if (w.inbox.length) reject('memo', w.inbox[0], 'channel', 'unknown');
    reject('history', w, 'history', undefined, [null], true);
    if (w.history.length) {
      reject('history', w.history[0], 'net', Infinity);
      reject('history', w.history[0], 'shows', [{}]);
    }
    expect(saveInfo(raw, id, calendarWeek).status).toBe('ok');
  });

  it('can read a folded office’s final paper without a broadcast, but cannot play on without it', () => {
    const raw = read(join(__dirname, 'fixtures/sandbox-year-0.68.0.json'));
    raw.scenario.id = CHANNEL6.id;
    raw.world.week = 1;
    raw.world.status = 'folded';
    raw.verdict = { finished: true, won: false, goals: [] };
    expect(saveInfo(raw, id, calendarWeek).status).toBe('ok');
    raw.world.status = 'running';
    raw.verdict = null;
    expect(saveInfo(raw, id, calendarWeek).status).toBe('damaged');
  });

  it('checks the bookkeeper’s figures and the paper, dropping only damaged optional letters', () => {
    const raw = read(join(__dirname, 'fixtures/road-0.63.0.json'));
    const item = raw.reports[1].items[0];
    for (const paper of [{}, { ...item.paper, kind: 'unknown' }, { ...item.paper, paragraphs: [42] }]) {
      const copy = structuredClone(raw);
      copy.reports[1].items[0].paper = paper;
      expect(saveInfo(copy, id, calendarWeek).status).toBe('damaged');
    }
    const night = raw.reports[0].nights[0];
    const money = night.money;
    for (const broken of [{}, false, { ...money, payoffs: NaN }]) {
      night.money = broken;
      expect(saveInfo(raw, id, calendarWeek).status).toBe('damaged');
    }
    night.money = money;
    const note = { week: 40, from: 'Office', office: 'Office', notes: [{ title: 'Cash', text: 'Payroll', to: 'books' }] };
    raw.bookerMail = [note, { ...note, week: 41, balance: Infinity }, { ...note, week: 42, notes: [{}] }];
    expect(checkSave(raw, id)).toHaveProperty('bookerMail', [note]);
  });

  it('keeps the road price the player set, and drops one that is no price (I517)', () => {
    const raw = read(join(__dirname, 'fixtures/road-0.63.0.json'));
    expect(checkSave({ ...raw, roadMine: 175 }, id)).toHaveProperty('roadMine', 175);
    for (const bad of [-25, 1.5, '175', null, {}]) expect(checkSave({ ...raw, roadMine: bad }, id)).not.toHaveProperty('roadMine');
  });

  it('keeps the player\'s no to the booker, and drops one it can\'t read (I519)', () => {
    const raw = read(join(__dirname, 'fixtures/road-0.63.0.json')), week = raw.world.week + 1;
    const no = { kind: 'release', week, cash: 2087900, rate: 0.62, active: 11 };
    expect(checkSave({ ...raw, officeKept: { C0031: no } }, id)).toHaveProperty('officeKept', { C0031: no });
    expect(checkSave({ ...raw, officeKept: { C0031: no, C0060: { ...no, kind: 'raise' }, C0072: { ...no, week: week + 1 }, C0009: { ...no, rate: null }, C0006: { ...no, active: 1.5 }, C0044: null } }, id)).toHaveProperty('officeKept', { C0031: no });
    for (const bad of [null, [], 'no', { C0031: 1 }]) expect(checkSave({ ...raw, officeKept: bad }, id)).not.toHaveProperty('officeKept');
  });

  it('keeps only editions with a known town, week and headline', () => {
    const raw = read(join(__dirname, 'fixtures/road-0.63.0.json'));
    const issue = { town: raw.world.towns[1].name, form: 'story/5', repeat: false };
    const original = { '039': { ...issue, form: 'missing' }, 38: null, 39: issue, 40: { ...issue, form: 'story/x' },
      41: { ...issue, town: 'unknown' }, 42: issue, bad: issue };
    expect(savedEditions(original, raw.world)).toEqual({ 39: issue });
    // A story (I522) is kept with the facts it printed, and only if the paper can still print it.
    const told = { n: 35, v: { t: 'Port Quinlan', d: 'Saturday' }, at: 5 };
    for (const good of [told, { ...told, at: undefined }]) expect(savedEditions({ 39: good }, raw.world)).toEqual({ 39: good });
    for (const bad of [{ ...told, n: 0 }, { ...told, n: 176 }, { ...told, n: 1.5 }, { ...told, v: null }, { ...told, v: { t: ['Port Quinlan'] } }, { ...told, v: { n: null } }, { ...told, at: 'Sat' }]) {
      expect(savedEditions({ 39: bad }, raw.world), JSON.stringify(bad)).toEqual({});
    }
    expect(savedEditions({ 42: told }, raw.world)).toEqual({});
    expect(savedEditions({ 41: { ...issue, form: 'dirty/2' } }, raw.world)).toHaveProperty('41');
    // The week's own news (I516) is a paper like any other, and has to survive a reload.
    for (const form of ['first-full', 'down']) expect(savedEditions({ 39: { ...issue, form } }, raw.world)).toEqual({ 39: { ...issue, form } });
    expect(savedEditions([], raw.world)).toEqual({});
  });

  it('refuses malformed lists the paper will print, including the archived weeks', () => {
    const raw = read(join(__dirname, 'fixtures/road-0.63.0.json'));
    const week = raw.reports[0];
    const note = { day: 'Mon', matchId: 'M1', line: 'A note.', why: 'Millbrook warmed to Cole: an upset.' };
    expect(saveInfo({ ...raw, reports: [{ ...week, crowd: [note], notes: [12, 84], feudsEnded: [{ a: 'A', b: 'B', how: 'blowoff', clip: 30 }] }] }, id, calendarWeek).status).toBe('ok');
    for (const part of [{ crowd: [null] }, { crowd: [{ ...note, why: 4 }] }, { notes: 3 }, { notes: [0] }, { notes: [85] }, { notes: [1.5] },
      { feudsEnded: [{ a: 'A', b: 'B', how: 'blowoff', clip: 31 }] }, { feudsEnded: [{ a: 'A', b: 'B', how: 'blowoff', clip: '3' }] }, { decisions: [{}] }, { plans: 1 }, { titleChanges: [{}] },
      { visitor: [false] }, { items: [{ ...raw.reports[1].items[0], subjects: 4 }] }]) {
      expect.soft(saveInfo({ ...raw, reports: [{ ...week, ...part }] }, id, calendarWeek).status).toBe('damaged');
    }
    const long = read(join(__dirname, '../test-browser/fixtures/promo-w415.json'));
    expect(long.reports[0].packed).toBe(1);
    long.reports[0].decisions = [null];
    expect(saveInfo(long, id, calendarWeek).status).toBe('damaged');
  });

  it('refuses a forecast the paper cannot set beside its result (I500)', () => {
    const raw = read(join(__dirname, 'fixtures/road-0.63.0.json'));
    const week = raw.reports[0], bout = { low: 2, mid: 2.5, high: 3, recommended: 14, pair: ['A', 'B'] };
    const status = (forecast: object) => saveInfo({ ...raw, reports: [{ ...week, forecast }] }, id, calendarWeek).status;
    expect(status({ bouts: { x: bout }, after: { 'a|b': 1.2 }, power: { a: 12, b: -4 }, moved: { a: 9.5 } })).toBe('ok');
    // Reports from before the pair was named keep loading.
    expect(status({ bouts: { x: { low: 2, mid: 2.5, high: 3, recommended: 14 } } })).toBe('ok');
    for (const part of [{ after: 3 }, { after: { 'a|b': 'warm' } }, { power: [1] }, { power: { a: null } }, { moved: { a: {} } },
      { bouts: { x: { ...bout, low: 'two' } } }, { bouts: { x: null } }, { bouts: { x: { ...bout, pair: ['A'] } } }, { bouts: [] }]) {
      expect.soft(status(part), JSON.stringify(part)).toBe('damaged');
    }
  });

  for (const dir of ['fixtures', '../test-browser/fixtures']) {
    const folder = join(__dirname, dir);
    for (const file of readdirSync(folder).filter(f => f.endsWith('.json'))) it(`keeps the load path for ${file}`, () => {
      const raw = read(join(folder, file));
      const text = JSON.stringify(raw);
      const status = saveInfo(raw, id, calendarWeek).status;
      expect(status).toBe(file === 'road-0.17.1-half-card.json' ? 'rebuild' : 'ok');
      expect(JSON.stringify(raw)).toBe(text);
    });
  }
});

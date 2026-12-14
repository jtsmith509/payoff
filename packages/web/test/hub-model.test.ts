import { describe, expect, it } from 'vitest';
import { changeMark, frameModel, hubModel, prestigeText } from '../src/hub/model';
import type { FrameFacts, HubFacts } from '../src/hub/facts';
import type { Call } from '../src/hub/facts';

describe('prestigeText', () => {
  it('rounds and groups', () => {
    expect(prestigeText(1240.4)).toBe('Prestige 1,240');
    expect(prestigeText(0)).toBe('Prestige 0');
    expect(prestigeText(18234.6)).toBe('Prestige 18,235');
    expect(prestigeText(-3)).toBe('Prestige 0');
  });
  it('no promotion (a fold), or no number: a dash', () => {
    expect(prestigeText(null)).toBe('Prestige —');
    expect(prestigeText(NaN)).toBe('Prestige —');
  });
});

describe('changeMark', () => {
  it('marks up, down, flat and none', () => {
    expect(changeMark(12)).toEqual({ text: '▲ 12', dir: 'up' });
    expect(changeMark(-3)).toEqual({ text: '▼ 3', dir: 'down' });
    expect(changeMark(0)).toEqual({ text: '—', dir: 'flat' });
    expect(changeMark(null)).toBeNull();
  });
});

const ff: FrameFacts = { view: 'home', cash: 9855700, prestige: 1240, countdown: null, owed: 0, results: false, review: false };

describe('frameModel', () => {
  it('lists the tabs in order with labels', () => {
    const m = frameModel(ff);
    expect(m.tabs.map((t) => t.view)).toEqual(['home', 'card', 'roster', 'feuds', 'circuit', 'books', 'inbox', 'office']);
    expect(m.tabs.map((t) => t.label)).toEqual(['Home', 'Card', 'Roster', 'Feuds', 'Circuit', 'Books', 'Inbox', 'Office']);
    expect(m.phoneTabs).toEqual(['home', 'card', 'roster', 'feuds']);
    expect(m.more).toEqual(['circuit', 'books', 'inbox', 'office']);
  });
  it('badges: Home owed, null at zero', () => {
    const none = frameModel(ff).tabs;
    expect(none.every((t) => t.badge === null)).toBe(true);
    const m = frameModel({ ...ff, owed: 2 }).tabs;
    expect(m.find((t) => t.view === 'home')!.badge).toBe(2);
    expect(m.find((t) => t.view === 'card')!.badge).toBeNull();
  });
  it('the Inbox carries no count: no unread fact, never a badge', () => {
    expect('inboxUnread' in ff).toBe(false);
    // An old caller's unread count is ignored.
    const m = frameModel({ ...ff, owed: 2, inboxUnread: 5 } as FrameFacts).tabs;
    expect(m.find((t) => t.view === 'inbox')!.badge).toBeNull();
  });
  it('Prestige with no promotion reads a dash', () => {
    expect(frameModel({ ...ff, prestige: null }).prestige).toBe('Prestige —');
  });
  it('marks the current tab', () => {
    expect(frameModel({ ...ff, view: 'roster' }).tabs.filter((t) => t.current).map((t) => t.view)).toEqual(['roster']);
  });
  it('formats cash and prestige, passes the countdown', () => {
    const countdown = { id: 'classic', label: 'The Classic', weeks: 4 };
    const m = frameModel({ ...ff, countdown });
    expect(m.cash).toBe('$98,557');
    expect(m.prestige).toBe('Prestige 1,240');
    expect(m.countdown).toEqual(countdown);
  });
  it('hides the tabs at results and review', () => {
    expect(frameModel(ff).tabsHidden).toBe(false);
    expect(frameModel({ ...ff, results: true }).tabsHidden).toBe(true);
    expect(frameModel({ ...ff, review: true }).tabsHidden).toBe(true);
  });
});

const hf: HubFacts = {
  step: 'cards', call: 'open', owedTitle: null, goal: null,
  star: { id: 's', name: 'Condor', power: 71 },
  feud: { aId: 'a', bId: 'b', aName: 'Condor', bName: 'Tully', heat: 40, delta: 3 },
  gate: { line: '$4,100 a week lately', weeks: [3000, 3500, 4100], delta: 600 },
  date: { label: 'The Classic', weeks: 6, headliner: false },
  courier: { title: 'Condor wins', photo: null },
};
const call: Call = { key: 'k', kind: 'call', stamp: 'owed', title: 't', line: '', panel: 'call' };

describe('hubModel', () => {
  it('big panel state follows the step and the call', () => {
    const st = (o: Partial<HubFacts>) => hubModel({ ...hf, ...o }, []).big.state;
    expect(st({ step: 'owner' })).toBe('office-first');
    expect(st({ step: 'renewal' })).toBe('office-first');
    expect(st({ step: 'cards', call: 'open' })).toBe('call');
    expect(st({ step: 'cards', call: 'building' })).toBe('building');
    expect(st({ step: 'cards', call: 'called' })).toBe('locked');
    expect(st({ step: 'run', call: 'called' })).toBe('locked');
    expect(st({ step: 'run', call: 'booker' })).toBe('booker');
    expect(st({ step: 'cards', call: 'mine' })).toBe('mine');
    expect(st({ step: 'run', call: 'mine' })).toBe('mine');
  });
  it('office-first carries the owed call title', () => {
    expect(hubModel({ ...hf, step: 'owner', owedTitle: 'Opening prices' }, []).big.owedTitle).toBe('Opening prices');
  });
  it('empty line', () => {
    expect(hubModel(hf, []).empty).toBe('Nothing needs you this week. The office has it in hand.');
    expect(hubModel(hf, [call]).empty).toBeNull();
  });
  it('tiles: five kinds in order', () => {
    expect(hubModel(hf, []).tiles.map((t) => t.kind)).toEqual(['star', 'feud', 'gate', 'date', 'courier']);
  });
  it('a scenario goal replaces the date tile', () => {
    const m = hubModel({ ...hf, goal: { line: 'Reach Prestige 2,000 by week 52' } }, []);
    expect(m.tiles.map((t) => t.kind)).toEqual(['star', 'feud', 'gate', 'goal', 'courier']);
  });
  it('a tile with no facts is omitted', () => {
    const m = hubModel({ ...hf, feud: null, gate: null, courier: null }, []);
    expect(m.tiles.map((t) => t.kind)).toEqual(['star', 'date']);
  });
  it('gate and feud tiles carry a change mark from their delta', () => {
    const m = hubModel(hf, []);
    expect(m.tiles.find((t) => t.kind === 'feud')).toMatchObject({ change: { text: '▲ 3', dir: 'up' } });
    expect(m.tiles.find((t) => t.kind === 'gate')).toMatchObject({ change: { text: '▲ 600', dir: 'up' } });
  });
});

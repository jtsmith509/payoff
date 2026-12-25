/**
 * The frame around every in-game screen (hub step 1, spec §1): the top bar with the week button, the tabs, and on a
 * phone the bottom bar with More. Today's elements that keep their ids and handlers (the crest, the dates, the next
 * show, the menu's links) are built by main.ts and hosted here through `Legacy`.
 */
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import { iconSvg } from '../art';
import { markDetail } from '../marks';
import type { Call, NextAction, View } from '../hub/facts';
import type { FrameModel } from '../hub/model';
import { Home, type CallListProps, type HomeProps } from './Home';
import { Legacy } from './legacy';
import { Panel, type PanelProps } from './Panel';

/** Today's top-bar elements, built by main.ts with their ids: the crest, the name with the week and dates, the next show, the menu's links. */
export interface FrameBrand { crest: Node; dates: Node; nextShow: Node | null; menu: readonly Node[] }

export interface FrameProps {
  frame: FrameModel;
  brand: FrameBrand;
  /** The week button: never disabled (a blocked card reads Fix the card and goes there). */
  week: NextAction | null;
  order?: Node | null;
  onWeek: () => void;
  onGoals?: PanelProps['onGoals'];
  onTab: (v: View) => void;
  /** The storage warning, the unsaved finale, the playtest banner and the start notice, above the page. */
  banners: readonly Node[];
  /** This week's steps (`weekSteps()`), out of the desk head. */
  steps: Node | null;
  /** The double-press guard (`guardBar`), put on the week button's wrapper once. */
  guard: (el: HTMLElement) => void;
  /** This week's calls (hub T5), on Home beside the big panel; null on another tab, the results or the year's review. */
  calls: readonly Call[] | null;
  /** The home screen (hub T6, spec §2): the big panel, the tiles and the strips; null wherever `calls` is. */
  home: HomeProps | null;
  onCall: (c: Call) => void;
  callFace: CallListProps['face'];
  promotion: string;
  /** The open panel (hub T5) over the dimmed page; `id` names what opened it, so a new opening mounts a new panel. */
  panel: (PanelProps & { id: string }) | null;
}

/** The frame's phone rule (spec §1, the approved mock's 760 px); the old pages keep their own 640 px rules. */
const PHONE = '(max-width: 760px)';
function usePhone(): boolean {
  const [phone, setPhone] = useState(() => typeof matchMedia === 'function' && matchMedia(PHONE).matches);
  useEffect(() => {
    if (typeof matchMedia !== 'function') return;
    const m = matchMedia(PHONE), on = () => setPhone(m.matches);
    m.addEventListener('change', on);
    // The width can change between the first drawing and here, and nobody would say so (I475).
    on();
    return () => m.removeEventListener('change', on);
  }, []);
  return phone;
}

/** A height kept in a custom property on the page, so its scroll padding keeps focused fields clear of the bar. */
function useHeightVar<T extends HTMLElement>(name: string) {
  const el = useRef<T>(null);
  useLayoutEffect(() => {
    const node = el.current, root = document.documentElement;
    if (!node) return;
    const set = () => root.style.setProperty(name, `${Math.ceil(node.getBoundingClientRect().height)}px`);
    set();
    const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(set);
    ro?.observe(node);
    return () => { ro?.disconnect(); root.style.removeProperty(name); };
  }, [name]);
  return el;
}

/** A sheet on a native disclosure: closed by a choice inside it, a click outside it, or Escape (back to its button). */
function Sheet({ id, buttonId, label, sheetId, children, summary }: { id: string; buttonId: string; label: string; sheetId: string; children: ComponentChildren; summary: ComponentChildren }) {
  const ref = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const away = (e: Event) => { const d = ref.current; if (d?.open && !d.contains(e.target as Node)) d.open = false; };
    document.addEventListener('click', away, true);
    return () => document.removeEventListener('click', away, true);
  }, []);
  const close = (e: Event) => { if ((e.target as Element).closest('button, a') && ref.current) ref.current.open = false; };
  const key = (e: KeyboardEvent) => {
    const d = ref.current;
    if (e.key !== 'Escape' || !d?.open) return;
    e.stopPropagation();
    d.open = false;
    document.getElementById(buttonId)?.focus();
  };
  return (
    <details class={`frame-sheet ${id}`} id={id} ref={ref} onKeyDown={key}>
      <summary id={buttonId} aria-label={label}>{summary}</summary>
      <div class="sheet-body" id={sheetId} onClick={close}>{children}</div>
    </details>
  );
}

/** The due mark on a tab, as `mark('due', …)` draws it inside a control: the bell, the count, the detail for its describedby. */
function DueMark({ count, id }: { count: number; id: string }) {
  const m = markDetail('due', { count });
  return (
    <span class="mark mark-due" title={m.detail.charAt(0).toUpperCase() + m.detail.slice(1)}>
      <span class="icw" dangerouslySetInnerHTML={{ __html: iconSvg('bell', 16) }} />
      <span class="mark-word">{m.word}</span>
      <span id={id} hidden>{m.detail}</span>
    </span>
  );
}

function TabButton({ tab, onTab }: { tab: FrameModel['tabs'][number]; onTab: (v: View) => void }) {
  const did = `tab-due-${tab.view}`;
  return (
    <button type="button" id={`tab-${tab.view}`} class="tab" aria-pressed={tab.current ? 'true' : 'false'} aria-describedby={tab.badge !== null ? did : undefined} onClick={() => onTab(tab.view)}>
      <span class="tab-label">{tab.label}</span>
      {tab.badge !== null ? <> <DueMark count={tab.badge} id={did} /></> : null}
    </button>
  );
}

function Stat({ stat, id, label, value }: { stat: string; id?: string; label: string; value: string }) {
  return <div class="tb-stat" data-stat={stat} id={id}><small>{label}</small> <b>{value}</b></div>;
}

function Countdown({ frame }: { frame: FrameModel }) {
  const c = frame.countdown;
  if (c?.id === 'mast-result') return <span class="tb-stat" data-stat="countdown" id={c.id}><b>{c.label}</b></span>;
  return c ? <span class="tb-stat" data-stat="countdown" id={c.id}><small>{c.label}</small> <b>{c.weeks} {c.id === 'mast-classic' ? (c.weeks === 1 ? 'card' : 'cards') : 'wk'}</b></span> : null;
}

/**
 * The week button (spec §4): the frame's one primary, labelled with what the week needs next, and under it a smaller
 * line saying what pressing does or where it stops. Its name is the label; the line describes it. A new label is said
 * once, from a polite live region in the wrapper (not at mount: only a change is news).
 */
function WeekButton({ week, onWeek, guard }: { week: NextAction; onWeek: () => void; guard: (el: HTMLElement) => void }) {
  const wrap = useRef<HTMLDivElement>(null), btn = useRef<HTMLButtonElement>(null), live = useRef<HTMLSpanElement>(null);
  const shown = useRef<string | null>(null);
  // Once per element: the guard listens on the wrapper while capturing, ahead of the button's own handler.
  useLayoutEffect(() => { if (wrap.current) guard(wrap.current); }, []);
  // Every render: the guide's outline is put back after each render, and nothing hides or disables the button.
  useLayoutEffect(() => {
    const b = btn.current;
    if (!b) return;
    b.className = 'primary';
    b.hidden = false;
    b.disabled = false;
  });
  // Written straight into the region, not through state: a re-render of its own would put back the button's class
  // after the page outlined it for the first-week guide.
  useEffect(() => {
    const now = `${week.id}|${week.label}`;
    if (shown.current !== null && shown.current !== now && live.current) live.current.textContent = week.label;
    shown.current = now;
  }, [week.id, week.label]);
  return (
    <div class="week-button" ref={wrap}>
      <button type="button" ref={btn} class="primary" id={week.id} data-week-button="" aria-labelledby="week-label" aria-describedby={week.sub ? 'week-sub' : undefined} onClick={onWeek}>
        <span class="week-label" id="week-label">{week.label}</span>
        {week.sub ? <span class="week-sub" id="week-sub">{week.sub}</span> : null}
      </button>
      <span class="visually-hidden" role="status" aria-live="polite" ref={live} />
    </div>
  );
}

function TopBar(p: FrameProps & { phone: boolean }) {
  const bar = useHeightVar<HTMLElement>('--top-h');
  return (
    <header class="topbar" ref={bar}>
      <div class="tb-brand"><Legacy nodes={[p.brand.crest, p.brand.dates]} /></div>
      {!p.phone && p.brand.nextShow ? <div class="tb-next"><Legacy nodes={[p.brand.nextShow]} /></div> : null}
      <div class="tb-stats">
        <Stat stat="cash" id="mast-cash" label="Cash" value={p.frame.cash} />
        {p.phone || p.onGoals ? null : <Countdown frame={p.frame} />}
        <Stat stat="prestige" id="mast-prestige" label="Prestige" value={p.frame.prestige.replace(/^Prestige /, '')} />
      </div>
      {/* The week button comes first after the brand in the tab order (spec §9), so Goals and the menu follow it;
          the actions wrap together when the bar runs to two rows. */}
      {p.phone ? null : (
        <div class="tb-act">
          {p.order ? <Legacy nodes={[p.order]} /> : null}
          {p.week ? <WeekButton week={p.week} onWeek={p.onWeek} guard={p.guard} /> : null}
          {p.onGoals ? <button type="button" class="goals-button" id="goals-open" aria-label="Goals" aria-describedby={p.frame.countdown?.id} aria-haspopup="dialog" onClick={e => p.onGoals?.(e.currentTarget)}>
            <Countdown frame={p.frame} /><span class="goals-label">Goals</span>
          </button> : null}
          <Sheet id="tb-menu" buttonId="menu-open" sheetId="menu-sheet" label="Menu" summary={<><span aria-hidden="true">☰</span><span class="tb-menu-word">Menu</span></>}>
            <Legacy nodes={p.brand.menu} />
          </Sheet>
        </div>
      )}
    </header>
  );
}

function Tabs({ frame, onTab }: { frame: FrameModel; onTab: (v: View) => void }) {
  return <nav class="frame-tabs" aria-label="Views">{frame.tabs.map((t) => <TabButton key={t.view} tab={t} onTab={onTab} />)}</nav>;
}

/** On a phone (spec §1): the week button full width over a bottom bar of Home, Card, Roster, Feuds, campaign Goals and More. */
function BottomBar(p: FrameProps) {
  const dock = useHeightVar<HTMLDivElement>('--dock-h');
  useLayoutEffect(() => {
    const bar = dock.current, viewport = window.visualViewport;
    if (!bar) return;
    let frame = 0;
    const fit = () => {
      const field = document.activeElement;
      const height = viewport?.height ?? window.innerHeight;
      bar.hidden = height < 300 && !!field?.matches('textarea, input:not([type=checkbox], [type=radio], [type=range], [type=button]), [contenteditable=true]');
      if (!bar.hidden || !field) return;
      const r = field.getBoundingClientRect(), top = viewport?.offsetTop ?? 0;
      if (r.top < top || r.bottom > top + height) field.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
    };
    // Wait for the keyboard and any reflow from editing the filtered list.
    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(fit);
    };
    const events = ['focusin', 'focusout', 'input', 'resize'];
    for (const event of events) window.addEventListener(event, schedule);
    viewport?.addEventListener('resize', schedule);
    viewport?.addEventListener('scroll', schedule);
    fit();
    return () => {
      cancelAnimationFrame(frame);
      for (const event of events) window.removeEventListener(event, schedule);
      viewport?.removeEventListener('resize', schedule);
      viewport?.removeEventListener('scroll', schedule);
    };
  }, [dock]);
  const tab = (v: View) => p.frame.tabs.find((t) => t.view === v)!;
  // More carries no count: the Inbox has none, and the answers owed are on Home.
  const more = p.frame.more.map(tab);
  return (
    <div class="week-dock" ref={dock}>
      {p.order ? <Legacy nodes={[p.order]} /> : null}
      {p.week ? <WeekButton week={p.week} onWeek={p.onWeek} guard={p.guard} /> : null}
      <nav class="bottombar" aria-label="Views">
        {p.frame.tabsHidden ? null : p.frame.phoneTabs.map((v) => <TabButton key={v} tab={tab(v)} onTab={p.onTab} />)}
        {p.onGoals ? <button type="button" id="goals-open" class="goals-button" aria-haspopup="dialog" onClick={e => p.onGoals?.(e.currentTarget)}>Goals</button> : null}
        <Sheet id="more" buttonId="more-open" sheetId="more-sheet" label="More" summary={<span class="tab-label">More</span>}>
          {p.frame.tabsHidden ? null : <div class="more-views">{more.map((t) => <TabButton key={t.view} tab={t} onTab={p.onTab} />)}</div>}
          <div class="more-facts">
            {p.brand.nextShow ? <Legacy nodes={[p.brand.nextShow]} /> : null}
            <Countdown frame={p.frame} />
          </div>
          <div class="more-menu"><Legacy nodes={p.brand.menu} /></div>
        </Sheet>
      </nav>
    </div>
  );
}

/** The whole frame, the page's own content inside it. */
export function Frame(p: FrameProps & { content: readonly Node[] }) {
  const phone = usePhone();
  return (
    <>
      <TopBar {...p} phone={phone} />
      {phone || p.frame.tabsHidden ? null : <Tabs frame={p.frame} onTab={p.onTab} />}
      {p.banners.length ? <div class="frame-banners"><Legacy nodes={p.banners} /></div> : null}
      {p.steps ? <div class="step-strip"><Legacy nodes={[p.steps]} /></div> : null}
      {p.home && p.calls ? <Home home={p.home} calls={p.calls} face={p.callFace} onCall={p.onCall} promotion={p.promotion} phone={phone} /> : null}
      <Legacy nodes={p.content} />
      {phone ? <BottomBar {...p} /> : null}
      {p.panel ? <Panel key={p.panel.id} kind={p.panel.kind} title={p.panel.title} nodes={p.panel.nodes} onClose={p.panel.onClose} onGoals={p.onGoals} /> : null}
    </>
  );
}

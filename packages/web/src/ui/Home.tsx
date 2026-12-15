/**
 * The home screen (hub step 1, spec §2): the big panel (the week's night and its main event), this week's calls, and
 * the tiles beneath. The calls are every decision the week holds, most urgent first (`callsFor`), each a card with a
 * portrait or an icon, a title, one line, a stamp and one Open. What today's pages still build (the week turn, the
 * Ready desk, the faces, last week's line) comes in from main.ts as nodes, hosted through `Legacy`.
 */
import { iconSvg } from '../art';
import type { Call, CallKind } from '../hub/facts';
import { homeCalls } from '../hub/model';
import type { BigState, HubModel, Tile } from '../hub/model';
import { Legacy } from './legacy';

/** Each kind's icon, where no wrestler's portrait stands for the call. */
const ICON: Record<CallKind, string> = {
  renewal: 'edit', recovery: 'alert', office: 'desk', call: 'ticket', broadcast: 'tv', refusal: 'hand',
  underpaid: 'cash', prices: 'ticket', headliner: 'trophy', plans: 'flag', fault: 'alert',
};

/** The Open button's id: `call-open-<kind>`, and one underpaid wrestler's own call `call-open-underpaid-<id>` (the group's is `call-open-underpaid`). */
export const callOpenId = (c: Call): string => (c.key.startsWith('underpaid:') ? `call-open-underpaid-${c.key.slice('underpaid:'.length)}` : `call-open-${c.kind}`);

/** The stamp's words: the main event's own call is the player's ("Your call"), not an answer owed (A4). */
function stampOf(c: Call): { text: string; icon: string | null } {
  if (c.stamp === 'owed') return c.kind === 'call' ? { text: 'Your call', icon: null } : { text: 'Needs an answer', icon: 'bell' };
  return c.stamp === 'waiting' ? { text: 'Waiting', icon: 'clock' } : { text: 'Optional', icon: null };
}

/** A waiting call's line names the call it waits on; the line is a link to that call's Open (audit pass 2). */
const BLOCKER: Record<string, string> = {
  'After the office': 'call-open-office', 'After the deals': 'call-open-renewal', 'After the broken finish': 'call-open-recovery',
  'After the refusal': 'call-open-refusal', 'After the card': 'call-open-call',
};
function toBlocker(line: string): void {
  const el = (document.getElementById(BLOCKER[line] ?? '') ?? document.querySelector('[data-week-button]')) as HTMLElement | null;
  el?.focus();
}

function CallCard({ call, face, onCall }: { call: Call; face: Node | null; onCall: (c: Call) => void }) {
  const stamp = stampOf(call), waiting = call.stamp === 'waiting';
  const tid = `call-title-${callOpenId(call).slice('call-open-'.length)}`;
  return (
    <li class={`call-card stamp-${call.stamp}`} data-kind={call.kind} data-key={call.key} data-waiting={waiting ? 'true' : undefined}>
      <span class="call-pic" aria-hidden="true">{face ? <Legacy nodes={[face]} /> : <span class="icw" dangerouslySetInnerHTML={{ __html: iconSvg(ICON[call.kind], 22) }} />}</span>
      <span class="call-text">
        <b class="call-name" id={tid}>{call.title}</b>
        {waiting
          ? <span class="call-line why" id={`why-call-${tid.slice('call-title-'.length)}`}><button type="button" class="link" onClick={() => toBlocker(call.line)}>{call.line}</button></span>
          : <span class="call-line">{call.line}</span>}
      </span>
      <span class={`call-stamp stamp-${call.stamp}${call.kind === 'call' ? ' stamp-yours' : ''}`}>
        {stamp.icon ? <span class="icw" aria-hidden="true" dangerouslySetInnerHTML={{ __html: iconSvg(stamp.icon, 13) }} /> : null}
        {stamp.text}
      </span>
      {waiting ? null : <button type="button" class="call-open" id={callOpenId(call)} aria-describedby={tid} onClick={() => onCall(call)}>Open</button>}
    </li>
  );
}

export interface CallListProps {
  calls: readonly Call[];
  /** The wrestler a call is about, as a portrait (`face(id, 48)`), or null for an icon. */
  face: (c: Call) => Node | null;
  onCall: (c: Call) => void;
  /** The promotion, for the screen's heading. */
  promotion: string;
}

/** This week's calls (spec §2), less the main event's own row where the big panel carries Call the finish (`homeCalls`). */
function CallBox({ calls, face, onCall, phone }: Omit<CallListProps, 'promotion'> & { phone: boolean }) {
  const { shown, empty } = homeCalls(calls, { panelCalls: !phone });
  return (
    <div class="calls-box">
      <h3 class="calls-head" id="calls-title">This week's calls</h3>
      {shown.length ? (
        <ul class="call-list" aria-labelledby="calls-title">
          {shown.map((c) => <CallCard key={c.key} call={c} face={face(c)} onCall={onCall} />)}
        </ul>
      ) : <p class="note calls-empty" id="calls-empty">{empty}</p>}
    </div>
  );
}

/** What a big-panel button does (main.ts carries it out). */
export type BigAct = 'first' | 'call' | 'book-all' | 'pairing' | 'continue' | 'change-card' | 'take-back' | 'keep';

/** What main.ts builds for Home: today's elements, hosted as they are, and the pictures. */
export interface HomeNodes {
  /** The week turn (the road or the program's page), folded to one line on a phone (`foldLine`). */
  turn: Node | null;
  /** The strips above the big panel: the takeover, Play ahead's recap (B6), the guide's review and coach, the commit line. */
  strips: readonly Node[];
  /** The Ready desk at the run: the receipt, its Change links, Start the week over, and a plan stop's ask (`#plan-ask`). */
  receipt: Node | null;
  /** A plan stop's ask when the Ready desk doesn't carry it; null otherwise. */
  planAsk: Node | null;
  /** The arena painting behind the big panel (a data URL), or null for the plain poster. */
  art: string | null;
  /** The two busts of the face-off. */
  busts: readonly [Node, Node] | null;
  /** Delegate… (`delegateMenu`), while the call or a build is open and no panel holds its own. */
  delegate: Node | null;
  /** Last week's line (`lastWeekLine`), with the Courier's photograph, for the Courier tile. */
  courier: Node | null;
  /** The Top star's portrait and the Hottest feud's two. */
  starFace: Node | null;
  feudFaces: readonly [Node, Node] | null;
}

export type HomeProps = HubModel & {
  nodes: HomeNodes;
  /** Whether the big panel's Change the card / Take it back can do anything now (spec §2: "where today's page allows it"). */
  canChange: boolean;
  onBig: (a: BigAct) => void;
  onTile: (t: Tile) => void;
};

/** A secondary button of the big panel's (spec §2: the week button is the hub's only primary). */
function Act({ id, act, onBig, children, link }: { id: string; act: BigAct; onBig: (a: BigAct) => void; children: string; link?: boolean }) {
  return <button type="button" class={link ? 'link' : 'big-act'} id={id} onClick={() => onBig(act)}>{children}</button>;
}

/**
 * The ways into the card besides the call (spec §2). On a phone all three fold into one Other ways disclosure (B5); on
 * a wider screen Book every bout myself stays beside Call the finish and the other two fold (the home layout).
 */
function OtherWays({ phone, nodes, onBig }: { phone: boolean; nodes: HomeNodes; onBig: (a: BigAct) => void }) {
  const all = <Act key="all" id="call-book-all-home" act="book-all" onBig={onBig}>Book every bout myself</Act>;
  const rest = [
    <Act key="pair" id="call-change-home" act="pairing" onBig={onBig} link>Different pairing or format</Act>,
    nodes.delegate ? <span key="dm" class="big-delegate"><Legacy nodes={[nodes.delegate]} /></span> : null,
  ];
  return (
    <>
      {phone ? null : all}
      <details class="home-other" id="home-other">
        <summary>Other ways</summary>
        <div class="home-other-body">{phone ? [all, ...rest] : rest}</div>
      </details>
    </>
  );
}

function BigActions({ state, phone, nodes, canChange, onBig }: { state: BigState; phone: boolean; nodes: HomeNodes; canChange: boolean; onBig: (a: BigAct) => void }) {
  switch (state) {
    // The owed call's own row and the week button both open it (the home layout): the panel only says it comes first.
    case 'office-first': return null;
    case 'call': return <>{phone ? null : <Act id="home-call" act="call" onBig={onBig}>Call the finish</Act>}<OtherWays phone={phone} nodes={nodes} onBig={onBig} /></>;
    case 'building': return <><Act id="home-continue" act="continue" onBig={onBig}>Continue</Act>{nodes.delegate ? <span class="big-delegate"><Legacy nodes={[nodes.delegate]} /></span> : null}</>;
    case 'locked': case 'mine': return canChange ? <Act id="home-change-card" act="change-card" onBig={onBig}>Change the card</Act> : null;
    case 'booker': return canChange ? <Act id="home-take-back" act="take-back" onBig={onBig}>Take it back</Act> : null;
  }
}

/** The big panel (spec §2): the night over the arena, the face-off, the chips, the state's line and its buttons. */
function BigPanel({ model, nodes, phone, canChange, onBig }: { model: HubModel['big']; nodes: HomeNodes; phone: boolean; canChange: boolean; onBig: (a: BigAct) => void }) {
  const [a, b] = model.pair ?? [null, null];
  return (
    <section class={`big-panel big-${model.state}`} aria-labelledby="big-night" style={nodes.art ? { '--big-art': `url("${nodes.art}")` } : undefined}>
      <p class="big-night" id="big-night">{model.night}</p>
      {a && b && nodes.busts ? (
        <div class="face-off" role="group" aria-label={`${a.name} against ${b.name}`} data-a={a.id} data-b={b.id}>
          <figure class="fo-side">
            <span class="fo-bust" aria-hidden="true"><Legacy nodes={[nodes.busts[0]]} /></span>
            <figcaption><small class="fo-meta">{a.side} · {a.style}</small><b class="fo-name">{a.name}</b></figcaption>
          </figure>
          <span class="fo-vs" aria-hidden="true">VS</span>
          <figure class="fo-side">
            <span class="fo-bust" aria-hidden="true"><Legacy nodes={[nodes.busts[1]]} /></span>
            <figcaption><small class="fo-meta">{b.side} · {b.style}</small><b class="fo-name">{b.name}</b></figcaption>
          </figure>
        </div>
      ) : null}
      <div class="big-foot">
        {model.chips.length ? (
          <dl class="big-chips">
            {model.chips.map((c) => <div class="big-chip" data-chip={c.key} key={c.key}><dt>{c.label}</dt><dd>{c.value}</dd></div>)}
          </dl>
        ) : null}
        {model.line ? <p class="big-line" id="big-line">{model.line}</p> : null}
        {/* A feud's planned end (spec §2), as the call says it: Keep it going keeps it going in the call. */}
        {model.end ? <p class="big-end" id="big-end">{model.end} · <button type="button" class="link" id="home-keep" onClick={() => onBig('keep')}>Keep it going</button></p> : null}
        <div class="big-acts"><BigActions state={model.state} phone={phone} nodes={nodes} canChange={canChange} onBig={onBig} /></div>
      </div>
      {nodes.planAsk ? <div class="big-plan"><Legacy nodes={[nodes.planAsk]} /></div> : null}
      {nodes.receipt ? <div class="big-receipt"><Legacy nodes={[nodes.receipt]} /></div> : null}
    </section>
  );
}

/** The gate's recent weeks as small columns, the last one marked (spec §2). */
function Columns({ weeks }: { weeks: readonly number[] }) {
  if (weeks.length < 2) return null;
  const top = Math.max(...weeks, 1), w = 132, h = 40, bw = w / weeks.length;
  return (
    <svg class="tile-cols" viewBox={`0 0 ${w} ${h}`} width={w} height={h} aria-hidden="true">
      {weeks.map((v, i) => { const bh = Math.max(3, (v / top) * (h - 2)); return <rect key={i} x={i * bw + 1.5} y={h - bh} width={bw - 3} height={bh} rx={2} class={i === weeks.length - 1 ? 'now' : ''} />; })}
    </svg>
  );
}

/** One tile's insides, by its kind; each tile opens its page or card (spec §2). */
function TileBody({ t, nodes }: { t: Tile; nodes: HomeNodes }) {
  switch (t.kind) {
    case 'star': return <>
      <span class="tile-head">Top star</span>
      <span class="tile-row">{nodes.starFace ? <span class="tile-face" aria-hidden="true"><Legacy nodes={[nodes.starFace]} /></span> : null}
        <span><b class="tile-name">{t.name}</b><span class="tile-figure">{t.power}</span><small>Star Power</small></span></span>
    </>;
    case 'feud': return <>
      <span class="tile-head">Hottest feud</span>
      {nodes.feudFaces ? <span class="tile-pair" aria-hidden="true"><Legacy nodes={[nodes.feudFaces[0]]} /><i>vs</i><Legacy nodes={[nodes.feudFaces[1]]} /></span> : null}
      <b class="tile-name">{t.aName} vs {t.bName}</b>
      <span class="tile-bar" aria-hidden="true"><span style={{ width: `${t.heat.pct}%` }} /></span>
      <small>Heat <span class="tile-heat">{t.heat.text}</span></small>
    </>;
    case 'gate': return <>
      <span class="tile-head">The gate</span>
      <span class="tile-figure">{t.figure}</span><small>a week at the gate, lately</small>
      <Columns weeks={t.weeks} />
    </>;
    case 'date': return <>
      <span class="tile-head">The big date</span>
      <b class="tile-name">{t.label}</b>
      <span class="tile-weeks"><span class="tile-figure">{t.weeks}</span> <small>{t.weeks === 1 ? 'week' : 'weeks'} to go</small></span>
      {t.line ? <span class={`tile-line${t.where ? ' tile-where' : ''}`}>{t.line}</span> : null}
    </>;
    case 'goal': return <>
      <span class="tile-head">The goal</span>
      <span class="tile-line">{t.line}</span>
    </>;
    case 'courier': return null;
  }
}

function Tiles({ tiles, nodes, onTile }: { tiles: readonly Tile[]; nodes: HomeNodes; onTile: (t: Tile) => void }) {
  return (
    <>
      {tiles.map((t) => t.kind === 'courier'
        // The Courier carries last week's line, its own See the results inside it: a section, not one button.
        ? (nodes.courier ? <section key="courier" class="tile tile-courier" data-tile="courier" aria-labelledby="tile-courier-head">
            <h3 class="tile-head" id="tile-courier-head">The Courier</h3>
            <Legacy nodes={[nodes.courier]} />
          </section> : null)
        : <button key={t.kind} type="button" class={`tile tile-${t.kind}`} id={`tile-${t.kind}`} data-tile={t.kind}
            {...(t.kind === 'feud' ? { 'data-a': t.aId, 'data-b': t.bId } : {})} onClick={() => onTile(t)}>
            <TileBody t={t} nodes={nodes} />
          </button>)}
    </>
  );
}

/**
 * Home (spec §2): the visually hidden heading, the strips (the week turn, the takeover, the recap, the guide's review),
 * then the big panel with this week's calls beside it, and the tiles beneath.
 */
export function Home({ home, calls, face, onCall, promotion, phone }: CallListProps & { home: HomeProps; phone: boolean }) {
  const n = home.nodes;
  return (
    <section class="home layout" id="home" aria-labelledby="home-title">
      <h2 id="home-title" class="visually-hidden" tabindex={-1}>This week at {promotion}</h2>
      {n.turn || n.strips.length ? <div class="home-strips"><Legacy nodes={[...(n.turn ? [n.turn] : []), ...n.strips]} /></div> : null}
      <div class="home-grid">
        <BigPanel model={home.big} nodes={n} phone={phone} canChange={home.canChange} onBig={home.onBig} />
        {/* The side column (the home layout): the calls, then the tiles beneath them, beside the night. */}
        <div class="home-side">
          <div class="home-calls"><CallBox calls={calls} face={face} onCall={onCall} phone={phone} /></div>
          <div class="home-tiles"><Tiles tiles={home.tiles} nodes={n} onTile={home.onTile} /></div>
        </div>
      </div>
    </section>
  );
}

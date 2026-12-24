/**
 * The home screen (hub step 1, spec §2; audit pass 3): Your decision (the big panel: the week's night, its main event
 * and the button for the step holding up the week), Other business beside it, and the tiles beneath. Each row of
 * Other business is one button that names what it does (`callAction`); there are no stamps and no Open. What today's pages still build (the week turn, the
 * Ready desk, the faces, last week's line) comes in from main.ts as nodes, hosted through `Legacy`.
 */
import { iconSvg } from '../art';
import type { Call, CallKind } from '../hub/facts';
import { callAction, homeLists } from '../hub/model';
import type { BigState, HubModel, Tile } from '../hub/model';
import { Legacy } from './legacy';

/** Each kind's icon, where no wrestler's portrait stands for the call. */
const ICON: Record<CallKind, string> = {
  renewal: 'edit', recovery: 'alert', office: 'desk', call: 'ticket', broadcast: 'tv', refusal: 'hand',
  underpaid: 'cash', prices: 'ticket', headliner: 'trophy', plans: 'flag', fault: 'alert', news: 'memo',
};

/** A row's id (its button's): `call-open-<kind>`, and one underpaid wrestler's own call `call-open-underpaid-<id>` (the group's is `call-open-underpaid`). */
export const callOpenId = (c: Call): string => (c.key.startsWith('underpaid:') ? `call-open-underpaid-${c.key.slice('underpaid:'.length)}` : `call-open-${c.kind}`);

/** A waiting call's line names the call it waits on; the line is a link to that call's button (audit pass 2). The call
 * owed now is the big panel's own button (audit pass 3), so the panel's button stands in when no row carries it. */
const BLOCKER: Record<NonNullable<Call['after']>, string> = {
  office: 'call-open-office', deals: 'call-open-renewal', recovery: 'call-open-recovery', refusal: 'call-open-refusal', card: 'call-open-call',
};
function toBlocker(after: Call['after']): void {
  const el = [after ? BLOCKER[after] : '', 'home-first', 'home-call', 'home-continue'].map((id) => document.getElementById(id)).find(Boolean)
    ?? document.querySelector('[data-week-button]');
  (el as HTMLElement | null)?.focus();
}

/** The picture at a row's start: the wrestler's portrait, or the kind's icon. */
function Pic({ call, face }: { call: Call; face: Node | null }) {
  return <span class="call-pic" aria-hidden="true">{face ? <Legacy nodes={[face]} /> : <span class="icw" dangerouslySetInnerHTML={{ __html: iconSvg(ICON[call.kind], 22) }} />}</span>;
}

/**
 * One row of Other business (audit pass 3): the whole row is the button, and it names what it does ("Offer raise ›").
 * A waiting row is no button: its line links to the call it waits on, and it has nothing to do yet.
 */
function BusinessRow({ call, face, onCall }: { call: Call; face: Node | null; onCall: (c: Call) => void }) {
  const tail = callOpenId(call).slice('call-open-'.length), tid = `call-title-${tail}`, act = callAction(call);
  if (!act) {
    return (
      <li class="business-row waiting" data-kind={call.kind} data-key={call.key} data-waiting="true">
        <Pic call={call} face={face} />
        <span class="business-text">
          <b class="business-title" id={tid}>{call.title}</b>
          <span class="business-line why" id={`why-call-${tail}`}><button type="button" class="link" onClick={() => toBlocker(call.after)}>{call.line}</button></span>
        </span>
      </li>
    );
  }
  return (
    <li>
      <button type="button" class="business-row" id={callOpenId(call)} data-kind={call.kind} data-key={call.key} onClick={() => onCall(call)}>
        <Pic call={call} face={face} />
        <span class="business-text">
          <b class="business-title" id={tid}>{call.title}</b>
          <span class="business-line">{call.line}</span>
        </span>
        <span class="business-act">{act} ›</span>
      </button>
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

/** Other business (audit pass 3): every call that isn't owed now, a row each; not drawn when there is none. */
function Business({ calls, face, onCall }: Omit<CallListProps, 'promotion' | 'calls'> & { calls: readonly Call[] }) {
  if (!calls.length) return null;
  return (
    <section class="business" id="business" aria-labelledby="business-title">
      <h3 class="home-head" id="business-title">Other business</h3>
      <ul class="business-rows">
        {calls.map((c) => <BusinessRow key={c.key} call={c} face={face(c)} onCall={onCall} />)}
      </ul>
    </section>
  );
}

/** Another answer owed this week, under the big panel: a row each, after the one the panel carries. */
function AlsoOwed({ calls, lead, onCall }: { calls: readonly Call[]; lead: string; onCall: (c: Call) => void }) {
  if (!calls.length) return null;
  return (
    <ul class="also-owed" id="also-owed">
      {calls.map((c) => (
        <li key={c.key}>
          <button type="button" class="also-row" id={callOpenId(c)} data-kind={c.kind} data-key={c.key} onClick={() => onCall(c)}>
            {lead} · <b>{c.title}</b> ›
          </button>
        </li>
      ))}
    </ul>
  );
}

/** What a big-panel button does (main.ts carries it out). */
export type BigAct = 'first' | 'call' | 'book-all' | 'pairing' | 'continue' | 'change-card' | 'take-back' | 'keep' | 'feud';

/** What main.ts builds for Home: today's elements, hosted as they are, and the pictures. */
export interface HomeNodes {
  /** The whole bill once the last bout is set. */
  finished?: Node | null;
  /** The week turn (the road or the program's page), folded to one line on a phone (`foldLine`). */
  turn: Node | null;
  /** The strips above the big panel: the takeover, Play ahead's recap (B6), the guide's review and coach, the commit line. */
  strips: readonly Node[];
  /** The short notices (what was just filed, the booker's report), in one box that stands beside the turn on a wide window. */
  notes: Node | null;
  /** The Ready desk at the run: the receipt, its Change links, Start the week over, and a plan stop's ask (`#plan-ask`). */
  receipt: Node | null;
  /** A plan stop's ask when the Ready desk doesn't carry it; null otherwise. */
  planAsk: Node | null;
  /** The hall's CSS background or the road with its week's lettering. */
  art: string | HTMLElement | null;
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

function BigActions({ state, phone, nodes, canChange, decision, onBig }: { state: BigState; phone: boolean; nodes: HomeNodes; canChange: boolean; decision: Call | null; onBig: (a: BigAct) => void }) {
  switch (state) {
    // The panel carries the step holding up the week (audit pass 3): the answer owed first, named by what it does.
    case 'office-first': { const act = decision ? callAction(decision) : null; return act ? <Act id="home-first" act="first" onBig={onBig}>{`${act} ›`}</Act> : null; }
    // On a phone the dock carries Call the main event (the copy deck §2): the panel keeps only Other ways.
    case 'call': return <>{phone ? null : <Act id="home-call" act="call" onBig={onBig}>Call the finish</Act>}<OtherWays phone={phone} nodes={nodes} onBig={onBig} /></>;
    // The week button reads Finish card (the copy deck §2): the panel keeps only Delegate…, never a second Continue.
    case 'building': return nodes.delegate ? <span class="big-delegate"><Legacy nodes={[nodes.delegate]} /></span> : null;
    case 'locked': case 'mine': return canChange ? <Act id="home-change-card" act="change-card" onBig={onBig}>Change the card</Act> : null;
    case 'booker': return canChange ? <Act id="home-take-back" act="take-back" onBig={onBig}>Take it back</Act> : null;
  }
}

/** The big panel (spec §2): the night over the arena, the face-off, the chips, the state's line and its buttons. */
function BigPanel({ model, nodes, phone, canChange, decision, onBig }: { model: HubModel['big']; nodes: HomeNodes; phone: boolean; canChange: boolean; decision: Call | null; onBig: (a: BigAct) => void }) {
  if (nodes.finished) return (
    <section class={`big-panel big-${model.state} finished-panel`} aria-labelledby="big-night">
      <div class="big-foot">
        {model.line ? <p class="big-line" id="big-line">{model.line}</p> : null}
        <div class="big-acts"><BigActions state={model.state} phone={phone} nodes={nodes} canChange={canChange} decision={decision} onBig={onBig} /></div>
      </div>
      {nodes.planAsk ? <div class="big-plan"><Legacy nodes={[nodes.planAsk]} /></div> : null}
      <Legacy nodes={[nodes.finished]} />
      {nodes.receipt ? <div class="big-receipt"><Legacy nodes={[nodes.receipt]} /></div> : null}
    </section>
  );
  const [a, b] = model.pair ?? [null, null];
  const road = typeof nodes.art === 'string' ? null : nodes.art;
  return (
    <section class={`big-panel big-${model.state}`} aria-labelledby="big-night" style={typeof nodes.art === 'string' ? { '--big-art': nodes.art } : undefined}>
      {road ? <Legacy nodes={[road]} /> : null}
      <p class="big-night" id="big-night">{road && model.pair
        ? model.night?.split(' · ').map((part, i) => <>{i ? ' · ' : ''}<span>{part}</span></>)
        : model.night}</p>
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
            {model.chips.map((c) => <div class="big-chip" data-chip={c.key} key={c.key}><dt>{c.label}</dt>
              {/* The heat is the pair's Feuds row (the copy deck §2): its figure opens Feuds. */}
              <dd>{c.key === 'heat' ? <button type="button" class="link" id="chip-heat" onClick={() => onBig('feud')}>{c.value}</button> : c.value}</dd></div>)}
          </dl>
        ) : null}
        {/* The towns the road's forecast has no estimate for yet (audit A02), named rather than counted as empty. */}
        {model.chips.map((c) => c.gap ? <p class="big-gap note" id="big-gap" key="gap">{c.gap}</p> : null)}
        {model.line ? <p class="big-line" id="big-line">{model.line}</p> : null}
        {/* A feud's planned end (spec §2), as the call says it: Keep it going keeps it going in the call. */}
        {model.end ? <p class="big-end" id="big-end">{model.end} · <button type="button" class="link" id="home-keep" onClick={() => onBig('keep')}>Keep it going</button></p> : null}
        <div class="big-acts"><BigActions state={model.state} phone={phone} nodes={nodes} canChange={canChange} decision={decision} onBig={onBig} /></div>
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
        <span><b class="tile-name">{t.name}</b><span class="tile-figure">{t.power}</span><small>Drawing Power</small></span></span>
    </>;
    // The belt letter (Ringside A04): an envelope from the booker, while it waits unopened.
    case 'letter': return <>
      <span class="tile-head">A letter from {t.from}</span>
      <svg class="tile-envelope" viewBox="0 0 40 28" width={40} height={28} aria-hidden="true">
        <rect x="1" y="1" width="38" height="26" fill="none" stroke="currentColor" stroke-width="2" />
        <path d="M1 1 L20 16 L39 1" fill="none" stroke="currentColor" stroke-width="2" />
        <path d="M1 27 L15 12 M39 27 L25 12" fill="none" stroke="currentColor" stroke-width="1.5" />
      </svg>
      <b class="tile-name">{t.heading}</b>
      <small class="tile-act">Read it</small>
    </>;
    case 'feud': return <>
      <span class="tile-head">{t.hottest ? 'Hottest feud' : 'Another hot feud'}</span>
      {nodes.feudFaces ? <span class="tile-pair" aria-hidden="true"><Legacy nodes={[nodes.feudFaces[0]]} /><i>vs</i><Legacy nodes={[nodes.feudFaces[1]]} /></span> : null}
      <b class="tile-name">{t.aName} vs {t.bName}</b>
      <span class="tile-bar" aria-hidden="true"><span style={{ width: `${t.heat.pct}%` }} /></span>
      <small>Heat <span class="tile-heat">{t.heat.text}</span></small>
    </>;
    case 'gate': return <>
      <span class="tile-head">{t.head}</span>
      <span class="tile-figure">{t.figure}</span>
      <Columns weeks={t.weeks} />
    </>;
    case 'date': return <>
      <span class="tile-head">The big date</span>
      <b class="tile-name">{t.label}</b>
      <span class="tile-weeks"><span class="tile-figure">{t.weeks}</span> <small>{t.where ? (t.weeks === 1 ? 'week' : 'weeks') + ' to go' : (t.weeks === 1 ? 'card' : 'cards') + ' to book before it'}</small></span>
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
 * Home (spec §2, audit pass 3): the visually hidden heading, the strips (the week turn, the takeover, the recap, the
 * guide's review), then Your decision (the big panel, and any other answer owed under it) with Other business beside
 * it, and the tiles beneath.
 */
export function Home({ home, calls, face, onCall, promotion, phone }: CallListProps & { home: HomeProps; phone: boolean }) {
  const n = home.nodes, lists = homeLists(calls, home.big.state);
  return (
    <section class="home layout" id="home" aria-labelledby="home-title">
      <h2 id="home-title" class="visually-hidden" tabindex={-1}>This week at {promotion}</h2>
      {n.turn || n.strips.length || n.notes ? <div class={`home-strips${n.turn && n.notes ? ' paired' : ''}`}><Legacy nodes={[n.turn, ...n.strips, n.notes].filter((x) => x !== null)} /></div> : null}
      <div class="home-grid">
        <div class="home-main" data-kind={lists.decision?.kind} data-key={lists.decision?.key}>
          <h3 class="home-head visually-hidden" id="decision-title">The main event</h3>
          <BigPanel model={home.big} nodes={n} phone={phone} canChange={home.canChange} decision={lists.decision} onBig={home.onBig} />
          <AlsoOwed calls={lists.alsoOwed} lead={lists.owedLead} onCall={onCall} />
        </div>
        {/* The side column (the home layout): Other business, then the tiles beneath, beside the night. */}
        <div class="home-side">
          {lists.business.length ? <div class="home-calls"><Business calls={lists.business} face={face} onCall={onCall} /></div> : null}
          <div class="home-tiles"><Tiles tiles={home.tiles} nodes={n} onTile={home.onTile} /></div>
        </div>
      </div>
    </section>
  );
}

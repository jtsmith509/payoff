/**
 * A call's panel (hub step 1, spec §3): a native `<dialog>` over the dimmed hub, sliding in from the right on a desktop
 * and up from the bottom as a sheet on a phone. It is opened with `showModal()` once, when it mounts, and never again
 * while it stays mounted, so a re-render (a price stepped, a step chosen) neither replays its slide nor moves its
 * scroll; the hosted nodes are today's section renderers, swapped in place through `Legacy`.
 */
import { render } from 'preact';
import { useLayoutEffect, useRef } from 'preact/hooks';
import { STRAY_TAP_MS } from '../tapguard';
import type { PanelKey } from '../hub/facts';
import { Legacy } from './legacy';

export interface PanelProps {
  kind: PanelKey;
  title: string;
  nodes: readonly Node[];
  /** Escape, ✕, or anything else that closes it without an answer. */
  onClose: () => void;
  onGoals?: ((opener: HTMLElement) => void) | undefined;
  reference?: boolean;
}

/** The pointer events a stray second tap or click brings, ignored while the panel is new. */
const POINTER = ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'touchstart', 'touchend', 'click'] as const;

export function Panel({ kind, title, nodes, onClose, onGoals, reference }: PanelProps) {
  const prefix = reference ? 'campaign' : 'panel';
  const dlg = useRef<HTMLDialogElement>(null);
  // Read by the listeners, which are added once: the latest close handler, not the first.
  const close = useRef(onClose);
  close.current = onClose;
  useLayoutEffect(() => {
    const d = dlg.current;
    if (!d) return;
    const opened = performance.now();
    d.dataset.opened = String(Math.round(opened));
    if (!d.open) d.showModal();
    d.querySelector<HTMLElement>('h2')?.focus({ preventScroll: true });
    // The second half of the press that opened the panel (spec §3, the mobile playtest's High 01): a tap by touch, or a
    // mouse double-click's second click, landing on what just slid in under the finger. A single deliberate click
    // goes through.
    let stray = false;
    const guard = (e: Event) => {
      if (performance.now() - opened >= STRAY_TAP_MS) return;
      if (e.type === 'pointerdown' || e.type === 'touchstart' || e.type === 'mousedown') {
        const pe = e as PointerEvent;
        stray = e.type === 'touchstart' || pe.pointerType === 'touch' || (e.type === 'mousedown' && (e as MouseEvent).detail >= 2) || stray;
      }
      if (e.type === 'click' && (e as MouseEvent).detail >= 2) stray = true;
      if (!stray) return;
      if (e.cancelable) e.preventDefault();
      e.stopPropagation();
    };
    for (const t of POINTER) d.addEventListener(t, guard, { capture: true, passive: false });
    // The panel opens with its title focused, above its scrolling body: the scrolling keys from there (or from the dialog
    // itself) scroll the body, as they would a page (I343). From anything inside the body they scroll it natively.
    const keys = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null, body = d.querySelector<HTMLElement>('.panel-body');
      if (!body || e.altKey || e.ctrlKey || e.metaKey || (t !== d && t?.id !== `${prefix}-title`)) return;
      const page = Math.max(40, body.clientHeight * 0.9);
      const by: Record<string, number> = { PageDown: page, PageUp: -page, ArrowDown: 40, ArrowUp: -40, ' ': e.shiftKey ? -page : page };
      if (e.key === 'Home') body.scrollTop = 0;
      else if (e.key === 'End') body.scrollTop = body.scrollHeight;
      else if (e.key in by) body.scrollBy({ top: by[e.key] });
      else return;
      e.preventDefault();
    };
    d.addEventListener('keydown', keys);
    const cancel = (e: Event) => { e.preventDefault(); close.current(); };
    d.addEventListener('cancel', cancel);
    return () => {
      for (const t of POINTER) d.removeEventListener(t, guard, { capture: true });
      d.removeEventListener('cancel', cancel);
      d.removeEventListener('keydown', keys);
      if (d.open) d.close();
    };
  }, []);
  return (
    <dialog class="panel" data-kind={kind} ref={dlg} id={reference ? 'campaign-goals' : undefined} aria-labelledby={`${prefix}-title`}>
      <header class="panel-head">
        <h2 id={`${prefix}-title`} tabindex={-1}>{title}</h2>
        {onGoals && kind !== 'goals' ? <button type="button" id="panel-goals" class="goals-button" aria-haspopup="dialog" onClick={e => onGoals(e.currentTarget)}>Goals</button> : null}
        <button type="button" id={`${prefix}-close`} class="panel-close" aria-label="Close" onClick={() => close.current()}>✕</button>
      </header>
      <div class="panel-body" id={`${prefix}-body`}><Legacy nodes={nodes} /></div>
    </dialog>
  );
}

/** A separate mount leaves the booking form, the hub and any dialog underneath entirely in place. */
export function showGoals(opener: HTMLElement, content: HTMLElement): void {
  const root = document.createElement('div');
  const { scrollX, scrollY } = window;
  const dismiss = () => {
    render(null, root);
    root.remove();
    (opener.isConnected ? opener : document.getElementById(opener.id))?.focus({ preventScroll: true });
    window.scrollTo(scrollX, scrollY);
  };
  // A record button deliberately changes pages. Unmount before its click handler opens the record.
  content.addEventListener('click', e => {
    if (e.target instanceof Element && e.target.closest('.goal-link')) dismiss();
  }, true);
  document.body.append(root);
  render(<Panel reference kind="goals" title="Goals" nodes={[content]} onClose={dismiss} />, root);
}

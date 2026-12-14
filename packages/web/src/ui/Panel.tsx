/**
 * A call's panel (hub step 1, spec §3): a native `<dialog>` over the dimmed hub, sliding in from the right on a desktop
 * and up from the bottom as a sheet on a phone. It is opened with `showModal()` once, when it mounts, and never again
 * while it stays mounted, so a re-render (a price stepped, a step chosen) neither replays its slide nor moves its
 * scroll; the hosted nodes are today's section renderers, swapped in place through `Legacy`.
 */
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
}

/** The pointer events a stray second tap or click brings, ignored while the panel is new. */
const POINTER = ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'touchstart', 'touchend', 'click'] as const;

export function Panel({ kind, title, nodes, onClose }: PanelProps) {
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
    document.getElementById('panel-title')?.focus({ preventScroll: true });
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
    const cancel = (e: Event) => { e.preventDefault(); close.current(); };
    d.addEventListener('cancel', cancel);
    return () => {
      for (const t of POINTER) d.removeEventListener(t, guard, { capture: true });
      d.removeEventListener('cancel', cancel);
      if (d.open) d.close();
    };
  }, []);
  return (
    <dialog class="panel" data-kind={kind} ref={dlg} aria-labelledby="panel-title">
      <header class="panel-head">
        <h2 id="panel-title" tabindex={-1}>{title}</h2>
        <button type="button" id="panel-close" class="panel-close" aria-label="Close" onClick={() => close.current()}>✕</button>
      </header>
      <div class="panel-body" id="panel-body"><Legacy nodes={nodes} /></div>
    </dialog>
  );
}

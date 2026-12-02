import { useCallback, useLayoutEffect, useState, type CSSProperties, type RefObject } from 'react';

export type Side = 'top' | 'bottom' | 'left' | 'right';
export type Align = 'start' | 'center' | 'end';
export type Placement = Side | `${Side}-${Exclude<Align, 'center'>}`;

export interface AnchorPositionOptions {
  placement?: Placement;
  /** Gap between anchor and floating element, px. */
  offset?: number;
  /** Minimum distance from viewport edges, px. */
  padding?: number;
  enabled?: boolean;
}

export interface AnchorPosition {
  style: CSSProperties;
  /** Height the floating element may take on its side before it runs off the window, px (null until placed). */
  available: number | null;
  /** Final side after flipping (for arrow / animation origin). */
  side: Side;
  update: () => void;
}

interface Rect {
  top: number;
  left: number;
  width: number;
  height: number;
}

export function parsePlacement(p: Placement): { side: Side; align: Align } {
  const [side, align] = p.split('-') as [Side, Exclude<Align, 'center'> | undefined];
  return { side, align: align ?? 'center' };
}

const OPPOSITE: Record<Side, Side> = { top: 'bottom', bottom: 'top', left: 'right', right: 'left' };

/**
 * Pure geometry — exported for tests. Returns top/left in viewport coordinates and the chosen side. Sides are
 * physical; `start` / `end` follow the reading direction (in `rtl`, `bottom-start` lines up with the anchor's right).
 */
export function computePosition(
  anchor: Rect,
  floating: { width: number; height: number },
  viewport: { width: number; height: number },
  placement: Placement,
  offset = 8,
  padding = 8,
  dir: 'ltr' | 'rtl' = 'ltr',
): { top: number; left: number; side: Side } {
  const parsed = parsePlacement(placement);
  const { side: preferred } = parsed;
  const vertical = preferred === 'top' || preferred === 'bottom';
  const align: Align = dir === 'rtl' && vertical && parsed.align !== 'center' ? (parsed.align === 'start' ? 'end' : 'start') : parsed.align;
  const fits = (side: Side) => {
    switch (side) {
      case 'top':
        return anchor.top - offset - floating.height >= padding;
      case 'bottom':
        return anchor.top + anchor.height + offset + floating.height <= viewport.height - padding;
      case 'left':
        return anchor.left - offset - floating.width >= padding;
      case 'right':
        return anchor.left + anchor.width + offset + floating.width <= viewport.width - padding;
    }
  };
  const side = fits(preferred) || !fits(OPPOSITE[preferred]) ? preferred : OPPOSITE[preferred];

  let top = 0;
  let left = 0;
  if (side === 'top' || side === 'bottom') {
    top = side === 'top' ? anchor.top - offset - floating.height : anchor.top + anchor.height + offset;
    left =
      align === 'start'
        ? anchor.left
        : align === 'end'
          ? anchor.left + anchor.width - floating.width
          : anchor.left + anchor.width / 2 - floating.width / 2;
  } else {
    left = side === 'left' ? anchor.left - offset - floating.width : anchor.left + anchor.width + offset;
    top =
      align === 'start'
        ? anchor.top
        : align === 'end'
          ? anchor.top + anchor.height - floating.height
          : anchor.top + anchor.height / 2 - floating.height / 2;
  }
  const maxLeft = Math.max(padding, viewport.width - floating.width - padding);
  const maxTop = Math.max(padding, viewport.height - floating.height - padding);
  left = Math.min(Math.max(left, padding), maxLeft);
  top = Math.min(Math.max(top, padding), maxTop);
  return { top: Math.round(top), left: Math.round(left), side };
}

/**
 * The room the floating element has on its side of the anchor, inside the viewport less padding, px. Never under
 * `floor` (when neither side has room the panel is clamped over the anchor, as before, but still scrolls).
 */
export function availableHeight(anchor: Rect, viewportHeight: number, side: Side, offset = 8, padding = 8, floor = 200): number {
  const room =
    side === 'bottom' ? viewportHeight - (anchor.top + anchor.height + offset) - padding : side === 'top' ? anchor.top - offset - padding : viewportHeight - 2 * padding;
  return Math.round(Math.max(Math.min(floor, viewportHeight - 2 * padding), room));
}

/**
 * Position a `position: fixed` floating element next to an anchor; flips to the opposite side when it
 * would overflow, clamps into the viewport, and recomputes on scroll / resize.
 */
export function useAnchorPosition(
  anchorRef: RefObject<Element | null>,
  floatingRef: RefObject<HTMLElement | null>,
  { placement = 'bottom-start', offset = 8, padding = 8, enabled = true }: AnchorPositionOptions = {},
): AnchorPosition {
  const [state, setState] = useState<{ top: number; left: number; side: Side; ready: boolean; available: number | null }>({
    top: 0,
    left: 0,
    available: null,
    side: parsePlacement(placement).side,
    ready: false,
  });

  const update = useCallback(() => {
    const a = anchorRef.current;
    const f = floatingRef.current;
    if (!a || !f) return;
    const ar = a.getBoundingClientRect();
    const pos = computePosition(
      { top: ar.top, left: ar.left, width: ar.width, height: ar.height },
      { width: f.offsetWidth, height: f.offsetHeight },
      { width: window.innerWidth, height: window.innerHeight },
      placement,
      offset,
      padding,
      getComputedStyle(a).direction === 'rtl' ? 'rtl' : 'ltr',
    );
    const available = availableHeight({ top: ar.top, left: ar.left, width: ar.width, height: ar.height }, window.innerHeight, pos.side, offset, padding);
    setState((s) => (s.top === pos.top && s.left === pos.left && s.side === pos.side && s.available === available && s.ready ? s : { ...pos, available, ready: true }));
  }, [anchorRef, floatingRef, placement, offset, padding]);

  useLayoutEffect(() => {
    if (!enabled) {
      setState((s) => (s.ready ? { ...s, ready: false } : s));
      return undefined;
    }
    update();
    window.addEventListener('resize', update);
    window.addEventListener('scroll', update, true);
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(update) : undefined;
    if (floatingRef.current) ro?.observe(floatingRef.current);
    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('scroll', update, true);
      ro?.disconnect();
    };
  }, [enabled, update, floatingRef]);

  return {
    style: { position: 'fixed', top: state.top, left: state.left, visibility: state.ready ? undefined : 'hidden' },
    side: state.side,
    available: state.ready ? state.available : null,
    update,
  };
}

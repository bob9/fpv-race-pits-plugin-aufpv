import clsx from 'clsx';
import {
  cloneElement,
  isValidElement,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type AriaRole,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type ReactElement,
  type ReactNode,
  type Ref,
} from 'react';
import { Portal } from './hooks/Portal';
import { useAnchorPosition, type Placement } from './hooks/useAnchorPosition';
import { useClickOutside } from './hooks/useClickOutside';
import { useControllableState } from './hooks/useControllableState';
import { useEscape } from './hooks/useEscape';
import { focusableWithin } from './hooks/useFocusTrap';
import { useStableId } from './hooks/useId';
import { mergeRefs } from './hooks/mergeRefs';
import { usePresence } from './hooks/usePresence';
import './Popover.css';

/** Props handed to a render-prop trigger. Spread them onto your button. */
export interface PopoverTriggerProps {
  ref: Ref<HTMLElement>;
  onClick: (e: ReactMouseEvent<HTMLElement>) => void;
  onKeyDown?: (e: ReactKeyboardEvent<HTMLElement>) => void;
  'aria-expanded': boolean;
  'aria-haspopup': 'dialog' | 'menu' | 'listbox' | 'true';
  'aria-controls': string | undefined;
}

export interface PopoverApi {
  close: () => void;
}

export interface PopoverProps {
  /** A single element (cloned with ref/handlers/aria) or a render prop receiving trigger props. */
  trigger: ReactElement | ((props: PopoverTriggerProps, open: boolean) => ReactNode);
  children: ReactNode | ((api: PopoverApi) => ReactNode);
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  placement?: Placement;
  offset?: number;
  /** Role of the floating panel. Default `dialog`. */
  role?: AriaRole;
  'aria-label'?: string;
  /** Match the trigger's width (selects, comboboxes). */
  matchWidth?: boolean;
  className?: string;
  style?: CSSProperties;
  /** Focus the first focusable element on open. Default true. */
  autoFocus?: boolean;
  /** Extra keydown on the trigger (Menu uses this for ArrowDown-to-open). */
  onTriggerKeyDown?: (e: ReactKeyboardEvent<HTMLElement>, open: boolean, setOpen: (o: boolean) => void) => void;
  /** Ref to the floating panel element. */
  panelRef?: Ref<HTMLDivElement>;
  /** aria-haspopup value on the trigger. */
  haspopup?: PopoverTriggerProps['aria-haspopup'];
  /**
   * A solid panel instead of the translucent glass. Default: solid when the trigger sits over live video (the race
   * screen, anything inside `[data-solid-popovers]`) or the cameras are drawn by the desktop app under the page.
   */
  solid?: boolean;
}

/** Where a popover opens over live pictures: glass would show the pilots' tiles (and their names) through it. */
export const SOLID_POPOVER_SCOPE = '.rv-stage, .rs-page, [data-solid-popovers]';

/**
 * Glass only works over a page it can blur. Over camera tiles, and above all over cameras the desktop app draws
 * natively under the page (where the blur is switched off: it can't see them), a 78% surface lets the pictures, the
 * callsigns and the tiles' buttons show through as if they were on top of the menu (2.0.0-beta.214).
 */
export function popoverWantsSolid(anchor: Element | null): boolean {
  if (typeof document !== 'undefined' && document.documentElement.hasAttribute('data-frp-external-video')) return true;
  return !!anchor?.closest?.(SOLID_POPOVER_SCOPE);
}

/**
 * Non-modal floating panel anchored to a trigger. Closes on outside click and Esc;
 * Esc returns focus to the trigger. Translucent material, springy entrance.
 */
export function Popover({
  trigger,
  children,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  placement = 'bottom-start',
  offset = 8,
  role = 'dialog',
  matchWidth,
  className,
  style,
  autoFocus = true,
  onTriggerKeyDown,
  panelRef: panelRefProp,
  haspopup = 'dialog',
  solid: solidProp,
  ...rest
}: PopoverProps) {
  const [open, setOpen] = useControllableState(openProp, defaultOpen, onOpenChange);
  const { mounted, state } = usePresence(open, 160);
  const anchorRef = useRef<HTMLElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const [panelEl, setPanelEl] = useState<HTMLDivElement | null>(null);
  const id = useStableId(undefined, 'popover');
  const { style: posStyle, side, available } = useAnchorPosition(anchorRef, panelRef, { placement, offset, enabled: mounted && panelEl !== null });

  const setPanelRefs = useMemo(() => mergeRefs(panelRef, panelRefProp, setPanelEl), [panelRefProp]);

  const close = useCallback(() => setOpen(false), [setOpen]);
  const closeAndReturn = useCallback(() => {
    setOpen(false);
    anchorRef.current?.focus();
  }, [setOpen]);

  useEscape(closeAndReturn, open);
  useClickOutside([anchorRef, panelRef], close, open);

  // The panel stays hidden until it is placed, and a browser won't focus inside a hidden panel: focus once shown.
  const shown = posStyle.visibility !== 'hidden';
  useEffect(() => {
    if (!open || !autoFocus || !shown) return;
    const panel = panelEl;
    if (!panel) return;
    const target = panel.querySelector<HTMLElement>('[data-autofocus]') ?? focusableWithin(panel)[0] ?? panel;
    target.focus({ preventScroll: true });
  }, [open, panelEl, autoFocus, shown]);

  const triggerProps: PopoverTriggerProps = {
    ref: (el: HTMLElement | null) => {
      anchorRef.current = el;
    },
    onClick: () => setOpen(!open),
    onKeyDown: onTriggerKeyDown ? (e) => onTriggerKeyDown(e, open, setOpen) : undefined,
    'aria-expanded': open,
    'aria-haspopup': haspopup,
    'aria-controls': open ? id : undefined,
  };

  let triggerNode: ReactNode;
  if (typeof trigger === 'function') {
    triggerNode = trigger(triggerProps, open);
  } else if (isValidElement<Record<string, unknown>>(trigger)) {
    const original = trigger as ReactElement<Record<string, unknown>> & { ref?: Ref<HTMLElement> };
    const origClick = original.props.onClick as ((e: ReactMouseEvent<HTMLElement>) => void) | undefined;
    const origKey = original.props.onKeyDown as ((e: ReactKeyboardEvent<HTMLElement>) => void) | undefined;
    triggerNode = cloneElement(original, {
      ...triggerProps,
      ref: mergeRefs(original.ref, triggerProps.ref),
      onClick: (e: ReactMouseEvent<HTMLElement>) => {
        origClick?.(e);
        if (!e.defaultPrevented) triggerProps.onClick(e);
      },
      onKeyDown: (e: ReactKeyboardEvent<HTMLElement>) => {
        origKey?.(e);
        triggerProps.onKeyDown?.(e);
      },
    });
  }

  const width = matchWidth && anchorRef.current ? anchorRef.current.getBoundingClientRect().width : undefined;
  const solid = mounted && (solidProp ?? popoverWantsSolid(anchorRef.current));
  // The room left on its side of the trigger: the panel (and a scrolling body inside it) stops at the window's edge.
  const room = available != null ? ({ '--popover-avail': `${available}px` } as CSSProperties) : undefined;

  return (
    <>
      {triggerNode}
      {mounted ? (
        <Portal>
          <div
            ref={setPanelRefs}
            id={id}
            role={role}
            aria-label={rest['aria-label']}
            tabIndex={-1}
            className={clsx('ui-popover', solid && 'ui-popover--solid', className)}
            data-state={state}
            data-side={side}
            style={{ ...posStyle, ...room, minWidth: width, ...style }}
          >
            {typeof children === 'function' ? children({ close: closeAndReturn }) : children}
          </div>
        </Portal>
      ) : null}
    </>
  );
}

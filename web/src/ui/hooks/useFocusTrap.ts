import { useEffect, useRef, type RefObject } from 'react';

const FOCUSABLE = [
  'a[href]',
  'area[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  'iframe',
  '[tabindex]:not([tabindex="-1"])',
  '[contenteditable="true"]',
].join(',');

export function focusableWithin(root: HTMLElement): HTMLElement[] {
  return [...root.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
    (el) => !el.hasAttribute('inert') && el.getAttribute('aria-hidden') !== 'true' && !el.closest('[inert]'),
  );
}

export interface FocusTrapOptions {
  /** Element to focus first; defaults to the first `[data-autofocus]`, then first focusable, then the container. */
  initialFocus?: RefObject<HTMLElement | null>;
  /** Restore focus to the previously focused element on deactivate. Default true. */
  restoreFocus?: boolean;
}

/** Keep Tab / Shift+Tab inside `container` while `active`. */
export function useFocusTrap(container: RefObject<HTMLElement | null>, active: boolean, opts: FocusTrapOptions = {}): void {
  const optsRef = useRef(opts);
  optsRef.current = opts;
  useEffect(() => {
    if (!active) return undefined;
    const root = container.current;
    if (!root) return undefined;
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;

    const first =
      optsRef.current.initialFocus?.current ??
      root.querySelector<HTMLElement>('[data-autofocus]') ??
      focusableWithin(root)[0] ??
      root;
    if (first === root && !root.hasAttribute('tabindex')) root.setAttribute('tabindex', '-1');
    first.focus({ preventScroll: true });

    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Tab') return;
      const items = focusableWithin(root);
      if (items.length === 0) {
        e.preventDefault();
        root.focus();
        return;
      }
      const firstEl = items[0]!;
      const lastEl = items[items.length - 1]!;
      const activeEl = document.activeElement;
      if (e.shiftKey && (activeEl === firstEl || !root.contains(activeEl))) {
        e.preventDefault();
        lastEl.focus();
      } else if (!e.shiftKey && (activeEl === lastEl || !root.contains(activeEl))) {
        e.preventDefault();
        firstEl.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      if (optsRef.current.restoreFocus !== false && previous && document.contains(previous)) {
        previous.focus({ preventScroll: true });
      }
    };
  }, [active, container]);
}

import { useEffect, useRef, type RefObject } from 'react';

/** Call `handler` on pointerdown outside every given element (while `enabled`). */
export function useClickOutside(
  refs: ReadonlyArray<RefObject<Element | null>>,
  handler: (e: PointerEvent | MouseEvent) => void,
  enabled = true,
): void {
  const handlerRef = useRef(handler);
  handlerRef.current = handler;
  const refsRef = useRef(refs);
  refsRef.current = refs;
  useEffect(() => {
    if (!enabled) return undefined;
    const listener = (e: PointerEvent | MouseEvent) => {
      const target = e.target as Node | null;
      if (!target) return;
      if (refsRef.current.some((r) => r.current?.contains(target))) return;
      handlerRef.current(e);
    };
    document.addEventListener('mousedown', listener);
    return () => document.removeEventListener('mousedown', listener);
  }, [enabled]);
}

import { useEffect, useRef } from 'react';

/** Call `handler` when Escape is pressed (while `enabled`). Innermost (last-registered) layer wins. */
const stack: Array<{ current: (e: KeyboardEvent) => void }> = [];

function onKey(e: KeyboardEvent) {
  if (e.key !== 'Escape' || e.defaultPrevented) return;
  const top = stack[stack.length - 1];
  if (top) {
    e.preventDefault();
    top.current(e);
  }
}

export function useEscape(handler: (e: KeyboardEvent) => void, enabled = true): void {
  const ref = useRef(handler);
  ref.current = handler;
  useEffect(() => {
    if (!enabled) return undefined;
    const entry = { current: (e: KeyboardEvent) => ref.current(e) };
    if (stack.length === 0) document.addEventListener('keydown', onKey);
    stack.push(entry);
    return () => {
      const i = stack.indexOf(entry);
      if (i !== -1) stack.splice(i, 1);
      if (stack.length === 0) document.removeEventListener('keydown', onKey);
    };
  }, [enabled]);
}

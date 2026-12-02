import { useEffect } from 'react';

let locks = 0;
let saved = '';
let savedPad = '';

/** Prevent the page behind a modal from scrolling (ref-counted for stacked modals). */
export function useScrollLock(active: boolean): void {
  useEffect(() => {
    if (!active) return undefined;
    const body = document.body;
    if (locks === 0) {
      saved = body.style.overflow;
      savedPad = body.style.paddingInlineEnd;
      const gap = window.innerWidth - document.documentElement.clientWidth;
      body.style.overflow = 'hidden';
      // The scrollbar's side: inline-end (the left in a right-to-left page).
      if (gap > 0) body.style.paddingInlineEnd = `${gap}px`;
    }
    locks += 1;
    return () => {
      locks -= 1;
      if (locks === 0) {
        body.style.overflow = saved;
        body.style.paddingInlineEnd = savedPad;
      }
    };
  }, [active]);
}

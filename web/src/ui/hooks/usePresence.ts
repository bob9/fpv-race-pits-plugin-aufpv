import { useEffect, useState } from 'react';

/**
 * Keep an overlay mounted long enough to play its exit animation.
 * `state` drives `data-state="open|closed"` for CSS; `mounted` goes false after `exitMs`.
 */
export function usePresence(open: boolean, exitMs = 220): { mounted: boolean; state: 'open' | 'closed' } {
  const [mounted, setMounted] = useState(open);
  const [state, setState] = useState<'open' | 'closed'>(open ? 'open' : 'closed');

  useEffect(() => {
    if (open) {
      setMounted(true);
      // Next frame so the closed→open transition runs.
      const raf = requestAnimationFrame(() => setState('open'));
      return () => cancelAnimationFrame(raf);
    }
    setState('closed');
    const reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    const t = setTimeout(() => setMounted(false), reduce ? 0 : exitMs);
    return () => clearTimeout(t);
  }, [open, exitMs]);

  return { mounted: open || mounted, state: open ? (mounted ? state : 'closed') : 'closed' };
}

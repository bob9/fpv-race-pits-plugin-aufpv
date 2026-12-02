import { useEffect, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

/**
 * Render into document.body (inside a container that inherits theme variables from :root).
 * When `container` is given (e.g. a ThemeScope preview), render there instead.
 */
export function Portal({ children, container }: { children: ReactNode; container?: Element | null }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted || typeof document === 'undefined') return null;
  return createPortal(children, container ?? document.body);
}

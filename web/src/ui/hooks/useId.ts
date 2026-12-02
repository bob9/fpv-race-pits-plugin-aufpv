import { useId } from 'react';

/** Stable id, or the caller's id when provided. */
export function useStableId(id?: string, prefix = 'ui'): string {
  const auto = useId();
  return id ?? `${prefix}-${auto.replace(/:/g, '')}`;
}

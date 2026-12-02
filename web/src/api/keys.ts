/**
 * Query-key factory. Every feature builds its keys with `createQueryKeys('pilots')` so invalidation
 * is hierarchical: `qc.invalidateQueries({ queryKey: pilotKeys.all })` refreshes lists and details.
 */
export function createQueryKeys<const S extends string>(scope: S) {
  return {
    all: [scope] as const,
    lists: () => [scope, 'list'] as const,
    list: (params: Record<string, unknown> = {}) => [scope, 'list', params] as const,
    details: () => [scope, 'detail'] as const,
    detail: (id: string) => [scope, 'detail', id] as const,
    /** Anything else: `keys.custom('standings', eventId)`. */
    custom: <const R extends readonly unknown[]>(...rest: R) => [scope, ...rest] as const,
  };
}

/** Foundation-owned keys. Features define their own next to their code. */
export const queryKeys = {
  themes: createQueryKeys('themes'),
  activeTheme: ['themes', 'active'] as const,
  events: createQueryKeys('events'),
  health: ['system', 'health'] as const,
  version: ['system', 'version'] as const,
};

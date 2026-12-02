import { createContext, useContext } from 'react';
import type { BridgeInit } from '@/bridge/bridge';

/** What the app said when the page opened (theme, locale, the slot's context, where the app is, who is looking). */
export const InitContext = createContext<BridgeInit | null>(null);

const EMPTY: BridgeInit = {
  pluginId: '',
  panelId: '',
  theme: {},
  tokens: {},
  mode: 'light',
  locale: 'en',
  context: {},
  route: { path: '/', query: '', hash: '' },
  user: { role: 'admin' },
};

export function useInit(): BridgeInit {
  return useContext(InitContext) ?? EMPTY;
}

/** The slot's context the page was opened with (eventId, pilotId…). */
export function usePageContext<C extends Record<string, unknown> = Record<string, unknown>>(): C {
  return useInit().context as C;
}

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { bridge, type BridgeInit } from '@/bridge/bridge';
import { activate, resolveLocale } from '@/i18n';
import { CurrentEventProvider } from './CurrentEvent';
import { InitContext } from './init';
import { PageModeContext, type PageMode } from './pageMode';
import { applyTheme } from './theme';

/** The app's query defaults (short stale time: live topics keep data fresh; no retry on a 4xx). */
export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 5_000,
        refetchOnWindowFocus: false,
        retry: (count, err) => count < 2 && !(err && typeof err === 'object' && 'status' in err && (err as { status: number }).status >= 400 && (err as { status: number }).status < 500),
      },
      mutations: { retry: false },
    },
  });
}

/** How long a page waits for the app's init before showing itself anyway (opened on its own, outside the app). */
const ALONE_AFTER_MS = 4000;

/**
 * Every plugin page's root: waits for the app's init (theme, language, the slot's context), then renders with the
 * providers the ported screens expect. An inline panel keeps asking the app for its content's height.
 */
export function PageRoot({ mode, children, client }: { mode: PageMode; children: ReactNode; client?: QueryClient }) {
  const [init, setInit] = useState<BridgeInit | null>(null);
  const [qc] = useState(() => client ?? createQueryClient());
  useEffect(() => {
    const b = bridge();
    let done = false;
    const offTheme = b.onTheme((i) => applyTheme(i));
    const offContext = b.onContext((i) => setInit(i));
    const off = () => {
      offTheme();
      offContext();
    };
    void b.ready().then(async (i) => {
      applyTheme(i);
      await activate(i.locale);
      done = true;
      setInit(i);
    });
    const alone = window.setTimeout(() => {
      if (done) return;
      void activate(resolveLocale()).then(() => setInit((cur) => cur ?? { pluginId: '', panelId: '', theme: {}, tokens: {}, mode: 'light', locale: 'en', context: {}, route: { path: '/', query: '', hash: '' }, user: { role: 'admin' } }));
    }, ALONE_AFTER_MS);
    return () => {
      off();
      window.clearTimeout(alone);
    };
  }, []);
  if (!init) return null;
  return (
    <InitContext.Provider value={init}>
      <PageModeContext.Provider value={mode}>
        <QueryClientProvider client={qc}>
          <CurrentEventProvider>
            {mode === 'panel' ? <AutoHeight>{children}</AutoHeight> : children}
          </CurrentEventProvider>
        </QueryClientProvider>
      </PageModeContext.Provider>
    </InitContext.Provider>
  );
}

/** Tells the app the content's height whenever it changes (the app keeps a panel within 160–2000 px). */
function AutoHeight({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === 'undefined') return undefined;
    let last = -1;
    const send = () => {
      const h = Math.ceil(el.getBoundingClientRect().height);
      if (h === last) return;
      last = h;
      bridge().resize(h);
    };
    const ro = new ResizeObserver(send);
    ro.observe(el);
    send();
    return () => ro.disconnect();
  }, []);
  return <div ref={ref}>{children}</div>;
}

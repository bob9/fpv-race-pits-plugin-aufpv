import { useQuery } from '@tanstack/react-query';
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { api, ApiError, queryKeys, type Page } from '@/api';
import { bridge } from '@/bridge/bridge';
import { useInit } from './init';

/*
 * Which event the page is about. In the app this is the operator's pick, kept per device; a plugin page can't read
 * that (no storage, another origin), so it takes the slot's `eventId` when the app gave one, else the event the race
 * director made active, else the newest — the same fallback the app uses on a device that hasn't picked.
 */

/** The fields the shell needs. Features fetch the full Event themselves. */
export interface EventSummary {
  id: string;
  name: string;
  type?: string;
  start?: string;
  end?: string;
  description?: string;
  active?: boolean;
  status?: string;
  finishedAt?: string | null;
  archived?: boolean;
}

interface CurrentEventValue {
  eventId: string | null;
  event: EventSummary | undefined;
  events: EventSummary[];
  /** This page only: the app keeps its own pick. */
  setEventId: (id: string | null) => void;
  isLoading: boolean;
  unavailable: boolean;
}

const Ctx = createContext<CurrentEventValue | null>(null);

async function fetchEvents(): Promise<{ items: EventSummary[]; unavailable: boolean }> {
  try {
    const page = await api.get<Page<EventSummary> | EventSummary[]>('/events', { query: { limit: 100, sort: '-start' } });
    return { items: Array.isArray(page) ? page : page.items, unavailable: false };
  } catch (e) {
    if (ApiError.is(e) && (e.status === 0 || e.status === 403 || e.status === 404 || e.status >= 500)) return { items: [], unavailable: true };
    throw e;
  }
}

export function CurrentEventProvider({ children }: { children: ReactNode }) {
  const ctx = useInit().context;
  // The slot's event, else the app's current one on this device (both from the app; it updates them live).
  const fromSlot = ctx.eventId ?? ctx.currentEventId;
  const [picked, setPicked] = useState<string | null>(null);
  const stored = picked ?? (typeof fromSlot === 'string' && fromSlot ? fromSlot : null);
  const q = useQuery({ queryKey: queryKeys.events.list({ sort: '-start' }), queryFn: fetchEvents, staleTime: 30_000 });
  const events = useMemo(() => q.data?.items ?? [], [q.data]);
  const setEventId = useCallback((id: string | null) => {
    setPicked(id);
    // The app follows: the new event becomes its current one too.
    if (id) bridge().setCurrentEvent(id);
  }, []);
  const value = useMemo<CurrentEventValue>(() => {
    const event = events.find((e) => e.id === stored) ?? events.find((e) => e.active) ?? events[0];
    return { eventId: event?.id ?? stored, event, events, setEventId, isLoading: q.isPending, unavailable: q.data?.unavailable ?? false };
  }, [events, stored, setEventId, q.isPending, q.data?.unavailable]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useCurrentEvent(): CurrentEventValue {
  const v = useContext(Ctx);
  if (!v) throw new Error('useCurrentEvent must be used inside <CurrentEventProvider>');
  return v;
}

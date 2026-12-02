import { api, createQueryKeys } from '@/api';

/* An event as the AUFPV pages read it: the app's features/events/api.ts, the parts they use. */

/** The fields of GET /events/{id} the AUFPV pages read. */
export interface RaceEvent {
  id: string;
  name: string;
  start: string | null;
  end: string | null;
  location: string;
  active: boolean;
  archived: boolean;
  [k: string]: unknown;
}

export const eventKeys = createQueryKeys('events-feature');

/** Give up on an event call after this long (the app's EVENT_CALL_TIMEOUT_MS). */
const timeoutMs = 20_000;

export const eventsApi = {
  get: (id: string) => api.get<RaceEvent>(`/events/${id}`, { timeoutMs }),
};

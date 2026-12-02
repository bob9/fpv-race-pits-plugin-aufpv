import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api, createQueryKeys, useLive } from '@/api';

/* The club website (fpv-race-pits.com) as the AUFPV pages read it: the app's features/clubsite/api.ts, the parts
 * they use (an event on both sites is listed once). */

export const clubKeys = createQueryKeys('clubsite');

export type ClubSiteState = 'unpaired' | 'pairing' | 'connecting' | 'online' | 'offline' | 'read_only' | 'revoked';

export interface LinkedEvent {
  eventId: string;
  siteEventId?: string;
  title: string;
  pulled: boolean;
  opened: boolean;
  openedAt?: string;
  revision?: number;
  phase?: string;
  lastPullAt?: string;
  /** An official archived the race day on the club website: off its public site until unarchived there. */
  siteArchived?: boolean;
}

export interface SiteEvent {
  id: string;
  appId?: string;
  slug: string;
  title: string;
  startsAt: string;
  endsAt: string;
  status: string;
  classes: { id: string; name: string; capacity: number }[];
  linked?: LinkedEvent;
}

/** The fields of GET /clubsite the AUFPV pages read. */
export interface ClubSite {
  paired: boolean;
  siteUrl: string;
  state: ClubSiteState;
  signedIn?: boolean;
  events: LinkedEvent[];
  pairing?: { status: string } | null;
  [k: string]: unknown;
}

export function isInvitesKey(key: readonly unknown[]): boolean {
  return key[0] === clubKeys.all[0] && key[1] === 'invites';
}

export function useClubSite() {
  const qc = useQueryClient();
  // A status change reloads the club-site queries — but not a race day's invites: those ask the website itself
  // (and fail while it's down), so they reload on their own minute or when invites change ({invites: eventId}).
  // Reloading them on every status made a failing invites call loop several times a second and starve the
  // browser's connections to the app (Finish race day timed out).
  useLive<{ invites?: string }>(['clubsite.status', 'settings.changed'], (msg) => {
    void qc.invalidateQueries({ queryKey: clubKeys.all, predicate: (q) => !isInvitesKey(q.queryKey) });
    if (msg.data?.invites) void qc.invalidateQueries({ queryKey: clubKeys.custom('invites', msg.data.invites) });
  });
  return useQuery({
    queryKey: clubKeys.custom('status'),
    queryFn: () => api.get<ClubSite>('/clubsite'),
    refetchInterval: (q) => (q.state.data?.pairing?.status === 'pending' ? 2000 : 10000),
  });
}

export function useSiteEvents(enabled: boolean) {
  return useQuery({ queryKey: clubKeys.custom('events'), queryFn: () => api.get<SiteEvent[]>('/clubsite/events'), enabled, retry: false });
}

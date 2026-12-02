/* The club history the AUFPV pages show (a club's past race days under its upcoming ones): the app's
 * features/clubhistory/api.ts, the parts they use. */
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, useLive } from '@/api';

/** A club a website lets this laptop read (GET /club-history/sites). */
export interface HistoryClub {
  key: string;
  name: string;
  address?: string;
  live?: boolean;
}

/** A connected website with its clubs. */
export interface HistorySite {
  id: string;
  name: string;
  clubs: HistoryClub[];
  error?: string;
}

/** A race day that is over. */
export interface HistoryPastEvent {
  id: string;
  title: string;
  date: string;
  endDate?: string;
  startsAt?: string;
  classes: string[];
  heats: number;
  pilots: number;
  results: boolean;
  url?: string;
  /** When its results were kept on this laptop (absent: not kept). */
  saved?: string;
  savedId?: string;
}

/** A race day's results kept on this laptop (only its id matters here). */
export interface HistoryResults {
  id: string;
  [k: string]: unknown;
}

export const historyKeys = {
  all: ['club-history'] as const,
  sites: () => [...historyKeys.all, 'sites'] as const,
  past: (site: string, club: string) => [...historyKeys.all, 'past', site, club] as const,
  saved: () => [...historyKeys.all, 'saved'] as const,
  one: (id: string) => [...historyKeys.all, 'saved', id] as const,
};

const enc = encodeURIComponent;

/** Keeps the history fresh when results are kept or forgotten (on this or another screen). */
function useHistoryLive() {
  const qc = useQueryClient();
  useLive('clubhistory.changed', () => void qc.invalidateQueries({ queryKey: historyKeys.all }));
}

export function useHistorySites(enabled = true) {
  return useQuery({
    queryKey: historyKeys.sites(),
    enabled,
    retry: false,
    queryFn: () => api.get<{ sites: HistorySite[] }>('/club-history/sites').then((r) => r.sites),
    staleTime: 60_000,
  });
}

/** A club's past race days, newest first, a page at a time. */
export function usePastEvents(site: string, club: string, enabled = true) {
  useHistoryLive();
  return useInfiniteQuery({
    queryKey: historyKeys.past(site, club),
    enabled,
    initialPageParam: 0,
    retry: false,
    staleTime: 60_000,
    queryFn: ({ pageParam }) =>
      api.get<{ events: HistoryPastEvent[]; more: boolean }>(
        `/club-history/sites/${enc(site)}/clubs/${enc(club)}/events${pageParam ? `?offset=${pageParam}` : ''}`,
      ),
    getNextPageParam: (last, pages) => (last.more ? pages.reduce((n, p) => n + p.events.length, 0) : undefined),
  });
}

/** Keeps a race day's results on this laptop (again: replaces them). */
export function useKeepResults() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ site, club, event }: { site: string; club: string; event: string }) =>
      api.post<HistoryResults>(`/club-history/sites/${enc(site)}/clubs/${enc(club)}/events/${enc(event)}/save`),
    onSuccess: (r) => {
      qc.setQueryData(historyKeys.one(r.id), r);
      void qc.invalidateQueries({ queryKey: historyKeys.all });
    },
  });
}

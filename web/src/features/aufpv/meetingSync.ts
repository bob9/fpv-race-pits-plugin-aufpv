import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api, ApiError, useLive } from '@/api';
import { t } from '@/i18n';
import { aufpvKeys, PLATFORM } from './api';

/** Meeting sync with AUFPV: types, queries and the small pure helpers the cards use. */

export interface MeetingSetupListItem {
  remoteEventId: number;
  name: string;
  date?: string;
  version: number;
  entrants?: number;
  rounds?: number;
  current?: boolean;
  eventId: string | null;
  eventName?: string;
  club?: string;
  venue?: string;
  endDate?: string;
  status?: string;
}

export interface MeetingSetupList {
  meetings: MeetingSetupListItem[];
  suggested: number | null;
  activeEventId: string | null;
  activeEventName?: string;
  activeRemoteEventId: number | null;
  activeRemoteName?: string;
  /** The club's AUFPV has no meeting setup: nothing to sync from. */
  unsupported?: boolean;
}

export interface MeetingChange {
  op: string;
  key: string;
  description: string;
  skipped?: boolean;
  reason?: string;
}

export interface MeetingReady {
  pilots: number;
  classes?: number;
  timeTrialRounds?: number;
  rounds?: number;
  heats: number;
  firstRaceId: string | null;
  firstRace?: string;
  summary: string;
}

export interface MeetingSyncState {
  eventId: string;
  remoteEventId: number;
  remoteName: string;
  version: number;
  entrants?: number;
  rounds?: number;
  linkedAt?: string;
  appliedAt: string | null;
  checkedAt: string | null;
  applying?: boolean;
  incoming: {
    version: number;
    updatedBy?: string;
    updatedAt?: string;
    changes: MeetingChange[];
  } | null;
  pendingChanges: MeetingChange[];
  conflict: {
    message: string;
    items: string[];
    by?: string;
    at?: string;
  } | null;
  skipped?: string[];
  lastError: string | null;
  ready: MeetingReady;
}

export interface MeetingSyncPreview {
  remoteEventId: number;
  name: string;
  date?: string;
  version: number;
  eventId: string | null;
  eventName?: string;
  linked?: boolean;
  classes: { name: string; action: 'create' | 'link' }[];
  pilots: {
    callsign: string;
    class?: string;
    scratched?: boolean;
    match: 'platform-id' | 'callsign' | 'close' | 'ambiguous' | 'new';
    pilotName?: string;
    video?: string;
    channel?: string;
    band?: string;
    frequencyMHz?: number;
  }[];
  rounds: {
    name: string;
    stage: string;
    class?: string;
    summary: string;
    creates: number;
    heats?: string;
    heatList?: { name: string; seats: { pilot: string; channel?: string; frequencyMHz?: number }[] }[];
  }[];
  counts?: {
    pilots?: number;
    scratched?: number;
    byPlatformId?: number;
    byCallsign?: number;
    new?: number;
    rounds?: number;
  };
  changes?: MeetingChange[];
  warnings?: string[];
}

export const meetingKeys = {
  list: aufpvKeys.custom('meeting-setups'),
  state: (eventId: string | null) => aufpvKeys.custom('meeting-sync', eventId),
};

export function useMeetingSetups(enabled: boolean) {
  return useQuery({
    queryKey: meetingKeys.list,
    queryFn: () => api.get<MeetingSetupList>(`${PLATFORM}/meeting-setups`),
    enabled,
    staleTime: 30_000,
  });
}

/** The event's sync state; null when the event isn't synced with an AUFPV meeting. */
export function useMeetingSync(eventId: string | null) {
  return useQuery({
    queryKey: meetingKeys.state(eventId),
    queryFn: async () => {
      try {
        return await api.get<MeetingSyncState>(`/events/${eventId}/meeting-sync`);
      } catch (e) {
        if (ApiError.is(e) && e.status === 404) return null;
        throw e;
      }
    },
    enabled: !!eventId,
  });
}

/** Keeps sync cards live (changes from AUFPV, pushes, conflicts). */
export function useMeetingSyncLive() {
  const qc = useQueryClient();
  useLive(['sync.meeting-setup'], () => {
    void qc.invalidateQueries({ queryKey: aufpvKeys.custom('meeting-sync') });
    void qc.invalidateQueries({ queryKey: meetingKeys.list });
  });
}

/**
 * Which meeting to offer first: the one synced with the open event, else AUFPV's current meeting,
 * else the only meeting (the server sends this as `suggested`; this mirrors it for a stale list).
 */
export function pickMeeting(list: MeetingSetupList | undefined, chosen: number | null): MeetingSetupListItem | undefined {
  if (!list) return undefined;
  const by = (id: number | null | undefined) => (id == null ? undefined : list.meetings.find((m) => m.remoteEventId === id));
  return (
    by(chosen) ??
    by(list.suggested) ??
    by(list.activeRemoteEventId) ??
    list.meetings.find((m) => m.current) ??
    (list.meetings.length === 1 ? list.meetings[0] : undefined)
  );
}

/** The open event is synced with a different meeting than the one picked: ask before syncing. */
export function needsMeetingChoice(list: MeetingSetupList | undefined, picked: MeetingSetupListItem | undefined): boolean {
  return !!list && !!picked && list.activeRemoteEventId != null && list.activeRemoteEventId !== picked.remoteEventId && !picked.eventId;
}

/** "Sync AUFPV meeting: Saturday Night Series R4 (current)". */
export function meetingLabel(m: MeetingSetupListItem): string {
  return m.current ? t('{name} (current)', { name: m.name }) : m.name;
}

/** "3 changes from AUFPV". */
export function changesLabel(n: number): string {
  return t('{count, plural, one {# change from AUFPV} other {# changes from AUFPV}}', { count: n });
}

export function matchLabel(m: MeetingSyncPreview['pilots'][number]['match']): {
  label: string;
  tone: 'success' | 'info' | 'warning' | 'neutral';
} {
  switch (m) {
    case 'platform-id':
      return { label: t('On file'), tone: 'success' };
    case 'callsign':
      return { label: t('Same callsign'), tone: 'success' };
    case 'close':
      return { label: t('Close match'), tone: 'warning' };
    case 'ambiguous':
      return { label: t('Check'), tone: 'warning' };
    default:
      return { label: t('New'), tone: 'info' };
  }
}

export type MeetingFilter = 'upcoming' | 'past' | 'synced' | 'all';

/** Where a meeting sits in time: by its last day (or its date). */
export function meetingWhen(m: MeetingSetupListItem, today: string): 'upcoming' | 'today' | 'past' {
  if (!m.date) return 'upcoming';
  const end = m.endDate || m.date;
  if (end < today) return 'past';
  if (m.date <= today) return 'today';
  return 'upcoming';
}

/** Today as YYYY-MM-DD in local time. */
export function todayISO(d = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export interface MeetingQuery {
  search?: string;
  from?: string;
  to?: string;
  filter?: MeetingFilter;
  today?: string;
}

/**
 * The event picker's list: matching the search (name, club, venue), inside the dates, in the chosen group.
 * Today's and the soonest meetings come first, then the most recent past ones.
 */
export function filterMeetings(list: MeetingSetupListItem[], q: MeetingQuery): MeetingSetupListItem[] {
  const today = q.today ?? todayISO();
  const words = (q.search ?? '').toLowerCase().split(/\s+/).filter(Boolean);
  const out = list.filter((m) => {
    const hay = `${m.name} ${m.club ?? ''} ${m.venue ?? ''}`.toLowerCase();
    if (words.some((w) => !hay.includes(w))) return false;
    const end = m.endDate || m.date || '';
    if (q.from && end && end < q.from) return false;
    if (q.to && m.date && m.date > q.to) return false;
    const when = meetingWhen(m, today);
    switch (q.filter ?? 'upcoming') {
      case 'upcoming':
        return when !== 'past' || m.current;
      case 'past':
        return when === 'past';
      case 'synced':
        return !!m.eventId;
    }
    return true;
  });
  return out.sort((a, b) => {
    const pa = meetingWhen(a, today) === 'past';
    const pb = meetingWhen(b, today) === 'past';
    if (pa !== pb) return pa ? 1 : -1;
    const da = a.date ?? '9999';
    const db = b.date ?? '9999';
    return pa ? db.localeCompare(da) : da.localeCompare(db);
  });
}

/** "Sat 7 Nov 2026" or "7–8 Nov 2026". */
export function meetingDates(m: Pick<MeetingSetupListItem, 'date' | 'endDate'>): string {
  if (!m.date) return t('No date yet');
  const fmt = (s: string, o: Intl.DateTimeFormatOptions) => new Date(`${s}T12:00:00`).toLocaleDateString('en-AU', o);
  if (!m.endDate || m.endDate === m.date) return fmt(m.date, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
  return `${fmt(m.date, { day: 'numeric', month: 'short' })} – ${fmt(m.endDate, { day: 'numeric', month: 'short', year: 'numeric' })}`;
}

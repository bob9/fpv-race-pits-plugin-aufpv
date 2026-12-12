import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api, createQueryKeys, useLive, type Page } from '@/api';

/** Settings → Website & sharing data: AUFPV link, sync queue, lap corrections. (LAN sharing stays in the app.) */
export const aufpvKeys = createQueryKeys('aufpv');

export type PlatformState = 'linked' | 'unlinked' | 'syncing' | 'offline' | 'error';

export interface PlatformStatus {
  state: PlatformState;
  lastSyncAt: string | null;
  queueLength: number;
  lastError: string | null;
  summary: string;
  failed?: number;
}

export interface Platform {
  id: string;
  name: string;
  kind: 'aufpv' | 'server-upstream' | 'plugin';
  enabled: boolean;
  linked: boolean;
  linkPending?: boolean;
  account: { displayName: string; clubName: string; siteUrl: string | null; linkedAt?: string } | null;
  status: PlatformStatus;
  capabilities: string[];
  settings: { authUrl?: string; autoPush?: boolean; [k: string]: unknown };
  /** Linked by this computer's own sign-in, or through the paired club website (nothing to set up here). */
  via?: 'laptop' | 'club-website' | 'sign-in';
  /** The club website has an AUFPV connection this laptop can use. */
  websiteAvailable?: boolean;
  /** The club website posts this meeting's results to AUFPV, so this laptop doesn't. */
  websitePushes?: boolean;
  /** How many AUFPV clubs this laptop is connected to. */
  clubs?: number;
  /** The open event's ▶ Watch links on AUFPV (absent: it has none to send). */
  videoLinks?: VideoLinksStatus;
  /** The club a sign-in just connected (the claim's answer only): not live when the open event belongs to another club. */
  connected?: { displayName: string; clubName: string; siteUrl: string | null; linkedAt?: string } | null;
}

/** How an event's ▶ Watch links stand on AUFPV: the whole set goes up whenever a link changes. */
export interface VideoLinksStatus {
  eventId: string;
  state: '' | 'sent' | 'sending' | 'waiting';
  summary?: string;
  sentAt?: string;
  heats: number;
  kept: number;
}

/** A club this laptop has an AUFPV key for. The live one gets results, remote control, lap corrections and brackets. */
export interface AufpvClub {
  id: string;
  clubName: string;
  siteUrl: string;
  live: boolean;
  via: 'laptop' | 'club-website' | 'sign-in';
  linkedAt?: string;
}

export interface AufpvClubs {
  clubs: AufpvClub[];
  /** The club the open event belongs to (absent: not tied to a club yet). */
  openEventClub?: string;
  openEventName?: string;
}

export interface OAuthStart {
  authorizeUrl: string;
  state: string;
  expiresAt: string;
  pollUrl?: string;
  callbackUrl?: string;
  /** Connected at once through the club website: no sign-in tab. */
  linked?: boolean;
  via?: string;
}

export type QueueStatus = 'pending' | 'sending' | 'failed' | 'sent';

export interface SyncQueueItem {
  id: string;
  kind: 'snapshot' | 'partial' | 'results' | 'media' | 'clip' | 'lap-correction-ack' | 'meeting-setup' | 'watch-links';
  eventId: string | null;
  raceId: string | null;
  createdAt: string;
  updatedAt?: string;
  attempts: number;
  lastError: string | null;
  status: QueueStatus;
  sizeBytes: number;
  nextAttemptAt?: string;
  sentAt?: string;
  unchanged?: boolean;
  description?: string;
  /** Video links AUFPV can't take yet: "aufpv" (the site is older than this plugin) or "meeting" (its results aren't there yet). Not a connection problem. */
  waiting?: 'aufpv' | 'meeting';
}

export interface LapCorrectionAdd {
  anchorDetectionId: string;
  offsetMs: number;
}

export interface IncomingLapCorrection {
  id: number;
  platformId: string;
  eventId?: string;
  raceId: string;
  pilotId: string;
  pilot?: string;
  invalidate: string[];
  add: LapCorrectionAdd[];
  status: 'pending' | 'applied' | 'rejected' | 'failed';
  receivedAt: string;
  detail: string | null;
  race?: string;
  summary?: string;
  decidedAt?: string;
}

export interface RemoteEvent {
  remoteEventId: string;
  name: string;
  date?: string;
  registrations?: number;
  current?: boolean;
}

export interface EventPlatformLink {
  platformId: string;
  remoteEventId: string | null;
  remoteName?: string;
  autoPush: boolean;
  visible?: boolean;
}

export interface PasteImportPilotRow {
  callsign: string;
  externalPilotId?: number | null;
  match: { kind: 'exact' | 'alias' | 'external-id' | 'fuzzy' | 'ambiguous' | 'none'; pilotId?: string | null; pilotName?: string | null };
  proposedAction: 'link' | 'create' | 'skip';
  vtxChannel?: string | null;
}

export interface PasteImportGroup {
  name: string;
  externalRaceId?: number | null;
  pilots: { callsign: string; externalPilotId?: number | null; channel?: string | null; channelId?: string | null }[];
}

export interface ImportPreview {
  id: string;
  source: string;
  eventId: string | null;
  status: 'preview' | 'committing' | 'committed' | 'failed' | 'discarded' | 'expired';
  counts?: { pilots?: number; matched?: number; fuzzy?: number; new?: number; groups?: number };
  pilots?: PasteImportPilotRow[];
  groups?: PasteImportGroup[];
  warnings?: { code: string; message: string; callsign?: string | null }[];
  result?: { createdPilotIds?: string[]; registeredCount?: number; roundId?: string | null; raceIds?: string[] } | null;
}

export const PLATFORM = '/platforms/aufpv';

/** The AUFPV link. enabled: false while the AUFPV plugin is off or not installed (its routes aren't there). */
export function usePlatform(enabled = true) {
  return useQuery({
    queryKey: aufpvKeys.detail('aufpv'),
    queryFn: () => api.get<Platform>(PLATFORM),
    enabled,
    // While a browser sign-in is waiting, check every 2 s (the other tab may finish at any moment).
    refetchInterval: (q) => (q.state.data?.linkPending ? 2000 : false),
  });
}

/** Every AUFPV club this laptop is connected to, the live one first. poll: check every 2 s (a sign-in waits in another tab). */
export function useClubs(enabled = true, poll = false) {
  return useQuery({
    queryKey: aufpvKeys.custom('clubs'),
    queryFn: () => api.get<AufpvClubs>(`${PLATFORM}/clubs`),
    enabled,
    refetchInterval: poll ? 2000 : false,
  });
}

export function useQueue(enabled: boolean) {
  return useQuery({
    queryKey: aufpvKeys.custom('queue'),
    queryFn: () => api.get<Page<SyncQueueItem>>(`${PLATFORM}/queue`, { query: { limit: 50 } }),
    enabled,
  });
}

export function useCorrections() {
  return useQuery({
    queryKey: aufpvKeys.custom('corrections'),
    queryFn: () => api.get<IncomingLapCorrection[]>(`${PLATFORM}/lap-corrections`),
  });
}

export function useRemoteEvents(enabled: boolean) {
  return useQuery({
    queryKey: aufpvKeys.custom('remote-events'),
    queryFn: () => api.get<RemoteEvent[]>(`${PLATFORM}/remote-events`),
    enabled,
    staleTime: 60_000,
  });
}

export function useEventLinks(eventId: string | null) {
  return useQuery({
    queryKey: aufpvKeys.custom('event-links', eventId),
    queryFn: () => api.get<EventPlatformLink[]>(`/events/${eventId}/platform-links`),
    enabled: !!eventId,
  });
}

/** Keeps the page live: sync state and incoming corrections arrive over the stream. */
export function useSyncLive() {
  const qc = useQueryClient();
  useLive(['sync.status', 'sync.lap-correction'], (msg) => {
    if (msg.topic === 'sync.status') {
      void qc.invalidateQueries({ queryKey: aufpvKeys.detail('aufpv') });
      void qc.invalidateQueries({ queryKey: aufpvKeys.custom('queue') });
    } else {
      void qc.invalidateQueries({ queryKey: aufpvKeys.custom('corrections') });
    }
  });
}

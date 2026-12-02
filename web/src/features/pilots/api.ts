import { createQueryKeys } from '@/api';

/* Pilot imports as the AUFPV pilot pack uses them: the app's features/pilots/api.ts, the parts it needs. */

export interface PilotMatch {
  pilotId: string;
  name: string;
  score: number;
  reason?: 'exact' | 'alias' | 'fuzzy' | 'external-id' | 'elrs-uid';
}

// ---- imports ----
export type ImportMatchKind = 'exact' | 'alias' | 'external-id' | 'fuzzy' | 'ambiguous' | 'none';

export interface ImportPilotRow {
  callsign: string;
  firstName?: string;
  lastName?: string;
  ageGroup?: string;
  type?: string;
  photoFound?: boolean;
  photoPreviewUrl?: string | null;
  match: { kind: ImportMatchKind; pilotId?: string | null; pilotName?: string | null; score?: number };
  suggestions?: PilotMatch[];
  proposedAction: 'link' | 'create' | 'skip';
  vtxChannel?: string | null;
  channelId?: string | null;
  group?: string | null;
  safetyCheck?: boolean | null;
  vtxCheck?: boolean | null;
}

export interface ImportGroup {
  name: string;
  session?: string | null;
  pilots: { callsign: string; channel?: string | null; channelId?: string | null }[];
}

export interface ImportResult {
  createdPilotIds?: string[];
  updatedPilotIds?: string[];
  registeredCount?: number;
  photosUpdated?: number;
  roundId?: string | null;
  raceIds?: string[];
  warnings?: { code: string; message: string }[];
}

export interface ImportPreview {
  id: string;
  source: string;
  eventId?: string | null;
  status: 'preview' | 'committing' | 'committed' | 'failed' | 'discarded' | 'expired';
  fileName?: string;
  counts?: { pilots?: number; matched?: number; fuzzy?: number; new?: number; photos?: number; groups?: number; events?: number };
  pilots?: ImportPilotRow[];
  groups?: ImportGroup[];
  warnings?: { code: string; message: string; callsign?: string | null }[];
  result?: ImportResult | null;
}

export interface ImportOverride {
  callsign: string;
  pilotId?: string | null;
  create?: boolean;
  skip?: boolean;
}

export interface ImportCommitRequest {
  createPilots: boolean;
  updatePhotos: boolean;
  updateNames: boolean;
  registerForEvent: boolean;
  createRound1FromGroups: boolean;
  applyChannels: boolean;
  keepExternalIds: boolean;
  overrides: ImportOverride[];
}

// ---- keys ----
export const pilotKeys = createQueryKeys('pilots');
export const regKeys = createQueryKeys('registrations');
export const mediaKeys = createQueryKeys('pilot-media');
export const channelKeys = createQueryKeys('event-channels');


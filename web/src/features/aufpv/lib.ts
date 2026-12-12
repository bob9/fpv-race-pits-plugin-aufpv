import { msg, t, tVar } from '@/i18n';
import type { BadgeProps } from '@/ui';
import type { IncomingLapCorrection, Platform, PlatformState, SyncQueueItem } from './api';

type Tone = NonNullable<BadgeProps['tone']>;

/** "just now" · "12 s ago" · "4 min ago" · "3 h ago" · "2 days ago". */
export function ago(iso: string | null | undefined, now: number = Date.now()): string {
  if (!iso) return t('never');
  const at = Date.parse(iso);
  if (Number.isNaN(at)) return t('never');
  const s = Math.max(0, Math.round((now - at) / 1000));
  if (s < 5) return t('just now');
  if (s < 60) return t('{s} s ago', { s });
  const m = Math.floor(s / 60);
  if (m < 60) return t('{m} min ago', { m });
  const h = Math.floor(m / 60);
  if (h < 48) return t('{h} h ago', { h });
  return t('{count, plural, one {# day ago} other {# days ago}}', { count: Math.floor(h / 24) });
}

/** Strip the scheme and trailing slash for display: http://fpv-race-pits.local:8088/ → fpv-race-pits.local:8088. */
export function displayUrl(url: string): string {
  return url.replace(/^https?:\/\//, '').replace(/\/$/, '');
}

export function hostOf(url: string | null | undefined): string {
  if (!url) return '';
  try {
    return new URL(url).host;
  } catch {
    return displayUrl(url);
  }
}

const STATE_TONE: Record<PlatformState, Tone> = { linked: 'success', syncing: 'accent', offline: 'warning', error: 'danger', unlinked: 'neutral' };
export function stateTone(state: PlatformState): Tone {
  return STATE_TONE[state] ?? 'neutral';
}

const STATE_LABEL: Record<PlatformState, string> = {
  linked: msg('Linked'),
  syncing: msg('Sending'),
  offline: msg('Offline'),
  error: msg('Needs sign-in'),
  unlinked: msg('Not linked'),
};
export function stateLabel(state: PlatformState): string {
  const label = STATE_LABEL[state];
  return label ? tVar(label) : state;
}

/**
 * The one-line status under the AUFPV row, computed live from lastSyncAt so "synced 2 s ago" ticks.
 * Matches the server summary wording.
 */
export function platformLine(p: Platform, now: number = Date.now()): string {
  const st = p.status;
  const site = hostOf(p.account?.siteUrl);
  switch (st.state) {
    case 'unlinked':
      return p.websiteAvailable ? t('Not connected · your club website has AUFPV: press Connect to use it') : t('Not connected · one button to connect your club');
    case 'error':
      return t('AUFPV refused this computer’s laptop key · sign in again');
    case 'offline':
      return t('{count, plural, one {Offline · # update waits for the connection} other {Offline · # updates wait for the connection}}', { count: st.queueLength });
    case 'syncing':
      return t('{count, plural, one {Linked · sending # update} other {Linked · sending # updates}}', { count: st.queueLength });
    default:
      if (!p.enabled) return t('Linked · publishing paused');
      if (p.websitePushes) return t('Sent via your club website: this laptop sends nothing to AUFPV for this meeting');
      if (p.via === 'club-website') return st.lastSyncAt ? t('Linked through your club website · live on {site} · synced {ago}', { site, ago: ago(st.lastSyncAt, now) }) : t('Linked through your club website · live on {site}', { site });
      return st.lastSyncAt ? t('Linked · live on {site} · synced {ago}', { site, ago: ago(st.lastSyncAt, now) }) : t('Linked · live on {site}', { site });
  }
}

export function formatBytes(n: number): string {
  if (!n) return '—';
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(n < 10 * 1024 ? 1 : 0)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}

const KIND_LABEL: Record<SyncQueueItem['kind'], string> = {
  snapshot: msg('Meeting'),
  partial: msg('Live heat'),
  results: msg('Results'),
  media: msg('Media'),
  clip: msg('Clip'),
  'lap-correction-ack': msg('Lap correction reply'),
  'meeting-setup': msg('Meeting setup'),
  'watch-links': msg('Video links'),
};
export function kindLabel(k: SyncQueueItem['kind']): string {
  const label = KIND_LABEL[k];
  return label ? tVar(label) : k;
}

/** Status badge for a queue item. */
export function queueBadge(it: SyncQueueItem): { label: string; tone: Tone } {
  switch (it.status) {
    case 'sent':
      return { label: it.unchanged ? t('Up to date') : t('Sent'), tone: 'success' };
    case 'sending':
      return { label: t('Sending'), tone: 'accent' };
    case 'failed':
      return { label: t('Failed'), tone: 'danger' };
    default:
      if (it.waiting) return { label: t('Later'), tone: 'neutral' }; // AUFPV can't take it yet: not a problem here
      return it.lastError ? { label: t('Retrying'), tone: 'warning' } : { label: t('Waiting'), tone: 'neutral' };
  }
}

export interface QueueSummary {
  waiting: number;
  failed: number;
  sent: number;
  /** Most recent sent item. */
  lastSent?: SyncQueueItem;
  /** When the earliest backing-off item retries next. */
  nextRetryAt?: string;
}

export function summarizeQueue(items: readonly SyncQueueItem[]): QueueSummary {
  const out: QueueSummary = { waiting: 0, failed: 0, sent: 0 };
  for (const it of items) {
    if (it.status === 'pending' && it.waiting) continue; // video links AUFPV can't take yet: nothing is held up here
    if (it.status === 'pending' || it.status === 'sending') {
      out.waiting++;
      if (it.nextAttemptAt && (!out.nextRetryAt || it.nextAttemptAt < out.nextRetryAt)) out.nextRetryAt = it.nextAttemptAt;
    } else if (it.status === 'failed') out.failed++;
    else if (it.status === 'sent') {
      out.sent++;
      const when = it.sentAt ?? it.updatedAt ?? it.createdAt;
      const last = out.lastSent ? (out.lastSent.sentAt ?? out.lastSent.updatedAt ?? out.lastSent.createdAt) : '';
      if (!out.lastSent || when > last) out.lastSent = it;
    }
  }
  return out;
}

const CORR_TONE: Record<IncomingLapCorrection['status'], Tone> = { pending: 'warning', applied: 'success', rejected: 'neutral', failed: 'danger' };
export function correctionTone(s: IncomingLapCorrection['status']): Tone {
  return CORR_TONE[s] ?? 'neutral';
}

/** What a correction does, when the server didn't say. */
export function correctionSummary(c: IncomingLapCorrection): string {
  if (c.summary) return c.summary;
  const remove = c.invalidate.length;
  const add = c.add.length;
  if (remove && add) {
    return t('Remove {remove, plural, one {# false crossing} other {# false crossings}} and add {add, plural, one {# missed lap} other {# missed laps}}', { remove, add });
  }
  if (remove) return t('Remove {count, plural, one {# false crossing} other {# false crossings}}', { count: remove });
  if (add) return t('Add {count, plural, one {# missed lap} other {# missed laps}}', { count: add });
  return t('No change');
}

// ---- Paste Round --------------------------------------------------------------------------------

export interface PastePilot {
  name: string;
  externalPilotId?: number;
  channel?: string;
}
export interface PasteRace {
  externalRaceId?: number;
  pilots: PastePilot[];
}

export type PasteParse = { ok: true; races: PasteRace[]; heats: number; pilots: number } | { ok: false; error: string };

/**
 * Check the text copied from an AUFPV bracket ("⧉ Copy round") before sending it: a JSON array of
 * races (or `{races: [...]}`), each with pilots that have a name. Friendly errors, no exceptions.
 */
export function parsePaste(text: string): PasteParse {
  const raw = text.trim();
  if (!raw) return { ok: false, error: t('Paste the round you copied from the AUFPV bracket page.') };
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return { ok: false, error: t('That isn’t the JSON from AUFPV. Use the ⧉ copy button on the bracket round, then paste here.') };
  }
  const races = Array.isArray(data) ? data : isObj(data) && Array.isArray(data.races) ? data.races : null;
  if (!races) return { ok: false, error: t('Expected a list of heats from the AUFPV bracket.') };
  if (races.length === 0) return { ok: false, error: t('That round has no heats yet.') };
  const out: PasteRace[] = [];
  let pilots = 0;
  for (const [i, r] of races.entries()) {
    if (!isObj(r) || !Array.isArray(r.pilots)) return { ok: false, error: t('Heat {n} has no pilot list.', { n: i + 1 }) };
    const ps: PastePilot[] = [];
    for (const p of r.pilots) {
      if (!isObj(p) || typeof p.name !== 'string') return { ok: false, error: t('Heat {n} has a seat without a name.', { n: i + 1 }) };
      const seat: PastePilot = { name: p.name };
      if (typeof p.externalPilotId === 'number') seat.externalPilotId = p.externalPilotId;
      if (typeof p.channel === 'string' && p.channel) seat.channel = p.channel;
      if (p.name.trim()) pilots++;
      ps.push(seat);
    }
    if (!ps.some((p) => p.name.trim())) return { ok: false, error: t('Heat {n} has no pilots yet.', { n: i + 1 }) };
    const race: PasteRace = { pilots: ps };
    if (typeof r.externalRaceId === 'number') race.externalRaceId = r.externalRaceId;
    out.push(race);
  }
  return { ok: true, races: out, heats: out.length, pilots };
}

function isObj(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

const MATCH_LABEL: Record<PasteImportMatchKind, { label: string; tone: Tone }> = {
  exact: { label: msg('On file'), tone: 'success' },
  alias: { label: msg('On file'), tone: 'success' },
  'external-id': { label: msg('Linked to AUFPV'), tone: 'success' },
  fuzzy: { label: msg('Close match'), tone: 'warning' },
  ambiguous: { label: msg('Check match'), tone: 'warning' },
  none: { label: msg('New pilot'), tone: 'info' },
};
type PasteImportMatchKind = 'exact' | 'alias' | 'external-id' | 'fuzzy' | 'ambiguous' | 'none';
export function matchBadge(kind: PasteImportMatchKind): { label: string; tone: Tone } {
  const m = MATCH_LABEL[kind];
  return m ? { ...m, label: tVar(m.label) } : { label: kind, tone: 'neutral' };
}

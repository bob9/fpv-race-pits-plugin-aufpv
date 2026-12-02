/** Race day from the club website (remote control of this laptop): the API view and plain words for it. */
import { t } from '@/i18n';

export type WebsiteState = 'ok' | 'too-old' | 'offline' | 'unknown';

export interface RemoteCommandRecord {
  id: number;
  type: string;
  label: string;
  eventId?: string;
  receivedAt: string;
  result: { id: number; ok: boolean; detail?: string };
  acked: boolean;
  site: 'aufpv' | 'cloud';
}

export interface RelayView {
  website: WebsiteState;
  seenAt: string | null;
  handled: number;
  last?: string;
}

export interface RemoteControlView {
  linked: boolean;
  remoteControl: boolean;
  marshalRelay: boolean;
  deckRelay: boolean;
  confirmOnStop?: boolean;
  website: WebsiteState;
  lastError: string | null;
  reportedAt: string | null;
  status: { event_name?: string; problem?: string; state?: string; current_race?: { name: string } | null };
  commands: RemoteCommandRecord[];
  marshal: RelayView;
  deck: RelayView;
}

export function websiteBadge(w: WebsiteState | undefined): { label: string; tone: 'success' | 'warning' | 'danger' | 'neutral' } {
  switch (w) {
    case 'ok':
      return { label: t('Connected'), tone: 'success' };
    case 'too-old':
      return { label: t('Website not ready'), tone: 'warning' };
    case 'offline':
      return { label: t('Can’t reach the website'), tone: 'danger' };
  }
  return { label: t('Checking…'), tone: 'neutral' };
}

/** One sentence: what the website sees of this laptop right now. */
export function remoteSummary(v: RemoteControlView): string {
  if (!v.remoteControl) return t('Switched off: the website shows your heats but can’t run them.');
  if (v.website === 'too-old') return t('Your club website doesn’t offer race control yet — everything else keeps syncing.');
  if (v.website === 'offline') {
    return v.lastError
      ? t('The website can’t be reached ({error}). It catches up when the internet is back.', { error: v.lastError })
      : t('The website can’t be reached. It catches up when the internet is back.');
  }
  if (v.status.problem) return v.status.problem;
  const ev = v.status.event_name;
  const heat = v.status.current_race?.name;
  if (heat) return ev ? t('The website sees {heat} at {event} and can run it.', { heat, event: ev }) : t('The website sees {heat} and can run it.', { heat });
  return ev ? t('The website can run {event}.', { event: ev }) : t('Ready.');
}

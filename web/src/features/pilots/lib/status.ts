/** Plain-English status for an import row: the app's features/pilots/lib/status.ts, the parts the pilot pack uses. */
import { t } from '@/i18n';
import type { ImportPilotRow, ImportPreview, ImportResult } from '../api';

export type StatusTone = 'success' | 'warning' | 'danger' | 'neutral';

export interface RowStatus {
  text: string;
  tone: StatusTone;
}

/** Text + tone for an import row's match. */
export function importMatchText(row: ImportPilotRow, action: 'link' | 'create' | 'skip', linkName?: string | null): RowStatus {
  if (action === 'skip') return { text: t('Skipped'), tone: 'neutral' };
  if (action === 'create') return { text: row.photoFound === false ? t('New pilot · no photo in pack') : t('New pilot'), tone: 'neutral' };
  const name = linkName ?? row.match.pilotName ?? row.suggestions?.[0]?.name;
  switch (row.match.kind) {
    case 'exact':
    case 'external-id':
      return { text: row.photoFound ? t('Matched existing pilot · photo updated') : t('Matched existing pilot'), tone: 'success' };
    case 'alias':
      return { text: name ? t('Matched {name} by alias', { name }) : t('Matched pilot by alias'), tone: 'success' };
    case 'fuzzy':
    case 'ambiguous':
      return { text: name ? t('Did you mean {name}? → will link', { name }) : t('Did you mean someone else? → will link'), tone: 'warning' };
    default:
      return { text: name ? t('Will link to {name}', { name }) : t('New pilot'), tone: name ? 'warning' : 'neutral' };
  }
}

/** "22 matched · 2 new pilots · 21 photos updated · all 24 registered · Round 1 created from 6 AUFPV groups" */
export function importResultSummary(p: ImportPreview, r: ImportResult | null | undefined): string {
  if (!r) return t('Import finished.');
  const created = r.createdPilotIds?.length ?? 0;
  const updated = r.updatedPilotIds?.length ?? 0;
  const total = p.counts?.pilots ?? p.pilots?.length ?? 0;
  const parts: string[] = [];
  parts.push(t('{count} matched', { count: updated }));
  parts.push(t('{count, plural, one {# new pilot} other {# new pilots}}', { count: created }));
  if (r.photosUpdated) parts.push(t('{count, plural, one {# photo updated} other {# photos updated}}', { count: r.photosUpdated }));
  if (r.registeredCount !== undefined) parts.push(r.registeredCount === total && total > 0 ? t('all {count} registered', { count: total }) : t('{count} registered', { count: r.registeredCount }));
  if (r.roundId) {
    const groups = p.groups?.length ?? r.raceIds?.length ?? 0;
    parts.push(t('Round 1 created from {count, plural, one {# AUFPV group} other {# AUFPV groups}} with their channels', { count: groups }));
  }
  return parts.join(' · ');
}

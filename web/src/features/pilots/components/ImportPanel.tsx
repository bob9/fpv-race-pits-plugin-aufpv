import { useMutation, useQueryClient } from '@tanstack/react-query';
import clsx from 'clsx';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from '@/app/router';
import { api, ApiError } from '@/api';
import { t } from '@/i18n';
import { Avatar } from '@/ui/Avatar';
import { Badge } from '@/ui/Badge';
import { Button } from '@/ui/Button';
import { FileDrop } from '@/ui/FileDrop';
import { Icon } from '@/ui/Icon';
import { IconButton } from '@/ui/IconButton';
import { Menu, type MenuEntry } from '@/ui/Menu';
import { Switch } from '@/ui/Switch';
import { useToast } from '@/ui/Toast';
import { channelKeys, pilotKeys, regKeys, type ImportCommitRequest, type ImportOverride, type ImportPilotRow, type ImportPreview } from '../api';
import { importMatchText, importResultSummary } from '../lib/status';
import '../pilots.css';

type Action = 'link' | 'create' | 'skip';
interface RowDecision {
  action: Action;
  pilotId?: string | null;
  pilotName?: string | null;
}

export interface ImportOptions {
  createPilots: boolean;
  updatePhotos: boolean;
  updateNames: boolean;
  registerForEvent: boolean;
  createRound1FromGroups: boolean;
}

/** The commit body from the switches and the per-row decisions (only rows that differ from the proposal). */
export function buildCommit(p: ImportPreview, opts: ImportOptions, decisions: Record<string, RowDecision>): ImportCommitRequest {
  const overrides: ImportOverride[] = [];
  for (const row of p.pilots ?? []) {
    const d = decisions[row.callsign];
    if (!d) continue;
    if (d.action === 'skip') overrides.push({ callsign: row.callsign, skip: true });
    else if (d.action === 'create') overrides.push({ callsign: row.callsign, create: true });
    else overrides.push({ callsign: row.callsign, pilotId: d.pilotId ?? row.match.pilotId ?? null });
  }
  const groups = (p.groups?.length ?? 0) > 0;
  return {
    createPilots: opts.createPilots,
    updatePhotos: opts.updatePhotos,
    updateNames: opts.updateNames,
    registerForEvent: opts.registerForEvent,
    createRound1FromGroups: groups && opts.createRound1FromGroups,
    applyChannels: true,
    keepExternalIds: true,
    overrides,
  };
}

function defaultDecision(row: ImportPilotRow): RowDecision {
  return { action: row.proposedAction, pilotId: row.match.pilotId, pilotName: row.match.pilotName };
}

interface Props {
  eventId: string;
  onClose: () => void;
  /** Fetch the pack from the club website straight away (set up from a club event). */
  autoFetch?: boolean;
  /** Build round 1 from the pack's groups (off when the website has its own rounds, which come across as they are). */
  round1?: boolean;
}

const VISIBLE = 8;

/** AUFPV pilot pack import: drop → preview (matches, photos, groups) → commit. */
export function ImportPanel({ eventId, onClose, autoFetch = false, round1 = true }: Props) {
  const qc = useQueryClient();
  const toast = useToast();
  const [preview, setPreview] = useState<ImportPreview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [decisions, setDecisions] = useState<Record<string, RowDecision>>({});
  const [showAll, setShowAll] = useState(false);
  const [opts, setOpts] = useState<ImportOptions>({ createPilots: true, updatePhotos: true, updateNames: true, registerForEvent: true, createRound1FromGroups: round1 });

  const upload = useMutation({
    mutationFn: async (file: File) => {
      const form = new FormData();
      form.append('file', file);
      const isCsv = /\.csv$/i.test(file.name) || file.type === 'text/csv';
      const isJson = /\.json$/i.test(file.name);
      if (isJson) {
        const body: unknown = JSON.parse(await file.text());
        return api.post<ImportPreview>(`/events/${eventId}/imports/paste-round`, body, { idempotencyKey: true });
      }
      return api.post<ImportPreview>(`/events/${eventId}/imports/${isCsv ? 'aufpv-csv' : 'aufpv-pilot-pack'}`, form, { idempotencyKey: true });
    },
    onMutate: () => setError(null),
    onSuccess: (p) => {
      setPreview(p);
      setDecisions({});
    },
    onError: (e) => setError(ApiError.is(e) ? e.userMessage : t('That file couldn’t be read. Is it the pilot pack from AUFPV?')),
  });
  const fetchPack = useMutation({
    mutationFn: () => api.post<ImportPreview>(`/events/${eventId}/imports/aufpv-pilot-pack/fetch`, {}, { idempotencyKey: true }),
    onMutate: () => setError(null),
    onSuccess: (p) => {
      setPreview(p);
      setDecisions({});
    },
    onError: (e) => {
      if (ApiError.is(e) && (e.status === 404 || e.status === 409 || e.status === 501)) setError(t('Link this event to AUFPV first (Settings → AUFPV), or download the pack and drop it here.'));
      else setError(ApiError.is(e) ? e.userMessage : t('Couldn’t reach AUFPV.'));
    },
  });
  const fetchedOnce = useRef(false);
  useEffect(() => {
    if (!autoFetch || fetchedOnce.current) return;
    fetchedOnce.current = true;
    fetchPack.mutate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoFetch]);
  const commit = useMutation({
    mutationFn: (p: ImportPreview) => api.post<ImportPreview>(`/imports/${p.id}/commit`, buildCommit(p, opts, decisions), { idempotencyKey: true }),
    onSuccess: (p) => {
      setPreview(p);
      void qc.invalidateQueries({ queryKey: regKeys.all });
      void qc.invalidateQueries({ queryKey: pilotKeys.all });
      void qc.invalidateQueries({ queryKey: channelKeys.all });
    },
    onError: (e) => toast({ title: t('Import failed'), description: ApiError.is(e) ? e.userMessage : undefined, tone: 'danger' }),
  });
  const discard = () => {
    if (preview && preview.status === 'preview') void api.del(`/imports/${preview.id}`).catch(() => undefined);
    setPreview(null);
    onClose();
  };

  const rows = useMemo(() => preview?.pilots ?? [], [preview]);
  const decided = useMemo(() => rows.map((r) => ({ row: r, d: decisions[r.callsign] ?? defaultDecision(r) })), [rows, decisions]);
  const toCheck = decided.filter(({ row, d }) => d.action === 'link' && (row.match.kind === 'fuzzy' || row.match.kind === 'ambiguous')).length;
  const creating = decided.filter(({ d }) => d.action === 'create').length;
  const importing = decided.filter(({ d }) => d.action !== 'skip' && (d.action !== 'create' || opts.createPilots)).length;
  const photos = preview?.counts?.photos ?? rows.filter((r) => r.photoFound).length;
  const groups = preview?.groups?.length ?? 0;
  const sorted = [...decided].sort((a, b) => rank(a) - rank(b));
  const visible = showAll ? sorted : sorted.slice(0, VISIBLE);
  const hidden = sorted.length - visible.length;

  if (preview && preview.status === 'committed') {
    return (
      <div className="pl-banner pl-banner--success" role="status">
        <Icon name="check-circle" size={20} />
        <div className="pl-banner__text">
          <strong>{t('Pilot pack imported')}</strong>
          <span>{importResultSummary(preview, preview.result)}</span>
        </div>
        {preview.result?.roundId ? (
          <Link to="/" className="pl-link">
            {t('See round 1 heats')}
          </Link>
        ) : null}
        <Button variant="secondary" size="sm" onClick={onClose}>
          {t('Dismiss')}
        </Button>
      </div>
    );
  }

  if (!preview) {
    return (
      <section className="pl-import" aria-label={t('Import pilot pack')}>
        <div className="pl-import__drop">
          <FileDrop
            label={t('Drop the pilot pack .zip here')}
            accept=".zip,.csv,.json,application/zip,text/csv"
            icon="import"
            maxBytes={200 * 1024 * 1024}
            hint={t('From AUFPV: Event → Registrations → Download pilot pack. Also accepts the AUFPV registrations CSV or a Paste Round file.')}
            disabled={upload.isPending}
            onFiles={(f) => f[0] && upload.mutate(f[0])}
          />
          {upload.isPending ? <p className="pl-fine">{t('Reading the pack…')}</p> : null}
        </div>
        <div className="pl-import__side">
          <span className="pl-fine">{t('Or, if this event is linked to AUFPV:')}</span>
          <Button variant="secondary" size="lg" icon="cloud" loading={fetchPack.isPending} onClick={() => fetchPack.mutate()}>
            {t('Get it from the club website')}
          </Button>
          <Button variant="plain" onClick={onClose}>
            {t('Cancel')}
          </Button>
        </div>
        {error ? (
          <p className="pl-import__error" role="alert">
            <Icon name="warning" /> {error}
          </p>
        ) : null}
      </section>
    );
  }

  const optionRows: { key: keyof ImportOptions; label: string; show: boolean }[] = [
    { key: 'createPilots', label: t('{count, plural, one {Create the # new pilot} other {Create the # new pilots}}', { count: creating }), show: creating > 0 },
    { key: 'updatePhotos', label: t('Update photos ({count})', { count: photos }), show: photos > 0 },
    { key: 'updateNames', label: t('Update real names'), show: true },
    { key: 'registerForEvent', label: t('Register everyone for this event'), show: true },
    { key: 'createRound1FromGroups', label: t('Create round 1 from AUFPV groups + channels'), show: groups > 0 },
  ];

  return (
    <section className="pl-import pl-import--preview" aria-labelledby="pl-imp-h">
      <header className="pl-import__head">
        <h2 id="pl-imp-h" className="pl-import__title">
          {preview.fileName ?? t('AUFPV pilot pack')}
        </h2>
        <div className="pl-import__badges">
          <Badge tone="success">{t('{count, plural, one {# pilot} other {# pilots}}', { count: rows.length })}</Badge>
          {photos ? <Badge tone="success">{t('{count, plural, one {# photo} other {# photos}}', { count: photos })}</Badge> : null}
          {groups ? <Badge tone="info">{t('{count, plural, one {# group with channels} other {# groups with channels}}', { count: groups })}</Badge> : null}
          {toCheck ? <Badge tone="warning">{t('{count} to check', { count: toCheck })}</Badge> : null}
        </div>
      </header>
      {preview.warnings?.length ? (
        <ul className="pl-import__warnings">
          {preview.warnings.map((w, i) => (
            <li key={`${w.code}-${i}`}>
              <Icon name="warning" size={14} /> {w.message}
            </li>
          ))}
        </ul>
      ) : null}
      <ul className="pl-import__rows" aria-label={t('Pilots in the pack')}>
        {visible.map(({ row, d }) => {
          const st = importMatchText(row, d.action, d.pilotName);
          const items: MenuEntry[] = [
            ...(row.match.pilotId ? [{ id: 'match', label: row.match.pilotName ? t('Link to {name}', { name: row.match.pilotName }) : t('Link to matched pilot'), onSelect: () => setDecisions((x) => ({ ...x, [row.callsign]: { action: 'link', pilotId: row.match.pilotId, pilotName: row.match.pilotName } })) }] : []),
            ...(row.suggestions ?? [])
              .filter((s) => s.pilotId !== row.match.pilotId)
              .slice(0, 4)
              .map((s) => ({ id: `s-${s.pilotId}`, label: t('Link to {name}', { name: s.name }), onSelect: () => setDecisions((x) => ({ ...x, [row.callsign]: { action: 'link' as const, pilotId: s.pilotId, pilotName: s.name } })) })),
            { kind: 'separator' },
            { id: 'create', label: t('Create a new pilot'), icon: 'plus', onSelect: () => setDecisions((x) => ({ ...x, [row.callsign]: { action: 'create' } })) },
            { id: 'skip', label: t('Skip this pilot'), icon: 'minus', onSelect: () => setDecisions((x) => ({ ...x, [row.callsign]: { action: 'skip' } })) },
          ];
          const flagged = st.tone === 'warning';
          return (
            <li key={row.callsign} className={clsx('pl-improw', flagged && 'is-flagged', d.action === 'skip' && 'is-skipped')}>
              <Avatar name={row.callsign} src={row.photoPreviewUrl} size="md" decorative />
              <span className="pl-improw__names">
                <strong>{row.callsign}</strong>
                <span>{[row.firstName, row.lastName].filter(Boolean).join(' ') || '—'}</span>
              </span>
              <span className="pl-improw__group">{[row.group, row.vtxChannel].filter(Boolean).join(' · ') || ' '}</span>
              <span className={clsx('pl-improw__match', `is-${st.tone}`)}>{st.text}</span>
              <Menu
                label={t('Change what happens to {name}', { name: row.callsign })}
                placement="bottom-end"
                items={items}
                trigger={<IconButton icon="more" label={t('Change what happens to {name}', { name: row.callsign })} size="sm" />}
              />
            </li>
          );
        })}
      </ul>
      {hidden > 0 ? (
        <button type="button" className="pl-more" onClick={() => setShowAll(true)}>
          {sorted.slice(VISIBLE).every(({ row }) => row.match.kind === 'exact' || row.match.kind === 'external-id')
            ? t('+ {count} more · all matched to existing pilots', { count: hidden })
            : t('+ {count} more', { count: hidden })}
        </button>
      ) : null}
      <div className="pl-import__opts">
        {optionRows
          .filter((o) => o.show)
          .map((o) => (
            <div key={o.key} className="pl-import__opt">
              <Switch label={o.label} checked={opts[o.key]} onChange={(v) => setOpts((x) => ({ ...x, [o.key]: v }))} />
            </div>
          ))}
      </div>
      <div className="pl-import__actions">
        <Button variant="secondary" size="lg" onClick={discard}>
          {t('Cancel')}
        </Button>
        <Button variant="primary" size="lg" icon="check" loading={commit.isPending} disabled={importing === 0} onClick={() => commit.mutate(preview)} data-testid="import-commit">
          {t('{count, plural, one {Import # pilot} other {Import # pilots}}', { count: importing })}
        </Button>
      </div>
    </section>
  );
}

function rank({ row, d }: { row: ImportPilotRow; d: RowDecision }): number {
  if (d.action === 'link' && (row.match.kind === 'fuzzy' || row.match.kind === 'ambiguous')) return 0;
  if (d.action === 'create') return 1;
  if (d.action === 'skip') return 3;
  return 2;
}

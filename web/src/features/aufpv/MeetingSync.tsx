import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useMemo, useState, type ReactNode } from 'react';
import { api, ApiError } from '@/api';
import { useCurrentEvent } from '@/app/CurrentEvent';
import { t, tr } from '@/i18n';
import { Badge, Button, ButtonLink, Card, CardHeader, EmptyState, Field, Icon, SegmentedControl, Skeleton, TextInput, useConfirm, useToast } from '@/ui';
import { PLATFORM, usePlatform } from './api';
import { ago } from './lib';
import {
  changesLabel,
  filterMeetings,
  matchLabel,
  meetingDates,
  meetingWhen,
  todayISO,
  type MeetingFilter,
  type MeetingSetupListItem,
  meetingLabel,
  needsMeetingChoice,
  pickMeeting,
  useMeetingSetups,
  useMeetingSync,
  useMeetingSyncLive,
  type MeetingChange,
  type MeetingSyncPreview,
  type MeetingSyncState,
} from './meetingSync';

const errorText = (e: unknown) => (ApiError.is(e) ? e.userMessage : String(e));

/**
 * "Sync meeting from AUFPV": the club sets the meeting up once on AUFPV (pilots, classes, time-trial rounds
 * with seated heats) and one press here makes it ready to race. Once synced, changes from AUFPV wait here for
 * review, and late entries / scratches / rounds made at the field go back up on their own.
 */
export function MeetingSync({ headingLevel = 3 }: { headingLevel?: 2 | 3 }) {
  useMeetingSyncLive();
  const platform = usePlatform();
  const { eventId } = useCurrentEvent();
  const state = useMeetingSync(eventId);
  const [choosing, setChoosing] = useState(false);
  // The sync just done: shown as "Ready to race" until dismissed (the event switch would otherwise swap it out).
  const [ready, setReady] = useState<MeetingSyncState | null>(null);
  const linked = !!platform.data?.linked;
  const setups = useMeetingSetups(linked);
  // The club's AUFPV has no meeting setup (AUFPV today): nothing to offer unless this event is already synced.
  if (linked && setups.data?.unsupported && !state.data && !ready) return null;

  return (
    <Card as="section" id="meeting-sync" aria-labelledby="aufpv-meeting-sync-title" className="aufpv-card">
      <CardHeader
        id="aufpv-meeting-sync-title"
        headingLevel={headingLevel}
        title={t('Sync meeting from AUFPV')}
        subtitle={t('Set the meeting up once on AUFPV — pilots, classes and time-trial rounds with seated heats — then sync it here and race.')}
      />
      {platform.isPending ? (
        <Skeleton height={64} announce={t('Loading')} />
      ) : !linked ? (
        <EmptyState
          size="sm"
          icon="link"
          title={t('Connect AUFPV first')}
          description={t('Press “Connect AUFPV” under Publish online, then come back to pick your meeting.')}
          actions={
            <ButtonLink to="/settings/website" variant="secondary">
              {t('Sign in')}
            </ButtonLink>
          }
        />
      ) : ready ? (
        <ReadyView state={ready} onClose={() => setReady(null)} />
      ) : state.data && !choosing ? (
        <SyncedView state={state.data} onChooseAnother={() => setChoosing(true)} />
      ) : (
        <PickView
          onSynced={(st) => {
            setReady(st);
            setChoosing(false);
          }}
          onCancel={state.data ? () => setChoosing(false) : undefined}
        />
      )}
    </Card>
  );
}

function PickView({ onSynced, onCancel }: { onSynced: (st: MeetingSyncState) => void; onCancel?: () => void }) {
  const list = useMeetingSetups(true);
  const qc = useQueryClient();
  const toast = useToast();
  const { setEventId } = useCurrentEvent();
  const [chosen, setChosen] = useState<number | null>(null);
  // Came from “Choose another meeting” on a synced event: go straight to the list.
  const [showList, setShowList] = useState(!!onCancel);
  const [preview, setPreview] = useState<MeetingSyncPreview | null>(null);
  const picked = pickMeeting(list.data, chosen);
  const ask = needsMeetingChoice(list.data, picked);

  const previewM = useMutation({
    mutationFn: (id: number) => api.post<MeetingSyncPreview>(`${PLATFORM}/meeting-setups/${id}/preview`, {}),
    onSuccess: setPreview,
    onError: (e) =>
      toast({
        title: t('Couldn’t read that meeting'),
        description: errorText(e),
        tone: 'danger',
      }),
  });
  const sync = useMutation({
    mutationFn: (id: number) => api.post<MeetingSyncState>(`${PLATFORM}/meeting-setups/${id}/apply`, {}, { idempotencyKey: true }),
    onSuccess: (st) => {
      setPreview(null);
      onSynced(st);
      setEventId(st.eventId);
      void qc.invalidateQueries();
    },
    onError: (e) =>
      toast({
        title: t('The sync didn’t finish'),
        description: t('{error} Sync again to carry on from where it stopped.', { error: errorText(e) }),
        tone: 'danger',
      }),
  });

  if (list.isPending) return <Skeleton height={72} announce={t('Loading AUFPV meetings')} />;
  if (list.isError)
    return (
      <EmptyState
        size="sm"
        tone="danger"
        icon="warning"
        title={t('Couldn’t reach AUFPV')}
        description={errorText(list.error)}
        actions={<Button onClick={() => void list.refetch()}>{t('Try again')}</Button>}
      />
    );
  if (!picked && !(list.data?.meetings.length ?? 0))
    return (
      <EmptyState
        size="sm"
        icon="calendar"
        title={t('No meetings on AUFPV yet')}
        description={t('Set the meeting up on your club’s AUFPV page (Drone Dashboard → Meeting setup), then come back.')}
      />
    );

  const meetings = list.data?.meetings ?? [];
  return (
    <div className="aufpv-sync">
      {picked && !showList ? (
        <p className="aufpv-sync__pick">
          <span className="aufpv-muted">{t('Sync AUFPV meeting:')}</span> <strong>{meetingLabel(picked)}</strong>
          <span className="aufpv-muted">
            {' · '}
            {meetingDates(picked)}
            {picked.venue ? ` · ${picked.venue}` : ''} · {t('{count, plural, one {# pilot} other {# pilots}}', { count: picked.entrants ?? 0 })} · {t('{count, plural, one {# round} other {# rounds}}', { count: picked.rounds ?? 0 })}
          </span>{' '}
          {meetings.length > 1 ? (
            <button type="button" className="aufpv-inline-link" onClick={() => setShowList(true)}>
              {t('Choose another meeting')}
            </button>
          ) : null}
        </p>
      ) : (
        <MeetingPicker
          meetings={meetings}
          picked={picked}
          onPick={(id) => {
            setChosen(id);
            setPreview(null);
            setShowList(false);
          }}
        />
      )}
      {picked && ask ? (
        <div className="aufpv-sync__note" role="note">
          <Icon name="info" size="1em" />{' '}
          {t('The open event “{event}” is synced with “{remote}”. Syncing “{name}” makes its own event — two meetings are never mixed.', {
            event: list.data?.activeEventName,
            remote: list.data?.activeRemoteName,
            name: picked.name,
          })}{' '}
          <button type="button" className="aufpv-inline-link" onClick={() => setChosen(list.data?.activeRemoteEventId ?? null)}>
            {t('Use “{name}” instead', { name: list.data?.activeRemoteName })}
          </button>
        </div>
      ) : null}
      {preview ? <PreviewView preview={preview} /> : null}
      {picked ? (
        <div className="aufpv-sync__actions">
          {onCancel ? (
            <Button variant="plain" onClick={onCancel}>
              {t('Cancel')}
            </Button>
          ) : null}
          {!preview ? (
            <Button variant="secondary" onClick={() => previewM.mutate(picked.remoteEventId)} loading={previewM.isPending}>
              {t('Preview')}
            </Button>
          ) : null}
          <Button variant="primary" icon="download" onClick={() => sync.mutate(picked.remoteEventId)} loading={sync.isPending}>
            {picked.eventId ? t('Sync again') : ask ? t('Sync “{name}” as a new event', { name: picked.name }) : t('Sync')}
          </Button>
        </div>
      ) : null}
    </div>
  );
}

const filters = (): { value: MeetingFilter; label: string }[] => [
  { value: 'upcoming', label: t('Upcoming') },
  { value: 'past', label: t('Past') },
  { value: 'synced', label: t('Synced') },
  { value: 'all', label: t('All') },
];

/** The AUFPV event picker: search, dates and a group, then one row per meeting. */
function MeetingPicker({
  meetings,
  picked,
  onPick,
}: {
  meetings: MeetingSetupListItem[];
  picked: MeetingSetupListItem | undefined;
  onPick: (id: number) => void;
}) {
  const [search, setSearch] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [filter, setFilter] = useState<MeetingFilter>('upcoming');
  const today = todayISO();
  const shown = useMemo(() => filterMeetings(meetings, { search, from, to, filter, today }), [meetings, search, from, to, filter, today]);
  return (
    <div className="aufpv-picker">
      <div className="aufpv-picker__filters">
        <Field label={t('Find a meeting')}>
          <TextInput icon="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t('Name, club or venue')} type="search" />
        </Field>
        <Field label={t('From')} optional>
          <TextInput type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
        </Field>
        <Field label={t('To')} optional>
          <TextInput type="date" value={to} onChange={(e) => setTo(e.target.value)} />
        </Field>
      </div>
      <SegmentedControl label={t('Which meetings')} size="sm" options={filters()} value={filter} onChange={setFilter} />
      {shown.length === 0 ? (
        <p className="aufpv-muted aufpv-picker__none">
          {t('No meetings match.')}{' '}
          {filter !== 'all' ? (
            <button type="button" className="aufpv-inline-link" onClick={() => setFilter('all')}>
              {t('Show all meetings')}
            </button>
          ) : null}
        </p>
      ) : (
        <ul className="aufpv-picker__list" role="radiogroup" aria-label={t('AUFPV meetings')}>
          {shown.map((m) => {
            const when = meetingWhen(m, today);
            const sel = picked?.remoteEventId === m.remoteEventId;
            return (
              <li key={m.remoteEventId}>
                <button
                  type="button"
                  role="radio"
                  aria-checked={sel}
                  className={`aufpv-picker__item${sel ? ' is-selected' : ''}`}
                  onClick={() => onPick(m.remoteEventId)}
                >
                  <span className="aufpv-picker__name">
                    {m.name}
                    {m.current ? (
                      <Badge size="sm" tone="accent">
                        {t('Current')}
                      </Badge>
                    ) : null}
                    {when === 'today' ? (
                      <Badge size="sm" tone="live">
                        {t('Today')}
                      </Badge>
                    ) : when === 'past' ? (
                      <Badge size="sm" tone="neutral">
                        {t('Past')}
                      </Badge>
                    ) : null}
                  </span>
                  <span className="aufpv-picker__meta">
                    {meetingDates(m)}
                    {m.club ? ` · ${m.club}` : ''}
                    {m.venue ? ` · ${m.venue}` : ''}
                  </span>
                  <span className="aufpv-picker__meta">
                    {t('{count, plural, one {# pilot} other {# pilots}}', { count: m.entrants ?? 0 })} · {t('{count, plural, one {# round} other {# rounds}}', { count: m.rounds ?? 0 })}
                    {m.eventId ? (
                      <span className="aufpv-picker__synced">
                        {' · '}
                        <Icon name="link" size="1em" /> {m.eventName ? t('synced with {name}', { name: m.eventName }) : t('synced with an event')}
                      </span>
                    ) : null}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function PreviewView({ preview }: { preview: MeetingSyncPreview }) {
  const c = preview.counts ?? {};
  return (
    <div className="aufpv-preview" aria-label={t('What the sync does')}>
      <p className="aufpv-preview__summary">
        <Badge tone="accent">{preview.linked || preview.eventId ? t('Into “{name}”', { name: preview.eventName }) : t('New event “{name}”', { name: preview.eventName })}</Badge>
        <Badge tone="success">{t('{count, plural, one {# pilot} other {# pilots}}', { count: (c.pilots ?? 0) - (c.scratched ?? 0) })}</Badge>
        {c.byPlatformId || c.byCallsign ? (
          <Badge tone="neutral">{t('{count, plural, one {# already on file} other {# already on file}}', { count: (c.byPlatformId ?? 0) + (c.byCallsign ?? 0) })}</Badge>
        ) : null}
        {c.new ? <Badge tone="info">{t('{count, plural, one {# new pilot} other {# new pilots}}', { count: c.new })}</Badge> : null}
        <Badge tone="neutral">{t('{count, plural, one {# class} other {# classes}}', { count: preview.classes.length })}</Badge>
        <Badge tone="neutral">{t('{count, plural, one {# round} other {# rounds}}', { count: c.rounds ?? 0 })}</Badge>
      </p>
      {preview.changes?.length ? <ChangeList changes={preview.changes} label={t('What changes')} /> : null}
      {preview.warnings?.length ? (
        <ul className="aufpv-warnings" aria-label={t('Things to check')}>
          {preview.warnings.map((w, i) => (
            <li key={i}>
              <Icon name="warning" size="1em" /> {w}
            </li>
          ))}
        </ul>
      ) : null}
      <ol className="aufpv-sync__rounds" aria-label={t('Rounds')}>
        {preview.rounds.map((r, i) => (
          <li key={i}>
            <strong>{r.name}</strong>
            {r.class ? <span className="aufpv-muted"> · {r.class}</span> : null}
            <span className="aufpv-muted aufpv-small"> — {r.summary}</span>
            <span className="aufpv-sync__meta">
              {t('{count, plural, one {# round} other {# rounds}}', { count: r.creates > 1 ? r.creates : 1 })} · {r.heats}
            </span>
            {r.heatList?.length ? (
              <ul className="aufpv-sync__heats" aria-label={t('{name} heats', { name: r.name })}>
                {r.heatList.map((h) => (
                  <li key={h.name}>
                    <span className="aufpv-sync__heat-name">{h.name}</span>
                    {h.seats.map((s, j) => (
                      <span key={j} className="aufpv-seat">
                        {s.pilot}
                        {s.channel ? <span className="aufpv-muted"> · {s.channel}</span> : null}
                        {s.frequencyMHz ? <span className="aufpv-muted"> · {s.frequencyMHz} MHz</span> : null}
                      </span>
                    ))}
                  </li>
                ))}
              </ul>
            ) : null}
          </li>
        ))}
      </ol>
      <details className="aufpv-sync__pilots" open={preview.pilots.length <= 12}>
        <summary>{t('Pilots ({count})', { count: preview.pilots.length })}</summary>
        <table className="aufpv-pilots">
          <thead>
            <tr>
              <th scope="col">{t('Pilot')}</th>
              <th scope="col">{t('Class')}</th>
              <th scope="col">{t('Video')}</th>
              <th scope="col">{t('Channel')}</th>
              <th scope="col">{t('Here')}</th>
            </tr>
          </thead>
          <tbody>
            {preview.pilots.map((p) => {
              const b = matchLabel(p.match);
              return (
                <tr key={p.callsign} className={p.scratched ? 'is-scratched' : undefined}>
                  <td>{p.callsign}</td>
                  <td className="aufpv-muted">{p.class ?? '—'}</td>
                  <td>{p.video ?? '—'}</td>
                  <td>
                    {p.channel ? (
                      <>
                        {p.channel}
                        {p.band || p.frequencyMHz ? (
                          <span className="aufpv-muted aufpv-small">
                            {' '}
                            {[p.band, p.frequencyMHz ? `${p.frequencyMHz} MHz` : ''].filter(Boolean).join(' · ')}
                          </span>
                        ) : null}
                      </>
                    ) : (
                      '—'
                    )}
                  </td>
                  <td>
                    {p.scratched ? (
                      <Badge size="sm" tone="neutral">
                        {t('Scratched')}
                      </Badge>
                    ) : (
                      <Badge size="sm" tone={b.tone}>
                        {b.label}
                        {p.pilotName && p.pilotName !== p.callsign ? ` · ${p.pilotName}` : ''}
                      </Badge>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </details>
    </div>
  );
}

function ReadyView({ state, onClose }: { state: MeetingSyncState; onClose?: () => void }) {
  return (
    <div className="aufpv-ready" role="status">
      <Icon name="check-circle" className="aufpv-ready__icon" />
      <div>
        <p className="aufpv-ready__title">{state.ready.summary}</p>
        <p className="aufpv-muted">
          {t('“{name}” is synced', { name: state.remoteName })}
          {state.ready.firstRace ? <> · {t('next up: {race}', { race: state.ready.firstRace })}</> : null}
        </p>
        {state.skipped?.length ? <SkippedList notes={state.skipped} /> : null}
      </div>
      <div className="aufpv-ready__actions">
        <ButtonLink to="/" variant="primary" iconEnd="chevron-right">
          {t('Go to race day')}
        </ButtonLink>
        {onClose ? (
          <Button variant="plain" onClick={onClose}>
            {t('Done')}
          </Button>
        ) : null}
      </div>
    </div>
  );
}

function SkippedList({ notes }: { notes: string[] }) {
  return (
    <ul className="aufpv-warnings" aria-label={t('Left as it is')}>
      {notes.map((n, i) => (
        <li key={i}>
          <Icon name="info" size="1em" /> {n}
        </li>
      ))}
    </ul>
  );
}

function ChangeList({ changes, label }: { changes: MeetingChange[]; label: string }) {
  return (
    <ul className="aufpv-sync__changes" aria-label={label}>
      {changes.map((c, i) => (
        <li key={i} className={c.skipped ? 'is-skipped' : undefined}>
          <span>{c.description}</span>
          {c.skipped ? (
            <Badge size="sm" tone="warning">
              {t('Stays as it is')}
            </Badge>
          ) : null}
          {c.reason ? <span className="aufpv-muted aufpv-small">{c.reason}</span> : null}
        </li>
      ))}
    </ul>
  );
}

function SyncedView({ state, onChooseAnother }: { state: MeetingSyncState; onChooseAnother: () => void }) {
  const qc = useQueryClient();
  const toast = useToast();
  const confirm = useConfirm();
  const [review, setReview] = useState(false);
  const base = `/events/${state.eventId}/meeting-sync`;
  const refresh = () => void qc.invalidateQueries();
  const fail = (title: string) => (e: unknown) => toast({ title, description: errorText(e), tone: 'danger' });

  const apply = useMutation({
    mutationFn: () =>
      api.post<MeetingSyncState>(`${base}/apply`, {
        version: state.incoming?.version,
      }),
    onSuccess: () => {
      setReview(false);
      toast({ title: t('Changes from AUFPV applied'), tone: 'success' });
      refresh();
    },
    onError: fail(t('Couldn’t apply the changes')),
  });
  const check = useMutation({
    mutationFn: () => api.post<MeetingSyncState>(`${base}/check`, {}),
    onSuccess: refresh,
    onError: fail(t('Couldn’t reach AUFPV')),
  });
  const resync = useMutation({
    mutationFn: () => api.post<MeetingSyncState>(`${PLATFORM}/meeting-setups/${state.remoteEventId}/apply`, {}, { idempotencyKey: true }),
    onSuccess: refresh,
    onError: fail(t('The sync didn’t finish')),
  });
  const resolve = useMutation({
    mutationFn: (keep: 'mine' | 'aufpv') => api.post<MeetingSyncState>(`${base}/resolve`, { keep }),
    onSuccess: refresh,
    onError: fail(t('Couldn’t settle it')),
  });
  const stop = async () => {
    const ok = await confirm({
      title: t('Stop syncing this meeting?'),
      description: t('Nothing here is deleted. Changes no longer go to or come from AUFPV until you sync it again.'),
      confirmLabel: t('Stop syncing'),
      destructive: true,
    });
    if (!ok) return;
    try {
      await api.del(base);
      refresh();
    } catch (e) {
      fail(t('Couldn’t stop syncing'))(e);
    }
  };
  const incoming = state.incoming;

  return (
    <div className="aufpv-sync">
      <div className="aufpv-sync__head">
        <div>
          <p className="aufpv-sync__pick">
            <Icon name="link" size="1em" /> {tr('Synced with <b>{name}</b>', { b: (c: ReactNode) => <strong>{c}</strong>, name: state.remoteName })}
            <span className="aufpv-muted"> · {t('AUFPV version {version}', { version: state.version })}</span>
          </p>
          <p className="aufpv-muted aufpv-small">
            {state.ready.summary}
            {state.checkedAt ? ` · ${t('checked {ago}', { ago: ago(state.checkedAt) })}` : ''}
          </p>
        </div>
        <div className="aufpv-sync__actions">
          <Button size="sm" variant="plain" icon="refresh" onClick={() => check.mutate()} loading={check.isPending}>
            {t('Check now')}
          </Button>
          <Button size="sm" variant="secondary" onClick={() => resync.mutate()} loading={resync.isPending}>
            {t('Sync again')}
          </Button>
        </div>
      </div>

      {state.applying ? (
        <div className="aufpv-sync__note is-warning" role="alert">
          <Icon name="warning" size="1em" /> {t('The last sync was cut off part-way. Sync again to finish it — nothing is doubled up.')}
        </div>
      ) : null}

      {state.conflict ? (
        <div className="aufpv-sync__conflict" role="alert">
          <p>
            <Icon name="warning" size="1em" /> {state.conflict.message}
          </p>
          <div className="aufpv-sync__actions">
            <Button size="sm" variant="secondary" onClick={() => resolve.mutate('aufpv')} loading={resolve.isPending && resolve.variables === 'aufpv'}>
              {t('Use AUFPV’s version')}
            </Button>
            <Button size="sm" variant="primary" onClick={() => resolve.mutate('mine')} loading={resolve.isPending && resolve.variables === 'mine'}>
              {t('Keep mine')}
            </Button>
          </div>
        </div>
      ) : null}

      {incoming && incoming.changes.length ? (
        <div className="aufpv-sync__incoming">
          <p>
            <Badge tone="accent">{changesLabel(incoming.changes.length)}</Badge>
            {incoming.updatedBy ? <span className="aufpv-muted aufpv-small"> {t('by {name}', { name: incoming.updatedBy })}</span> : null}{' '}
            {!review ? (
              <button type="button" className="aufpv-inline-link" onClick={() => setReview(true)}>
                {t('Review & apply')}
              </button>
            ) : null}
          </p>
          {review ? (
            <>
              <ChangeList changes={incoming.changes} label={t('Changes from AUFPV')} />
              <div className="aufpv-sync__actions">
                <Button size="sm" variant="plain" onClick={() => setReview(false)}>
                  {t('Later')}
                </Button>
                <Button size="sm" variant="primary" icon="check" onClick={() => apply.mutate()} loading={apply.isPending}>
                  {t('{count, plural, one {Apply change} other {Apply changes}}', { count: incoming.changes.length })}
                </Button>
              </div>
            </>
          ) : null}
        </div>
      ) : null}

      {state.pendingChanges.length ? (
        <div className="aufpv-sync__pending">
          <p className="aufpv-muted aufpv-small">
            {t('{count, plural, one {# change} other {# changes}} from the field going up to AUFPV (sent when there’s internet)', { count: state.pendingChanges.length })}
          </p>
          <ChangeList changes={state.pendingChanges} label={t('Changes from the field')} />
        </div>
      ) : null}

      {state.lastError ? (
        <p className="aufpv-error" role="alert">
          {state.lastError}
        </p>
      ) : null}
      {state.skipped?.length ? <SkippedList notes={state.skipped} /> : null}

      <p className="aufpv-sync__footer">
        <button type="button" className="aufpv-inline-link" onClick={onChooseAnother}>
          {t('Choose another meeting')}
        </button>
        <span aria-hidden="true"> · </span>
        <button type="button" className="aufpv-inline-link" onClick={() => void stop()}>
          {t('Stop syncing')}
        </button>
      </p>
    </div>
  );
}

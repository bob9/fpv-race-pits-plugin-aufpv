import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState, type ReactNode } from 'react';
import { api, ApiError } from '@/api';
import { useCurrentEvent } from '@/app/CurrentEvent';
import { t } from '@/i18n';
import {
  Badge,
  Button,
  ButtonLink,
  Card,
  CardHeader,
  EmptyState,
  Icon,
  IconButton,
  Select,
  Skeleton,
  Spinner,
  Stat,
  StatGroup,
  Switch,
  TextInput,
  useConfirm,
  useToast,
  type IconName,
} from '@/ui';
import {
  aufpvKeys,
  PLATFORM,
  useEventLinks,
  usePlatform,
  useQueue,
  useRemoteEvents,
  type EventPlatformLink,
  type OAuthStart,
  type Platform,
  type SyncQueueItem,
} from './api';
import { ago, formatBytes, hostOf, kindLabel, platformLine, queueBadge, stateLabel, stateTone, summarizeQueue } from './lib';

/** Re-render every `ms` so relative times ("synced 4 s ago") stay true. */
function useNow(ms = 1000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), ms);
    return () => window.clearInterval(timer);
  }, [ms]);
  return now;
}

/** A link styled as a Button that opens in a new tab (ButtonLink is for in-app routes). */
function ExternalButton({ href, variant, icon, iconEnd, children }: { href: string; variant: 'plain' | 'secondary'; icon?: IconName; iconEnd?: IconName; children: ReactNode }) {
  return (
    <a className={`ui-button ui-button--${variant} ui-button--md`} href={href} target="_blank" rel="noreferrer">
      <span className="ui-button__content">
        {icon ? <Icon name={icon} className="ui-button__icon" /> : null}
        <span className="ui-button__label">{children}</span>
        {iconEnd ? <Icon name={iconEnd} className="ui-button__icon" /> : null}
      </span>
    </a>
  );
}

/** Publish online: the AUFPV link (sign in / unlink), your own fpv-race-pits website, and the offline queue. */
export function PublishOnline() {
  const p = usePlatform();
  return (
    <section className="aufpv-section" aria-labelledby="aufpv-online-title">
      <div className="aufpv-section__head">
        <h2 className="aufpv-h2" id="aufpv-online-title">
          {t('Publish online')}
        </h2>
        <p className="aufpv-muted">{t('Laps, results, brackets and video links queue up offline and send in order when the connection returns.')}</p>
      </div>
      <Card padding="none" className="aufpv-links">
        {p.isPending ? (
          <div className="aufpv-link" aria-busy="true">
            <Skeleton variant="circle" width={10} height={10} />
            <div className="aufpv-link__text">
              <Skeleton variant="text" width="30%" />
              <Skeleton variant="text" width="60%" />
            </div>
            <Skeleton width="9rem" height="2.5rem" />
          </div>
        ) : p.isError ? (
          <EmptyState
            size="sm"
            icon="cloud"
            tone="danger"
            title={t('Couldn’t load the AUFPV link')}
            description={ApiError.is(p.error) ? p.error.userMessage : undefined}
            actions={
              <Button variant="secondary" icon="refresh" onClick={() => void p.refetch()}>
                {t('Try again')}
              </Button>
            }
          />
        ) : (
          <>
            <AufpvRow platform={p.data} />
            {!p.data.linked && !p.data.websiteAvailable ? <AufpvKeyRow /> : null}
          </>
        )}
        <ServerModeRow />
      </Card>
      {p.data?.linked ? (
        <>
          <SyncCard platform={p.data} />
          <MeetingCard />
        </>
      ) : null}
    </section>
  );
}

function AufpvRow({ platform }: { platform: Platform }) {
  const qc = useQueryClient();
  const toast = useToast();
  const confirm = useConfirm();
  const now = useNow();
  const [started, setStarted] = useState<OAuthStart | null>(null);
  const [blocked, setBlocked] = useState(false);

  const refresh = () => {
    void qc.invalidateQueries({ queryKey: aufpvKeys.all });
  };
  const start = useMutation({
    mutationFn: () => api.post<OAuthStart>(`${PLATFORM}/link`, undefined, { idempotencyKey: true }),
    onSuccess: () => refresh(),
  });
  const unlink = useMutation({
    mutationFn: () => api.del(`${PLATFORM}/link`),
    onSuccess: () => {
      setStarted(null);
      toast({ title: t('Unlinked from AUFPV'), description: t('Everything still works here. Your club admin can revoke this computer’s key on AUFPV.') });
      refresh();
    },
    onError: (e) => toast({ title: t('Couldn’t unlink'), description: ApiError.is(e) ? e.userMessage : undefined, tone: 'danger' }),
  });

  // The sign-in finished in the other tab: stop waiting.
  useEffect(() => {
    if (platform.linked && started) {
      setStarted(null);
      toast({ title: t('Linked to {club}', { club: platform.account?.clubName ?? 'AUFPV' }), description: t('Results now publish to your club page.'), tone: 'success' });
    }
  }, [platform.linked, platform.account?.clubName, started, toast]);

  const signIn = () => {
    // Open the tab inside the click (popup blockers), then point it at AUFPV once we have the URL.
    // When the club website already has AUFPV the laptop just takes that connection: no tab at all.
    const win = platform.websiteAvailable ? null : window.open('', '_blank');
    setBlocked(false);
    start.mutate(undefined, {
      onSuccess: (s) => {
        if (s.linked) {
          win?.close();
          toast({ title: t('Connected to AUFPV'), description: t('Through your club website: nothing else to set up on this laptop.'), tone: 'success' });
          return;
        }
        if (!win) {
          setStarted(s);
          setBlocked(true);
          return;
        }
        setStarted(s);
        if (win && !win.closed) win.location.href = s.authorizeUrl;
        else setBlocked(true);
      },
      onError: (e) => {
        win?.close();
        toast({ title: t('Couldn’t start AUFPV sign-in'), description: ApiError.is(e) ? e.userMessage : undefined, tone: 'danger' });
      },
    });
  };

  const st = platform.status;
  const waiting = !platform.linked && (started !== null || start.isPending);
  const name = platform.linked && platform.account?.clubName ? t('AUFPV · {club}', { club: platform.account.clubName }) : 'AUFPV';
  return (
    <div className="aufpv-link" data-testid="aufpv-row">
      <span className={`aufpv-status-dot aufpv-status-dot--${st.state}`} aria-hidden="true" />
      <div className="aufpv-link__text">
        <span className="aufpv-link__name">
          {name}
          <Badge tone={stateTone(st.state)} size="sm" dot>
            {stateLabel(st.state)}
          </Badge>
        </span>
        <span className="aufpv-muted aufpv-link__sub" aria-live="polite">
          {waiting ? (
            <>
              <Spinner size={14} label={null} /> {t('Finish signing in and choose your club in the other tab…')}
            </>
          ) : (
            platformLine(platform, now)
          )}
        </span>
        {blocked && started ? (
          <a className="aufpv-inline-link" href={started.authorizeUrl} target="_blank" rel="noreferrer">
            {t('Your browser blocked the new tab — open AUFPV sign-in')} <Icon name="external" size="0.9em" />
          </a>
        ) : null}
      </div>
      <div className="aufpv-link__actions">
        {platform.linked ? (
          <>
            {platform.account?.siteUrl ? (
              <ExternalButton href={platform.account.siteUrl} variant="plain" icon="external">
                {hostOf(platform.account.siteUrl)}
              </ExternalButton>
            ) : null}
            <ButtonLink to="/settings/website#aufpv-clubs" variant="secondary">
              {(platform.clubs ?? 0) > 1 ? t('Your {count} clubs', { count: platform.clubs ?? 0 }) : t('Add a club')}
            </ButtonLink>
            <Button
              variant="secondary"
              loading={unlink.isPending}
              onClick={() =>
                void confirm({
                  title: t('Unlink from AUFPV?'),
                  description:
                    platform.via === 'club-website'
                      ? t('This laptop stops using your club website’s AUFPV connection. The website keeps it. Press Connect AUFPV to use it again.')
                      : (platform.clubs ?? 0) > 1
                        ? t('This computer forgets the laptop keys of all {count} clubs and stops publishing. Unsent updates are dropped. Nothing on this computer is deleted. To drop one club, use Your AUFPV clubs.', {
                            count: platform.clubs ?? 0,
                          })
                        : t('This computer forgets its laptop key and stops publishing. Unsent updates are dropped. Nothing on this computer is deleted.'),
                  confirmLabel: t('Unlink'),
                  destructive: true,
                }).then((ok) => ok && unlink.mutate())
              }
            >
              {t('Unlink')}
            </Button>
          </>
        ) : waiting ? (
          <Button variant="secondary" onClick={() => setStarted(null)} disabled={start.isPending}>
            {t('Cancel')}
          </Button>
        ) : (
          <Button variant="primary" icon="link" onClick={signIn} loading={start.isPending}>
            {st.state === 'error' ? t('Connect again') : t('Connect AUFPV')}
          </Button>
        )}
      </div>
    </div>
  );
}

/**
 * The other way in: paste the club's AUFPV key (one field). The AUFPV address is the AUFPV platform unless set under
 * Advanced (testing or another AUFPV). A laptop connected to a club website doesn't need this: the website sends.
 */
export function AufpvKeyRow() {
  const qc = useQueryClient();
  const toast = useToast();
  const [key, setKey] = useState('');
  const [site, setSite] = useState('');
  const [advanced, setAdvanced] = useState(false);
  const save = useMutation({
    mutationFn: () => api.patch<Platform>(PLATFORM, { settings: { laptopKey: key.trim(), ...(site.trim() ? { siteUrl: site.trim() } : {}) } }),
    onSuccess: (p) => {
      qc.setQueryData(aufpvKeys.detail('aufpv'), p);
      void qc.invalidateQueries({ queryKey: aufpvKeys.all });
      setKey('');
      toast({
        title: p.account?.clubName ? t('Connected to {club} on AUFPV', { club: p.account.clubName }) : t('Connected to AUFPV'),
        description: 'Results will be sent automatically.',
        tone: 'success',
      });
    },
    onError: (e) => toast({ title: t('Couldn’t connect to AUFPV'), description: ApiError.is(e) ? e.userMessage : undefined, tone: 'danger' }),
  });
  const ok = /^ddi_\S{16,}$/.test(key.trim());
  return (
    <form
      className="aufpv-link aufpv-keyrow"
      onSubmit={(e) => {
        e.preventDefault();
        if (ok) save.mutate();
      }}
    >
      <div className="aufpv-link__text">
        <label className="aufpv-link__name" htmlFor="aufpv-key">
          {t('Your AUFPV key')}
        </label>
        <TextInput
          id="aufpv-key"
          type="password"
          autoComplete="off"
          placeholder="ddi_…"
          value={key}
          onChange={(e) => setKey(e.target.value)}
        />
        <span className="aufpv-muted aufpv-link__sub">{t('On your club’s AUFPV site go to Live → Live Timing, open the Connect a laptop tab, expand ‘Existing installs / advanced setup’ and click Create key. It starts with ddi_.')}</span>
        {advanced ? (
          <>
            <label className="aufpv-muted" htmlFor="aufpv-site">
              {t('AUFPV address (only for testing or another AUFPV)')}
            </label>
            <TextInput id="aufpv-site" placeholder="https://aufpv.org.au" value={site} onChange={(e) => setSite(e.target.value)} />
          </>
        ) : (
          <button type="button" className="aufpv-inline-link" onClick={() => setAdvanced(true)}>
            {t('Advanced')}
          </button>
        )}
      </div>
      <div className="aufpv-link__actions">
        <Button type="submit" variant="secondary" disabled={!ok} loading={save.isPending}>
          {t('Connect with key')}
        </Button>
      </div>
    </form>
  );
}

function ServerModeRow() {
  return (
    <div className="aufpv-link">
      <span className="aufpv-status-dot aufpv-status-dot--linked" aria-hidden="true" />
      <div className="aufpv-link__text">
        <span className="aufpv-link__name">{t('fpv-race-pits website (server mode)')}</span>
        <span className="aufpv-muted aufpv-link__sub">{t('Your own copy of this app, running as a public website. Preview what visitors see.')}</span>
      </div>
      <div className="aufpv-link__actions">
        <ExternalButton href="/site" variant="secondary" iconEnd="external">
          {t('Open')}
        </ExternalButton>
      </div>
    </div>
  );
}

function SyncCard({ platform }: { platform: Platform }) {
  const q = useQueue(true);
  const qc = useQueryClient();
  const toast = useToast();
  const now = useNow(5000);
  const { eventId } = useCurrentEvent();
  const items = q.data?.items ?? [];
  const sum = summarizeQueue(items);

  const invalidate = () => void qc.invalidateQueries({ queryKey: aufpvKeys.all });
  const fail = (title: string) => (e: unknown) => toast({ title, description: ApiError.is(e) ? e.userMessage : undefined, tone: 'danger' });
  const push = useMutation({
    mutationFn: () => api.post(`${PLATFORM}/push`, eventId ? { eventId, mode: 'full' } : { mode: 'full' }, { idempotencyKey: true }),
    onSuccess: () => {
      toast({ title: t('Sending to AUFPV'), description: t('The whole meeting goes up now.'), tone: 'success' });
      invalidate();
    },
    onError: fail(t('Couldn’t send')),
  });
  const retry = useMutation({ mutationFn: (id: string) => api.post(`${PLATFORM}/queue/${id}/retry`), onSuccess: invalidate, onError: fail(t('Couldn’t retry')) });
  const drop = useMutation({ mutationFn: (id: string) => api.del(`${PLATFORM}/queue/${id}`), onSuccess: invalidate, onError: fail(t('Couldn’t remove it')) });
  const patch = useMutation({
    mutationFn: (body: Partial<Pick<Platform, 'enabled'>> & { settings?: Record<string, unknown> }) => api.patch<Platform>(PLATFORM, body, { ifMatch: true }),
    onSuccess: (p) => qc.setQueryData(aufpvKeys.detail('aufpv'), p),
    onError: fail(t('Couldn’t save that')),
  });
  const recent = items.slice(0, 8);

  return (
    <Card as="section" aria-labelledby="aufpv-sync-title" className="aufpv-card">
      <CardHeader
        id="aufpv-sync-title"
        title={t('Sync')}
        subtitle={platform.status.lastError && platform.status.state !== 'linked' ? platform.status.lastError : t('Changes go up a second after they happen.')}
        actions={
          <Button variant="secondary" icon="upload" loading={push.isPending} onClick={() => push.mutate()} disabled={!platform.enabled}>
            {t('Send now')}
          </Button>
        }
      />
      <StatGroup label={t('Sync queue')}>
        <Stat label={t('Waiting')} value={sum.waiting} size="sm" emphasis={sum.waiting ? 'accent' : 'none'} />
        <Stat label={t('Failed')} value={sum.failed} size="sm" tone={sum.failed ? 'negative' : 'neutral'} />
        <Stat label={t('Last sync')} value={platform.status.lastSyncAt ? ago(platform.status.lastSyncAt, now) : '—'} size="sm" />
      </StatGroup>
      {platform.videoLinks?.summary ? <p className="aufpv-muted aufpv-small">▶ {platform.videoLinks.summary}</p> : null}
      <div className="aufpv-toggles">
        <Switch
          label={t('Publish automatically')}
          description={t('Off: nothing goes up until you press Send now')}
          checked={platform.settings.autoPush !== false}
          onChange={(v) => patch.mutate({ settings: { autoPush: v } })}
        />
        <Switch label={t('Publishing on')} description={t('Pause all uploads without unlinking')} checked={platform.enabled} onChange={(v) => patch.mutate({ enabled: v })} />
      </div>
      {q.isPending ? (
        <Skeleton variant="text" lines={3} />
      ) : q.isError ? (
        <p className="aufpv-error" role="alert">
          {t('Couldn’t load the queue.')}{' '}
          <button className="aufpv-text-button" onClick={() => void q.refetch()}>
            {t('Try again')}
          </button>
        </p>
      ) : recent.length === 0 ? (
        <p className="aufpv-muted">{t('Nothing sent yet — the next change on this computer goes up automatically.')}</p>
      ) : (
        <ul className="aufpv-queue" aria-label={t('Recent uploads')}>
          {recent.map((it) => (
            <QueueRow key={it.id} it={it} now={now} onRetry={() => retry.mutate(it.id)} onDrop={() => drop.mutate(it.id)} />
          ))}
        </ul>
      )}
    </Card>
  );
}

function QueueRow({ it, now, onRetry, onDrop }: { it: SyncQueueItem; now: number; onRetry: () => void; onDrop: () => void }) {
  const b = queueBadge(it);
  const when = it.status === 'sent' ? (it.sentAt ?? it.updatedAt) : it.createdAt;
  const label = it.description ?? kindLabel(it.kind);
  return (
    <li className="aufpv-queue__row">
      <div className="aufpv-queue__text">
        <span className="aufpv-queue__title">{label}</span>
        <span className="aufpv-muted aufpv-small">
          {ago(when, now)}
          {it.sizeBytes ? ` · ${formatBytes(it.sizeBytes)}` : ''}
          {it.attempts > 1 ? ` · ${t('{count, plural, one {# try} other {# tries}}', { count: it.attempts })}` : ''}
          {it.lastError && it.status !== 'sent' ? ` · ${it.lastError}` : ''}
        </span>
      </div>
      <Badge tone={b.tone} size="sm">
        {b.label}
      </Badge>
      {it.status === 'failed' || (it.status === 'pending' && it.lastError) ? (
        <IconButton icon="refresh" label={t('Retry {label}', { label })} size="sm" onClick={onRetry} />
      ) : null}
      {it.status !== 'sent' && it.status !== 'sending' ? <IconButton icon="trash" label={t('Remove {label}', { label })} size="sm" onClick={onDrop} /> : null}
    </li>
  );
}

/** Which AUFPV meeting this event is (and whether it publishes automatically). */
function MeetingCard() {
  const { eventId, event } = useCurrentEvent();
  const remote = useRemoteEvents(true);
  const links = useEventLinks(eventId);
  const qc = useQueryClient();
  const toast = useToast();
  const link = links.data?.find((l) => l.platformId === 'aufpv');

  const save = useMutation({
    mutationFn: (l: EventPlatformLink) => api.put<EventPlatformLink>(`/events/${eventId}/platform-links`, l),
    onSuccess: () => void qc.invalidateQueries({ queryKey: aufpvKeys.custom('event-links', eventId) }),
    onError: (e) => toast({ title: t('Couldn’t save the meeting'), description: ApiError.is(e) ? e.userMessage : undefined, tone: 'danger' }),
  });

  if (!eventId) {
    return (
      <Card className="aufpv-card">
        <EmptyState size="sm" icon="calendar" title={t('No event yet')} description={t('Create an event to choose which AUFPV meeting it publishes to.')} />
      </Card>
    );
  }
  const options = [
    { value: '', label: t('Its own meeting (named after this event)') },
    ...(remote.data ?? []).map((m) => ({ value: m.remoteEventId, label: m.current ? t('{name} · live', { name: m.name }) : m.name })),
  ];
  const value = link?.remoteEventId ?? '';
  const pick = (id: string) => {
    const m = remote.data?.find((r) => r.remoteEventId === id);
    save.mutate({ platformId: 'aufpv', remoteEventId: id || null, remoteName: m?.name ?? '', autoPush: link?.autoPush ?? true, visible: true });
  };
  return (
    <Card as="section" aria-labelledby="aufpv-meeting-title" className="aufpv-card">
      <CardHeader id="aufpv-meeting-title" title={t('Meeting on AUFPV')} subtitle={event ? t('Where “{name}” shows on your club page.', { name: event.name }) : undefined} />
      {remote.isPending || links.isPending ? (
        <Skeleton height="2.75rem" />
      ) : remote.isError ? (
        <p className="aufpv-error" role="alert">
          {ApiError.is(remote.error) ? remote.error.userMessage : t('Couldn’t reach AUFPV.')}{' '}
          <button className="aufpv-text-button" onClick={() => void remote.refetch()}>
            {t('Try again')}
          </button>
        </p>
      ) : (
        <div className="aufpv-meeting">
          <label className="aufpv-field-label" htmlFor="aufpv-meeting">
            {t('AUFPV meeting')}
          </label>
          <Select id="aufpv-meeting" options={options} value={value} onValueChange={pick} disabled={save.isPending} />
          <Switch
            label={t('Publish this event automatically')}
            checked={link?.autoPush ?? true}
            onChange={(v) => save.mutate({ platformId: 'aufpv', remoteEventId: link?.remoteEventId ?? null, remoteName: link?.remoteName ?? '', autoPush: v, visible: true })}
          />
        </div>
      )}
    </Card>
  );
}

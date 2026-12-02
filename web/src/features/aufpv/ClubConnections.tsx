import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { api, ApiError } from '@/api';
import { t } from '@/i18n';
import { Badge, Button, Card, CardHeader, EmptyState, Icon, Skeleton, Spinner, useConfirm, useToast } from '@/ui';
import { useAccount } from '@/features/account/api';
import { SiteSignIn } from '@/features/account/SiteSignIn';
import { AufpvKeyRow } from './PublishOnline';
import { aufpvKeys, PLATFORM, useClubs, usePlatform, type AufpvClub, type OAuthStart } from './api';

const hostOf = (u: string) => u.replace(/^https?:\/\//, '').replace(/\/.*$/, '');
const errorText = (e: unknown) => (ApiError.is(e) ? e.userMessage : undefined);

/** A sign-in waiting in another tab: what the clubs looked like when it started (id → linkedAt). */
interface Waiting {
  start: OAuthStart | null;
  before: Record<string, string>;
  blocked: boolean;
}

/**
 * Your AUFPV clubs: AUFPV's sign-in gives this laptop a key for one club, so someone who runs events for several
 * clubs connects each of them. One club is live (results, remote control and lap corrections go there): the club the
 * open event belongs to. Each club can be disconnected on its own.
 */
export function ClubConnectionsCard({ headingLevel = 2 }: { headingLevel?: 2 | 3 }) {
  const qc = useQueryClient();
  const toast = useToast();
  const confirm = useConfirm();
  const platform = usePlatform();
  const signIn = useAccount().data?.sites.find((s) => s.id === 'aufpv');
  const [waiting, setWaiting] = useState<Waiting | null>(null);
  const clubs = useClubs(!!platform.data, !!waiting);
  const list = clubs.data?.clubs ?? [];
  const openClub = clubs.data?.openEventClub;
  const openTied = !!openClub && list.some((c) => c.id === openClub);

  const refresh = () => void qc.invalidateQueries({ queryKey: aufpvKeys.all });
  const start = useMutation({
    mutationFn: (another: boolean) => api.post<OAuthStart>(`${PLATFORM}/link${another ? '?another=true' : ''}`, undefined, { idempotencyKey: true }),
  });
  const activate = useMutation({
    mutationFn: (c: AufpvClub) => api.post(`${PLATFORM}/clubs/${encodeURIComponent(c.id)}/activate`),
    onSuccess: (_, c) => {
      refresh();
      toast({
        title: t('{club} is live', { club: c.clubName }),
        description: t('Results from this laptop now go to {site}.', {
          site: hostOf(c.siteUrl),
        }),
        tone: 'success',
      });
    },
    onError: (e) =>
      toast({
        title: t('Couldn’t switch clubs'),
        description: errorText(e),
        tone: 'danger',
      }),
  });
  const remove = useMutation({
    mutationFn: (c: AufpvClub) => api.del(`${PLATFORM}/clubs/${encodeURIComponent(c.id)}`),
    onSuccess: (_, c) => {
      refresh();
      toast({
        title: t('Disconnected {club}', { club: c.clubName }),
        description: t('Your club’s admin can also remove this laptop’s key on AUFPV.'),
      });
    },
    onError: (e) =>
      toast({
        title: t('Couldn’t disconnect'),
        description: errorText(e),
        tone: 'danger',
      }),
  });

  // The sign-in finished in the other tab: a club appeared, or one was connected again.
  useEffect(() => {
    if (!waiting || !clubs.data) return;
    const done = clubs.data.clubs.find((c) => waiting.before[c.id] === undefined || (c.linkedAt ?? '') !== waiting.before[c.id]);
    if (!done) return;
    setWaiting(null);
    refresh();
    toast({
      title: t('Connected to {club}', { club: done.clubName }),
      description: t('Its upcoming events are on Events, under Your clubs.'),
      tone: 'success',
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clubs.data, waiting]);

  const connect = () => {
    const another = list.length > 0;
    // Open the tab inside the click (popup blockers); a laptop whose club website has AUFPV needs no tab at all.
    const win = !another && platform.data?.websiteAvailable ? null : window.open('', '_blank');
    const before = Object.fromEntries(list.map((c) => [c.id, c.linkedAt ?? '']));
    setWaiting({ start: null, before, blocked: false });
    start.mutate(another, {
      onSuccess: (s) => {
        if (s.linked) {
          win?.close();
          setWaiting(null);
          refresh();
          toast({
            title: t('Connected to AUFPV'),
            description: t('Through your club website: nothing else to set up on this laptop.'),
            tone: 'success',
          });
          return;
        }
        const ok = !!win && !win.closed;
        if (ok) win.location.href = s.authorizeUrl;
        setWaiting({ start: s, before, blocked: !ok });
      },
      onError: (e) => {
        win?.close();
        setWaiting(null);
        toast({
          title: t('Couldn’t start AUFPV sign-in'),
          description: errorText(e),
          tone: 'danger',
        });
      },
    });
  };

  const disconnect = (c: AufpvClub) => {
    const others = list.filter((x) => x.id !== c.id);
    const description = !c.live
      ? t('This laptop forgets its key for {club}. Events set up from it stay here: connect the club again to carry on sending them.', { club: c.clubName })
      : others.length > 0
        ? t('Results from this laptop go to {next} instead. Events set up from {club} stay here: connect it again to carry on sending them.', {
            club: c.clubName,
            next: others[0]!.clubName,
          })
        : t('This laptop stops sending to AUFPV and drops updates it hasn’t sent. Nothing on this laptop is deleted.');
    void confirm({
      title: t('Disconnect {club}?', { club: c.clubName }),
      description,
      confirmLabel: t('Disconnect'),
      destructive: true,
    }).then((ok) => ok && remove.mutate(c));
  };

  return (
    <Card as="section" id="aufpv-clubs" aria-labelledby="aufpv-clubs-title" className="aufpv-card aufpv-clubs">
      <CardHeader
        id="aufpv-clubs-title"
        headingLevel={headingLevel}
        title={t('Your AUFPV clubs')}
        subtitle={t('Connect every club you run events for. The club of the event you have open gets its results, lap corrections and remote control.')}
      />
      {signIn && (signIn.available || signIn.signedIn || signIn.pending) ? (
        // Sign in with AUFPV: one sign-in, every club you pick (national and local). Keys stay below.
        <div className="aufpv-clubs__signin" data-testid="aufpv-signin">
          <SiteSignIn site={signIn} />
        </div>
      ) : null}
      {platform.isPending || (platform.data && clubs.isPending) ? (
        <Skeleton height={64} announce={t('Loading')} />
      ) : list.length === 0 && !waiting ? (
        <EmptyState
          size="sm"
          icon="link"
          title={t('Connect your AUFPV club')}
          description={t('Sign in to AUFPV and pick a club you’re an admin of. Run events for more than one club? Connect each of them.')}
          actions={
            <Button variant="primary" icon="link" onClick={connect} loading={start.isPending}>
              {t('Connect AUFPV')}
            </Button>
          }
        />
      ) : null}
      {list.length === 0 && !waiting && !platform.isPending ? (
        // Or with the club's key, made on its AUFPV site: no browser sign-in on this laptop.
        <details className="aufpv-clubs__key">
          <summary>{t('Or connect with your club’s key')}</summary>
          <AufpvKeyRow />
        </details>
      ) : null}
      {platform.isPending || (platform.data && clubs.isPending) || (list.length === 0 && !waiting) ? null : (
        <>
          {list.length > 0 ? (
            <ul className="aufpv-clubs__list" aria-label={t('Connected clubs')}>
              {list.map((c) => (
                <li key={c.id} className="aufpv-link">
                  <span className={`aufpv-status-dot aufpv-status-dot--${c.live ? 'linked' : 'idle'}`} aria-hidden="true" />
                  <div className="aufpv-link__text">
                    <span className="aufpv-link__name">
                      {c.clubName}
                      {c.live ? (
                        <Badge tone="success" size="sm" dot>
                          {t('Live')}
                        </Badge>
                      ) : null}
                    </span>
                    <span className="aufpv-muted aufpv-link__sub">
                      {hostOf(c.siteUrl)}
                      {c.via === 'club-website' ? ` · ${t('through your club website')}` : ''}
                      {c.via === 'sign-in' ? ` · ${t('signed in')}` : ''}
                      {openClub === c.id && clubs.data?.openEventName ? ` · ${t('“{event}” is this club’s', { event: clubs.data.openEventName })}` : ''}
                    </span>
                  </div>
                  <div className="aufpv-link__actions">
                    {c.live ? null : openTied ? (
                      <span className="aufpv-muted aufpv-clubs__hint">{t('Goes live when you open one of its events')}</span>
                    ) : (
                      <Button size="sm" variant="secondary" loading={activate.isPending && activate.variables?.id === c.id} onClick={() => activate.mutate(c)}>
                        {t('Make live')}
                      </Button>
                    )}
                    <Button size="sm" variant="plain" loading={remove.isPending && remove.variables?.id === c.id} onClick={() => disconnect(c)}>
                      {t('Disconnect')}
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          ) : null}
          {clubs.data?.openEventClub && !openTied ? (
            <p className="aufpv-muted aufpv-clubs__note" role="note">
              <Icon name="info" size="1em" />
              {t('“{event}” belongs to a club that isn’t connected here: it isn’t sent anywhere until you connect that club again.', {
                event: clubs.data.openEventName ?? '',
              })}
            </p>
          ) : null}
          <div className="aufpv-clubs__footer">
            {waiting ? (
              <>
                <span className="aufpv-muted aufpv-link__sub" aria-live="polite">
                  <Spinner size={14} label={null} /> {t('Finish signing in and choose the club in the other tab…')}
                </span>
                {waiting.blocked && waiting.start ? (
                  <a className="aufpv-inline-link" href={waiting.start.authorizeUrl} target="_blank" rel="noreferrer">
                    {t('Your browser blocked the new tab — open AUFPV sign-in')} <Icon name="external" size="0.9em" />
                  </a>
                ) : null}
                <Button size="sm" variant="secondary" onClick={() => setWaiting(null)}>
                  {t('Cancel')}
                </Button>
              </>
            ) : (
              <>
                <Button size="sm" variant="secondary" icon="plus" onClick={connect} loading={start.isPending}>
                  {t('Connect another club')}
                </Button>
                <span className="aufpv-muted aufpv-clubs__hint">{t('AUFPV’s sign-in lists every club you manage: pick a different one each time.')}</span>
              </>
            )}
          </div>
          {waiting ? null : (
            // Another club by its key (your national body and your local club each make one for this laptop).
            <details className="aufpv-clubs__key">
              <summary>{t('Add a club with its key')}</summary>
              <AufpvKeyRow />
            </details>
          )}
        </>
      )}
    </Card>
  );
}

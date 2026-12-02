import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo } from 'react';
import { useNavigate } from '@/app/router';
import { api, ApiError } from '@/api';
import { useClubSite, useSiteEvents } from '@/features/clubsite/api';
import { PastEvents } from '@/features/clubhistory/PastEvents';
import { useAccount } from '@/features/account/api';
import { SiteSignIn } from '@/features/account/SiteSignIn';
import { ClubEventList, ClubEventRow, ClubGroup, ClubSiteBlock, newEventFor, signInGives, useReportClubSite, whatSyncs } from '@/features/events/YourClubs';
import { ImportPanel } from '@/features/pilots/components/ImportPanel';
import type { SlotProps } from '@/app/slots';
import { t } from '@/i18n';
import { Button, Skeleton } from '@/ui';
import { aufpvKeys, PLATFORM, usePlatform } from './api';
import { clubEventWhen, onceAcrossSites, useSetUpClubEvent, type ClubEvent, type ClubEventsGroup } from './ClubEvents';
import { AUFPV_DESTINATION } from '@/app/plugin';

const registered = (e: ClubEvent) =>
  e.capacity
    ? t('{count, plural, one {# pilot registered of {capacity}} other {# pilots registered of {capacity}}}', { count: e.registered, capacity: e.capacity })
    : t('{count, plural, one {# pilot registered} other {# pilots registered}}', { count: e.registered });

/**
 * All events → Your clubs → AUFPV (slot events.list.sites), always while the plugin is on. Signed out: what signing in
 * gives, and Sign in with AUFPV (its club picker) right there. Connected: who is signed in (Sign out, Choose another
 * club), what it keeps in step, and every AUFPV club this laptop is connected to with its upcoming events. One set up
 * here opens; Set up this event makes it here with its registered pilots (as on Get an event); New event for a club
 * makes a new one here and on AUFPV. An event on both sites shows once (onceAcrossSites): the ones listed here are
 * left out under the club website.
 */
export default function AufpvSiteEvents({ context }: SlotProps<{ localIds?: string[] }>) {
  // The app shows this panel only while the plugin is on.
  const on = true;
  const platform = usePlatform(on);
  const linked = on && !!platform.data?.linked;
  const list = useQuery({
    queryKey: aufpvKeys.custom('all-club-events'),
    queryFn: () => api.get<{ clubs: ClubEventsGroup[] }>(`${PLATFORM}/all-club-events`),
    enabled: linked,
    staleTime: 30_000,
    retry: false,
  });
  const cs = useClubSite();
  const siteDays = useSiteEvents(!!cs.data?.paired);
  const groups = onceAcrossSites(list.data?.clubs ?? [], siteDays.data ?? []).groups;
  // Events set up here from AUFPV: listed under AUFPV, so the club website leaves its copy out.
  const claims = useMemo(() => {
    const out: string[] = [];
    for (const g of list.data?.clubs ?? []) for (const e of g.events) if (e.linkedEventId && !e.appEventId) out.push(e.linkedEventId);
    return out.sort();
  }, [list.data]);
  useReportClubSite('aufpv', !on ? false : platform.isPending ? undefined : linked, claims);
  const acct = useAccount();
  const site = acct.data?.sites.find((x) => x.id === 'aufpv');
  const local = useMemo(() => new Set(context.localIds ?? []), [context.localIds]);
  const { setUp, importing, setImporting } = useSetUpClubEvent();
  const qc = useQueryClient();
  const navigate = useNavigate();

  if (!on) return null;
  if (!linked) {
    return (
      <ClubSiteBlock id="aufpv" name="AUFPV" note={signInGives()}>
        {site ? <SiteSignIn site={site} compact hideOtherWays /> : null}
      </ClubSiteBlock>
    );
  }
  return (
    <ClubSiteBlock
      id="aufpv"
      name="AUFPV"
      account={site?.signedIn ? <SiteSignIn site={site} bar /> : undefined}
      who={site?.signedIn ? undefined : t('Connected with a club key')}
      note={whatSyncs()}
      refreshing={list.isFetching}
      onRefresh={() => void list.refetch()}
    >
      {site && !site.signedIn ? <SiteSignIn site={site} compact hideOtherWays /> : null}
      {list.isPending ? (
        <Skeleton height={56} announce={t('Loading events')} />
      ) : list.isError ? (
        <p className="ev-muted" role="status">
          {ApiError.is(list.error) ? list.error.userMessage : t('Couldn’t get the clubs’ events')}{' '}
          <button type="button" className="ev-club__retry" onClick={() => void list.refetch()}>
            {t('Try again')}
          </button>
        </p>
      ) : groups.length === 0 ? (
        <p className="ev-muted">{t('No clubs connected yet.')}</p>
      ) : (
        groups.map((g) => (
          <ClubGroup
            key={g.clubId}
            name={g.club}
            address={g.site}
            live={g.live}
            count={g.events.length}
            error={g.error}
            onRetry={() => void list.refetch()}
            newEvent={newEventFor(AUFPV_DESTINATION, g.clubId, g.club, g.site)}
          >
            {importing && importing.club === g.clubId ? (
              <div className="ev-club__import">
                <p className="ev-muted">
                  <strong>{importing.name}</strong> {t('is set up. Check the pilots below, then press Import.')}
                </p>
                <ImportPanel
                  eventId={importing.eventId}
                  autoFetch
                  round1={importing.rounds === 0}
                  onClose={() => {
                    setImporting(null);
                    void qc.invalidateQueries();
                    navigate('/');
                  }}
                />
              </div>
            ) : null}
            {g.events.length ? (
              <ClubEventList label={t('Upcoming events from {club}', { club: g.club })}>
                {g.events.map((e) => (
                  <ClubEventRow
                    key={e.id}
                    title={e.name}
                    start={e.start}
                    meta={[clubEventWhen(e), e.location, registered(e)].filter(Boolean).join(' · ')}
                    here={e.linkedEventId && local.has(e.linkedEventId) ? e.linkedEventId : null}
                    action={
                      <Button
                        variant="primary"
                        icon="download"
                        loading={setUp.isPending && setUp.variables?.e.id === e.id && setUp.variables.club === g.clubId}
                        onClick={() => setUp.mutate({ e, club: g.clubId })}
                      >
                        {t('Set up this event')}
                      </Button>
                    }
                  />
                ))}
              </ClubEventList>
            ) : null}
            <PastEvents site="aufpv" clubKey={g.clubId} clubName={g.club} />
          </ClubGroup>
        ))
      )}
    </ClubSiteBlock>
  );
}

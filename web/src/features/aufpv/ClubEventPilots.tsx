import { useMutation, useQuery } from '@tanstack/react-query';
import { api, ApiError } from '@/api';
import { t } from '@/i18n';
import type { PilotSourceEvent, PilotSourcePick } from '@/app/slots';
import { Button, Skeleton } from '@/ui';
import { aufpvKeys, PLATFORM } from './api';
import { clubEventWhen, type ClubEvent, type ClubEventsGroup, type ClubRegistration } from './ClubEvents';

/**
 * "From a club event" in the new-event wizard (slot events.new.pilotSources): the upcoming events of every AUFPV club
 * this computer is connected to. Picking one brings in everyone registered for it, and the new event is linked to it.
 */
export function ClubEventPilots({ picked, onPick }: { picked: PilotSourceEvent | null; onPick: (pick: PilotSourcePick) => void }) {
  const list = useQuery({
    queryKey: aufpvKeys.custom('all-club-events'),
    queryFn: () => api.get<{ clubs: ClubEventsGroup[] }>(`${PLATFORM}/all-club-events`),
    retry: false,
  });
  const take = useMutation({
    mutationFn: async ({ e, g }: { e: ClubEvent; g: ClubEventsGroup }) => {
      const r = await api.get<{ registrations?: ClubRegistration[] }>(`${PLATFORM}/club-events/${encodeURIComponent(e.id)}/registrations`, { query: { club: g.clubId } });
      return { e, g, regs: r.registrations ?? [] };
    },
    // Each person with their AUFPV pilot id and the pilot here the app found for it: matched by id, never by name.
    onSuccess: ({ e, g, regs }) =>
      onPick({
        id: e.id,
        name: e.name,
        club: g.clubId,
        clubName: g.club,
        registered: regs.length,
        names: regs.map((r) => r.name),
        people: regs.map((r) => ({ name: r.name, pilotId: r.pilotId, appPilotId: r.appPilotId })),
      }),
  });
  const groups = list.data?.clubs ?? [];
  const several = groups.length > 1;
  return (
    <section className="ev-card" aria-labelledby="ev-club-h">
      <h2 id="ev-club-h" className="ev-card__title">
        {t('Club events')}
      </h2>
      <p className="ev-muted">{t('Pick the event on your club’s site: everyone registered comes in, and its results go back to the club.')}</p>
      {list.isPending ? (
        <Skeleton height={56} />
      ) : list.isError ? (
        <p className="ev-warning" role="alert">
          {t('Couldn’t load your club’s events: {why}', { why: ApiError.is(list.error) ? list.error.userMessage : String(list.error) })}
        </p>
      ) : groups.every((g) => g.events.length === 0 && !g.error) ? (
        <p className="ev-muted">{t('No upcoming events on your club’s site.')}</p>
      ) : (
        groups.map((g) => (
          <div key={g.clubId} className="ev-club">
            {several ? <h3 className="ev-club__name">{g.club}</h3> : null}
            {g.error ? <p className="ev-warning">{g.error}</p> : null}
            <ul className="ev-club__list" aria-label={t('Upcoming events from {club}', { club: g.club })}>
              {g.events.map((e) => {
                const busy = take.isPending && take.variables?.e.id === e.id;
                const on = picked?.id === e.id && picked.club === g.clubId;
                return (
                  <li key={e.id} className="ev-club__row">
                    <div className="ev-club__what">
                      <strong>{e.name}</strong>
                      <span className="ev-muted">
                        {[clubEventWhen(e), t('{count, plural, one {# registered} other {# registered}}', { count: e.registered })].filter(Boolean).join(' · ')}
                      </span>
                    </div>
                    {e.linkedEventId ? (
                      <span className="ev-muted">{t('Already set up here')}</span>
                    ) : (
                      <Button size="sm" variant={on ? 'primary' : 'secondary'} icon={on ? 'check' : undefined} loading={busy} disabled={take.isPending && !busy}
                        onClick={() => take.mutate({ e, g })}>
                        {on ? t('Pilots brought in') : t('Bring in pilots')}
                      </Button>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        ))
      )}
      {take.isError ? (
        <p className="ev-warning" role="alert">
          {t('Couldn’t read who’s registered: {why}', { why: ApiError.is(take.error) ? take.error.userMessage : String(take.error) })}
        </p>
      ) : null}
    </section>
  );
}

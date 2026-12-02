import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { api, ApiError } from '@/api';
import type { SlotProps } from '@/app/slots';
import { t } from '@/i18n';
import { eventKeys, eventsApi } from '@/features/events/api';
import { toDateInput } from '@/features/events/helpers';
import { Button, Checkbox, Field, Select, useToast } from '@/ui';
import { aufpvKeys, useClubs, usePlatform } from './api';

interface Match {
  id: number;
  title: string;
  date: string;
  url?: string;
  appEventId?: string;
  suggested: boolean;
  same: boolean;
}

/**
 * AUFPV in Send to a site: one of your clubs, then its event (the likely one first) or Create it there. Creating needs
 * "Sign in with AUFPV" (a club key can only send to an event that is already there).
 */
export default function SendToAufpv({ context }: SlotProps<{ eventId: string; name: string; done?: () => void }>) {
  const platform = usePlatform();
  const clubs = useClubs(!!platform.data?.linked);
  const list = clubs.data?.clubs ?? [];
  const [club, setClub] = useState('');
  const chosen = club || list.find((c) => c.live)?.id || list[0]?.id || '';
  const matches = useQuery({
    queryKey: aufpvKeys.custom('send-matches', context.eventId, chosen),
    queryFn: () => api.get<{ club: string; clubName: string; events: Match[] }>(`/events/${context.eventId}/send-to-site/aufpv`, { query: { club: chosen } }),
    enabled: !!chosen,
    retry: false,
  });
  const [pick, setPick] = useState<number | null>(null);
  // Create it there, for an event today or later: pilots can register on the club's website (ticked).
  const ev = useQuery({ queryKey: eventKeys.detail(context.eventId), queryFn: () => eventsApi.get(context.eventId), staleTime: 60_000, retry: false });
  const day = ev.data?.end || ev.data?.start || '';
  const upcoming = !!day && toDateInput(new Date(day)) >= toDateInput(new Date());
  const [openRegistration, setOpenRegistration] = useState(true);
  const qc = useQueryClient();
  const toast = useToast();
  const send = useMutation({
    mutationFn: (siteEventId: number) =>
      api.post<{ clubName: string; created: boolean; registration?: string; registrationNote?: string }>(`/events/${context.eventId}/send-to-site/aufpv`, {
        club: chosen,
        siteEventId,
        ...(siteEventId === 0 && upcoming && openRegistration ? { openRegistration: true } : {}),
      }),
    onSuccess: (r) => {
      void qc.invalidateQueries({ queryKey: aufpvKeys.all });
      toast({
        title: r.created ? t('Created on AUFPV for {club}', { club: r.clubName }) : t('Sent to {club} on AUFPV', { club: r.clubName }),
        description: [
          t('Everything goes up now, and it stays in step from here.'),
          r.registrationNote ?? (r.registration === 'open' ? t('Pilots can register there now.') : ''),
        ]
          .filter(Boolean)
          .join(' '),
        tone: r.registrationNote ? 'warning' : 'success',
      });
      context.done?.();
    },
    onError: (e) => toast({ title: t('Couldn’t send it to AUFPV'), description: ApiError.is(e) ? e.userMessage : undefined, tone: 'danger' }),
  });
  if (!platform.data?.linked || list.length === 0) return null;
  const events = matches.data?.events ?? [];
  const suggested = events.find((e) => e.suggested);
  const current = pick ?? (suggested ? suggested.id : 0);
  return (
    <section className="ev-send__site" data-testid="send-to-aufpv" aria-label="AUFPV">
      <h3 className="ev-send__name">AUFPV</h3>
      {list.length > 1 ? (
        <Field label={t('Club')}>
          <Select
            value={chosen}
            onValueChange={(v) => {
              setClub(v);
              setPick(null);
            }}
            options={list.map((c) => ({ value: c.id, label: c.clubName }))}
          />
        </Field>
      ) : (
        <p className="ev-send__muted">{list[0]!.clubName}</p>
      )}
      <fieldset className="ev-send__choices">
        <legend className="ev-send__legend">{t('Which event is it there?')}</legend>
        {events.slice(0, 6).map((e) => (
          <label key={e.id} className="ev-send__choice">
            <input type="radio" name="send-aufpv" checked={current === e.id} onChange={() => setPick(e.id)} />
            <span>
              {e.title} <span className="ev-send__muted">{e.date}</span>
              {e.same ? (
                <span className="ev-send__hint"> · {t('sent before')}</span>
              ) : e.suggested ? (
                <span className="ev-send__hint"> · {t('likely this one')}</span>
              ) : null}
            </span>
          </label>
        ))}
        <label className="ev-send__choice">
          <input type="radio" name="send-aufpv" checked={current === 0} onChange={() => setPick(0)} />
          <span>{t('Create it there')}</span>
        </label>
        {current === 0 && upcoming ? (
          <div className="ev-send__register" data-testid="send-aufpv-register">
            <Checkbox checked={openRegistration} onChange={setOpenRegistration} label={t('Pilots can register on the club’s website')} />
          </div>
        ) : null}
      </fieldset>
      <Button size="sm" variant="primary" loading={send.isPending} disabled={!chosen} onClick={() => send.mutate(current)}>
        {current ? t('Send to this event') : t('Create it and send')}
      </Button>
    </section>
  );
}

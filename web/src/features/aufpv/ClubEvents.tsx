import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { api, ApiError } from '@/api';
import { t } from '@/i18n';
import { useToast } from '@/ui';
import { PLATFORM } from './api';
import './ClubEvents.css';

export interface ClubEvent {
  id: string;
  name: string;
  start?: string | null;
  end?: string | null;
  timeZone?: string;
  location?: string;
  address?: string;
  registered: number;
  capacity?: number | null;
  status?: string;
  url?: string;
  linkedEventId?: string | null;
  /** Set when a timing app made or attached it: the same event may also be on the club website. */
  appEventId?: string;
}

/** One connected club's upcoming events (GET /platforms/aufpv/all-club-events). */
export interface ClubEventsGroup {
  clubId: string;
  club: string;
  site: string;
  live: boolean;
  events: ClubEvent[];
  /** Why this club's events couldn't be read; the other clubs still list. */
  error?: string;
}

export interface ClubRegistration {
  id?: string;
  /** The pilot's AUFPV pilot id ("" for a guest without an account). */
  pilotId?: string;
  /** This app's pilot of that person, matched by AUFPV pilot id (never by name). */
  appPilotId?: string;
  name: string;
  class?: string;
  channel?: string;
  checkedIn?: boolean;
}

const errorText = (e: unknown) => (ApiError.is(e) ? e.userMessage : String(e));

/**
 * An event on both sites (made on one, sent to the other: the same app event id) is listed once, under the site it
 * came from: an AUFPV event the app made or attached (it has an app event id) shows under the club website when that
 * has it; a club website race day that is the copy of an event set up from AUFPV shows under AUFPV.
 */
export function onceAcrossSites<D extends { appId?: string }>(groups: readonly ClubEventsGroup[], days: readonly D[]): { groups: ClubEventsGroup[]; days: D[] } {
  const siteApps = new Set(days.map((d) => d.appId).filter(Boolean) as string[]);
  const fromAufpv = new Set<string>();
  for (const g of groups) for (const e of g.events) if (!e.appEventId && e.linkedEventId) fromAufpv.add(e.linkedEventId);
  return {
    groups: groups.map((g) => ({ ...g, events: g.events.filter((e) => !(e.appEventId && siteApps.has(e.appEventId))) })),
    days: days.filter((d) => !(d.appId && fromAufpv.has(d.appId))),
  };
}

/** "Saturday 21 November, 8:00 am – 3:00 pm" in the event's own time zone (or this computer's). */
export function clubEventWhen(e: Pick<ClubEvent, 'start' | 'end' | 'timeZone'>): string {
  if (!e.start) return '';
  const tz = e.timeZone || undefined;
  const start = new Date(e.start);
  if (Number.isNaN(start.getTime())) return '';
  const day = new Intl.DateTimeFormat(undefined, { weekday: 'long', day: 'numeric', month: 'long', timeZone: tz }).format(start);
  const time = (d: Date) => new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit', timeZone: tz }).format(d);
  const end = e.end ? new Date(e.end) : null;
  return end && !Number.isNaN(end.getTime()) ? `${day}, ${time(start)} – ${time(end)}` : `${day}, ${time(start)}`;
}

/** A club event being set up here: its pilots wait in the import panel (Import / close). */
export interface ClubEventImport {
  eventId: string;
  name: string;
  rounds: number;
  /** The club it belongs to (its id on AUFPV). */
  club: string;
}

/**
 * "Set up this event": the event is made here (or the one already set up is used), made active and linked to the club
 * event, so its pilots and results come from and go to that club; then its registered pilots wait in the import panel.
 * Used by the clubs' events card (Get an event) and All events → Your clubs.
 */
export function useSetUpClubEvent() {
  const qc = useQueryClient();
  const toast = useToast();
  const [importing, setImporting] = useState<ClubEventImport | null>(null);
  const setUp = useMutation({
    mutationFn: async ({ e, club }: { e: ClubEvent; club: string }) => {
      let eventId = e.linkedEventId ?? null;
      if (!eventId) {
        const created = await api.post<{ id: string }>(
          '/events',
          {
            name: e.name,
            ...(e.start ? { start: e.start } : {}),
            ...(e.end ? { end: e.end } : {}),
            ...(e.timeZone ? { timeZone: e.timeZone } : {}),
            ...(e.location || e.address ? { location: [e.location, e.address].filter(Boolean).join(', ') } : {}),
            classes: [{ name: 'Open' }],
          },
          { idempotencyKey: true },
        );
        eventId = created.id;
      }
      await api.post(`/events/${eventId}/activate`, undefined);
      // The event is this club's: opened, the club goes live, so its pilots and results come from and go to it.
      await api.put(`/events/${eventId}/platform-links/club-event`, { clubEventId: e.id, clubEventName: e.name, club });
      const info = await api
        .get<{ rounds?: number }>(`${PLATFORM}/club-events/${encodeURIComponent(e.id)}/registrations`, { query: { club } })
        .catch(() => ({ rounds: 0 }));
      return { eventId, name: e.name, rounds: info.rounds ?? 0, club };
    },
    onSuccess: (r) => {
      void qc.invalidateQueries();
      setImporting(r);
    },
    onError: (err) => toast({ title: t('Couldn’t set up the event'), description: errorText(err), tone: 'danger' }),
  });

  return { setUp, importing, setImporting };
}

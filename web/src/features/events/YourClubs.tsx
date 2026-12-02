import { createContext, useContext, type ReactNode } from 'react';
import { usePageContext } from '@/app/init';
import { useNavigate } from '@/app/router';
import { formatDate, t } from '@/i18n';
import { Badge } from '@/ui/Badge';
import { Button, ButtonLink } from '@/ui/Button';
import { Icon } from '@/ui/Icon';

/*
 * All events → Your clubs, the pieces every site draws with (the app's features/events/YourClubs.tsx: ClubSiteBlock,
 * ClubGroup, ClubEventList, ClubEventRow), so AUFPV's card in the slot `events.list.sites` looks like the app's own
 * fpv-race-pits.com card next to it. What the app's page keeps to itself (how each of this laptop's events syncs, which
 * site lists an event) it can't hand a sandboxed page: see useReportClubSite and ClubEventRow below.
 */

/** "riversidefpv.example" from "https://riversidefpv.example/". */
export const hostOf = (u: string | null | undefined) => (u ?? '').replace(/^https?:\/\//, '').replace(/\/.*$/, '');

/** What a connected site keeps in step, said once on its card. */
export const whatSyncs = () => t('Events come down to this laptop; results, laps and brackets go up as you race. Without internet they wait here.');

/** What signing in to a site gives, said on its card while signed out. */
export const signInGives = () => t('Sign in to see your club’s events here and get them onto this laptop; results go back as you race.');

/**
 * New event for a club: New event opens with the club chosen, and the event is also made on its site (key: the core's
 * `clubsite`, or a plugin's create-at contribution key; club: the club's id or address there).
 */
export function newEventFor(key: string, club: string, name: string, site?: string): string {
  return `/events/new?${new URLSearchParams({ for: key, club, name, ...(site ? { site } : {}) }).toString()}`;
}

/**
 * In the app a site block tells the Your clubs area whether it is connected and which of this laptop's events it
 * lists (so "Sign in to your club" shows only when no site is, and an event on two sites shows once). A plugin page
 * can't reach the app's page state: the plugin answers the same through its `club-site` action (SLOTS.md) instead.
 */
export function useReportClubSite(_site: string, _connected: boolean | undefined, _claims: readonly string[] = []): void {
  /* reported by the plugin's club-site action */
}

/** Open one of this laptop's events (the app's Open on its row): the app goes to it. */
export function useOpenEvent() {
  const navigate = useNavigate();
  return (eventId: string) => navigate(`/events/${eventId}`);
}

/** The app shows each website's sign-in above (Events) when the slot's context says `accountAbove`. */
const AccountAbove = createContext<boolean | null>(null);
export const AccountAboveProvider = AccountAbove.Provider;
function useAccountAbove(): boolean {
  const fromApp = usePageContext<{ accountAbove?: unknown }>().accountAbove === true;
  return useContext(AccountAbove) ?? fromApp;
}

/**
 * One website's card: its name, who is signed in (account: the site's sign-in line), and under it what it keeps in
 * step or what signing in gives (note), with "Check for new events" when connected; then its clubs.
 */
export function ClubSiteBlock({
  id,
  name,
  who,
  account,
  note,
  onRefresh,
  refreshing,
  children,
}: {
  id: string;
  name: string;
  who?: string;
  account?: ReactNode;
  note?: ReactNode;
  onRefresh?: () => void;
  refreshing?: boolean;
  children?: ReactNode;
}) {
  const titleId = `ev-site-${id}`;
  const above = useAccountAbove();
  return (
    <section className="ev-site" aria-labelledby={titleId} data-testid={`club-site-${id}`}>
      <header className="ev-site__head">
        <h3 id={titleId} className="ev-site__name">
          <Icon name="globe" size={18} />
          {name}
        </h3>
        {who ? <span className="ev-site__who">{who}</span> : null}
        {account && !above ? <div className="ev-site__account">{account}</div> : null}
      </header>
      {note || onRefresh ? (
        <p className="ev-site__note">
          {note}
          {onRefresh ? (
            <Button size="sm" variant="tertiary" icon="refresh" className="ev-site__refresh" loading={refreshing} onClick={onRefresh}>
              {t('Check for new events')}
            </Button>
          ) : null}
        </p>
      ) : null}
      {children}
    </section>
  );
}

/** One club under its website: "Riverside FPV · 3 events", its address, Live for the one results go to now. */
export function ClubGroup({
  name,
  address,
  live,
  count,
  error,
  onRetry,
  newEvent,
  children,
}: {
  name: string;
  address?: string | null;
  live?: boolean;
  count: number;
  error?: string;
  onRetry?: () => void;
  /** New event for this club (newEventFor): made here and on the club's site. */
  newEvent?: string;
  children?: ReactNode;
}) {
  return (
    <div className="ev-club" role="group" aria-label={name} data-testid="club-group">
      <div className="ev-club__head">
        <h4 className="ev-club__name">
          {name}
          {!error ? <span className="ev-club__count"> · {t('{count, plural, one {# event} other {# events}}', { count })}</span> : null}
        </h4>
        {live ? (
          <Badge tone="success" size="sm" dot>
            {t('Live')}
          </Badge>
        ) : null}
        {address ? <span className="ev-club__address">{hostOf(address)}</span> : null}
        {newEvent ? (
          <ButtonLink to={newEvent} size="sm" variant={count === 0 && !error ? 'secondary' : 'tertiary'} icon="plus" className="ev-club__new">
            {t('New event for {club}', { club: name })}
          </ButtonLink>
        ) : null}
      </div>
      {error ? (
        <p className="ev-muted" role="status">
          {error}{' '}
          {onRetry ? (
            <button type="button" className="ev-club__retry" onClick={onRetry}>
              {t('Try again')}
            </button>
          ) : null}
        </p>
      ) : count === 0 ? (
        <p className="ev-muted">{t('No upcoming events')}</p>
      ) : null}
      {children}
    </div>
  );
}

/** A club's list of events. */
export function ClubEventList({ label, children }: { label: string; children: ReactNode }) {
  return (
    <ul className="ev-club__events" aria-label={label}>
      {children}
    </ul>
  );
}

function SmallDate({ iso }: { iso?: string | null }) {
  const d = iso ? new Date(iso) : null;
  const ok = d && !Number.isNaN(d.getTime());
  return (
    <div className="ev-date ev-date--sm" aria-hidden="true">
      <span className="ev-date__month">{ok ? formatDate(d, { month: 'short' }) : '—'}</span>
      <span className="ev-date__day">{ok ? d.getDate() : '?'}</span>
    </div>
  );
}

/**
 * One of a club's events: its date, name and details; "On this laptop" with Open when it's here (here = this laptop's
 * event id), else the site's own action (Get race day, Set up this event…).
 */
export function ClubEventRow({
  title,
  start,
  meta,
  here,
  action,
  children,
}: {
  title: string;
  start?: string | null;
  meta?: ReactNode;
  here?: string | null;
  action?: ReactNode;
  children?: ReactNode;
}) {
  const open = useOpenEvent();
  return (
    <li className="ev-club-event">
      <SmallDate iso={start} />
      <div className="ev-club-event__main">
        <span className="ev-club-event__name">{title}</span>
        {meta ? <span className="ev-club-event__meta">{meta}</span> : null}
        {children}
      </div>
      <div className="ev-club-event__action">
        {here ? (
          <Button variant="secondary" icon="arrow-right" onClick={() => open(here)}>
            {t('Open')}
          </Button>
        ) : (
          action
        )}
      </div>
    </li>
  );
}


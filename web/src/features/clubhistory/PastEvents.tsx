import { useState } from 'react';
import { Link, useNavigate } from '@/app/router';
import { ApiError } from '@/api';
import { formatDate, t } from '@/i18n';
import { Button, Skeleton, useToast } from '@/ui';
import { useHistorySites, usePastEvents, useKeepResults, type HistoryPastEvent, type HistorySite } from './api';
import './ClubHistory.css';

/** "Saturday 18 October 2026" from YYYY-MM-DD (the club's own day, never shifted by time zone). */
export function dayLabel(date: string): string {
  const [y, m, d] = date.split('-').map(Number);
  if (!y || !m || !d) return date;
  return formatDate(new Date(y, m - 1, d), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
}

/** What a past race day had: "3 heats, 12 pilots", or that the website has no results for it. */
export function pastSummary(e: Pick<HistoryPastEvent, 'heats' | 'pilots' | 'results'>): string {
  if (!e.results) return t('No results on the website');
  if (e.heats > 0 && e.pilots > 0)
    return t('{heats, plural, one {# heat} other {# heats}}, {pilots, plural, one {# pilot} other {# pilots}}', { heats: e.heats, pilots: e.pilots });
  if (e.pilots > 0) return t('{pilots, plural, one {# pilot} other {# pilots}} with results', { pilots: e.pilots });
  return t('Results on the website');
}

/** "riversidefpv.example/c/riverside" from an address: host and path, lower case, no trailing slash (to compare addresses). */
export function addressKey(address: string | null | undefined): string {
  const raw = (address ?? '').trim();
  try {
    const u = new URL(raw);
    return (u.host + u.pathname).toLowerCase().replace(/\/+$/, '');
  } catch {
    return raw
      .toLowerCase()
      .replace(/^https?:\/\//, '')
      .replace(/\/+$/, '');
  }
}

/** The club's key on a site from its address (GET /club-history/sites), or "" when the site doesn't list it. */
export function clubKeyFor(sites: readonly HistorySite[] | undefined, site: string, address: string | null | undefined): string {
  const want = addressKey(address);
  if (!want) return '';
  return sites?.find((s) => s.id === site)?.clubs.find((c) => addressKey(c.address) === want)?.key ?? '';
}

/**
 * A club's past race days under its upcoming ones on All events, folded away under "Past events (12)". Give the
 * club's key on its site (AUFPV) or its address (fpv-race-pits.com: found in the club history's list). Nothing shows
 * for a club the history doesn't know.
 */
export function PastEvents({ site, clubKey, address, clubName }: { site: string; clubKey?: string; address?: string | null; clubName: string }) {
  const sites = useHistorySites(!clubKey);
  const key = clubKey || clubKeyFor(sites.data, site, address);
  if (!key) return null;
  return <PastEventsList site={site} clubKey={key} clubName={clubName} />;
}

/**
 * A club's past race days (newest first), folded away under "Past events" with how many there are. Each one with
 * results can be kept on this laptop ("Get results": read once from the website, then it opens offline too); one
 * already kept opens. Read-only: nothing goes back to the website.
 */
export function PastEventsList({ site, clubKey, clubName }: { site: string; clubKey: string; clubName: string }) {
  const [open, setOpen] = useState(false);
  const q = usePastEvents(site, clubKey);
  const keep = useKeepResults();
  const toast = useToast();
  const navigate = useNavigate();
  const events = q.data?.pages.flatMap((p) => p.events) ?? [];

  const get = (e: HistoryPastEvent, go: boolean) =>
    keep.mutate(
      { site, club: clubKey, event: e.id },
      {
        onSuccess: (r) => {
          if (go) navigate(`/history/${r.id}`);
          else toast({ title: t('Results updated'), description: e.title, tone: 'success' });
        },
        onError: (err) => toast({ title: t('Couldn’t get the results'), description: ApiError.is(err) ? err.userMessage : undefined, tone: 'danger' }),
      },
    );

  return (
    <details className="ch-past" data-testid={`past-events-${site}-${clubKey}`} onToggle={(ev) => setOpen((ev.currentTarget as HTMLDetailsElement).open)}>
      <summary>
        {q.isSuccess ? (q.hasNextPage ? t('Past events ({n}+)', { n: events.length }) : t('Past events ({n})', { n: events.length })) : t('Past events')}
      </summary>
      {!open ? null : q.isPending ? (
        <Skeleton height={44} announce={t('Looking for {club}’s past events', { club: clubName })} />
      ) : q.isError ? (
        <p className="ch-muted" role="alert">
          {ApiError.is(q.error) ? q.error.userMessage : t('Couldn’t read the past events.')}{' '}
          <Button size="sm" variant="tertiary" onClick={() => void q.refetch()}>
            {t('Try again')}
          </Button>
        </p>
      ) : events.length === 0 ? (
        <p className="ch-muted">{t('No past events at {club} yet.', { club: clubName })}</p>
      ) : (
        <>
          <ul className="ch-list" aria-label={t('{club}’s past events', { club: clubName })}>
            {events.map((e) => {
              const busy = keep.isPending && keep.variables?.event === e.id;
              return (
                <li key={e.id} className="ch-row">
                  <span className="ch-row__main">
                    <span className="ch-row__title">{e.title}</span>
                    <span className="ch-row__meta">
                      {dayLabel(e.date)} · {pastSummary(e)}
                      {e.saved ? ` · ${t('Kept on this laptop')}` : ''}
                    </span>
                  </span>
                  <span className="ch-row__acts">
                    {e.savedId ? (
                      <>
                        <Link className="ui-button ui-button--secondary ui-button--sm" to={`/history/${e.savedId}`}>
                          <span className="ui-button__content">
                            <span className="ui-button__label">{t('Open results')}</span>
                          </span>
                        </Link>
                        <Button
                          size="sm"
                          variant="tertiary"
                          icon="refresh"
                          loading={busy}
                          onClick={() => get(e, false)}
                          aria-label={t('Update {title}’s results', { title: e.title })}
                        >
                          {t('Update')}
                        </Button>
                      </>
                    ) : e.results ? (
                      <Button size="sm" variant="secondary" icon="download" loading={busy} onClick={() => get(e, true)}>
                        {t('Get results')}
                      </Button>
                    ) : null}
                  </span>
                </li>
              );
            })}
          </ul>
          {q.hasNextPage ? (
            <Button size="sm" variant="tertiary" loading={q.isFetchingNextPage} onClick={() => void q.fetchNextPage()}>
              {t('Show older events')}
            </Button>
          ) : null}
        </>
      )}
    </details>
  );
}

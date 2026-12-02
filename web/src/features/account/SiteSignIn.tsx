import clsx from 'clsx';
import { useEffect, useRef, useState } from 'react';
import { Link } from '@/app/router';
import { ApiError } from '@/api';
import { t } from '@/i18n';
import { Button, Checkbox, Icon, QRCode, Skeleton, TextInput, useConfirm, useToast } from '@/ui';
import {
  onThisComputer,
  useAccount,
  useAfterSignIn,
  useCancelSignIn,
  useSignInChoices,
  useSignOut,
  useStartSignIn,
  type SignInAbout,
  type SignInChoice,
  type SignInSite,
} from './api';
import './Account.css';

/** "Sign in with fpv-race-pits.com" / "Sign in with AUFPV". */
export function signInLabel(site: Pick<SignInSite, 'name'>): string {
  return t('Sign in with {site}', { site: site.name });
}

/** "Riverside FPV", or "AUFPV national" for the national site. */
export function choiceName(c: SignInChoice): string {
  return c.national ? t('{site} national', { site: c.name }) : c.name;
}

/** "Riverside FPV and Hawks", "Riverside FPV, Hawks and 2 more". */
export function clubsLine(names: readonly string[]): string {
  if (names.length <= 1) return names[0] ?? '';
  if (names.length === 2) return t('{a} and {b}', { a: names[0]!, b: names[1]! });
  return t('{a}, {b} and {count} more', { a: names[0]!, b: names[1]!, count: names.length - 2 });
}

const sameSite = (a: string, b: string) => hostOnly(a).toLowerCase() === hostOnly(b).toLowerCase();

/** The clubs a site was signed in for last time (urls), or none. */
function rememberedOf(site: SignInSite): string[] {
  if (site.lastChoices?.length) return site.lastChoices.map((c) => c.url);
  return site.lastChoice ? [site.lastChoice.url] : [];
}

/**
 * "Which clubs do you sign in to?": every club on the site (AUFPV) with a tick, the ticked ones signed in for at once
 * — one club on its own website, several on the national site with them ticked there. A search box when there are
 * many; "Choose on aufpv.org.au instead" for All my clubs. preset: the clubs ticked to start (the current ones when
 * adding a club; else the remembered ones).
 */
export function ClubPicker({
  site,
  busy,
  preset,
  adding = false,
  onSignIn,
  onAllClubs,
  onCancel,
}: {
  site: SignInSite;
  busy?: boolean;
  preset?: readonly string[];
  adding?: boolean;
  onSignIn: (urls: string[]) => void;
  onAllClubs?: () => void;
  onCancel: () => void;
}) {
  const q = useSignInChoices(site.id);
  const [filter, setFilter] = useState('');
  // The ticked clubs (urls), set once the list arrives.
  const [ticked, setTicked] = useState<string[] | null>(null);
  const list = q.data?.choices ?? [];
  useEffect(() => {
    if (ticked !== null || !q.data) return;
    const start = preset ?? (q.data.lastAll?.length ? q.data.lastAll : q.data.last ? [q.data.last] : []);
    setTicked(q.data.choices.filter((c) => start.some((u) => sameSite(u, c.url))).map((c) => c.url));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q.data]);
  const on = ticked ?? [];
  const toggle = (url: string) => setTicked((cur) => ((cur ?? []).includes(url) ? (cur ?? []).filter((u) => u !== url) : [...(cur ?? []), url]));
  const clubs = list.filter((c) => !c.national);
  const national = list.filter((c) => c.national);
  const f = filter.trim().toLowerCase();
  const shown = [...(f ? clubs.filter((c) => c.name.toLowerCase().includes(f) || hostOnly(c.url).includes(f)) : clubs), ...national];
  const chosen = list.filter((c) => on.includes(c.url));
  const home = hostOnly(national[0]?.url) || site.name;
  return (
    <div className="acct-picker" data-testid={`club-picker-${site.id}`}>
      <p className="acct-site__title">{adding ? t('Add a club') : t('Which clubs do you sign in to?')}</p>
      <p className="acct-muted">
        {t('Tick your club, or several. One club: you sign in on its own website. Several: on {address}, with them ticked.', { address: home })}
      </p>
      {q.isPending ? <Skeleton height={96} /> : null}
      {q.isError ? <p className="acct-warn">{ApiError.is(q.error) ? q.error.userMessage : t('Couldn’t load the clubs. Try again.')}</p> : null}
      {clubs.length > 6 ? (
        <TextInput
          type="search"
          icon="search"
          size="sm"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          placeholder={t('Search clubs')}
          aria-label={t('Search clubs')}
          autoFocus
        />
      ) : null}
      {list.length ? (
        <ul className="acct-picker__list" aria-label={t('Clubs on {site}', { site: site.name })}>
          {shown.map((c) => (
            <li key={c.url} className={clsx('acct-picker__row', c.national && 'is-national')}>
              <Checkbox
                checked={on.includes(c.url)}
                onChange={() => toggle(c.url)}
                disabled={busy}
                label={
                  <span className="acct-picker__label">
                    <span className="acct-picker__name">{choiceName(c)}</span>
                    <span className="acct-picker__host">{hostOnly(c.url)}</span>
                  </span>
                }
              />
            </li>
          ))}
        </ul>
      ) : null}
      {f && shown.length === national.length ? <p className="acct-muted">{t('No club called “{name}”.', { name: filter.trim() })}</p> : null}
      <div className="acct-site__acts">
        <Button
          size="sm"
          variant="primary"
          disabled={busy || chosen.length === 0}
          loading={busy}
          onClick={() => onSignIn(chosen.map((c) => c.url))}
          data-testid="club-picker-go"
        >
          {chosen.length === 0
            ? t('Tick your club')
            : chosen.length === 1
              ? t('Sign in to {club}', { club: choiceName(chosen[0]!) })
              : t('Sign in to {count} clubs', { count: chosen.length })}
        </Button>
        <Button size="sm" variant="tertiary" onClick={onCancel}>
          {t('Cancel')}
        </Button>
      </div>
      {onAllClubs ? (
        <p className="acct-muted">
          <button type="button" className="acct-link" onClick={onAllClubs} disabled={busy}>
            {t('Or choose on {address} (All my clubs)', { address: home })}
          </button>
        </p>
      ) : null}
    </div>
  );
}

/** "How AUFPV works": what a plugin's site does and what it keeps in step, folded away until asked. */
export function SiteAbout({ about }: { about?: SignInAbout }) {
  if (!about?.points?.length) return null;
  return (
    <details className="acct-about" data-testid="site-about">
      <summary>{about.title || t('How it works')}</summary>
      <dl className="acct-about__points">
        {about.points.map((p) => (
          <div key={p.title} className="acct-about__point">
            <dt>{p.title}</dt>
            <dd>{p.text}</dd>
          </div>
        ))}
      </dl>
    </details>
  );
}

/**
 * One site on the sign-in screen, the account button and its own settings page: Sign in (one browser sign-in, pick
 * your clubs there, back here), or the code to type on another device, then "Signed in as Sam" with the clubs
 * results can go to, and Sign out. No keys or codes on the main path: those are under "Other ways" (not on the
 * sign-in screen at all). secondary: a quieter button (the second site on the sign-in screen).
 */
export function SiteSignIn({
  site,
  compact = false,
  secondary = false,
  hideOtherWays = false,
  bar = false,
  onSignedIn,
}: {
  site: SignInSite;
  compact?: boolean;
  secondary?: boolean;
  hideOtherWays?: boolean;
  /** One line for a site's card (All events, New event): "Signed in as Sam", Sign out, Add a club. */
  bar?: boolean;
  onSignedIn?: (s: SignInSite) => void;
}) {
  const start = useStartSignIn();
  const cancel = useCancelSignIn();
  const signOut = useSignOut();
  const after = useAfterSignIn();
  const confirm = useConfirm();
  const toast = useToast();
  // The browser tab opened inside the click (popup blockers), filled in when the app answers.
  const [blocked, setBlocked] = useState<string | null>(null);
  // AUFPV: choosing the clubs to sign in for (adding: signed in, the current clubs ticked plus a new one).
  const [picking, setPicking] = useState(false);
  const [adding, setAdding] = useState(false);
  const current = site.clubs.map((c) => c.address);
  const picker = (
    <ClubPicker
      site={site}
      busy={start.isPending}
      adding={adding}
      preset={adding ? current : undefined}
      onSignIn={(urls) => begin(undefined, urls)}
      onAllClubs={() => begin(undefined, undefined, true)}
      onCancel={() => {
        setPicking(false);
        setAdding(false);
      }}
    />
  );
  const addClub = () => {
    setAdding(true);
    setPicking(true);
  };
  const was = useRef(site.pending?.status);
  const p = site.pending;

  useEffect(() => {
    if (was.current === 'waiting' && p?.status === 'signed-in') {
      after();
      setBlocked(null);
      onSignedIn?.(site);
      toast({
        title: t('Signed in to {site}', { site: site.name }),
        description: clubLine(site),
        tone: 'success',
      });
    }
    was.current = p?.status;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p?.status]);

  // choices: the clubs to sign in for (none: the remembered ones); allClubs: on the site itself, picking there.
  const begin = (mode?: 'browser' | 'device', choices?: string[], allClubs = false) => {
    const browser = mode !== 'device' && onThisComputer();
    const win = browser ? window.open('', '_blank') : null;
    setBlocked(null);
    start.mutate(
      { site: site.id, mode, choices, allClubs },
      {
        onSuccess: (s) => {
          setPicking(false);
          setAdding(false);
          const url = s.pending?.authorizeUrl;
          if (s.pending?.mode === 'browser' && url) {
            if (win && !win.closed) win.location.href = url;
            else setBlocked(url);
          } else {
            win?.close();
          }
        },
        onError: (e) => {
          win?.close();
          toast({
            title: t('Couldn’t start signing in'),
            description: ApiError.is(e) ? e.userMessage : undefined,
            tone: 'danger',
          });
        },
      },
    );
  };

  const leave = async () => {
    const ok = await confirm({
      title: t('Sign out of {site}?', { site: site.name }),
      description: t('Results stop going to your clubs there. Nothing is lost: what waits to be sent stays on this laptop and goes when you sign in again.'),
      confirmLabel: t('Sign out'),
      destructive: true,
    });
    if (ok) signOut.mutate(site.id);
  };

  // A site's card: signed in is one line; choosing another club opens the picker under it.
  if (bar && site.signedIn && p?.status !== 'waiting') {
    const refused = site.clubs.some((c) => c.refused);
    return (
      <div className="acct-bar" data-testid={`signin-${site.id}`}>
        <p className="acct-bar__line">
          <span className="acct-bar__who">{site.person ? t('Signed in as {name}', { name: site.person }) : t('Signed in')}</span>
          {refused ? (
            <button type="button" className="acct-link" onClick={() => begin()}>
              {t('Sign in again')}
            </button>
          ) : null}
          {site.chooseClub ? (
            <button type="button" className="acct-link" onClick={addClub} data-testid={`add-club-${site.id}`}>
              {t('Add a club')}
            </button>
          ) : null}
          <button type="button" className="acct-link" onClick={() => void leave()} disabled={signOut.isPending}>
            {t('Sign out')}
          </button>
        </p>
        {picking ? picker : null}
      </div>
    );
  }

  if ((!site.signedIn || bar) && p?.status === 'waiting') {
    return (
      <div className={clsx('acct-site', 'is-waiting', compact && 'is-compact')} data-testid={`signin-${site.id}`} aria-live="polite">
        {p.mode === 'device' ? (
          <div className="acct-device">
            <div className="acct-device__text">
              <p className="acct-site__title">{t('Finish on your phone or computer')}</p>
              <p className="acct-muted">
                {t('Go to {address} and enter this code. Pick your clubs there; this laptop signs in by itself.', { address: hostOnly(p.verificationUri) })}
              </p>
              <p className="acct-code" data-testid="signin-code">
                {p.userCode}
              </p>
            </div>
            {p.verificationUriComplete && !compact ? <QRCode value={p.verificationUriComplete} size={132} label={t('Scan to sign in')} /> : null}
          </div>
        ) : (
          <>
            <p className="acct-site__title">{t('Finish signing in in your browser')}</p>
            <p className="acct-muted">
              {p.choices && p.choices.length > 1
                ? t('Sign in on {address}: {clubs} are ticked there. Then come back here.', {
                    address: hostOnly(p.authorizeUrl?.split('/oauth')[0]) || site.name,
                    clubs: clubsLine(p.choices.map(choiceName)),
                  })
                : p.choice && !p.choice.national
                  ? t('Sign in on the {club} website, then come back here.', { club: p.choice.name })
                  : t('Sign in to {site}, pick your clubs, then come back here.', { site: site.name })}
            </p>
            {blocked || p.authorizeUrl ? (
              <a className="ui-button ui-button--secondary ui-button--sm" href={blocked ?? p.authorizeUrl} target="_blank" rel="noreferrer">
                <span className="ui-button__content">
                  <span className="ui-button__label">{t('Open the sign-in page')}</span>
                </span>
              </a>
            ) : null}
          </>
        )}
        <div className="acct-site__acts">
          <Button size="sm" variant="tertiary" onClick={() => cancel.mutate(site.id)} loading={cancel.isPending}>
            {t('Cancel')}
          </Button>
          {p.mode === 'browser' && site.device ? (
            <Button size="sm" variant="tertiary" onClick={() => begin('device', p.choices?.map((c) => c.url) ?? (p.choice ? [p.choice.url] : undefined))}>
              {t('Use a code on another device')}
            </Button>
          ) : null}
        </div>
      </div>
    );
  }

  if (site.signedIn) {
    const pub = site.clubs.filter((c) => c.canPublish);
    return (
      <div className={clsx('acct-site', 'is-signed-in', compact && 'is-compact')} data-testid={`signin-${site.id}`}>
        <p className="acct-site__title">
          <Icon name="check-circle" size={16} />{' '}
          {site.person
            ? t('Signed in to {site} as {name}', {
                site: site.name,
                name: site.person,
              })
            : t('Signed in to {site}', { site: site.name })}
        </p>
        {site.clubs.length ? (
          <ul className="acct-clubs" aria-label={t('Your clubs on {site}', { site: site.name })}>
            {site.clubs.map((c) => (
              <li key={c.address} className={clsx('acct-club', !c.canPublish && 'is-off')}>
                <Icon name={c.canPublish ? 'check' : 'warning'} size={14} />
                <span className="acct-club__name">{c.name}</span>
                {c.problem ? <span className="acct-club__problem">{c.problem}</span> : null}
              </li>
            ))}
          </ul>
        ) : null}
        {pub.length === 0 ? (
          <p className="acct-muted">{t('You can’t publish results for any of these clubs yet. Ask a club admin, then sign in again.')}</p>
        ) : null}
        <SiteAbout about={site.about} />
        {site.clubs.some((c) => c.refused) ? (
          <Button size="sm" variant="primary" onClick={() => begin()} loading={start.isPending}>
            {t('Sign in again')}
          </Button>
        ) : null}
        {picking ? picker : null}
        <div className="acct-site__acts">
          {site.chooseClub && !picking ? (
            <Button size="sm" variant="secondary" icon="plus" onClick={addClub} data-testid={`add-club-${site.id}`}>
              {t('Add a club')}
            </Button>
          ) : null}
          <Button size="sm" variant="tertiary" icon="logout" onClick={() => void leave()} loading={signOut.isPending}>
            {t('Sign out of {site}', { site: site.name })}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className={clsx('acct-site', compact && 'is-compact')} data-testid={`signin-${site.id}`}>
      {site.signInAgain ? <p className="acct-warn">{site.signInAgain}</p> : null}
      {site.problem ? <p className="acct-warn">{site.problem}</p> : null}
      {site.available && site.chooseClub && picking ? (
        picker
      ) : site.available && site.chooseClub && (site.lastChoices?.length || site.lastChoice) ? (
        <>
          <Button
            variant={secondary ? 'secondary' : 'primary'}
            block={!compact}
            icon="user"
            onClick={() => begin(undefined, rememberedOf(site))}
            loading={start.isPending}
            data-testid={`signin-start-${site.id}`}
          >
            {t('Sign in to {club}', { club: site.lastChoices?.length ? clubsLine(site.lastChoices.map(choiceName)) : choiceName(site.lastChoice!) })}
          </Button>
          <p className="acct-muted acct-choice">
            {site.lastChoices?.length
              ? t('{site} · {count} clubs', { site: site.name, count: site.lastChoices.length })
              : t('{site} · {address}', { site: site.name, address: hostOnly(site.lastChoice!.url) })}{' '}
            <button type="button" className="acct-link" onClick={() => setPicking(true)} data-testid={`choose-club-${site.id}`}>
              {t('Change clubs')}
            </button>
          </p>
        </>
      ) : site.available ? (
        <Button
          variant={secondary ? 'secondary' : 'primary'}
          block={!compact}
          icon="user"
          onClick={() => (site.chooseClub ? setPicking(true) : begin())}
          loading={start.isPending}
          data-testid={`signin-start-${site.id}`}
        >
          {signInLabel(site)}
        </Button>
      ) : (
        <p className="acct-muted">
          {site.unavailable ??
            t('{site} doesn’t offer signing in from the app yet.', {
              site: site.name,
            })}
        </p>
      )}
      {site.about?.intro ? <p className="acct-muted">{site.about.intro}</p> : null}
      <SiteAbout about={site.about} />
      {site.otherWays && !hideOtherWays ? (
        <Link className="acct-other" to={site.otherWays}>
          {t('Other ways to connect')}
        </Link>
      ) : null}
    </div>
  );
}

function hostOnly(url: string | undefined): string {
  return (url ?? '').replace(/^https?:\/\//, '').replace(/\/+$/, '');
}

/** "Riverside FPV, AUFPV" — the clubs results can go to. */
export function clubLine(site: SignInSite): string {
  return site.clubs
    .filter((c) => c.canPublish)
    .map((c) => c.name)
    .join(', ');
}

/** Every site, for the account button and Settings. */
export function SignInSites({ compact = false }: { compact?: boolean }) {
  const acct = useAccount();
  const a = acct.data;
  if (!a) return null;
  return (
    <div className="acct-sites">
      {a.sites.map((s) => (
        <section key={s.id} className="acct-sites__site" aria-label={s.name}>
          <h4 className="acct-sites__name">{s.name}</h4>
          <SiteSignIn site={s} compact={compact} />
        </section>
      ))}
    </div>
  );
}

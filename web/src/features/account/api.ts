import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, useLive } from '@/api';

/** A place a site's sign-in can happen: its national site, or one club's own site (AUFPV). */
export interface SignInChoice {
  id?: string;
  name: string;
  url: string;
  national?: boolean;
}

/** A sign-in in progress (GET /account → sites[].pending). */
export interface SignInPending {
  mode: 'browser' | 'device';
  authorizeUrl?: string;
  userCode?: string;
  verificationUri?: string;
  verificationUriComplete?: string;
  expiresAt: string;
  status: 'waiting' | 'signed-in' | 'denied' | 'expired' | 'error';
  detail?: string;
  /** The club whose own site the person signs in on. */
  choice?: SignInChoice;
  /** Several clubs: signed in for on the national site, which shows them ticked. */
  choices?: SignInChoice[];
}

/** One club of a sign-in. */
export interface SignInClub {
  id?: string;
  name: string;
  national?: boolean;
  address: string;
  canPublish: boolean;
  /** Why results can't go there, in plain words. */
  problem?: string;
  /** The club refused this laptop: results for it wait; signing in again may help. */
  refused?: boolean;
}

/** What the sign-in screen says about a site: a line under its button, and how a plugin's site works. */
export interface SignInAbout {
  intro?: string;
  title?: string;
  points?: { title: string; text: string }[];
}

/** A site this laptop can sign in to: fpv-race-pits.com, or AUFPV with its plugin. */
export interface SignInSite {
  id: string;
  name: string;
  available: boolean;
  unavailable?: string;
  device: boolean;
  signedIn: boolean;
  signInAgain?: string;
  person?: string;
  laptopName?: string;
  allClubs: boolean;
  signedInAt?: string;
  clubs: SignInClub[];
  pending?: SignInPending;
  problem?: string;
  otherWays?: string;
  about?: SignInAbout;
  /** The site's own page for making a new club (fpv-race-pits.com), opened in the browser. */
  createClub?: string;
  /** The person picks their club first and signs in on its own site (AUFPV). */
  chooseClub?: boolean;
  /** The club signed in on last time. */
  lastChoice?: SignInChoice;
  /** The clubs signed in for last time, when there were several. */
  lastChoices?: SignInChoice[];
}

/** The sign-in screen and the account button (internal/account). */
export interface Account {
  choice: '' | 'offline' | 'signed-in';
  showWelcome: boolean;
  signedIn: boolean;
  summary: string;
  laptopName: string;
  sites: SignInSite[];
}

export const ACCOUNT = ['account'] as const;

const waiting = (a: Account | undefined) => !!a?.sites.some((s) => s.pending?.status === 'waiting');

export function useAccount() {
  const qc = useQueryClient();
  useLive('account.status', () => void qc.invalidateQueries({ queryKey: ACCOUNT }));
  return useQuery({
    queryKey: ACCOUNT,
    queryFn: () => api.get<Account>('/account', { useEtag: false }),
    staleTime: 15_000,
    retry: false,
    // While a sign-in waits for the browser, look every few seconds too (the live stream may be reconnecting).
    refetchInterval: (q) => (waiting(q.state.data) ? 3000 : false),
  });
}

export function useStartSignIn() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      site,
      mode,
      choice,
      choices,
      allClubs,
    }: {
      site: string;
      mode?: 'browser' | 'device';
      choice?: string;
      choices?: string[];
      allClubs?: boolean;
    }) =>
      api.post<SignInSite>(`/account/sites/${encodeURIComponent(site)}/sign-in`, {
        ...(mode ? { mode } : {}),
        ...(choice ? { choice } : {}),
        ...(choices?.length ? { choices } : {}),
        ...(allClubs ? { allClubs: true } : {}),
      }),
    onSettled: () => void qc.invalidateQueries({ queryKey: ACCOUNT }),
  });
}

/** The clubs whose own site the person can sign in on (AUFPV), the national site first. */
export function useSignInChoices(site: string, enabled = true) {
  return useQuery({
    queryKey: [...ACCOUNT, 'choices', site],
    queryFn: () =>
      api.get<{ choices: SignInChoice[]; last: string; lastAll?: string[] }>(`/account/sites/${encodeURIComponent(site)}/choices`, { useEtag: false }),
    enabled,
    staleTime: 60_000,
    retry: false,
  });
}

/** After a sign-in finishes, what depends on it reads again (the club website, AUFPV's clubs and events). */
export function useAfterSignIn() {
  const qc = useQueryClient();
  return () => {
    void qc.invalidateQueries({ queryKey: ['clubsite'] });
    void qc.invalidateQueries({ queryKey: ['aufpv'] });
    void qc.invalidateQueries({ queryKey: ['network-mode'] });
  };
}

/** Read a site's clubs again now (POST /account/sites/{id}/refresh): a club made a moment ago on the website. */
export function useRefreshSite() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (site: string) => api.post<SignInSite>(`/account/sites/${encodeURIComponent(site)}/refresh`, {}),
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: ACCOUNT });
      void qc.invalidateQueries({ queryKey: ['clubsite'] });
    },
  });
}

export function useCancelSignIn() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (site: string) => api.del(`/account/sites/${encodeURIComponent(site)}/sign-in`),
    onSettled: () => void qc.invalidateQueries({ queryKey: ACCOUNT }),
  });
}

export function useSignOut() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (site: string) => api.del(`/account/sites/${encodeURIComponent(site)}`),
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: ACCOUNT });
      void qc.invalidateQueries({ queryKey: ['clubsite'] });
      void qc.invalidateQueries({ queryKey: ['aufpv'] });
    },
  });
}

export function useChoose() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (choice: Account['choice']) => api.put<Account>('/account', { choice }),
    onSuccess: (a) => qc.setQueryData(ACCOUNT, a),
  });
}

/** "Sam" from "Sam Rivers". */
export function firstName(name: string | undefined): string {
  return (name ?? '').trim().split(/\s+/)[0] ?? '';
}

/** Whether this page runs on the laptop itself (its browser can come back to the app after signing in). */
export function onThisComputer(): boolean {
  if (typeof window === 'undefined') return true;
  const h = window.location.hostname;
  return h === 'localhost' || h === '127.0.0.1' || h === '[::1]' || h === '::1';
}

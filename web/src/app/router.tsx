import { forwardRef, type AnchorHTMLAttributes, type MouseEvent } from 'react';
import { bridge } from '@/bridge/bridge';
import { useInit } from './init';

/*
 * The app's react-router links, for a page in the plugin frame: an app path is the app's to open (bridge
 * `navigate`), so a link keeps its href (what it points at, for people and tests) and asks the host to go there.
 */

export interface LinkProps extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> {
  /** An app path (`/settings/website#meeting-sync`). */
  to: string;
  replace?: boolean;
}

/** Whether a click should stay with the browser (new tab, a modifier key, another window). */
const browserHandles = (e: MouseEvent<HTMLAnchorElement>, target?: string) =>
  e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || (!!target && target !== '_self');

/**
 * A link to a card on this same page (the app is already on `/settings/website` and the link says
 * `/settings/website#aufpv-clubs`): the app wouldn't reload the frame for a new hash, so the page scrolls to it itself.
 */
function samePageTarget(to: string, here: string): HTMLElement | null {
  const [path, hash] = to.split('#');
  if (!hash || (path && path !== here) || typeof document === 'undefined') return null;
  return document.getElementById(hash);
}

export const Link = forwardRef<HTMLAnchorElement, LinkProps>(function Link({ to, replace: _replace, onClick, target, ...rest }, ref) {
  const here = useInit().route.path;
  return (
    <a
      ref={ref}
      href={to}
      target={target}
      onClick={(e) => {
        onClick?.(e);
        if (browserHandles(e, target)) return;
        e.preventDefault();
        const card = samePageTarget(to, here);
        if (card) card.scrollIntoView({ behavior: 'smooth', block: 'start' });
        else bridge().navigate(to);
      }}
      {...rest}
    />
  );
});

/** `navigate('/events/1')`: the app goes there. */
export function useNavigate(): (to: string) => void {
  return (to: string) => bridge().navigate(to);
}

/** Where the app is (the page this frame is on): `hash` is a deep link to one of this page's cards. */
export function useLocation(): { pathname: string; search: string; hash: string } {
  const r = useInit().route;
  return { pathname: r.path, search: r.query, hash: r.hash };
}

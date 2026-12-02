import clsx from 'clsx';
import { useState, type CSSProperties, type ReactNode } from 'react';
import { msg, t, tVar } from '@/i18n';
import './Avatar.css';

export type AvatarSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

export interface AvatarProps {
  /** Pilot name — used for initials and alt text. */
  name: string;
  src?: string | null;
  size?: AvatarSize;
  /** Lane 1–8 draws a coloured ring (var(--lane-N)). */
  lane?: number;
  /** Small presence dot. */
  status?: 'online' | 'offline' | 'live' | 'warning';
  /** Hide from assistive tech when the name is already next to it. */
  decorative?: boolean;
  className?: string;
}

/** Up to two initials from a name or callsign ("Pip Squeak" → "PS", "nova" → "NO"). */
export function initials(name: string): string {
  const words = name.trim().split(/[\s_-]+/).filter(Boolean);
  if (words.length === 0) return '?';
  if (words.length === 1) return (words[0] ?? '').slice(0, 2).toUpperCase();
  return ((words[0]?.[0] ?? '') + (words[words.length - 1]?.[0] ?? '')).toUpperCase();
}

/** Stable hue from a string so initials avatars differ but don't change between renders. */
function hue(name: string): number {
  let h = 0;
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) % 360;
  return h;
}

const STATUS_LABEL = { online: msg('online'), offline: msg('offline'), live: msg('live'), warning: msg('needs attention') } as const;

/** Pilot photo, or initials on a soft tint. Optional lane ring and status dot. */
export function Avatar({ name, src, size = 'md', lane, status, decorative, className }: AvatarProps) {
  // Keyed by src: a new photo gets a fresh try, and the initials stay until a photo has actually painted
  // (slow, broken or empty images never leave an empty circle).
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);
  const showImg = !!src && failedSrc !== src;
  const painted = showImg && loadedSrc === src;
  const ring = lane && lane >= 1 && lane <= 8 ? `var(--lane-${Math.round(lane)})` : undefined;
  const style = { '--_hue': hue(name), ...(ring ? { '--_ring': ring } : {}) } as CSSProperties;
  const label = status ? t('{name} ({status})', { name, status: tVar(STATUS_LABEL[status]) }) : name;
  return (
    <span
      className={clsx('ui-avatar', `ui-avatar--${size}`, ring && 'has-ring', className)}
      style={style}
      role={decorative ? undefined : 'img'}
      aria-label={decorative ? undefined : label}
      aria-hidden={decorative || undefined}
    >
      <span className="ui-avatar__inner">
        {painted ? null : <span className="ui-avatar__initials">{initials(name)}</span>}
        {showImg ? (
          <img
            src={src}
            alt=""
            className={clsx(!painted && 'is-loading')}
            onError={() => setFailedSrc(src)}
            onLoad={(e) => (e.currentTarget.naturalWidth > 0 ? setLoadedSrc(src) : setFailedSrc(src))}
          />
        ) : null}
      </span>
      {status ? <span className={clsx('ui-avatar__status', `is-${status}`)} aria-hidden="true" /> : null}
    </span>
  );
}

export interface AvatarStackProps {
  children: ReactNode;
  /** Accessible summary, e.g. "3 directors connected: Alex, Sam, Kat". */
  label?: string;
  /** Extra count shown as a "+N" disc at the end. */
  more?: number;
  className?: string;
}

/** Overlapping avatars (presence, crews). Each one gets a ring in the page colour so they read as discs. */
export function AvatarStack({ children, label, more, className }: AvatarStackProps) {
  return (
    <span className={clsx('ui-avatar-stack', className)} role={label ? 'group' : undefined} aria-label={label}>
      {children}
      {more && more > 0 ? (
        <span className="ui-avatar-stack__more" aria-hidden={label ? true : undefined}>
          +{more}
        </span>
      ) : null}
    </span>
  );
}

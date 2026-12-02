import clsx from 'clsx';
import type { HTMLAttributes, ReactNode } from 'react';
import { Icon, type IconName } from './Icon';
import './Badge.css';

export type Tone = 'neutral' | 'accent' | 'success' | 'warning' | 'danger' | 'info' | 'live' | 'pb';

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: Tone;
  /** `soft` tinted background (default), `solid` filled, `outline` hairline. */
  variant?: 'soft' | 'solid' | 'outline';
  /** Leading status dot — never the only signal; always pair with text. */
  dot?: boolean;
  icon?: IconName;
  size?: 'sm' | 'md';
  children: ReactNode;
}

/** Small status label. Colour is never the only meaning — the text says it too. */
export function Badge({ tone = 'neutral', variant = 'soft', dot, icon, size = 'md', className, children, ...rest }: BadgeProps) {
  return (
    <span className={clsx('ui-badge', `ui-badge--${tone}`, `ui-badge--${variant}`, `ui-badge--${size}`, className)} {...rest}>
      {dot ? <span className="ui-badge__dot" aria-hidden="true" /> : null}
      {icon ? <Icon name={icon} size="1.1em" /> : null}
      {children}
    </span>
  );
}

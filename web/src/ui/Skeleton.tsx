import clsx from 'clsx';
import type { CSSProperties } from 'react';
import { Spinner } from './Spinner';
import { t } from '@/i18n';
import './Skeleton.css';

export interface SkeletonProps {
  variant?: 'text' | 'rect' | 'circle';
  /** For `text`: number of lines (last one is shorter). */
  lines?: number;
  width?: number | string;
  height?: number | string;
  /** Adds a visually-hidden "Loading…" status for screen readers. Use once per loading region. */
  announce?: boolean | string;
  className?: string;
  style?: CSSProperties;
}

/** Calm shimmering placeholder shaped like the content that is loading. */
export function Skeleton({ variant = 'rect', lines = 1, width, height, announce, className, style }: SkeletonProps) {
  const label = typeof announce === 'string' ? announce : t('Loading…');
  const a11y = announce ? (
    <span role="status" className="visually-hidden">
      {label}
    </span>
  ) : null;
  if (variant === 'text') {
    return (
      <span className={clsx('ui-skeleton-lines', className)} style={{ width, ...style }}>
        {Array.from({ length: lines }, (_, i) => (
          <span key={i} aria-hidden="true" className="ui-skeleton ui-skeleton--text" style={{ width: lines > 1 && i === lines - 1 ? '62%' : '100%', height }} />
        ))}
        {a11y}
      </span>
    );
  }
  // The region's main placeholder (the one that announces) carries the spinning prop.
  const busy = !!announce && variant === 'rect';
  return (
    <>
      <span aria-hidden="true" className={clsx('ui-skeleton', `ui-skeleton--${variant}`, busy && 'ui-skeleton--busy', className)} style={{ width, height, ...style }}>
        {busy ? <Spinner size={30} label={null} /> : null}
      </span>
      {a11y}
    </>
  );
}

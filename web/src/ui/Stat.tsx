import clsx from 'clsx';
import type { ReactNode } from 'react';
import { Icon } from './Icon';
import './Stat.css';

export interface StatProps {
  label: ReactNode;
  value: ReactNode;
  unit?: ReactNode;
  /** Change vs previous, e.g. "-0.32 s" or "+2". */
  delta?: ReactNode;
  /** Direction of the delta arrow. */
  trend?: 'up' | 'down' | 'flat';
  /** Is the trend good or bad? (For lap times, down is good.) */
  tone?: 'positive' | 'negative' | 'neutral';
  /** Highlight colour for the value (e.g. personal best). */
  emphasis?: 'none' | 'pb' | 'accent' | 'live';
  size?: 'sm' | 'md' | 'lg';
  footnote?: ReactNode;
  className?: string;
}

/** Big confident number with a quiet label — dashboards, pilot reports, big screens. */
export function Stat({ label, value, unit, delta, trend, tone = 'neutral', emphasis = 'none', size = 'md', footnote, className }: StatProps) {
  return (
    <dl className={clsx('ui-stat', `ui-stat--${size}`, emphasis !== 'none' && `ui-stat--${emphasis}`, className)}>
      <dt className="ui-stat__label">{label}</dt>
      <dd className="ui-stat__value">
        <span className="ui-stat__number">{value}</span>
        {unit ? <span className="ui-stat__unit">{unit}</span> : null}
      </dd>
      {delta !== undefined && delta !== null ? (
        <dd className={clsx('ui-stat__delta', `is-${tone}`)}>
          {trend && trend !== 'flat' ? <Icon name={trend === 'up' ? 'arrow-up' : 'arrow-down'} size="0.95em" strokeWidth={2.25} /> : null}
          {delta}
        </dd>
      ) : null}
      {footnote ? <dd className="ui-stat__footnote">{footnote}</dd> : null}
    </dl>
  );
}

/** Lay several Stats out in an even, wrapping row. */
export function StatGroup({ children, className, label }: { children: ReactNode; className?: string; label?: string }) {
  return (
    <div className={clsx('ui-stat-group', className)} role={label ? 'group' : undefined} aria-label={label}>
      {children}
    </div>
  );
}

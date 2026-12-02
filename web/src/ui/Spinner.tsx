import clsx from 'clsx';
import { t } from '@/i18n';
import './Spinner.css';

export interface SpinnerProps {
  size?: number;
  /** Announced to screen readers. Pass `null` when a parent already announces busy state. */
  label?: string | null;
  className?: string;
}

/**
 * Activity indicator: a spinning two-blade prop over its blur disc, in the accent colour (inside a button it
 * takes the button's text colour).
 */
export function Spinner({ size = 20, label = t('Loading'), className }: SpinnerProps) {
  return (
    <span
      className={clsx('ui-spinner', className)}
      role={label ? 'status' : undefined}
      aria-label={label ?? undefined}
      aria-hidden={label ? undefined : true}
      style={{ width: size, height: size }}
    >
      <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true">
        <circle cx="12" cy="12" r="11" fill="currentColor" fillOpacity="0.14" />
        <g className="ui-spinner__blades">
          <path d={PROP_BLADES} fill="currentColor" />
          <circle cx="12" cy="12" r="2.4" fill="none" stroke="currentColor" strokeWidth="1.6" />
        </g>
      </svg>
    </span>
  );
}

/** Two prop blades around (12, 12), 24 × 24 box. */
export const PROP_BLADES =
  'M12 12C9.2 10.4 4.8 9.6 1.6 11.2c-.5 1.4 1.8 2.2 10.4.8zM12 12c2.8 1.6 7.2 2.4 10.4.8.5-1.4-1.8-2.2-10.4-.8z';

import clsx from 'clsx';
import type { SVGProps } from 'react';
import { ICONS, type IconName } from './icons';

export type { IconName } from './icons';

export interface IconProps extends Omit<SVGProps<SVGSVGElement>, 'name'> {
  name: IconName;
  /** px; defaults to 1.25em so icons sit with text. */
  size?: number | string;
  /** Accessible label. Omit for decorative icons (they get aria-hidden). */
  label?: string;
  strokeWidth?: number;
}

/** SF-Symbols-style line icon. Decorative by default; pass `label` when the icon stands alone. */
export function Icon({ name, size = '1.25em', label, strokeWidth = 1.75, className, ...rest }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={clsx('ui-icon', className)}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable="false"
      data-icon={name}
      {...rest}
    >
      {label ? <title>{label}</title> : null}
      {ICONS[name]}
    </svg>
  );
}

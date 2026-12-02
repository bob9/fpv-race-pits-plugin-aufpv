import clsx from 'clsx';
import { forwardRef, type ButtonHTMLAttributes } from 'react';
import { Icon, type IconName } from './Icon';
import { Spinner } from './Spinner';
import './IconButton.css';

export interface IconButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  icon: IconName;
  /** Required: icon-only buttons must have an accessible name. Also used as the tooltip (title). */
  label: string;
  variant?: 'plain' | 'filled' | 'tinted' | 'destructive';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  /** Toggle buttons: sets aria-pressed. */
  pressed?: boolean;
}

/** Icon-only button with a 44px hit area (32px visual for `sm`, still padded to 44 via ::before). */
export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { icon, label, variant = 'plain', size = 'md', loading, pressed, className, type = 'button', disabled, title, ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      aria-label={label}
      title={title ?? label}
      aria-pressed={pressed}
      aria-busy={loading || undefined}
      disabled={disabled || loading}
      className={clsx('ui-iconbutton', `ui-iconbutton--${variant}`, `ui-iconbutton--${size}`, className)}
      {...rest}
    >
      {loading ? <Spinner size={16} label={null} /> : <Icon name={icon} />}
    </button>
  );
});

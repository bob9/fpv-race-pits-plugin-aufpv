import clsx from 'clsx';
import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Link, type LinkProps } from '@/app/router';
import { Icon, type IconName } from './Icon';
import { Spinner } from './Spinner';
import './Button.css';

export type ButtonVariant = 'primary' | 'secondary' | 'tertiary' | 'destructive' | 'plain';
/** `hero` is the one huge race action (Stage heat, End heat): display type, club-colour glow. */
export type ButtonSize = 'sm' | 'md' | 'lg' | 'xl' | 'hero';

interface CommonProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Leading icon. */
  icon?: IconName;
  /** Trailing icon. */
  iconEnd?: IconName;
  /** Shows a spinner, keeps the width, disables the button and sets aria-busy. */
  loading?: boolean;
  /** Stretch to the container width. */
  block?: boolean;
  children?: ReactNode;
}

export interface ButtonProps extends CommonProps, Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {}

function classes({ variant = 'secondary', size = 'md', block, loading }: CommonProps, className?: string) {
  return clsx('ui-button', `ui-button--${variant}`, `ui-button--${size}`, block && 'ui-button--block', loading && 'is-loading', className);
}

function Content({ icon, iconEnd, loading, children }: CommonProps) {
  return (
    <>
      {loading ? (
        <span className="ui-button__spinner">
          <Spinner size={18} label={null} />
        </span>
      ) : null}
      <span className="ui-button__content">
        {icon ? <Icon name={icon} className="ui-button__icon" /> : null}
        {children !== undefined && children !== null ? <span className="ui-button__label">{children}</span> : null}
        {iconEnd ? <Icon name={iconEnd} className="ui-button__icon" /> : null}
      </span>
    </>
  );
}

/**
 * The one button. `primary` for the main action on a view (one per view), `secondary` for the rest,
 * `tertiary` for low-emphasis text actions, `destructive` for irreversible ones.
 */
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant, size, icon, iconEnd, loading = false, block, className, children, disabled, type = 'button', ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={classes({ variant, size, block, loading }, className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      <Content icon={icon} iconEnd={iconEnd} loading={loading}>
        {children}
      </Content>
    </button>
  );
});

export interface ButtonLinkProps extends CommonProps, Omit<LinkProps, 'children'> {}

/** A router link styled as a button (navigation, not actions). */
export const ButtonLink = forwardRef<HTMLAnchorElement, ButtonLinkProps>(function ButtonLink(
  { variant, size, icon, iconEnd, block, className, children, ...rest },
  ref,
) {
  return (
    <Link ref={ref} className={classes({ variant, size, block }, className)} {...rest}>
      <Content icon={icon} iconEnd={iconEnd}>
        {children}
      </Content>
    </Link>
  );
});

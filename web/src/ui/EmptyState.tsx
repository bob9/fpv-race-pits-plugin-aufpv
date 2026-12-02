import clsx from 'clsx';
import type { ReactNode } from 'react';
import { Icon, type IconName } from './Icon';
import { GateGlow } from './LightTrails';
import './EmptyState.css';

/** The app's brand image slots: none in the plugin's pages (the glowing gate is drawn instead). */
const BRAND_IMAGES: { empty?: string } = {};

export interface EmptyStateProps {
  icon?: IconName;
  title: ReactNode;
  description?: ReactNode;
  /** Buttons/links. Usually one primary action. */
  actions?: ReactNode;
  size?: 'sm' | 'md' | 'lg';
  /** Tone of the icon well: `danger` for error states. */
  tone?: 'neutral' | 'accent' | 'danger';
  /** Artwork instead of the icon well: `gate` is the glowing race gate (first-run and "nothing yet" states). */
  art?: 'icon' | 'gate' | ReactNode;
  className?: string;
}

/** Friendly placeholder for empty lists, first-run and error states. */
export function EmptyState({ icon = 'sparkles', title, description, actions, size = 'md', tone = 'neutral', art = 'icon', className }: EmptyStateProps) {
  return (
    <div className={clsx('ui-empty', `ui-empty--${size}`, `ui-empty--${tone}`, className)}>
      {art === 'icon' ? (
        <span className="ui-empty__icon">
          <Icon name={icon} />
        </span>
      ) : (
        <span className="ui-empty__art">{art === 'gate' ? <GateArt size={size === 'sm' ? 64 : 96} /> : art}</span>
      )}
      <h3 className="ui-empty__title">{title}</h3>
      {description ? <p className="ui-empty__description">{description}</p> : null}
      {actions ? <div className="ui-empty__actions">{actions}</div> : null}
    </div>
  );
}

/** The empty-state image slot when one is set, else the glowing gate. */
function GateArt({ size }: { size: number }) {
  return BRAND_IMAGES.empty ? (
    <img className="ui-empty__img" src={BRAND_IMAGES.empty} alt="" aria-hidden="true" width={size} height={size} decoding="async" />
  ) : (
    <GateGlow size={size} />
  );
}

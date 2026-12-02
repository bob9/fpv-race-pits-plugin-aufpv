import clsx from 'clsx';
import type { HTMLAttributes, ReactNode } from 'react';
import './Card.css';

export interface CardProps extends HTMLAttributes<HTMLElement> {
  /**
   * `elevated` is the glass panel (default); `outlined` is flat with a hairline; `inset` sits inside another card;
   * `tinted` is washed in the accent; `hero` is the big race-on-track panel; `pb` is the purple records panel.
   */
  variant?: 'elevated' | 'outlined' | 'inset' | 'tinted' | 'hero' | 'pb';
  padding?: 'none' | 'sm' | 'md' | 'lg';
  /** Soft glow in the club colour behind the top-right corner. */
  glow?: boolean;
  /** Renders an <article> (self-contained content) instead of a <div>. */
  as?: 'div' | 'article' | 'section' | 'li';
  /** Makes the whole card hover/press like a control (use with an inner link/button for semantics). */
  interactive?: boolean;
}

export function Card({ variant = 'elevated', padding = 'md', as: Tag = 'div', interactive, glow, className, ...rest }: CardProps) {
  return (
    <Tag
      className={clsx('ui-card', `ui-card--${variant}`, `ui-card--pad-${padding}`, interactive && 'ui-card--interactive', glow && 'ui-card--glow', className)}
      {...rest}
    />
  );
}

export interface CardHeaderProps {
  title: ReactNode;
  subtitle?: ReactNode;
  /** Right-aligned actions. */
  actions?: ReactNode;
  /** Small uppercase label above the title. */
  eyebrow?: ReactNode;
  headingLevel?: 2 | 3 | 4;
  id?: string;
}

export function CardHeader({ title, subtitle, actions, eyebrow, headingLevel = 3, id }: CardHeaderProps) {
  const H = `h${headingLevel}` as 'h2' | 'h3' | 'h4';
  return (
    <div className="ui-card__header">
      <div className="ui-card__titles">
        {eyebrow ? <span className="ui-eyebrow">{eyebrow}</span> : null}
        <H className="ui-card__title" id={id}>
          {title}
        </H>
        {subtitle ? <p className="ui-card__subtitle">{subtitle}</p> : null}
      </div>
      {actions ? <div className="ui-card__actions">{actions}</div> : null}
    </div>
  );
}

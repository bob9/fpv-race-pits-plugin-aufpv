import clsx from 'clsx';
import { useId, type CSSProperties } from 'react';
import './LightTrails.css';

export interface LightTrailsProps {
  /**
   * `hero`: two long sweeping trails across a wide panel (race control, website hero).
   * `card`: a tighter pair for cards and the phone "on deck" card.
   * `corner`: a single trail tucked into the top-right corner.
   */
  variant?: 'hero' | 'card' | 'corner';
  /** Warm trail colour (default the club accent). Any CSS colour or var(). */
  color?: string;
  /** Cool trail colour (default the info colour). */
  coolColor?: string;
  /** Draw-in animation on mount (off automatically for reduced motion). */
  animate?: boolean;
  /** 0–1. */
  opacity?: number;
  className?: string;
  style?: CSSProperties;
}

const PATHS = {
  hero: {
    box: '0 0 1440 320',
    warm: 'M-20 260 C 260 120, 520 300, 820 150 S 1260 40, 1470 120',
    cool: 'M-20 290 C 300 200, 600 250, 900 190 S 1300 120, 1470 170',
  },
  card: {
    box: '0 0 360 160',
    warm: 'M0 140 C 90 40, 200 160, 360 30',
    cool: 'M0 155 C 120 70, 220 150, 360 60',
  },
  corner: {
    box: '0 0 400 200',
    warm: 'M60 210 C 160 120, 240 170, 420 20',
    cool: 'M120 220 C 220 150, 300 170, 420 70',
  },
} as const;

/**
 * Decorative light trails — the "drone racing at night" accent from Design 2.0. Purely decorative
 * (aria-hidden, no pointer events); positioned absolutely by its parent; respects reduced motion.
 */
export function LightTrails({ variant = 'hero', color = 'var(--accent)', coolColor = 'var(--info)', animate = true, opacity, className, style }: LightTrailsProps) {
  const id = useId().replace(/:/g, '');
  const p = PATHS[variant];
  return (
    <svg
      className={clsx('ui-trails', `ui-trails--${variant}`, animate && 'is-animated', className)}
      viewBox={p.box}
      preserveAspectRatio="none"
      aria-hidden="true"
      focusable="false"
      style={{ ...(opacity !== undefined ? { opacity } : {}), ...style }}
    >
      <defs>
        <linearGradient id={`${id}w`} x1="0" x2="1">
          <stop offset="0" style={{ stopColor: color, stopOpacity: 0 }} />
          <stop offset="0.6" style={{ stopColor: color, stopOpacity: 0.9 }} />
          <stop offset="1" style={{ stopColor: `color-mix(in srgb, ${color} 45%, white)`, stopOpacity: 1 }} />
        </linearGradient>
        <linearGradient id={`${id}c`} x1="0" x2="1">
          <stop offset="0" style={{ stopColor: coolColor, stopOpacity: 0 }} />
          <stop offset="0.7" style={{ stopColor: coolColor, stopOpacity: 0.8 }} />
          <stop offset="1" style={{ stopColor: `color-mix(in srgb, ${coolColor} 30%, white)`, stopOpacity: 1 }} />
        </linearGradient>
      </defs>
      <path className="ui-trails__warm" d={p.warm} fill="none" stroke={`url(#${id}w)`} strokeWidth={variant === 'hero' ? 2.5 : 3} pathLength={900} />
      <path className="ui-trails__cool" d={p.cool} fill="none" stroke={`url(#${id}c)`} strokeWidth={1.5} pathLength={900} />
    </svg>
  );
}

export interface GateGlowProps {
  /** Size in px (square). */
  size?: number;
  className?: string;
}

/** A glowing race gate (empty states, first run). Decorative; club accent + cool secondary. */
export function GateGlow({ size = 96, className }: GateGlowProps) {
  const id = useId().replace(/:/g, '');
  return (
    <svg className={clsx('ui-gate', className)} width={size} height={size} viewBox="0 0 96 96" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id={`${id}g`} cx="50%" cy="55%" r="50%">
          <stop offset="0" style={{ stopColor: 'var(--accent)', stopOpacity: 0.45 }} />
          <stop offset="1" style={{ stopColor: 'var(--accent)', stopOpacity: 0 }} />
        </radialGradient>
        <linearGradient id={`${id}s`} x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" style={{ stopColor: 'var(--accent)' }} />
          <stop offset="1" style={{ stopColor: 'var(--info)' }} />
        </linearGradient>
      </defs>
      <circle cx="48" cy="52" r="46" fill={`url(#${id}g)`} />
      <path d="M22 78 V40 a26 26 0 0 1 52 0 V78" fill="none" stroke={`url(#${id}s)`} strokeWidth="5" strokeLinecap="round" />
      <path className="ui-gate__trail" d="M6 70 C 30 58, 54 76, 90 52" fill="none" stroke="var(--accent)" strokeOpacity="0.8" strokeWidth="2" strokeLinecap="round" pathLength={200} />
    </svg>
  );
}

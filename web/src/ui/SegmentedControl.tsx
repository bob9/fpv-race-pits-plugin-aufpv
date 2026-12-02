import clsx from 'clsx';
import { useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { Icon, type IconName } from './Icon';
import { useControllableState } from './hooks/useControllableState';
import './SegmentedControl.css';

export interface SegmentOption<V extends string> {
  value: V;
  label: ReactNode;
  icon?: IconName;
  disabled?: boolean;
  /** Accessible name when label is icon-only. */
  'aria-label'?: string;
}

export interface SegmentedControlProps<V extends string> {
  options: readonly SegmentOption<V>[];
  value?: V;
  defaultValue?: V;
  onChange?: (value: V) => void;
  /** Accessible group name (required — the control has no visible label of its own). */
  label: string;
  size?: 'sm' | 'md';
  block?: boolean;
  className?: string;
}

/** Mutually exclusive choice with a sliding thumb (radiogroup + roving tabindex). */
export function SegmentedControl<V extends string>({
  options,
  value,
  defaultValue,
  onChange,
  label,
  size = 'md',
  block,
  className,
}: SegmentedControlProps<V>) {
  const first = options[0]?.value;
  const [current, setCurrent] = useControllableState<V | undefined>(value, defaultValue ?? first, (v) => v !== undefined && onChange?.(v));
  const refs = useRef<Array<HTMLButtonElement | null>>([]);
  const [thumb, setThumb] = useState<{ left: number; width: number } | null>(null);
  const index = Math.max(0, options.findIndex((o) => o.value === current));

  useLayoutEffect(() => {
    const el = refs.current[index];
    if (!el) return undefined;
    const measure = () => setThumb((t) => (t && t.left === el.offsetLeft && t.width === el.offsetWidth ? t : { left: el.offsetLeft, width: el.offsetWidth }));
    measure();
    // Re-measure when layout changes (web fonts finishing loading, container resizes, labels change).
    const ro = new ResizeObserver(measure);
    const parent = el.parentElement;
    if (parent) ro.observe(parent);
    refs.current.forEach((b) => b && ro.observe(b));
    return () => ro.disconnect();
  }, [index, options.length]);

  const move = (from: number, dir: 1 | -1) => {
    for (let step = 1; step <= options.length; step++) {
      const i = (from + dir * step + options.length) % options.length;
      const opt = options[i];
      if (opt && !opt.disabled) {
        setCurrent(opt.value);
        refs.current[i]?.focus();
        return;
      }
    }
  };
  const onKey = (e: KeyboardEvent, i: number) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault();
      move(i, 1);
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault();
      move(i, -1);
    }
  };

  return (
    <div role="radiogroup" aria-label={label} className={clsx('ui-segmented', `ui-segmented--${size}`, block && 'ui-segmented--block', className)}>
      {thumb ? <span className="ui-segmented__thumb" aria-hidden="true" style={{ transform: `translateX(${thumb.left}px)`, width: thumb.width }} /> : null}
      {options.map((o, i) => {
        const selected = i === index;
        return (
          <button
            key={o.value}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role="radio"
            aria-checked={selected}
            aria-label={o['aria-label']}
            tabIndex={selected ? 0 : -1}
            disabled={o.disabled}
            className={clsx('ui-segmented__option', selected && 'is-selected')}
            onClick={() => setCurrent(o.value)}
            onKeyDown={(e) => onKey(e, i)}
          >
            {o.icon ? <Icon name={o.icon} /> : null}
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

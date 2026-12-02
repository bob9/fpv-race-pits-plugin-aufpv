import clsx from 'clsx';
import { forwardRef, useEffect, useRef, type InputHTMLAttributes, type ReactNode } from 'react';
import { Icon } from './Icon';
import { useStableId } from './hooks/useId';
import './Checkbox.css';

export interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'onChange'> {
  label?: ReactNode;
  description?: ReactNode;
  /** Mixed state ("some selected"). */
  indeterminate?: boolean;
  onChange?: (checked: boolean) => void;
}

/** Native checkbox with a calm custom box; label and description are clickable. */
export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(function Checkbox(
  { label, description, indeterminate = false, onChange, className, id, disabled, ...rest },
  ref,
) {
  const inner = useRef<HTMLInputElement | null>(null);
  const cid = useStableId(id, 'checkbox');
  const descId = description ? `${cid}-desc` : undefined;
  useEffect(() => {
    if (inner.current) inner.current.indeterminate = indeterminate;
  }, [indeterminate]);
  return (
    <label className={clsx('ui-checkbox', disabled && 'is-disabled', className)} htmlFor={cid}>
      <span className="ui-checkbox__box">
        <input
          ref={(el) => {
            inner.current = el;
            if (typeof ref === 'function') ref(el);
            else if (ref) ref.current = el;
          }}
          id={cid}
          type="checkbox"
          className="ui-checkbox__input"
          disabled={disabled}
          aria-labelledby={label ? `${cid}-label` : undefined}
          aria-describedby={descId}
          aria-checked={indeterminate ? 'mixed' : undefined}
          onChange={(e) => onChange?.(e.target.checked)}
          {...rest}
        />
        <span className="ui-checkbox__mark" aria-hidden="true">
          <Icon name={indeterminate ? 'minus' : 'check'} strokeWidth={2.75} size={14} />
        </span>
      </span>
      {label || description ? (
        <span className="ui-checkbox__text">
          {label ? (
            <span id={`${cid}-label`} className="ui-checkbox__label">
              {label}
            </span>
          ) : null}
          {description ? (
            <span id={descId} className="ui-checkbox__description">
              {description}
            </span>
          ) : null}
        </span>
      ) : null}
    </label>
  );
});

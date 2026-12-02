import clsx from 'clsx';
import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { useFieldControl } from './Field';
import { useControllableState } from './hooks/useControllableState';
import { useStableId } from './hooks/useId';
import './Switch.css';

export interface SwitchProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onChange' | 'value' | 'defaultValue'> {
  checked?: boolean;
  defaultChecked?: boolean;
  onChange?: (checked: boolean) => void;
  /** Visible label next to the switch. Without it, pass `aria-label` or wrap in <Field>/<Row>. */
  label?: ReactNode;
  description?: ReactNode;
  size?: 'sm' | 'md';
}

/** iOS-style on/off switch (role="switch"). */
export const Switch = forwardRef<HTMLButtonElement, SwitchProps>(function Switch(
  { checked, defaultChecked = false, onChange, label, description, size = 'md', className, disabled, id, ...rest },
  ref,
) {
  const [on, setOn] = useControllableState(checked, defaultChecked, onChange);
  const field = useFieldControl({ id });
  const autoId = useStableId(field.id, 'switch');
  const labelId = `${autoId}-label`;
  const descId = description ? `${autoId}-desc` : undefined;
  const control = (
    <button
      ref={ref}
      type="button"
      role="switch"
      id={autoId}
      aria-checked={on}
      aria-labelledby={label ? labelId : undefined}
      aria-describedby={[descId, field['aria-describedby']].filter(Boolean).join(' ') || undefined}
      disabled={disabled}
      className={clsx('ui-switch', `ui-switch--${size}`, !label && className)}
      onClick={() => setOn(!on)}
      {...rest}
    >
      <span className="ui-switch__thumb" aria-hidden="true" />
    </button>
  );
  if (!label) return control;
  return (
    <div className={clsx('ui-switch-row', disabled && 'is-disabled', className)}>
      <span className="ui-switch-row__text">
        <span id={labelId} className="ui-switch-row__label" onClick={() => !disabled && setOn(!on)}>
          {label}
        </span>
        {description ? (
          <span id={descId} className="ui-switch-row__description">
            {description}
          </span>
        ) : null}
      </span>
      {control}
    </div>
  );
});

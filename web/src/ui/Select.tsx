import clsx from 'clsx';
import { forwardRef, type ReactNode, type SelectHTMLAttributes } from 'react';
import { useFieldControl } from './Field';
import { Icon } from './Icon';
import './Field.css';
import './Select.css';

export interface SelectOption {
  value: string;
  label: ReactNode;
  disabled?: boolean;
}

export interface SelectProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, 'size' | 'onChange'> {
  options?: readonly SelectOption[];
  /** Shown as a disabled first option when value is empty. */
  placeholder?: string;
  size?: 'sm' | 'md' | 'lg';
  invalid?: boolean;
  /** Receives the selected value. */
  onValueChange?: (value: string) => void;
  onChange?: SelectHTMLAttributes<HTMLSelectElement>['onChange'];
}

/** Native select (best on phones and with screen readers), styled to match. */
export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  { options, placeholder, size = 'md', invalid, className, disabled, id, required, children, onValueChange, onChange, ...rest },
  ref,
) {
  const field = useFieldControl({ id, required, 'aria-describedby': rest['aria-describedby'], 'aria-invalid': invalid || undefined });
  return (
    <div className={clsx('ui-control', 'ui-select', `ui-control--${size}`, (invalid || field['aria-invalid']) && 'is-invalid', disabled && 'is-disabled', className)}>
      <select
        ref={ref}
        disabled={disabled}
        className="ui-control__input ui-select__input"
        onChange={(e) => {
          onChange?.(e);
          onValueChange?.(e.target.value);
        }}
        {...rest}
        {...field}
      >
        {placeholder ? (
          <option value="" disabled>
            {placeholder}
          </option>
        ) : null}
        {options?.map((o) => (
          <option key={o.value} value={o.value} disabled={o.disabled}>
            {o.label}
          </option>
        ))}
        {children}
      </select>
      <Icon name="chevron-up-down" className="ui-select__chevron" size={16} />
    </div>
  );
});

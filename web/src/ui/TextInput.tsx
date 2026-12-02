import clsx from 'clsx';
import { forwardRef, type InputHTMLAttributes, type ReactNode } from 'react';
import { useFieldControl } from './Field';
import { Icon, type IconName } from './Icon';
import './Field.css';

export interface TextInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size'> {
  /** Leading icon. */
  icon?: IconName;
  /** Trailing content (unit, button, spinner). */
  trailing?: ReactNode;
  size?: 'sm' | 'md' | 'lg';
  invalid?: boolean;
  /** Class for the outer control box. */
  className?: string;
  /** Class for the <input> itself. */
  inputClassName?: string;
}

/** Single-line text input. Inside a <Field> it is labelled automatically. */
export const TextInput = forwardRef<HTMLInputElement, TextInputProps>(function TextInput(
  { icon, trailing, size = 'md', invalid, className, inputClassName, disabled, type = 'text', id, required, ...rest },
  ref,
) {
  const field = useFieldControl({
    id,
    required,
    'aria-describedby': rest['aria-describedby'],
    'aria-invalid': invalid || undefined,
  });
  return (
    <div className={clsx('ui-control', `ui-control--${size}`, (invalid || field['aria-invalid']) && 'is-invalid', disabled && 'is-disabled', className)}>
      {icon ? <Icon name={icon} className="ui-control__icon" /> : null}
      <input ref={ref} type={type} disabled={disabled} className={clsx('ui-control__input', inputClassName)} {...rest} {...field} />
      {trailing ? <span className="ui-control__affix">{trailing}</span> : null}
    </div>
  );
});

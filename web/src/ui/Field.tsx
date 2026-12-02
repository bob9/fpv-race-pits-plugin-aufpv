import clsx from 'clsx';
import { createContext, useContext, type ReactNode } from 'react';
import { t } from '@/i18n';
import { Icon } from './Icon';
import { useStableId } from './hooks/useId';
import './Field.css';

interface FieldContextValue {
  id: string;
  describedBy: string | undefined;
  invalid: boolean;
  required: boolean;
}

const FieldContext = createContext<FieldContextValue | null>(null);

/** Props a control inside a <Field> should spread: id, aria-describedby, aria-invalid, required. */
export interface FieldControlProps {
  id?: string;
  'aria-describedby'?: string;
  'aria-invalid'?: boolean;
  required?: boolean;
}

/**
 * Merge the surrounding Field's ids with the control's own props. Controls call this so they are
 * labelled and described automatically when wrapped in <Field>.
 */
export function useFieldControl(own: FieldControlProps = {}): FieldControlProps {
  const ctx = useContext(FieldContext);
  if (!ctx) return own;
  const describedBy = [ctx.describedBy, own['aria-describedby']].filter(Boolean).join(' ') || undefined;
  return {
    id: own.id ?? ctx.id,
    'aria-describedby': describedBy,
    'aria-invalid': own['aria-invalid'] ?? (ctx.invalid || undefined),
    required: own.required ?? (ctx.required || undefined),
  };
}

export interface FieldProps {
  label: ReactNode;
  /** Helper text under the control. */
  hint?: ReactNode;
  /** Error message; marks the control invalid. */
  error?: ReactNode;
  required?: boolean;
  /** Shows a quiet "Optional" tag next to the label. */
  optional?: boolean;
  /** Id for the control (generated if omitted). */
  id?: string;
  /** Visually hide the label (still announced). */
  hideLabel?: boolean;
  /** Put the label beside the control (settings rows). */
  inline?: boolean;
  className?: string;
  children: ReactNode;
}

/** Label + control + hint/error, wired for screen readers. */
export function Field({ label, hint, error, required = false, optional, id, hideLabel, inline, className, children }: FieldProps) {
  const controlId = useStableId(id, 'field');
  const hintId = hint ? `${controlId}-hint` : undefined;
  const errorId = error ? `${controlId}-error` : undefined;
  const describedBy = [errorId, hintId].filter(Boolean).join(' ') || undefined;
  return (
    <FieldContext.Provider value={{ id: controlId, describedBy, invalid: Boolean(error), required }}>
      <div className={clsx('ui-field', inline && 'ui-field--inline', error ? 'is-invalid' : undefined, className)}>
        <label htmlFor={controlId} className={clsx('ui-field__label', hideLabel && 'visually-hidden')}>
          {label}
          {required ? (
            <span className="ui-field__required" aria-hidden="true">
              {' '}
              *
            </span>
          ) : null}
          {optional ? <span className="ui-field__optional">{t('Optional')}</span> : null}
        </label>
        <div className="ui-field__control">{children}</div>
        {error ? (
          <p id={errorId} className="ui-field__error" role="alert">
            <Icon name="warning" size="1em" />
            {error}
          </p>
        ) : null}
        {hint ? (
          <p id={hintId} className="ui-field__hint">
            {hint}
          </p>
        ) : null}
      </div>
    </FieldContext.Provider>
  );
}

import clsx from 'clsx';
import { forwardRef, useCallback, useEffect, useRef, type TextareaHTMLAttributes } from 'react';
import { useFieldControl } from './Field';
import './Field.css';
import './Textarea.css';

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  /** Grow with content up to `maxRows`. */
  autosize?: boolean;
  maxRows?: number;
  invalid?: boolean;
  /** Monospace (custom CSS, JSON). */
  mono?: boolean;
}

/** Multi-line text input. */
export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { autosize, maxRows = 12, invalid, mono, className, disabled, id, required, rows = 3, onInput, ...rest },
  ref,
) {
  const inner = useRef<HTMLTextAreaElement | null>(null);
  const field = useFieldControl({ id, required, 'aria-describedby': rest['aria-describedby'], 'aria-invalid': invalid || undefined });
  const setRefs = (el: HTMLTextAreaElement | null) => {
    inner.current = el;
    if (typeof ref === 'function') ref(el);
    else if (ref) ref.current = el;
  };
  const resize = useCallback(() => {
    const el = inner.current;
    if (!autosize || !el) return;
    el.style.height = 'auto';
    const line = parseFloat(getComputedStyle(el).lineHeight) || 20;
    el.style.height = `${Math.min(el.scrollHeight, line * maxRows + 24)}px`;
  }, [autosize, maxRows]);
  useEffect(resize, [resize, rest.value]);
  return (
    <div className={clsx('ui-control', 'ui-textarea', (invalid || field['aria-invalid']) && 'is-invalid', disabled && 'is-disabled', className)}>
      <textarea
        ref={setRefs}
        rows={rows}
        disabled={disabled}
        className={clsx('ui-control__input', 'ui-textarea__input', mono && 'ui-textarea__input--mono')}
        onInput={(e) => {
          resize();
          onInput?.(e);
        }}
        {...rest}
        {...field}
      />
    </div>
  );
});

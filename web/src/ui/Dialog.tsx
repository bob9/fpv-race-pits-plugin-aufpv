import clsx from 'clsx';
import {
  useCallback,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from 'react';
import { usePageMode } from '@/app/pageMode';
import { bridge } from '@/bridge/bridge';
import { t } from '@/i18n';
import { IconButton } from './IconButton';
import { Portal } from './hooks/Portal';
import { useEscape } from './hooks/useEscape';
import { useFocusTrap } from './hooks/useFocusTrap';
import { useStableId } from './hooks/useId';
import { usePresence } from './hooks/usePresence';
import { useScrollLock } from './hooks/useScrollLock';
import './overlay.css';
import './Dialog.css';

export interface DialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  /** Footer actions, right-aligned (primary last). */
  actions?: ReactNode;
  size?: 'sm' | 'md' | 'lg';
  /** Default true. When false, Esc and scrim clicks do nothing (forced choice). */
  dismissible?: boolean;
  /** Show the × button in the corner. Default true for md/lg, false for sm (alerts). */
  showClose?: boolean;
  /** `alertdialog` for confirmations that interrupt. */
  role?: 'dialog' | 'alertdialog';
  initialFocus?: RefObject<HTMLElement | null>;
  className?: string;
}

/** Centred modal. Focus is trapped and returned to the trigger on close. */
export function Dialog({
  open,
  onOpenChange,
  title,
  description,
  children,
  actions,
  size = 'md',
  dismissible = true,
  showClose,
  role = 'dialog',
  initialFocus,
  className,
}: DialogProps) {
  const { mounted, state } = usePresence(open, 220);
  const ref = useRef<HTMLDivElement | null>(null);
  const [ready, setReady] = useState(false);
  const setPanel = useCallback((el: HTMLDivElement | null) => {
    ref.current = el;
    setReady(el !== null);
  }, []);
  const titleId = useStableId(undefined, 'dialog-title');
  const descId = useStableId(undefined, 'dialog-desc');
  const close = () => onOpenChange(false);
  const withClose = showClose ?? size !== 'sm';

  // Plugin pages: an inline panel has no room for a modal (the app sizes it to its content), so the dialog opens in
  // place, where the person pressed; dialog and full pages show it as the app does.
  const inline = usePageMode() === 'panel';
  useFocusTrap(ref, open && ready && !inline, { initialFocus });
  useEscape(() => dismissible && close(), open);
  useScrollLock(open && !inline);

  if (!mounted) return null;
  if (inline) {
    return (
      <div
        ref={setPanel}
        role={role}
        aria-labelledby={titleId}
        aria-describedby={description ? descId : undefined}
        className={clsx('ui-dialog', `ui-dialog--${size}`, 'ui-dialog--inline', className)}
        data-state={state}
        tabIndex={-1}
      >
        <div className="ui-dialog__header">
          <h2 id={titleId} className="ui-dialog__title">
            {title}
          </h2>
          {withClose ? <IconButton icon="close" label={t('Close')} variant="filled" size="sm" onClick={close} className="ui-dialog__close" /> : null}
        </div>
        {description ? (
          <p id={descId} className="ui-dialog__description">
            {description}
          </p>
        ) : null}
        {children ? <div className="ui-dialog__body">{children}</div> : null}
        {actions ? <div className="ui-dialog__actions">{actions}</div> : null}
      </div>
    );
  }
  return (
    <Portal>
      <div className="ui-dialog-root" data-state={state}>
        <div className="ui-overlay-scrim" data-state={state} aria-hidden="true" onClick={dismissible ? close : undefined} />
        <div
          ref={setPanel}
          role={role}
          aria-modal="true"
          aria-labelledby={titleId}
          aria-describedby={description ? descId : undefined}
          className={clsx('ui-dialog', `ui-dialog--${size}`, className)}
          data-state={state}
          tabIndex={-1}
        >
          <div className="ui-dialog__header">
            <h2 id={titleId} className="ui-dialog__title">
              {title}
            </h2>
            {withClose ? <IconButton icon="close" label={t('Close')} variant="filled" size="sm" onClick={close} className="ui-dialog__close" /> : null}
          </div>
          {description ? (
            <p id={descId} className="ui-dialog__description">
              {description}
            </p>
          ) : null}
          {children ? <div className="ui-dialog__body">{children}</div> : null}
          {actions ? <div className="ui-dialog__actions">{actions}</div> : null}
        </div>
      </div>
    </Portal>
  );
}

export interface ConfirmOptions {
  title: string;
  description?: string;
  confirmLabel?: string;
  /** Styles the confirm button as destructive. */
  destructive?: boolean;
}

type ConfirmFn = (opts: ConfirmOptions) => Promise<boolean>;

/**
 * Plugin pages ask the app's own confirm dialog (bridge `confirm`): it is drawn over the whole app, never inside the
 * frame. Kept so the ported screens and tests mount the same tree as in the app.
 */
export function ConfirmProvider({ children }: { children: ReactNode }) {
  return <>{children}</>;
}

/** `const confirm = useConfirm(); if (await confirm({ title: 'Delete heat?', destructive: true })) …` */
export function useConfirm(): ConfirmFn {
  return useCallback<ConfirmFn>((opts) => bridge().confirm(opts), []);
}

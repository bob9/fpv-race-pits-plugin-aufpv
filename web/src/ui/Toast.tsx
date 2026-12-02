import { useCallback, type ReactNode } from 'react';
import { bridge, type ToastTone } from '@/bridge/bridge';

/*
 * The app's toasts, for a page in the plugin frame: the app shows them (bridge `toast`), over the whole window and
 * with the plugin's name, exactly like its own. Same call as in the app: toast({ title, description, tone }).
 */

export type { ToastTone };

export interface ToastOptions {
  title: string;
  description?: string;
  tone?: ToastTone;
}

export type ToastFn = (opts: ToastOptions) => void;

/** Kept so the ported screens and tests mount the same tree as in the app. */
export function ToastProvider({ children }: { children: ReactNode }) {
  return <>{children}</>;
}

export function useToast(): ToastFn {
  return useCallback<ToastFn>((opts) => bridge().toast(opts), []);
}

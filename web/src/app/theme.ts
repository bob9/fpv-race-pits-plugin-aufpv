import type { BridgeInit } from '@/bridge/bridge';

/**
 * The app's look on this page: every design token it sent (spacing, type, radius, motion… and the club theme's
 * colours and fonts on top) as CSS variables on :root, and light or dark like the app. The copied tokens.css is only
 * the fallback for a page opened on its own.
 */
export function applyTheme(init: Pick<BridgeInit, 'tokens' | 'theme' | 'mode'>, root: HTMLElement = document.documentElement): void {
  const vars = { ...init.tokens, ...init.theme };
  for (const [name, value] of Object.entries(vars)) {
    if (!name.startsWith('--') || typeof value !== 'string' || value.length > 2000) continue;
    root.style.setProperty(name, value);
  }
  root.dataset.theme = init.mode;
  root.style.colorScheme = init.mode;
}

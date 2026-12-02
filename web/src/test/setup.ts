import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, vi } from 'vitest';
import { setBridge } from '@/bridge/bridge';
import { applyCatalog } from '@/i18n';
import { clearEtagCache } from '@/api';

(globalThis as { __FRP_TEST__?: boolean }).__FRP_TEST__ = true;

afterEach(() => {
  cleanup();
  setBridge(null);
  clearEtagCache();
  applyCatalog('en', {});
});

// jsdom lacks these browser APIs; provide quiet, deterministic stand-ins (as the app's test setup does).
if (!window.matchMedia) {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: (query: string): MediaQueryList => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: () => undefined,
      removeListener: () => undefined,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      dispatchEvent: () => false,
    }),
  });
}

if (!('ResizeObserver' in window)) {
  class RO {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  Object.defineProperty(window, 'ResizeObserver', { writable: true, value: RO });
}

if (!HTMLElement.prototype.scrollIntoView) HTMLElement.prototype.scrollIntoView = vi.fn();

if (!globalThis.CSS?.escape) {
  Object.defineProperty(globalThis, 'CSS', { writable: true, value: { escape: (s: string) => s.replace(/["\\]/g, '\\$&'), supports: () => false } });
}

import { createContext, useContext } from 'react';

/**
 * How the app shows this page: `panel` inline in one of its screens (auto-height, no room for a modal), `dialog` in
 * its own dialog (ends with `close`), `page` as a full plugin page.
 */
export type PageMode = 'panel' | 'dialog' | 'page';

export const PageModeContext = createContext<PageMode>('page');

export function usePageMode(): PageMode {
  return useContext(PageModeContext);
}

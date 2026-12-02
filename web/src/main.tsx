import { StrictMode, type ComponentType } from 'react';
import { createRoot } from 'react-dom/client';
import { PageRoot } from '@/app/Shell';
import type { PageMode } from '@/app/pageMode';
import { ClubEventPilotsDialog } from '@/pages/clubEventPilots';
import { ClubEventsPanel } from '@/pages/clubEvents';
import { ImportPackDialog } from '@/pages/importPack';
import { SendToPanel } from '@/pages/sendTo';
import { MeetingSyncPage, SettingsPage, WebsitePanel } from '@/pages/website';
import './theme/tokens.css';
import './theme/base.css';
import './theme/fonts.css';
import './app/sandbox.css';

/**
 * The AUFPV plugin's pages. Every page in ui/ is the same script; its <body data-page="…"> says which screen it is and
 * how the app shows it (scripts/pages.mjs writes one HTML file per entry here).
 */
export const PAGES: Record<string, { mode: PageMode; title: string; Component: ComponentType }> = {
  website: { mode: 'panel', title: 'AUFPV publishing', Component: WebsitePanel },
  settings: { mode: 'page', title: 'AUFPV', Component: SettingsPage },
  'meeting-sync': { mode: 'page', title: 'Sync meeting from AUFPV', Component: MeetingSyncPage },
  'club-events': { mode: 'panel', title: 'AUFPV clubs and their events', Component: ClubEventsPanel },
  'club-event-pilots': { mode: 'dialog', title: 'From a club event', Component: ClubEventPilotsDialog },
  'import-pack': { mode: 'dialog', title: 'Import AUFPV pilot pack', Component: ImportPackDialog },
  'send-to': { mode: 'panel', title: 'Send to AUFPV', Component: SendToPanel },
};

function start() {
  const el = document.getElementById('root');
  if (!el) return;
  const name = document.body.dataset.page ?? new URLSearchParams(location.search).get('page') ?? 'settings';
  const page = PAGES[name] ?? PAGES.settings!;
  createRoot(el).render(
    <StrictMode>
      <PageRoot mode={page.mode}>
        <page.Component />
      </PageRoot>
    </StrictMode>,
  );
}

if (typeof document !== 'undefined' && !(globalThis as { __FRP_TEST__?: boolean }).__FRP_TEST__) start();

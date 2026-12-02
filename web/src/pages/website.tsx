import { MeetingSync } from '@/features/aufpv/MeetingSync.tsx';
import WebsiteSections from '@/features/aufpv/WebsiteSections';
import '@/features/aufpv/Website.css';

/*
 * Settings → Website & sharing (slot `settings.website.sections`, a panel; also the full page `settings`): AUFPV's
 * cards — publishing and the sync queue, your AUFPV clubs, meeting sync, race day from the club website, lap
 * corrections, paste a round — in the app's Website & sharing column. ⌘K deep links (#meeting-sync, #paste-round,
 * #aufpv-clubs) come as the route's hash and scroll to their card.
 */
export function WebsitePanel() {
  return (
    <div className="aufpv-page frp-embedded">
      <WebsiteSections />
    </div>
  );
}

/** The same cards as a full plugin page (Settings → AUFPV). */
export function SettingsPage() {
  return (
    <div className="aufpv-page frp-page--padded">
      <WebsiteSections />
    </div>
  );
}

/** Sync meeting from AUFPV on its own (the main-menu entry the built-in had: /settings/website#meeting-sync). */
export function MeetingSyncPage() {
  return (
    <div className="aufpv-page aufpv-page--narrow frp-page--padded">
      <MeetingSync headingLevel={2} />
    </div>
  );
}

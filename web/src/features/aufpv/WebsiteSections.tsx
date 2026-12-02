import { useEffect } from 'react';
import { useLocation } from '@/app/router';
import { usePlatform, useSyncLive } from './api';
import { ClubConnectionsCard } from './ClubConnections';
import { Corrections } from './Corrections';
import { MeetingSync } from './MeetingSync.tsx';
import { PasteRound } from './PasteRound';
import { PublishOnline } from './PublishOnline';
import { RemoteControl } from './RemoteControl';

/**
 * AUFPV's cards on Settings → Website & sharing (slot settings.website.sections, in place of the plain "Publish
 * online" card: its own has the same server-mode row): publishing, your AUFPV clubs (once linked: which is live,
 * disconnect one), meeting sync, race control, lap corrections and paste a round. Their events are on Events → Your clubs.
 */
export default function WebsiteSections() {
  useSyncLive();
  const platform = usePlatform();
  const { hash } = useLocation();
  // Deep links (⌘K "Paste a round from AUFPV" → #paste-round) scroll to their card once it is here.
  useEffect(() => {
    if (!hash) return;
    const timer = window.setTimeout(() => document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 150);
    return () => window.clearTimeout(timer);
  }, [hash]);
  return (
    <>
      <PublishOnline />
      {platform.data?.linked ? <ClubConnectionsCard headingLevel={3} /> : null}
      <MeetingSync />
      <RemoteControl />
      <Corrections linked={!!platform.data?.linked} />
      <PasteRound />
    </>
  );
}

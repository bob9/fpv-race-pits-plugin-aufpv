import { useState } from 'react';
import type { PilotSourceEvent } from '@/app/slots';
import { bridge } from '@/bridge/bridge';
import { ClubEventPilots } from '@/features/aufpv/ClubEventPilots';
import '@/features/events/Events.css';

/**
 * New event → "From a club event" (slot `events.new.pilotSources`, kind `source`: a dialog page). Picking a club
 * event closes the dialog with the pick — `{id, name, club, clubName, registered, names, people}` — and the app brings
 * those pilots into the new event; once it exists, the plugin's `club-event-created` action links it to the club event.
 */
export function ClubEventPilotsDialog() {
  const [picked, setPicked] = useState<PilotSourceEvent | null>(null);
  return (
    <div className="frp-page--padded">
      <ClubEventPilots
        picked={picked}
        onPick={(pick) => {
          setPicked(pick);
          bridge().close(pick);
        }}
      />
    </div>
  );
}

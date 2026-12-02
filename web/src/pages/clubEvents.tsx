import { usePageContext } from '@/app/init';
import AufpvSiteEvents from '@/features/aufpv/AufpvSiteEvents';
import '@/features/events/Events.css';

/** All events → Your clubs → AUFPV (slot `events.list.sites`, a panel; context `{localIds}`: this laptop's event ids). */
export function ClubEventsPanel() {
  const context = usePageContext<{ localIds?: string[] }>();
  return (
    <div className="ev-clubs frp-embedded">
      <AufpvSiteEvents context={context} />
    </div>
  );
}

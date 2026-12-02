import { useMemo } from 'react';
import { usePageContext } from '@/app/init';
import { bridge } from '@/bridge/bridge';
import SendToAufpv from '@/features/aufpv/SendToAufpv';
import '@/features/events/Events.css';

/**
 * An event's Send to a site → AUFPV (slot `events.event.sendTo`, a panel; context `{eventId, name, date}`). Sent: the
 * page says `close {result: {sent: true}}` (the app's own dialog closed itself through a `done` callback, which can't
 * cross into a sandboxed frame).
 */
export function SendToPanel() {
  const ctx = usePageContext<{ eventId: string; name: string; date?: string }>();
  const context = useMemo(() => ({ ...ctx, done: () => bridge().close({ sent: true }) }), [ctx]);
  return (
    <div className="ev-send frp-embedded">
      <SendToAufpv context={context} />
    </div>
  );
}

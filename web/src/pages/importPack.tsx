import { useCurrentEvent } from '@/app/CurrentEvent';
import { useInit } from '@/app/init';
import { bridge } from '@/bridge/bridge';
import { ImportPanel } from '@/features/pilots/components/ImportPanel';
import { t } from '@/i18n';
import { EmptyState } from '@/ui';

/**
 * Pilots & check-in → "Import AUFPV pilot pack" (slot `checkin.importSources`, a button opening this dialog page;
 * context `{eventId}`): drop the pack (or get it from the club website) → preview → import. `fetch=1` in the app's
 * address (or `autoFetch` in the context) gets it from the club website straight away, as after "Set up this event".
 */
export function ImportPackDialog() {
  const init = useInit();
  const ctx = init.context as { eventId?: unknown; autoFetch?: unknown };
  const { eventId: current } = useCurrentEvent();
  const eventId = typeof ctx.eventId === 'string' && ctx.eventId ? ctx.eventId : current;
  const autoFetch = ctx.autoFetch === true || new URLSearchParams(init.route.query).get('fetch') === '1';
  if (!eventId) {
    return (
      <div className="frp-page--padded">
        <EmptyState size="sm" icon="calendar" title={t('No event yet')} description={t('Create an event first — then check pilots in here on the day.')} />
      </div>
    );
  }
  return (
    <div className="frp-page--padded">
      <ImportPanel eventId={eventId} autoFetch={autoFetch} onClose={() => bridge().close()} />
    </div>
  );
}

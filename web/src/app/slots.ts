/*
 * The shapes the app's slots hand a plugin's page (copied from the app's features/plugins/slots/registry.ts): a page
 * gets them as `context` in the bridge's init, and a `source` page answers with a pick in `close {result}`.
 */

export type SlotContext = Record<string, unknown>;

/** What a slot component got in the app; in a plugin page `context` comes from init (usePageContext). */
export interface SlotProps<C extends SlotContext = SlotContext> {
  context: C;
}

/** An event on a source's side (a club's website) whose registered pilots come into a new event. */
export interface PilotSourceEvent {
  source?: string;
  id: string;
  name: string;
  club: string;
  clubName: string;
  registered: number;
}

/** What a pilot source picked: the event, and the callsigns registered for it. */
export interface PilotSourcePick extends Omit<PilotSourceEvent, 'source'> {
  names: string[];
  /** The same people with the source's own id for each (pilotId) and the pilot here it already matched by that id. */
  people?: { name: string; pilotId?: string; appPilotId?: string }[];
}

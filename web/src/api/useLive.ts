import { useEffect, useRef } from 'react';
import { bridge } from '@/bridge/bridge';
import { PLUGIN_ID } from '@/app/plugin';

/*
 * The app's `useLive`, over the panel bridge. AUFPV's own topics are published under the plugin's namespace now
 * (`sync.status` → `plugin.au.org.aufpv.platform.sync.status`); the ported components keep subscribing to the short
 * names and get messages under them. Core topics (event.updated, bracket.updated, settings.changed…) keep their
 * names: the page subscribes to them through the host (the plugin's `stream` scope).
 */

/** AUFPV's topics: published by the plugin as plugin.<id>.<name>. */
export const PLUGIN_TOPICS: readonly string[] = ['sync.status', 'sync.meeting-setup', 'sync.lap-correction', 'sync.club-registrations'];

export interface LiveMessage<T = unknown> {
  topic: string;
  data: T;
  seq: number;
  eventId?: string;
}

export interface UseLiveOptions {
  /** Default true. */
  enabled?: boolean;
  /** Only deliver messages for this event. */
  eventId?: string | null;
}

/** The topic the bridge carries for a name the components use. */
export function wireTopic(name: string, pluginId = PLUGIN_ID): string {
  return PLUGIN_TOPICS.includes(name) ? `plugin.${pluginId}.${name}` : name;
}

/** The name the components use for a topic the bridge carried. */
export function shortTopic(topic: string, pluginId = PLUGIN_ID): string {
  const own = `plugin.${pluginId}.`;
  return topic.startsWith(own) ? topic.slice(own.length) : topic;
}

/** `race.*` matches `race.lap`. */
export function topicMatches(pattern: string, topic: string): boolean {
  if (pattern === '*' || pattern === topic) return true;
  return pattern.endsWith('.*') && topic.startsWith(pattern.slice(0, -1));
}

/**
 * Subscribe to realtime topics (patterns like `race.*`). The handler may change every render — it is kept in a ref.
 */
export function useLive<T = unknown>(topics: string | readonly string[], handler: (msg: LiveMessage<T>) => void, options: UseLiveOptions = {}): void {
  const handlerRef = useRef(handler);
  handlerRef.current = handler;
  const eventRef = useRef(options.eventId);
  eventRef.current = options.eventId;
  const list = typeof topics === 'string' ? [topics] : topics;
  const key = [...list].sort().join(',');
  const enabled = options.enabled ?? true;

  useEffect(() => {
    if (!enabled || !key) return undefined;
    const b = bridge();
    const id = b.init?.pluginId || PLUGIN_ID;
    return b.subscribe(
      key.split(',').map((x) => wireTopic(x, id)),
      (ev) => {
        const data = ev.data as T & { eventId?: string };
        const msgEvent = data && typeof data === 'object' && typeof data.eventId === 'string' ? data.eventId : undefined;
        const eventId = eventRef.current;
        if (eventId && msgEvent && msgEvent !== eventId) return;
        handlerRef.current({ topic: shortTopic(ev.topic, id), data, seq: ev.seq, ...(msgEvent ? { eventId: msgEvent } : {}) });
      },
    );
  }, [key, enabled]);
}

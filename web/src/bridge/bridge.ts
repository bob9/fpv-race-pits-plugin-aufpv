/**
 * The page side of fpv-race-pits' panel bridge (protocol 1.2 §7; the host is the app's
 * web/src/features/plugins/PluginPanelFrame.tsx). The AUFPV pages run in a sandboxed frame (an opaque origin: no
 * cookies, no storage, no direct API access), so everything goes through postMessage to the app that shows them:
 *
 *   page → host  ready · action · resize · navigate · toast · confirm · close · copy · api · subscribe
 *   host → page  init · theme · event · action-result · confirm-result · api-result
 *
 * One bridge per page (`bridge()`); tests swap the window it talks to (`setBridge(new Bridge(fakeHost))`).
 */

export type ToastTone = 'neutral' | 'success' | 'warning' | 'danger' | 'info';
export type ApiMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

/** What the host says first (`fpvracepits:init`). */
export interface BridgeInit {
  pluginId: string;
  panelId: string;
  /** The club theme's CSS variables (colours, fonts, radius…). */
  theme: Record<string, string>;
  /** Every design token the app defines on :root, resolved, with `theme` on top. */
  tokens: Record<string, string>;
  mode: 'light' | 'dark';
  locale: string;
  /** The slot's context (eventId, pilotId, bracketId…), or {} on a plain page. */
  context: Record<string, unknown>;
  /** Where the app is: the page this frame is on. */
  route: { path: string; query: string; hash: string };
  user: { role: string };
}

/** What the host answers to `api`: the app's REST reply with the plugin's token. */
export interface ApiResult {
  ok: boolean;
  status: number;
  data?: unknown;
  error?: unknown;
}

/** A realtime message the host forwards (the plugin's own `plugin.<id>.*` topics and subscribed public ones). */
export interface BridgeEvent<T = unknown> {
  topic: string;
  data: T;
  seq: number;
}

/** The other side: `window.parent` in the frame, a fake host in tests. */
export interface HostPort {
  postMessage(message: unknown, targetOrigin: string): void;
}

interface Waiting {
  resolve: (v: unknown) => void;
  reject: (e: unknown) => void;
}

const PREFIX = 'fpvracepits:';

/** `race.*` matches `race.lap`; `*` matches everything (the app's topicMatches). */
export function topicMatches(pattern: string, topic: string): boolean {
  if (pattern === '*' || pattern === topic) return true;
  if (pattern.endsWith('.*')) return topic.startsWith(pattern.slice(0, -1));
  return false;
}

/** An action or confirm failed on the host side (the plugin's action threw, or the host refused). */
export class BridgeError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'BridgeError';
  }
}

export class Bridge {
  private seq = 0;
  private readonly waiting = new Map<string, Waiting>();
  private initValue: BridgeInit | null = null;
  private readonly initWaiters: ((i: BridgeInit) => void)[] = [];
  private readonly themeListeners = new Set<(i: BridgeInit) => void>();
  private readonly contextListeners = new Set<(i: BridgeInit) => void>();
  private readonly listeners = new Set<{ patterns: readonly string[]; fn: (e: BridgeEvent) => void }>();
  /** Every public topic any part of the page asked for: the host keeps only the last list, so it is sent whole. */
  private readonly topics = new Map<string, number>();
  private asked = false;

  constructor(
    private readonly host: HostPort,
    /** The window whose messages are the host's (event.source); null accepts any (tests). */
    private readonly source: unknown = host,
    target: Pick<Window, 'addEventListener'> | null = typeof window !== 'undefined' ? window : null,
  ) {
    target?.addEventListener('message', (e: MessageEvent) => {
      if (this.source !== null && e.source !== this.source) return;
      this.receive(e.data);
    });
  }

  private post(msg: Record<string, unknown>): void {
    this.host.postMessage(msg, '*');
  }

  private nextId(): string {
    return `p${++this.seq}`;
  }

  /** Handle one message from the host (the window listener calls this; tests may too). */
  receive(data: unknown): void {
    if (typeof data !== 'object' || data === null) return;
    const m = data as Record<string, unknown>;
    if (typeof m.type !== 'string' || !m.type.startsWith(PREFIX)) return;
    switch (m.type.slice(PREFIX.length)) {
      case 'init': {
        const init = normaliseInit(m);
        this.initValue = init;
        this.initWaiters.splice(0).forEach((fn) => fn(init));
        this.themeListeners.forEach((fn) => fn(init));
        break;
      }
      case 'theme': {
        if (!this.initValue) break;
        const next: BridgeInit = {
          ...this.initValue,
          theme: isStrings(m.theme) ? m.theme : this.initValue.theme,
          tokens: isStrings(m.tokens) ? m.tokens : this.initValue.tokens,
          mode: m.mode === 'dark' ? 'dark' : 'light',
        };
        this.initValue = next;
        this.themeListeners.forEach((fn) => fn(next));
        break;
      }
      case 'context': {
        // The app's context changed (the current event, the event rows' sync lines): merged into init.
        if (!this.initValue || typeof m.context !== 'object' || m.context === null) break;
        const next: BridgeInit = { ...this.initValue, context: { ...this.initValue.context, ...(m.context as Record<string, unknown>) } };
        this.initValue = next;
        this.contextListeners.forEach((fn) => fn(next));
        break;
      }
      case 'event': {
        if (typeof m.topic !== 'string') break;
        const ev: BridgeEvent = { topic: m.topic, data: m.data, seq: typeof m.seq === 'number' ? m.seq : 0 };
        for (const l of Array.from(this.listeners)) if (l.patterns.some((p) => topicMatches(p, ev.topic))) l.fn(ev);
        break;
      }
      case 'action-result':
      case 'confirm-result':
      case 'api-result': {
        const id = typeof m.requestId === 'string' ? m.requestId : '';
        const w = this.waiting.get(id);
        if (!w) break;
        this.waiting.delete(id);
        w.resolve(m);
        break;
      }
    }
  }

  /** Ask for init (once) and wait for it. */
  ready(): Promise<BridgeInit> {
    if (this.initValue) return Promise.resolve(this.initValue);
    const p = new Promise<BridgeInit>((resolve) => this.initWaiters.push(resolve));
    if (!this.asked) {
      this.asked = true;
      this.post({ type: `${PREFIX}ready` });
    }
    return p;
  }

  /** The init message, once it came. */
  get init(): BridgeInit | null {
    return this.initValue;
  }

  /** Context changes the app sends after init. Returns an unsubscribe. */
  onContext(fn: (i: BridgeInit) => void): () => void {
    this.contextListeners.add(fn);
    return () => this.contextListeners.delete(fn);
  }

  /** Theme changes (and the first init). Returns an unsubscribe. */
  onTheme(fn: (i: BridgeInit) => void): () => void {
    this.themeListeners.add(fn);
    return () => this.themeListeners.delete(fn);
  }

  private request<T>(msg: Record<string, unknown>): Promise<T> {
    const requestId = this.nextId();
    return new Promise<T>((resolve, reject) => {
      this.waiting.set(requestId, { resolve: resolve as (v: unknown) => void, reject });
      this.post({ ...msg, requestId });
    });
  }

  /** Run one of this plugin's actions (POST /plugins/{id}/actions/{name} with the viewer's session). */
  async action<T = unknown>(name: string, params: Record<string, unknown> = {}): Promise<T> {
    const r = await this.request<{ ok: boolean; result?: unknown; error?: unknown }>({ type: `${PREFIX}action`, action: name, params });
    if (!r.ok) throw new BridgeError(typeof r.error === 'string' && r.error ? r.error : 'failed');
    return r.result as T;
  }

  /** The app's REST API (/api/v1, relative path) with the plugin's own token and scopes. */
  api(method: ApiMethod, path: string, body?: unknown): Promise<ApiResult> {
    return this.request<ApiResult>({ type: `${PREFIX}api`, method, path, ...(body === undefined ? {} : { body }) });
  }

  /** The host's own confirm dialog. */
  async confirm(opts: { title: string; description?: string; confirmLabel?: string; destructive?: boolean }): Promise<boolean> {
    const r = await this.request<{ ok: boolean }>({ type: `${PREFIX}confirm`, ...opts });
    return r.ok === true;
  }

  /**
   * Live topics: the plugin's own (`plugin.<id>.*`, always forwarded) and public ones (the plugin needs the `stream`
   * scope). Returns an unsubscribe.
   */
  subscribe(patterns: readonly string[], fn: (e: BridgeEvent) => void): () => void {
    const entry = { patterns: [...patterns], fn };
    this.listeners.add(entry);
    let changed = false;
    for (const p of patterns) {
      const n = this.topics.get(p) ?? 0;
      this.topics.set(p, n + 1);
      if (n === 0 && !p.startsWith('plugin.')) changed = true;
    }
    if (changed) this.sendTopics();
    return () => {
      this.listeners.delete(entry);
      let dropped = false;
      for (const p of patterns) {
        const n = (this.topics.get(p) ?? 1) - 1;
        if (n <= 0) {
          this.topics.delete(p);
          if (!p.startsWith('plugin.')) dropped = true;
        } else this.topics.set(p, n);
      }
      if (dropped) this.sendTopics();
    };
  }

  private sendTopics(): void {
    const topics = Array.from(this.topics.keys()).filter((p) => !p.startsWith('plugin.'));
    this.post({ type: `${PREFIX}subscribe`, topics: topics.slice(0, 32) });
  }

  navigate(to: string): void {
    this.post({ type: `${PREFIX}navigate`, to });
  }

  toast(t: { title: string; description?: string; tone?: ToastTone }): void {
    this.post({
      type: `${PREFIX}toast`,
      title: t.title,
      ...(t.description ? { description: t.description } : {}),
      ...(t.tone ? { tone: t.tone } : {}),
    });
  }

  /** A dialog page is done (`result` goes back to the host page; nothing means cancelled). */
  close(result?: unknown): void {
    this.post({ type: `${PREFIX}close`, ...(result === undefined ? {} : { result }) });
  }

  /** Make an event the app's current one on this device (after a meeting sync made or chose it). */
  setCurrentEvent(eventId: string): void {
    this.post({ type: `${PREFIX}current-event`, eventId });
  }

  copy(text: string): void {
    this.post({ type: `${PREFIX}copy`, text });
  }

  /** Ask for a height (inline panels; the host keeps it within 160–2000 px). */
  resize(height: number): void {
    this.post({ type: `${PREFIX}resize`, height: Math.ceil(height) });
  }
}

function isStrings(v: unknown): v is Record<string, string> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function normaliseInit(m: Record<string, unknown>): BridgeInit {
  const route = (typeof m.route === 'object' && m.route) || {};
  const r = route as Record<string, unknown>;
  const user = (typeof m.user === 'object' && m.user) || {};
  return {
    pluginId: typeof m.pluginId === 'string' ? m.pluginId : '',
    panelId: typeof m.panelId === 'string' ? m.panelId : '',
    theme: isStrings(m.theme) ? m.theme : {},
    tokens: isStrings(m.tokens) ? m.tokens : {},
    mode: m.mode === 'dark' ? 'dark' : 'light',
    locale: typeof m.locale === 'string' && m.locale ? m.locale : 'en',
    context: typeof m.context === 'object' && m.context !== null && !Array.isArray(m.context) ? (m.context as Record<string, unknown>) : {},
    route: {
      path: typeof r.path === 'string' ? r.path : '/',
      query: typeof r.query === 'string' ? r.query : '',
      hash: typeof r.hash === 'string' ? r.hash : '',
    },
    user: { role: typeof (user as Record<string, unknown>).role === 'string' ? ((user as Record<string, unknown>).role as string) : 'admin' },
  };
}

let current: Bridge | null = null;

/** The page's bridge: to `window.parent` in the plugin frame. */
export function bridge(): Bridge {
  if (!current) {
    const parent = typeof window !== 'undefined' ? window.parent : null;
    current = new Bridge(parent ?? { postMessage: () => undefined }, parent);
  }
  return current;
}

/** Use another bridge (tests: one wired to a fake host). */
export function setBridge(b: Bridge | null): void {
  current = b;
}

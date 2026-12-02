import { QueryClient } from '@tanstack/react-query';
import { render, type RenderOptions } from '@testing-library/react';
import type { ReactElement } from 'react';
import { isPluginRoute, HTTP_ACTION } from '@/api';
import { PageRoot } from '@/app/Shell';
import type { PageMode } from '@/app/pageMode';
import { Bridge, setBridge, type BridgeInit, type HostPort } from '@/bridge/bridge';

/*
 * A stand-in for the app's side of the panel bridge (its PluginPanelFrame), for page tests. It answers what the real
 * host answers — init, api (the app's REST), action (the plugin's actions, `http` among them), confirm — from routes
 * keyed like the app's own test mocks (`'GET /platforms/aufpv'`), and records what the page asked the app to do
 * (toasts, navigation, close, resize, subscriptions).
 *
 * It also keeps the page honest about who answers what: AUFPV's routes only through the plugin's `http` action, the
 * app's routes only through `api` (either way round is a 404, as it would be for real).
 */

export interface RouteInit {
  method: string;
  /** The request body as JSON text (as `fetch` would carry it), so tests read it the way the app's tests do. */
  body?: string;
  headers?: Record<string, string>;
  /** A file the page sent ({bodyBase64, contentType, fileName}). */
  file?: { base64: string; contentType: string; fileName?: string };
}

export type Route = (init: RouteInit) => { status?: number; body?: unknown; headers?: Record<string, string> };
export type Routes = Record<string, Route>;

export interface Call {
  /** `METHOD /path` without the query. */
  key: string;
  /** The path with its query. */
  path: string;
  via: 'api' | 'http';
  body?: unknown;
  headers?: Record<string, string>;
}

const NOT_FOUND = { status: 404, body: { type: 'about:blank', title: 'Not found', status: 404, code: 'not-found' } };

export const PLUGIN = 'au.org.aufpv.platform';

export function defaultInit(over: Partial<BridgeInit> = {}): BridgeInit {
  return {
    pluginId: PLUGIN,
    panelId: 'website',
    theme: { '--accent': '#ff6600' },
    tokens: { '--space-4': '16px' },
    mode: 'dark',
    locale: 'en',
    context: {},
    route: { path: '/settings/website', query: '', hash: '' },
    user: { role: 'admin' },
    ...over,
  };
}

export class FakeHost implements HostPort {
  readonly bridge: Bridge;
  routes: Routes;
  /** Other actions of the plugin (not `http`): name → result (or throw to fail). */
  actions: Record<string, (params: Record<string, unknown>) => unknown> = {};
  init: BridgeInit;
  confirmAnswer = true;
  readonly calls: Call[] = [];
  readonly sent: Record<string, unknown>[] = [];
  readonly toasts: { title: string; description?: string; tone?: string }[] = [];
  readonly navigations: string[] = [];
  readonly closes: { result?: unknown }[] = [];
  readonly confirms: Record<string, unknown>[] = [];
  readonly resizes: number[] = [];
  readonly copies: string[] = [];
  topics: string[] = [];
  private seq = 0;

  constructor(routes: Routes = {}, init: Partial<BridgeInit> = {}) {
    this.routes = routes;
    this.init = defaultInit(init);
    this.bridge = new Bridge(this, null, null);
  }

  private reply(msg: Record<string, unknown>) {
    setTimeout(() => this.bridge.receive(msg), 0);
  }

  private answer(method: string, path: string, init: RouteInit): { status: number; body?: unknown; headers: Record<string, string> } {
    const bare = path.replace(/[?#].*$/, '');
    const route = this.routes[`${method} ${bare}`];
    if (!route) return { ...NOT_FOUND, headers: {} };
    const r = route(init);
    return { status: r.status ?? 200, body: r.body, headers: r.headers ?? {} };
  }

  postMessage(message: unknown): void {
    const m = message as Record<string, unknown>;
    this.sent.push(m);
    const type = String(m.type).replace(/^fpvracepits:/, '');
    switch (type) {
      case 'ready':
        this.reply({ type: 'fpvracepits:init', ...this.init });
        break;
      case 'api': {
        const method = String(m.method);
        const path = String(m.path);
        const bare = path.replace(/[?#].*$/, '');
        this.calls.push({ key: `${method} ${bare}`, path, via: 'api', body: m.body });
        const r = isPluginRoute(path) ? { ...NOT_FOUND, headers: {} } : this.answer(method, path, { method, ...(m.body === undefined ? {} : { body: JSON.stringify(m.body) }) });
        const ok = r.status >= 200 && r.status < 300;
        this.reply({ type: 'fpvracepits:api-result', requestId: m.requestId, ok, status: r.status, ...(ok ? { data: r.body } : { error: r.body }) });
        break;
      }
      case 'action': {
        const name = String(m.action);
        const params = (m.params ?? {}) as Record<string, unknown>;
        if (name === HTTP_ACTION) {
          const method = String(params.method);
          const path = String(params.path);
          const bare = path.replace(/[?#].*$/, '');
          const headers = params.headers as Record<string, string> | undefined;
          this.calls.push({ key: `${method} ${bare}`, path, via: 'http', body: params.body, headers });
          const init: RouteInit = { method, ...(params.body === undefined ? {} : { body: JSON.stringify(params.body) }), ...(headers ? { headers } : {}) };
          if (typeof params.bodyBase64 === 'string') init.file = { base64: params.bodyBase64, contentType: String(params.contentType), ...(typeof params.fileName === 'string' ? { fileName: params.fileName } : {}) };
          const r = isPluginRoute(path) ? this.answer(method, path, init) : { ...NOT_FOUND, headers: {} };
          this.reply({ type: 'fpvracepits:action-result', requestId: m.requestId, ok: true, result: { status: r.status, headers: r.headers, body: r.body } });
          break;
        }
        const fn = this.actions[name];
        if (!fn) {
          this.reply({ type: 'fpvracepits:action-result', requestId: m.requestId, ok: false, error: `This plugin has no action called "${name}".` });
          break;
        }
        try {
          this.reply({ type: 'fpvracepits:action-result', requestId: m.requestId, ok: true, result: fn(params) });
        } catch (e) {
          this.reply({ type: 'fpvracepits:action-result', requestId: m.requestId, ok: false, error: e instanceof Error ? e.message : String(e) });
        }
        break;
      }
      case 'confirm':
        this.confirms.push(m);
        this.reply({ type: 'fpvracepits:confirm-result', requestId: m.requestId, ok: this.confirmAnswer });
        break;
      case 'toast':
        this.toasts.push({ title: String(m.title), ...(m.description ? { description: String(m.description) } : {}), ...(m.tone ? { tone: String(m.tone) } : {}) });
        break;
      case 'navigate':
        this.navigations.push(String(m.to));
        break;
      case 'close':
        this.closes.push('result' in m ? { result: m.result } : {});
        break;
      case 'resize':
        this.resizes.push(Number(m.height));
        break;
      case 'copy':
        this.copies.push(String(m.text));
        break;
      case 'subscribe':
        this.topics = (m.topics as string[]) ?? [];
        break;
    }
  }

  /** A realtime message, as the app forwards it. */
  emit(topic: string, data: unknown = {}): void {
    this.bridge.receive({ type: 'fpvracepits:event', topic, data, seq: ++this.seq });
  }

  /** The keys of the calls made so far (`POST /platforms/aufpv/push`). */
  get keys(): string[] {
    return this.calls.map((c) => c.key);
  }
}

/** Mount a page's content as the app would show it, with a fake host on the other side of the bridge. */
export function renderPage(
  ui: ReactElement,
  { routes = {}, init = {}, mode = 'page', ...options }: RenderOptions & { routes?: Routes; init?: Partial<BridgeInit>; mode?: PageMode } = {},
) {
  const host = new FakeHost(routes, init);
  setBridge(host.bridge);
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  const result = render(
    <PageRoot mode={mode} client={qc}>
      {ui}
    </PageRoot>,
    options,
  );
  return { host, queryClient: qc, ...result };
}

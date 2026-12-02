import { bridge, BridgeError } from '@/bridge/bridge';
import { t } from '@/i18n';
import { ApiError, toProblem } from './problem';

/*
 * The same `api.get/post/put/patch/del` the app's screens call, over the panel bridge. The ported AUFPV components
 * keep calling the paths they always did; this decides who answers:
 *
 * - AUFPV's own routes (PLUGIN_ROUTES: /platforms/aufpv/…, an event's platform links, meeting sync, send to AUFPV,
 *   the pilot pack, a bracket's place on AUFPV, …) now live in the plugin program. They go through its hidden action
 *   `http` ({method, path, body} → {status, headers, body}) and come back as a normal reply or an ApiError.
 * - Everything else is the app's REST API, called by the host with the plugin's own token (bridge `api`).
 */

export type QueryValue = string | number | boolean | null | undefined;
export type Query = Record<string, QueryValue | readonly QueryValue[]>;

export interface RequestOptions {
  query?: Query;
  headers?: Record<string, string>;
  signal?: AbortSignal;
  /** `If-Match`: a string, or `true` for the ETag last seen for this path (AUFPV's routes only: the bridge's `api` has no headers). */
  ifMatch?: string | true;
  /** Kept for the ported call sites; GETs are not cached here (the host answers every one). */
  useEtag?: boolean;
  /** `Idempotency-Key` (generated when `true`): AUFPV's routes only. */
  idempotencyKey?: string | true;
  contentType?: string;
  timeoutMs?: number;
}

export interface ApiResponse<T> {
  data: T;
  status: number;
  etag: string | undefined;
}

/** Standard list envelope `{ items, nextCursor }`. */
export interface Page<T> {
  items: T[];
  nextCursor?: string | null;
  total?: number;
}

/** The plugin's hidden action that serves its own HTTP routes. */
export const HTTP_ACTION = 'http';

/**
 * The routes the plugin program serves (internal/aufpv/http.go, meetingsync_http.go and sendtosite.go of the app,
 * now aufpv/ in this repo). Matched on the path without its query.
 */
export const PLUGIN_ROUTES: readonly RegExp[] = [
  /^\/platforms\/aufpv(\/|$)/,
  /^\/events\/[^/]+\/platform-links(\/|$)/,
  /^\/events\/[^/]+\/meeting-sync(\/|$)/,
  /^\/events\/[^/]+\/send-to-site\/aufpv$/,
  /^\/events\/[^/]+\/imports\/aufpv-pilot-pack(\/fetch)?$/,
  /^\/events\/[^/]+\/imports\/paste-round$/,
  // The registrations CSV is the app's own import, but a page can't upload a file through the bridge's `api` (it
  // sends JSON only): the plugin passes it on (SLOTS.md, "http").
  /^\/events\/[^/]+\/imports\/aufpv-csv$/,
  /^\/brackets\/[^/]+\/aufpv$/,
];

/** Import previews the plugin made (Paste a round): their GET/DELETE/commit go to the plugin too. */
const pluginImports = new Set<string>();
/** ETags of AUFPV's routes, by path, for `ifMatch: true`. */
const etags = new Map<string, string>();

/** Forget remembered ETags and import ids (tests). */
export function clearEtagCache(): void {
  etags.clear();
  pluginImports.clear();
}

const bare = (path: string) => path.replace(/[?#].*$/, '');

/** Whether the plugin program answers this path. */
export function isPluginRoute(path: string): boolean {
  const p = bare(path);
  if (PLUGIN_ROUTES.some((re) => re.test(p))) return true;
  const m = /^\/imports\/([^/]+)(\/commit)?$/.exec(p);
  return !!m && pluginImports.has(decodeURIComponent(m[1]!));
}

/** `/events/1?limit=5`: a path relative to /api/v1 with its query (the app's buildUrl without the base). */
export function buildUrl(path: string, query?: Query): string {
  const base = path.startsWith('/api/v1/') ? path.slice('/api/v1'.length) : path.startsWith('/') ? path : `/${path}`;
  if (!query) return base;
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (Array.isArray(value)) {
      const items = value.filter((v): v is string | number | boolean => v !== null && v !== undefined);
      if (items.length) params.set(key, items.map(String).join(','));
    } else if (value !== null && value !== undefined && value !== '') {
      params.set(key, String(value));
    }
  }
  const qs = params.toString();
  return qs ? `${base}${base.includes('?') ? '&' : '?'}${qs}` : base;
}

function newIdempotencyKey(): string {
  return globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}

function networkError(url: string, detail?: string): ApiError {
  return new ApiError({ type: 'about:blank', title: t('Network error'), status: 0, code: 'network-error', ...(detail ? { detail } : {}), instance: url });
}

function base64Of(buf: ArrayBuffer): string {
  const bytes = new Uint8Array(buf);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

/** A Blob's bytes (FileReader where Blob.arrayBuffer is missing: older WebKit, jsdom). */
function bytesOf(b: Blob): Promise<ArrayBuffer> {
  if (typeof b.arrayBuffer === 'function') return b.arrayBuffer();
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result as ArrayBuffer);
    r.onerror = () => reject(r.error);
    r.readAsArrayBuffer(b);
  });
}

/** A file body (FormData `file`, a File or a Blob) as the `http` action's {bodyBase64, contentType, fileName}. */
async function fileBody(body: FormData | Blob): Promise<Record<string, unknown>> {
  const f = body instanceof FormData ? body.get('file') : body;
  if (!(f instanceof Blob)) return {};
  return {
    bodyBase64: base64Of(await bytesOf(f)),
    contentType: f.type || 'application/octet-stream',
    ...('name' in f && typeof f.name === 'string' && f.name ? { fileName: f.name } : {}),
  };
}

interface HttpReply {
  status?: number;
  headers?: Record<string, string>;
  body?: unknown;
}

async function viaPlugin<T>(method: string, url: string, body: unknown, opts: RequestOptions): Promise<ApiResponse<T>> {
  const headers: Record<string, string> = { ...opts.headers };
  if (opts.ifMatch) {
    const tag = opts.ifMatch === true ? etags.get(bare(url)) : opts.ifMatch;
    if (tag) headers['If-Match'] = tag;
  }
  if (opts.idempotencyKey) headers['Idempotency-Key'] = opts.idempotencyKey === true ? newIdempotencyKey() : opts.idempotencyKey;
  const params: Record<string, unknown> = { method, path: url };
  if (body instanceof FormData || body instanceof Blob) Object.assign(params, await fileBody(body));
  else if (typeof body === 'string') Object.assign(params, { bodyText: body, contentType: opts.contentType ?? 'text/plain' });
  else if (body !== undefined) params.body = body;
  if (Object.keys(headers).length) params.headers = headers;

  let reply: HttpReply;
  try {
    reply = (await bridge().action<HttpReply>(HTTP_ACTION, params)) ?? {};
  } catch (e) {
    // The action itself failed (the plugin is stopped, or it threw): not a route answer.
    throw new ApiError({
      type: 'about:blank',
      title: t('Server error'),
      status: 502,
      code: 'plugin-error',
      detail: e instanceof BridgeError ? e.message : String(e),
      instance: url,
    });
  }
  const status = typeof reply.status === 'number' ? reply.status : 200;
  const lower = Object.fromEntries(Object.entries(reply.headers ?? {}).map(([k, v]) => [k.toLowerCase(), String(v)]));
  if (status >= 400 || status < 200) throw new ApiError(toProblem(status, '', reply.body, url));
  const etag = lower.etag || undefined;
  if (etag) etags.set(bare(url), etag);
  // A preview the plugin keeps (Paste a round): its follow-ups go to the plugin.
  if (/\/imports\/paste-round$/.test(bare(url)) && reply.body && typeof reply.body === 'object' && typeof (reply.body as { id?: unknown }).id === 'string') {
    pluginImports.add((reply.body as { id: string }).id);
  }
  return { data: (status === 204 ? undefined : reply.body) as T, status, etag };
}

async function viaCore<T>(method: string, url: string, body: unknown): Promise<ApiResponse<T>> {
  if (body instanceof FormData || body instanceof Blob) {
    throw new ApiError({ type: 'about:blank', title: t('Bad request'), status: 400, code: 'unsupported-body', detail: 'A page can’t upload a file through the app’s API.', instance: url });
  }
  let r;
  try {
    r = await bridge().api(method as 'GET', url, method === 'GET' ? undefined : body);
  } catch (e) {
    throw networkError(url, e instanceof Error ? e.message : String(e));
  }
  if (r.ok) return { data: (r.status === 204 ? undefined : r.data) as T, status: r.status, etag: undefined };
  if (r.status === 0) throw networkError(url, typeof r.error === 'string' ? r.error : undefined);
  throw new ApiError(toProblem(r.status, '', r.error, url));
}

/** Low-level request returning data + status (+ ETag for AUFPV's routes). Prefer the `api.*` helpers. */
export async function request<T>(method: string, path: string, body?: unknown, opts: RequestOptions = {}): Promise<ApiResponse<T>> {
  const url = buildUrl(path, opts.query);
  const run = isPluginRoute(url) ? viaPlugin<T>(method, url, body, opts) : viaCore<T>(method, url, body);
  if (!opts.timeoutMs) return run;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(
      () =>
        reject(
          new ApiError({
            type: 'about:blank',
            title: t('No answer'),
            status: 0,
            code: 'timeout',
            detail: t('No answer after {seconds} s', { seconds: Math.round((opts.timeoutMs ?? 0) / 1000) }),
            instance: url,
          }),
        ),
      opts.timeoutMs,
    );
  });
  try {
    return await Promise.race([run, timeout]);
  } finally {
    clearTimeout(timer);
  }
}

/** Typed REST client for `/api/v1`, as in the app. Paths are relative to the base (`/events/123`). */
export const api = {
  get: async <T>(path: string, opts?: RequestOptions) => (await request<T>('GET', path, undefined, opts)).data,
  post: async <T>(path: string, body?: unknown, opts?: RequestOptions) => (await request<T>('POST', path, body, opts)).data,
  put: async <T>(path: string, body?: unknown, opts?: RequestOptions) => (await request<T>('PUT', path, body, opts)).data,
  patch: async <T>(path: string, body?: unknown, opts?: RequestOptions) => (await request<T>('PATCH', path, body, opts)).data,
  del: async <T = void>(path: string, opts?: RequestOptions) => (await request<T>('DELETE', path, undefined, opts)).data,
  request,
  url: buildUrl,
};

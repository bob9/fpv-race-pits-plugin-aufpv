import { t } from '@/i18n';

/** RFC 9457 problem details, as returned by every fpv-race-pits error response. */
export interface ValidationIssue {
  /** JSON Pointer to the offending field, e.g. `/name`. */
  field: string;
  message: string;
  code?: string;
}

export interface Problem {
  type: string;
  title: string;
  status: number;
  detail?: string;
  instance?: string;
  /** Stable machine-readable code — branch on this, never on `title`. */
  code?: string;
  errors?: ValidationIssue[];
  traceId?: string;
  retryAfterMs?: number;
  currentState?: string;
  allowedActions?: string[];
  /** Who made the change that beat this one (412 etag-mismatch, 409 stale-revision…). */
  changedBy?: string;
  changedAt?: string;
  /** 402 `plan-feature`: the club's fpv-race-pits plan doesn't include the feature. Show it as an upgrade prompt. */
  upgrade?: PlanUpgrade;
  [extension: string]: unknown;
}

/** An upgrade prompt: the feature, the plan that includes it and where the club chooses a plan. */
export interface PlanUpgrade {
  /** The website's feature key, e.g. `remote_control`. */
  feature: string;
  featureName: string;
  plan: 'club' | 'pro';
  planName: string;
  message: string;
  url?: string;
  /** The button: "Upgrade on fpv-race-pits.com". */
  label: string;
}

/** Thrown by the API client for any non-2xx response or network failure. */
export class ApiError extends Error {
  readonly status: number;
  readonly problem: Problem;

  constructor(problem: Problem) {
    super(problem.detail ?? problem.title);
    this.name = 'ApiError';
    this.status = problem.status;
    this.problem = problem;
  }

  /** e.g. `not-found`, `invalid-transition`, `etag-mismatch`, `network-error`. */
  get code(): string | undefined {
    return this.problem.code;
  }
  get isNotFound(): boolean {
    return this.status === 404;
  }
  get isConflict(): boolean {
    return this.status === 409 || this.status === 412;
  }
  get isNetwork(): boolean {
    return this.status === 0;
  }
  get isValidation(): boolean {
    return this.status === 422 || this.status === 400;
  }
  /** Validation message for a field pointer (`/name`) if the server sent one. */
  fieldError(field: string): string | undefined {
    const ptr = field.startsWith('/') ? field : `/${field}`;
    return this.problem.errors?.find((e) => e.field === ptr)?.message;
  }
  /** Someone else's change won (412, or a race-control 409 naming them). */
  get isStale(): boolean {
    return this.status === 412 || this.code === 'stale-revision' || (this.code === 'invalid-transition' && !!this.problem.changedBy);
  }
  /** Who made the newer change, when the server knows. */
  get changedBy(): string | undefined {
    return typeof this.problem.changedBy === 'string' && this.problem.changedBy ? this.problem.changedBy : undefined;
  }
  /** Friendly one-liner for toasts. */
  /** The upgrade prompt of a 402 `plan-feature`, if this is one. */
  get upgrade(): PlanUpgrade | undefined {
    return this.problem.upgrade;
  }
  get userMessage(): string {
    if (this.code === 'timeout') return t('The race laptop didn’t answer in time. Try again.');
    if (this.isNetwork) return t('Can’t reach the race server. Check the connection.');
    if (this.status === 412) {
      return this.changedBy
        ? t('Changed by {name} just now — your change wasn’t applied. Here’s the latest.', { name: this.changedBy })
        : t('Someone else changed this just now — your change wasn’t applied. Here’s the latest.');
    }
    return this.problem.detail ?? this.problem.title;
  }

  static is(e: unknown): e is ApiError {
    return e instanceof ApiError;
  }
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null;

/** Build a Problem from any response body (problem+json, plain JSON, text or nothing). */
export function toProblem(status: number, statusText: string, body: unknown, instance?: string): Problem {
  if (isRecord(body) && typeof body.title === 'string') {
    return {
      ...body,
      type: typeof body.type === 'string' ? body.type : 'about:blank',
      title: body.title,
      status: typeof body.status === 'number' ? body.status : status,
    } as Problem;
  }
  const detail = typeof body === 'string' && body.trim() ? body.trim().slice(0, 500) : undefined;
  return {
    type: 'about:blank',
    title: statusText || httpTitle(status),
    status,
    ...(detail && { detail }),
    ...(instance && { instance }),
    code: status === 404 ? 'not-found' : undefined,
  };
}

function httpTitle(status: number): string {
  const titles: Record<number, string> = {
    400: t('Bad request'), 401: t('Sign in required'), 403: t('Not allowed'), 404: t('Not found'), 409: t('Conflict'),
    412: t('Changed by someone else'), 422: t('Check the highlighted fields'), 429: t('Too many requests'),
    500: t('Server error'), 502: t('Upstream failed'), 503: t('Unavailable'),
  };
  return titles[status] ?? `HTTP ${status}`;
}

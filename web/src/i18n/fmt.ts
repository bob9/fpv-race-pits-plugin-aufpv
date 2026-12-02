import { formatLocale } from './runtime';

/**
 * Dates, numbers and lists in the viewer's language. Use these for prose ("3 minutes ago", "12 Mar 2026",
 * "1,234 laps"); race clocks and lap times keep their fixed format.
 */

const cache = new Map<string, Intl.DateTimeFormat | Intl.NumberFormat | Intl.RelativeTimeFormat | Intl.ListFormat>();
function cached<T extends Intl.DateTimeFormat | Intl.NumberFormat | Intl.RelativeTimeFormat | Intl.ListFormat>(
  kind: string,
  opts: object,
  make: (locale: string) => T,
): T {
  const locale = formatLocale();
  const key = `${kind}|${locale}|${JSON.stringify(opts)}`;
  let f = cache.get(key) as T | undefined;
  if (!f) {
    f = make(locale);
    cache.set(key, f);
  }
  return f;
}

type DateInput = Date | string | number;
const toDate = (d: DateInput) => (d instanceof Date ? d : new Date(d));

export function formatNumber(n: number, opts: Intl.NumberFormatOptions = {}): string {
  return cached('n', opts, (l) => new Intl.NumberFormat(l, opts)).format(n);
}

/** A date, e.g. "12 Mar 2026". */
export function formatDate(d: DateInput, opts: Intl.DateTimeFormatOptions = { dateStyle: 'medium' }): string {
  return cached('d', opts, (l) => new Intl.DateTimeFormat(l, opts)).format(toDate(d));
}

/** A time of day, e.g. "2:05 pm". */
export function formatTime(d: DateInput, opts: Intl.DateTimeFormatOptions = { timeStyle: 'short' }): string {
  return cached('d', opts, (l) => new Intl.DateTimeFormat(l, opts)).format(toDate(d));
}

/** A date and time, e.g. "12 Mar 2026, 2:05 pm". */
export function formatDateTime(d: DateInput, opts: Intl.DateTimeFormatOptions = { dateStyle: 'medium', timeStyle: 'short' }): string {
  return cached('d', opts, (l) => new Intl.DateTimeFormat(l, opts)).format(toDate(d));
}

const UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
  ['year', 365 * 24 * 3600],
  ['month', 30 * 24 * 3600],
  ['week', 7 * 24 * 3600],
  ['day', 24 * 3600],
  ['hour', 3600],
  ['minute', 60],
  ['second', 1],
];

/**
 * How long ago (or until) a time is, e.g. "3 minutes ago", "in 2 days". Replaces date-fns `formatDistanceToNow`
 * (`{ addSuffix: true }`); under 45 seconds reads "now".
 */
export function formatRelative(d: DateInput, now: Date = new Date()): string {
  const secs = (toDate(d).getTime() - now.getTime()) / 1000;
  const f = cached('r', {}, (l) => new Intl.RelativeTimeFormat(l, { numeric: 'auto' }));
  if (Math.abs(secs) < 45) return f.format(0, 'second');
  for (const [unit, size] of UNITS) {
    if (Math.abs(secs) >= size || unit === 'second') return f.format(Math.round(secs / size), unit);
  }
  return f.format(0, 'second');
}

/** "a, b and c". */
export function formatList(items: string[], type: Intl.ListFormatType = 'conjunction'): string {
  return cached('l', { type }, (l) => new Intl.ListFormat(l, { type })).format(items);
}

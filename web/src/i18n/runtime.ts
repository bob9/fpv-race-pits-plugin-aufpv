import { Fragment, createElement, type ReactNode } from 'react';
import { formatText, compile, render, type Values } from './format';
import { localeInfo, pickLocale, SOURCE_LOCALE, systemLanguages } from './locales';

/**
 * Messages are keyed by their English text (gettext style), so English needs no catalog and a missing translation
 * falls back to English. A context, for words English uses two ways ("Close" the dialog vs "close" finish), is
 * part of the key: `${context}\u0004${text}`.
 */
export type Catalog = Record<string, string>;

const CONTEXT_SEP = '\u0004';

/** The key for a message: its English text, plus a context when given. */
export function messageKey(text: string, context?: string): string {
  return context ? `${context}${CONTEXT_SEP}${text}` : text;
}

let locale = SOURCE_LOCALE;
let catalog: Catalog = {};
const listeners = new Set<() => void>();

/** The locale in use (a code from LOCALES). */
export function currentLocale(): string {
  return locale;
}

/**
 * The tag dates and numbers format with: the viewer's own regional variant when it is the language in use
 * (en-AU reads "14 Mar 2026", en-US "Mar 14, 2026"; de-CH, fr-CA…), else the locale itself.
 */
export function formatLocale(): string {
  for (const tag of systemLanguages()) {
    if (pickLocale([tag]) !== locale) continue;
    try {
      return Intl.DateTimeFormat.supportedLocalesOf([tag]).length ? tag : locale;
    } catch {
      return locale;
    }
  }
  return locale;
}

/** Subscribe to locale changes (for useSyncExternalStore). */
export function subscribeLocale(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function lookup(text: string, context?: string): string {
  return catalog[messageKey(text, context)] || text;
}

/**
 * Translate a message. The text must be a string literal (scripts/i18n.mjs extracts them); fill values with
 * `{name}` placeholders, never by concatenation, so translators can reorder words.
 *
 *   t('Save')
 *   t('Heat {n} of {total}', { n, total })
 *   t('{count, plural, one {# pilot} other {# pilots}}', { count })
 */
export function t(text: string, values?: Values): string {
  const s = lookup(text);
  return values || s.includes('{') || s.includes('<') ? formatText(s, values ?? {}, locale) : s;
}

/** `t` with a disambiguating context, for a word English uses two ways: `tx('verb', 'Close')`. */
export function tx(context: string, text: string, values?: Values): string {
  return formatText(lookup(text, context), values ?? {}, locale);
}

/**
 * Translate a message with markup. Tags in the text are filled by functions in `values`; other values may be
 * React nodes too.
 *
 *   tr('Read the <link>guide</link> first', { link: (c) => <a href="/help">{c}</a> })
 */
/** A value for `tr`: a node for a `{placeholder}`, or a function that wraps a `<tag>`'s contents. */
export type RichValue = ReactNode | ((chunks: ReactNode) => ReactNode);

export function tr(text: string, values: Record<string, RichValue> = {}): ReactNode {
  const parts = render<ReactNode>(
    compile(lookup(text)),
    values,
    locale,
    (s) => s,
    (name, children) => {
      const fn = values[name];
      return typeof fn === 'function' ? fn(createElement(Fragment, null, ...children.map((c, i) => createElement(Fragment, { key: i }, c)))) : children;
    },
  );
  return createElement(Fragment, null, ...parts.map((p, i) => createElement(Fragment, { key: i }, p)));
}

export { msg } from './msg';

/** Translate a message built by `msg` (or held in a variable): the runtime twin of `t` for non-literals. */
export function tVar(text: string, values?: Values): string {
  return t(text, values);
}

// ---------------------------------------------------------------------------------------------------------------
// Loading (plugin pages)
//
// The app says which language the viewer reads in (`locale` in the bridge's init). A sandboxed page can't fetch
// (an opaque origin: every fetch is cross-origin) and has no storage, so each language's catalog is a classic
// script next to the page, `i18n/<code>.js`, which hands its messages to `window.__frpAufpvCatalog`. Only the
// AUFPV pages' own messages are in it (scripts/extract-i18n.mjs takes them from the app's catalogs).

type CatalogSink = (code: string, messages: Catalog) => void;
declare global {
  interface Window {
    __frpAufpvCatalog?: CatalogSink;
  }
}

const loaded = new Map<string, Catalog>();
const waiting = new Map<string, ((c: Catalog) => void)[]>();

if (typeof window !== 'undefined') {
  window.__frpAufpvCatalog = (code, messages) => {
    loaded.set(code, messages);
    waiting.get(code)?.splice(0).forEach((fn) => fn(messages));
  };
}

/** A locale's catalog: loaded once by its script (English has none: its keys are its text). */
async function loadCatalog(code: string): Promise<Catalog> {
  if (code === SOURCE_LOCALE) return {};
  const have = loaded.get(code);
  if (have) return have;
  if (typeof document === 'undefined') return {};
  return new Promise<Catalog>((resolve) => {
    const list = waiting.get(code) ?? [];
    list.push(resolve);
    waiting.set(code, list);
    if (list.length > 1) return;
    const el = document.createElement('script');
    el.src = `i18n/${encodeURIComponent(code)}.js`;
    el.async = true;
    el.onerror = () => {
      console.warn('[i18n] could not load', code);
      waiting.get(code)?.splice(0).forEach((fn) => fn({}));
    };
    document.head.appendChild(el);
  });
}

function applyDocument(code: string) {
  if (typeof document === 'undefined') return;
  const el = document.documentElement;
  el.lang = code;
  el.dir = localeInfo(code).dir;
}

/** Switch to a locale whose catalog is already in hand (tests). */
export function applyCatalog(code: string, messages: Catalog) {
  locale = code;
  catalog = messages;
  applyDocument(code);
  listeners.forEach((fn) => fn());
}

/** Load and switch to a locale (one of LOCALES; anything else falls back the way the app picks). */
export async function activate(code: string): Promise<void> {
  const pick = pickLocale([code]);
  const messages = await loadCatalog(pick);
  applyCatalog(pick, messages);
}

/** The viewer's language, before the app has said (a page opened on its own): the browser's. */
export function resolveLocale(): string {
  return pickLocale(systemLanguages());
}

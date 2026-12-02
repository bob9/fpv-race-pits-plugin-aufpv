/**
 * A small ICU MessageFormat subset, enough for UI text:
 *
 *   {name}                                         a value
 *   {count, plural, =0 {No laps} one {# lap} other {# laps}}
 *   {place, selectordinal, one {#st} two {#nd} few {#rd} other {#th}}
 *   {kind, select, heat {Heat} final {Final} other {Round}}
 *   <b>bold</b>                                     a tag, for `tr()` rich text (plain `t()` keeps the inner text)
 *
 * `#` inside a plural is the number, written like a template string would (no grouping). Unlike ICU, apostrophes never quote: "Delete '{name}'?"
 * fills in the name (`''` still reads as one apostrophe). There is no literal brace: pass one in as a value.
 */

export type Values = Record<string, unknown>;

type Node =
  | string
  | { k: 'arg'; name: string }
  | { k: 'hash' }
  | { k: 'plural'; name: string; ordinal: boolean; offset: number; cases: Record<string, Node[]> }
  | { k: 'select'; name: string; cases: Record<string, Node[]> }
  | { k: 'tag'; name: string; children: Node[] };

export class MessageSyntaxError extends Error {}

/** Parse a message. Throws MessageSyntaxError on bad syntax. */
export function parse(src: string): Node[] {
  let i = 0;

  const fail = (why: string): never => {
    throw new MessageSyntaxError(`${why} at ${i} in ${JSON.stringify(src)}`);
  };

  const ws = () => {
    while (i < src.length && /\s/.test(src[i]!)) i++;
  };

  const ident = (): string => {
    ws();
    const m = /^[^\s{},#<>]+/.exec(src.slice(i));
    if (!m) fail('expected a name');
    i += m![0].length;
    ws();
    return m![0];
  };

  // Reads nodes until `}` (when nested), `</` (inside a tag) or the end.
  const nodes = (inPlural: boolean, closeTag: string | null): Node[] => {
    const out: Node[] = [];
    let text = '';
    const flush = () => {
      if (text) out.push(text);
      text = '';
    };
    while (i < src.length) {
      const c = src[i]!;
      if (c === "'" && src[i + 1] === "'") {
        text += "'";
        i += 2;
        continue;
      }
      if (c === '}') break;
      if (c === '<' && src[i + 1] === '/') {
        if (closeTag === null) fail('unexpected closing tag');
        break;
      }
      if (c === '<' && /^<[A-Za-z][\w-]*>/.test(src.slice(i))) {
        flush();
        const name = /^<([A-Za-z][\w-]*)>/.exec(src.slice(i))![1]!;
        i += name.length + 2;
        const children = nodes(inPlural, name);
        const close = `</${name}>`;
        if (!src.startsWith(close, i)) fail(`expected ${close}`);
        i += close.length;
        out.push({ k: 'tag', name, children });
        continue;
      }
      if (c === '#' && inPlural) {
        flush();
        out.push({ k: 'hash' });
        i++;
        continue;
      }
      if (c === '{') {
        flush();
        i++;
        out.push(placeholder(inPlural));
        continue;
      }
      text += c;
      i++;
    }
    flush();
    return out;
  };

  const cases = (inPlural: boolean, allowOffset: boolean): { offset: number; cases: Record<string, Node[]> } => {
    const out: Record<string, Node[]> = {};
    let offset = 0;
    ws();
    if (allowOffset && src.startsWith('offset:', i)) {
      i += 7;
      const m = /^\d+/.exec(src.slice(i));
      if (!m) fail('expected an offset');
      offset = Number(m![0]);
      i += m![0].length;
    }
    for (;;) {
      ws();
      if (src[i] === '}') break;
      const key = ident();
      if (src[i] !== '{') fail(`expected { after ${key}`);
      i++;
      out[key] = nodes(inPlural, null);
      if (src[i] !== '}') fail('unclosed case');
      i++;
    }
    if (!out.other) fail('plural and select need an `other` case');
    return { offset, cases: out };
  };

  const placeholder = (inPlural: boolean): Node => {
    const name = ident();
    if (src[i] === '}') {
      i++;
      return { k: 'arg', name };
    }
    if (src[i] !== ',') fail('expected , or }');
    i++;
    const type = ident();
    if (src[i] !== ',') fail('expected , after the type');
    i++;
    let node: Node;
    if (type === 'plural' || type === 'selectordinal') {
      const c = cases(true, true);
      node = { k: 'plural', name, ordinal: type === 'selectordinal', offset: c.offset, cases: c.cases };
    } else if (type === 'select') {
      node = { k: 'select', name, cases: cases(inPlural, false).cases };
    } else {
      return fail(`unknown type ${type}`);
    }
    if (src[i] !== '}') fail('unclosed placeholder');
    i++;
    return node;
  };

  const out = nodes(false, null);
  if (i < src.length) fail('unexpected }');
  return out;
}

/** The value names a message uses, sorted (to check a translation keeps every placeholder of its source). */
export function argNames(src: string): string[] {
  const names = new Set<string>();
  const walk = (ns: Node[]) => {
    for (const n of ns) {
      if (typeof n === 'string' || n.k === 'hash') continue;
      if (n.k === 'tag') {
        walk(n.children);
        continue;
      }
      names.add(n.name);
      if (n.k === 'plural' || n.k === 'select') Object.values(n.cases).forEach(walk);
    }
  };
  walk(parse(src));
  return [...names].sort();
}

/** The tag names a message uses, sorted. */
export function tagNames(src: string): string[] {
  const names = new Set<string>();
  const walk = (ns: Node[]) => {
    for (const n of ns) {
      if (typeof n === 'string' || n.k === 'hash' || n.k === 'arg') continue;
      if (n.k === 'tag') {
        names.add(n.name);
        walk(n.children);
      } else Object.values(n.cases).forEach(walk);
    }
  };
  walk(parse(src));
  return [...names].sort();
}

const pluralRules = new Map<string, Intl.PluralRules>();
function rules(locale: string, ordinal: boolean): Intl.PluralRules {
  const key = `${locale}|${ordinal}`;
  let r = pluralRules.get(key);
  if (!r) {
    r = new Intl.PluralRules(locale, { type: ordinal ? 'ordinal' : 'cardinal' });
    pluralRules.set(key, r);
  }
  return r;
}

function stringify(v: unknown, locale: string): string {
  if (v === null || v === undefined) return '';
  // Numbers read as they do in a template string ("5800", "19.48"): channel frequencies, years and lap times
  // must not gain grouping. Pass formatNumber(n) for a locale-formatted number.
  if (v instanceof Date) return v.toLocaleString(locale);
  return String(v);
}

/** Render parsed nodes. `tag` builds tag output; `join` combines parts (strings for `t`, React nodes for `tr`). */
export function render<P>(
  ns: Node[],
  values: Values,
  locale: string,
  text: (s: string) => P,
  tag: (name: string, children: P[]) => P,
  hash: number | null = null,
): P[] {
  const out: P[] = [];
  for (const n of ns) {
    if (typeof n === 'string') {
      out.push(text(n));
      continue;
    }
    switch (n.k) {
      case 'hash':
        out.push(text(hash === null ? '#' : String(hash)));
        break;
      case 'arg': {
        const v = values[n.name];
        out.push(typeof v === 'object' && v !== null && !(v instanceof Date) ? (v as P) : text(stringify(v, locale)));
        break;
      }
      case 'plural': {
        const raw = Number(values[n.name] ?? 0);
        const num = raw - n.offset;
        const exact = n.cases[`=${raw}`];
        const branch = exact ?? n.cases[rules(locale, n.ordinal).select(num)] ?? n.cases.other!;
        out.push(...render(branch, values, locale, text, tag, num));
        break;
      }
      case 'select': {
        const branch = n.cases[String(values[n.name])] ?? n.cases.other!;
        out.push(...render(branch, values, locale, text, tag, hash));
        break;
      }
      case 'tag':
        out.push(tag(n.name, render(n.children, values, locale, text, tag, hash)));
        break;
    }
  }
  return out;
}

const parsed = new Map<string, Node[] | null>();
/** Parse with a cache. A message that doesn't parse renders as its raw text (and warns once in dev). */
export function compile(src: string): Node[] {
  let ns = parsed.get(src);
  if (ns === undefined) {
    try {
      ns = parse(src);
    } catch (e) {
      if (import.meta.env?.DEV) console.warn('[i18n]', (e as Error).message);
      ns = null;
    }
    parsed.set(src, ns);
  }
  return ns ?? [src];
}

/** Format a message to plain text. Tags keep their inner text. */
export function formatText(src: string, values: Values, locale: string): string {
  return render<string>(
    compile(src),
    values,
    locale,
    (s) => s,
    (_name, children) => children.join(''),
  ).join('');
}

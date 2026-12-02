/**
 * Mark a message for translation without translating it now: for text in module-level constants, which are built
 * before the language is known. Translate where it's shown with `tVar(value)`.
 *
 *   const STATUS = { ready: msg('Ready'), racing: msg('Racing') };
 *   ...<Badge>{tVar(STATUS[s])}</Badge>
 *
 * No dependencies, so pure modules (and the e2e tests that import them) can use it: `import { msg } from '@/i18n/msg'`.
 */
export function msg<S extends string>(text: S): S {
  return text;
}

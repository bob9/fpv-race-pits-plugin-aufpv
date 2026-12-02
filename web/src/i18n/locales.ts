/** Every language the app ships. `code` is a BCP 47 tag and the name of `locales/<code>.json`. */
export interface LocaleInfo {
  code: string;
  /** The language's name in itself, as shown in the language picker. */
  name: string;
  /** The English name, for search and for people who can't read the script. */
  english: string;
  dir: 'ltr' | 'rtl';
}

export const SOURCE_LOCALE = 'en';

export const LOCALES: readonly LocaleInfo[] = [
  { code: 'en', name: 'English', english: 'English', dir: 'ltr' },
  { code: 'ar', name: 'العربية', english: 'Arabic', dir: 'rtl' },
  { code: 'bn', name: 'বাংলা', english: 'Bengali', dir: 'ltr' },
  { code: 'cs', name: 'Čeština', english: 'Czech', dir: 'ltr' },
  { code: 'da', name: 'Dansk', english: 'Danish', dir: 'ltr' },
  { code: 'de', name: 'Deutsch', english: 'German', dir: 'ltr' },
  { code: 'el', name: 'Ελληνικά', english: 'Greek', dir: 'ltr' },
  { code: 'es', name: 'Español', english: 'Spanish', dir: 'ltr' },
  { code: 'fa', name: 'فارسی', english: 'Persian', dir: 'rtl' },
  { code: 'fi', name: 'Suomi', english: 'Finnish', dir: 'ltr' },
  { code: 'fil', name: 'Filipino', english: 'Filipino', dir: 'ltr' },
  { code: 'fr', name: 'Français', english: 'French', dir: 'ltr' },
  { code: 'he', name: 'עברית', english: 'Hebrew', dir: 'rtl' },
  { code: 'hi', name: 'हिन्दी', english: 'Hindi', dir: 'ltr' },
  { code: 'hu', name: 'Magyar', english: 'Hungarian', dir: 'ltr' },
  { code: 'id', name: 'Bahasa Indonesia', english: 'Indonesian', dir: 'ltr' },
  { code: 'it', name: 'Italiano', english: 'Italian', dir: 'ltr' },
  { code: 'ja', name: '日本語', english: 'Japanese', dir: 'ltr' },
  { code: 'ko', name: '한국어', english: 'Korean', dir: 'ltr' },
  { code: 'mr', name: 'मराठी', english: 'Marathi', dir: 'ltr' },
  { code: 'ms', name: 'Bahasa Melayu', english: 'Malay', dir: 'ltr' },
  { code: 'nb', name: 'Norsk bokmål', english: 'Norwegian', dir: 'ltr' },
  { code: 'nl', name: 'Nederlands', english: 'Dutch', dir: 'ltr' },
  { code: 'pl', name: 'Polski', english: 'Polish', dir: 'ltr' },
  { code: 'pt-BR', name: 'Português (Brasil)', english: 'Portuguese (Brazil)', dir: 'ltr' },
  { code: 'pt-PT', name: 'Português (Portugal)', english: 'Portuguese (Portugal)', dir: 'ltr' },
  { code: 'ro', name: 'Română', english: 'Romanian', dir: 'ltr' },
  { code: 'ru', name: 'Русский', english: 'Russian', dir: 'ltr' },
  { code: 'sk', name: 'Slovenčina', english: 'Slovak', dir: 'ltr' },
  { code: 'sv', name: 'Svenska', english: 'Swedish', dir: 'ltr' },
  { code: 'sw', name: 'Kiswahili', english: 'Swahili', dir: 'ltr' },
  { code: 'ta', name: 'தமிழ்', english: 'Tamil', dir: 'ltr' },
  { code: 'te', name: 'తెలుగు', english: 'Telugu', dir: 'ltr' },
  { code: 'th', name: 'ไทย', english: 'Thai', dir: 'ltr' },
  { code: 'tr', name: 'Türkçe', english: 'Turkish', dir: 'ltr' },
  { code: 'uk', name: 'Українська', english: 'Ukrainian', dir: 'ltr' },
  { code: 'ur', name: 'اردو', english: 'Urdu', dir: 'rtl' },
  { code: 'vi', name: 'Tiếng Việt', english: 'Vietnamese', dir: 'ltr' },
  { code: 'zh-Hans', name: '简体中文', english: 'Chinese (Simplified)', dir: 'ltr' },
  { code: 'zh-Hant', name: '繁體中文', english: 'Chinese (Traditional)', dir: 'ltr' },
];

const BY_CODE = new Map(LOCALES.map((l) => [l.code.toLowerCase(), l]));

export function localeInfo(code: string): LocaleInfo {
  return BY_CODE.get(code.toLowerCase()) ?? LOCALES[0]!;
}

/** Old or alternative tags browsers still send, mapped to the tag we ship. */
const ALIASES: Record<string, string> = {
  iw: 'he',
  in: 'id',
  tl: 'fil',
  no: 'nb',
  nn: 'nb',
  pt: 'pt-BR',
  zh: 'zh-Hans',
};

/** Chinese regions that write Traditional characters. */
const HANT_REGIONS = new Set(['tw', 'hk', 'mo']);

/** The best shipped locale for one BCP 47 tag, or null if we don't ship that language. */
export function matchLocale(tag: string): string | null {
  const parts = tag.trim().replace(/_/g, '-').toLowerCase().split('-').filter(Boolean);
  const lang = parts[0];
  if (!lang) return null;
  const exact = BY_CODE.get(parts.join('-'));
  if (exact) return exact.code;
  if (lang === 'zh') {
    if (parts.includes('hant') || parts.some((p) => HANT_REGIONS.has(p))) return 'zh-Hant';
    return 'zh-Hans';
  }
  if (lang === 'pt') return parts.some((p) => p !== 'pt' && p !== 'br' && p.length === 2) ? 'pt-PT' : 'pt-BR';
  const base = BY_CODE.get(lang);
  if (base) return base.code;
  const alias = ALIASES[lang];
  return alias ?? null;
}

/** The first of the viewer's languages (most preferred first) that we ship, else English. */
export function pickLocale(preferred: readonly string[]): string {
  for (const tag of preferred) {
    const m = matchLocale(tag);
    if (m) return m;
  }
  return SOURCE_LOCALE;
}

/** The system/browser languages, most preferred first. Safe outside a browser (SSR, tests). */
export function systemLanguages(): string[] {
  if (typeof navigator === 'undefined') return [];
  const list = navigator.languages?.length ? navigator.languages : navigator.language ? [navigator.language] : [];
  return [...list];
}

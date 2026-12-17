import vi from '../locales/vi.json';
import en from '../locales/en.json';
import { DEFAULT_LOCALE, LOCALE_METADATA, SUPPORTED_LOCALES, type Locale } from './config';

type Dictionary = typeof vi;

const DICTIONARIES: Record<Locale, Dictionary> = {
  vi,
  en: en as Dictionary,
};

function getNestedValue(obj: unknown, keyPath: string): unknown {
  return keyPath.split('.').reduce<unknown>((acc, segment) => {
    if (acc && typeof acc === 'object' && segment in acc) {
      return (acc as Record<string, unknown>)[segment];
    }
    return undefined;
  }, obj);
}

/**
 * Translate a dot-separated i18n key with optional {{var}} or {var} interpolation.
 * Falls back to the default locale if a key is missing in the target locale.
 */
export function t(
  locale: Locale,
  key: string,
  vars?: Record<string, string | number>,
): string {
  const primary = getNestedValue(DICTIONARIES[locale], key);
  const fallback = primary === undefined ? getNestedValue(DICTIONARIES[DEFAULT_LOCALE], key) : primary;
  const raw = typeof fallback === 'string' ? fallback : key;

  if (!vars || typeof vars !== 'object') return raw;

  return raw.replace(/\{\{?(\w+)\}?\}/g, (_, varName: string) => {
    return varName in vars ? String(vars[varName]) : '';
  });
}

/**
 * Retrieve a raw nested translation value (such as an array or object)
 * with fallback to the default locale.
 */
export function tRaw<T = unknown>(locale: Locale, key: string): T | undefined {
  const primary = getNestedValue(DICTIONARIES[locale], key);
  const value = primary === undefined ? getNestedValue(DICTIONARIES[DEFAULT_LOCALE], key) : primary;
  return value as T | undefined;
}

/**
 * Build a localized internal URL path (/vi/... or /en/...).
 */
export function getLocalizedPath(locale: Locale, path = '/'): string {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  const stripped = normalized.replace(/^\/(vi|en)(?=\/|$)/, '') || '/';
  return stripped === '/' ? `/${locale}/` : `/${locale}${stripped}`;
}

/**
 * Swap the locale prefix of an existing pathname while preserving the route.
 */
export function switchLocalePath(pathname: string, targetLocale: Locale): string {
  return getLocalizedPath(targetLocale, pathname);
}

/**
 * Format a date using the browser/runtime ECMA-402 Intl.DateTimeFormat standard.
 */
export function formatDate(
  locale: Locale,
  date: Date | string | number,
  options: Intl.DateTimeFormatOptions = { year: 'numeric', month: 'short', day: 'numeric' },
): string {
  const parsed = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(parsed.getTime())) return '';
  return new Intl.DateTimeFormat(LOCALE_METADATA[locale].bcp47, options).format(parsed);
}

/**
 * Format numbers using ECMA-402 Intl.NumberFormat.
 */
export function formatNumber(locale: Locale, value: number): string {
  return new Intl.NumberFormat(LOCALE_METADATA[locale].bcp47).format(value);
}

/**
 * Resolve a bilingual Firestore field ({ vi, en } or plain string) with safe fallback.
 */
export function pickLocalizedField(
  field: string | Partial<Record<Locale, string>> | undefined | null,
  locale: Locale,
): string {
  if (!field) return '';
  if (typeof field === 'string') return field;
  return field[locale] || field[DEFAULT_LOCALE] || field.en || field.vi || '';
}

export { SUPPORTED_LOCALES, DEFAULT_LOCALE, LOCALE_METADATA, type Locale };

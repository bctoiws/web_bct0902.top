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

export function t(locale: Locale, key: string, vars?: Record<string, string | number>): string {
  const primary = getNestedValue(DICTIONARIES[locale], key);
  const fallback = primary === undefined ? getNestedValue(DICTIONARIES[DEFAULT_LOCALE], key) : primary;
  const raw = typeof fallback === 'string' ? fallback : key;

  if (!vars || typeof vars !== 'object') return raw;

  return raw.replace(/\{\{?(\w+)\}?\}/g, (_, varName: string) => {
    return varName in vars ? String(vars[varName]) : '';
  });
}

export function tRaw<T = unknown>(locale: Locale, key: string): T | undefined {
  const primary = getNestedValue(DICTIONARIES[locale], key);
  const value = primary === undefined ? getNestedValue(DICTIONARIES[DEFAULT_LOCALE], key) : primary;
  return value as T | undefined;
}

export function getLocalizedPath(locale: Locale, path = '/'): string {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  const stripped = normalized.replace(/^\/(vi|en)(?=\/|$)/, '') || '/';
  return stripped === '/' ? `/${locale}/` : `/${locale}${stripped}`;
}

export function switchLocalePath(pathname: string, targetLocale: Locale): string {
  return getLocalizedPath(targetLocale, pathname);
}

export function formatDate(
  locale: Locale,
  date: Date | string | number,
  options: Intl.DateTimeFormatOptions = { year: 'numeric', month: 'short', day: 'numeric' },
): string {
  const parsed = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(parsed.getTime())) return '';
  return new Intl.DateTimeFormat(LOCALE_METADATA[locale].bcp47, options).format(parsed);
}

export function formatNumber(locale: Locale, value: number): string {
  return new Intl.NumberFormat(LOCALE_METADATA[locale].bcp47).format(value);
}

export function pickLocalizedField(
  field: string | Partial<Record<Locale, string>> | undefined | null,
  locale: Locale,
): string {
  if (!field) return '';
  if (typeof field === 'string') return field;
  return field[locale] || field[DEFAULT_LOCALE] || field.en || field.vi || '';
}

export { SUPPORTED_LOCALES, DEFAULT_LOCALE, LOCALE_METADATA, type Locale };

export const SUPPORTED_LOCALES = ['vi', 'en'] as const;

export type Locale = (typeof SUPPORTED_LOCALES)[number];

export const DEFAULT_LOCALE: Locale = 'vi';

export const LOCALE_METADATA: Record<Locale, { bcp47: string; label: string; shortLabel: string }> = {
  vi: {
    bcp47: 'vi-VN',
    label: 'Tiếng Việt',
    shortLabel: 'VI',
  },
  en: {
    bcp47: 'en-US',
    label: 'English',
    shortLabel: 'EN',
  },
};

export function isValidLocale(value: string | undefined): value is Locale {
  return value === 'vi' || value === 'en';
}

export function resolveLocale(value: string | undefined): Locale {
  return isValidLocale(value) ? value : DEFAULT_LOCALE;
}

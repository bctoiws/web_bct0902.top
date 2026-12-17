import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { DEFAULT_LOCALE, isValidLocale, type Locale } from './config';
import { t as translate, tRaw as translateRaw } from './utils';

export interface LocaleContextValue {
  locale: Locale;
  setLocale: (next: Locale) => void;
  t: (key: string, vars?: Record<string, string | number>) => string;
  tRaw: <T = unknown>(key: string) => T | undefined;
}

const LocaleContext = createContext<LocaleContextValue | null>(null);

function detectFallbackLocale(): Locale {
  if (typeof document !== 'undefined') {
    const htmlLang = document.documentElement.lang?.slice(0, 2);
    if (isValidLocale(htmlLang)) return htmlLang;
  }
  return DEFAULT_LOCALE;
}

export interface LocaleProviderProps {
  locale?: Locale;
  children: React.ReactNode;
}

/**
 * Provides active locale and translation helpers backed by src/i18n/utils.ts
 * for React islands and legacy React components.
 */
export function LocaleProvider({ locale = DEFAULT_LOCALE, children }: LocaleProviderProps) {
  const [currentLocale, setCurrentLocale] = useState<Locale>(locale);

  useEffect(() => {
    setCurrentLocale(locale);
  }, [locale]);

  const setLocale = useCallback((next: Locale) => {
    if (isValidLocale(next)) {
      setCurrentLocale(next);
      if (typeof window !== 'undefined') {
        document.documentElement.lang = next;
        const match = window.location.pathname.match(/^\/(vi|en)(\/.*)?$/);
        if (match) {
          const rest = match[2] || '/';
          window.location.assign(`/${next}${rest === '/' ? '/' : rest}${window.location.search}${window.location.hash}`);
        }
      }
    }
  }, []);

  const t = useCallback(
    (key: string, vars?: Record<string, string | number>) => translate(currentLocale, key, vars),
    [currentLocale],
  );

  const tRaw = useCallback(
    <T = unknown>(key: string) => translateRaw<T>(currentLocale, key),
    [currentLocale],
  );

  const value = useMemo<LocaleContextValue>(
    () => ({ locale: currentLocale, setLocale, t, tRaw }),
    [currentLocale, setLocale, t, tRaw],
  );

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

/**
 * Access current locale, setLocale, and translation helpers (t, tRaw).
 */
export function useLocale(): LocaleContextValue {
  const ctx = useContext(LocaleContext);
  if (ctx) return ctx;

  const fallbackLocale = detectFallbackLocale();
  return {
    locale: fallbackLocale,
    setLocale: () => {},
    t: (key: string, vars?: Record<string, string | number>) => translate(fallbackLocale, key, vars),
    tRaw: <T = unknown>(key: string) => translateRaw<T>(fallbackLocale, key),
  };
}

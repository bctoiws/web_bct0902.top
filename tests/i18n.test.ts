import { describe, expect, it } from 'vitest';
import vi from '../src/locales/vi.json';
import en from '../src/locales/en.json';
import {
  formatDate,
  formatNumber,
  getLocalizedPath,
  pickLocalizedField,
  switchLocalePath,
  t,
} from '../src/i18n/utils';

function collectKeys(obj: Record<string, unknown>, prefix = ''): string[] {
  const keys: string[] = [];
  for (const [k, v] of Object.entries(obj)) {
    const fullKey = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      keys.push(...collectKeys(v as Record<string, unknown>, fullKey));
    } else {
      keys.push(fullKey);
    }
  }
  return keys.sort();
}

describe('i18n dictionaries & helpers', () => {
  it('has identical translation keys in vi.json and en.json', () => {
    const viKeys = collectKeys(vi);
    const enKeys = collectKeys(en);
    expect(viKeys).toEqual(enKeys);
  });

  it('translates keys for both vi and en locales', () => {
    expect(t('vi', 'nav.home')).toBe('Trang chủ');
    expect(t('en', 'nav.home')).toBe('Home');
  });

  it('builds and switches localized URLs cleanly', () => {
    expect(getLocalizedPath('vi', '/')).toBe('/vi/');
    expect(getLocalizedPath('en', '/blog')).toBe('/en/blog');
    expect(switchLocalePath('/vi/showcase/123', 'en')).toBe('/en/showcase/123');
    expect(switchLocalePath('/en/blog', 'vi')).toBe('/vi/blog');
  });

  it('formats dates and numbers using ECMA-402 Intl', () => {
    const formattedVi = formatNumber('vi', 12500);
    const formattedEn = formatNumber('en', 12500);
    expect(formattedVi).toBeTruthy();
    expect(formattedEn).toBe('12,500');
    expect(formatDate('en', '2026-12-17')).toContain('2026');
  });

  it('picks localized Firestore fields with fallback', () => {
    expect(pickLocalizedField({ vi: 'Xin chào', en: 'Hello' }, 'en')).toBe('Hello');
    expect(pickLocalizedField({ vi: 'Chỉ tiếng Việt' }, 'en')).toBe('Chỉ tiếng Việt');
    expect(pickLocalizedField('Plain text', 'vi')).toBe('Plain text');
  });
});

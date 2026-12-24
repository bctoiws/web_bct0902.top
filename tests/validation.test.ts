import { describe, expect, it } from 'vitest';
import {
  isValidEmail,
  isValidHttpUrl,
  isValidSlug,
  sanitizeSafeUrl,
  sanitizeSlug,
} from '../src/lib/validation';

describe('validation helpers', () => {
  it('validates http and https URLs only', () => {
    expect(isValidHttpUrl('https://bct0902.top/blog')).toBe(true);
    expect(isValidHttpUrl('http://localhost:4321')).toBe(true);
    expect(isValidHttpUrl('javascript:alert(1)')).toBe(false);
    expect(isValidHttpUrl('not-a-url')).toBe(false);
  });

  it('sanitizes URLs against dangerous schemes', () => {
    expect(sanitizeSafeUrl('https://bct0902.top/en/')).toBe('https://bct0902.top/en/');
    expect(sanitizeSafeUrl('/en/', true)).toBe('/en/');
    expect(sanitizeSafeUrl('/en/', false)).toBe('');
    expect(sanitizeSafeUrl('//evil.com', true)).toBe('');
    expect(sanitizeSafeUrl('javascript:alert(1)', true)).toBe('');
    expect(sanitizeSafeUrl('data:text/html,<script>alert(1)</script>', true)).toBe('');
  });

  it('sanitizes and validates slugs', () => {
    expect(sanitizeSlug('  My Cool Link! ')).toBe('my-cool-link');
    expect(isValidSlug('my-cool-link')).toBe(true);
    expect(isValidSlug('a')).toBe(false);
    expect(isValidSlug('Invalid_Slug')).toBe(false);
  });

  it('validates email addresses', () => {
    expect(isValidEmail('user@example.com')).toBe(true);
    expect(isValidEmail('bad-email')).toBe(false);
  });
});

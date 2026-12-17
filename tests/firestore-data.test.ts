import { describe, expect, it } from 'vitest';
import {
  FirestoreTimeoutError,
  resolveBilingualText,
  withTimeout,
} from '../src/lib/firestore-data';

describe('firestore-data helpers', () => {
  it('resolves within timeout when promise settles quickly', async () => {
    const result = await withTimeout(Promise.resolve('ok'), 100);
    expect(result).toBe('ok');
  });

  it('rejects with FirestoreTimeoutError when promise exceeds timeout', async () => {
    const never = new Promise<string>(() => {});
    await expect(withTimeout(never, 20)).rejects.toBeInstanceOf(FirestoreTimeoutError);
  });

  it('resolves legacy English variant fields and object fields', () => {
    expect(resolveBilingualText('Tiêu đề', 'English Title', 'en')).toBe('English Title');
    expect(resolveBilingualText('Tiêu đề', 'English Title', 'vi')).toBe('Tiêu đề');
    expect(resolveBilingualText({ vi: 'Bài viết', en: 'Article' }, undefined, 'en')).toBe('Article');
  });
});

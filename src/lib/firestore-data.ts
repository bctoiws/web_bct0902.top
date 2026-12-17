import { collection, doc, getDoc, getDocs, orderBy, query, where } from 'firebase/firestore';
import { db } from '../firebase';
import type { Locale } from '../i18n/config';
import { pickLocalizedField } from '../i18n/utils';

export const FIRESTORE_TIMEOUT_MS = 12_000;

export class FirestoreTimeoutError extends Error {
  constructor() {
    super('FIRESTORE_TIMEOUT');
    this.name = 'FirestoreTimeoutError';
  }
}

export function withTimeout<T>(promise: Promise<T>, timeoutMs = FIRESTORE_TIMEOUT_MS): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new FirestoreTimeoutError());
    }, timeoutMs);

    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      },
    );
  });
}

export interface BlogPostRecord {
  id: string;
  title?: string | Partial<Record<Locale, string>>;
  titleEn?: string;
  excerpt?: string | Partial<Record<Locale, string>>;
  excerptEn?: string;
  summary?: string | Partial<Record<Locale, string>>;
  content?: string | Partial<Record<Locale, string>>;
  contentEn?: string;
  category?: string;
  thumbnail?: string;
  coverImage?: string;
  date?: string;
  published?: boolean;
  timestamp?: { seconds?: number };
  createdAt?: { seconds?: number } | string;
}

export interface ProjectRecord {
  id: string;
  title?: string | Partial<Record<Locale, string>>;
  titleEn?: string;
  description?: string | Partial<Record<Locale, string>>;
  descriptionEn?: string;
  category?: string;
  platform?: string;
  version?: string;
  thumbnail?: string;
  techStack?: string[];
  liveUrl?: string;
  githubUrl?: string;
  downloadUrl?: string;
  views?: number;
  order?: number;
}

export function resolveBilingualText(
  primary: string | Partial<Record<Locale, string>> | undefined,
  englishVariant: string | undefined,
  locale: Locale,
): string {
  if (locale === 'en' && englishVariant) return englishVariant;
  return pickLocalizedField(primary, locale);
}

export async function fetchBlogPosts(): Promise<BlogPostRecord[]> {
  try {
    const q = query(
      collection(db, 'blog_posts'),
      where('published', '==', true),
      orderBy('timestamp', 'desc'),
    );
    const snap = await withTimeout(getDocs(q));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<BlogPostRecord, 'id'>) }));
  } catch (err) {
    if (err instanceof FirestoreTimeoutError) throw err;

    const snap = await withTimeout(getDocs(collection(db, 'blog_posts')));
    const items = snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<BlogPostRecord, 'id'>) }))
      .filter((item) => item.published !== false);

    items.sort((a, b) => (b.timestamp?.seconds ?? 0) - (a.timestamp?.seconds ?? 0));
    return items;
  }
}

export async function fetchBlogPostById(id: string): Promise<BlogPostRecord | null> {
  if (!id) return null;
  const snap = await withTimeout(getDoc(doc(db, 'blog_posts', id)));
  if (!snap.exists()) return null;
  return { id: snap.id, ...(snap.data() as Omit<BlogPostRecord, 'id'>) };
}

export async function fetchShowcaseProjects(): Promise<ProjectRecord[]> {
  const snap = await withTimeout(getDocs(collection(db, 'projects')));
  const items = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ProjectRecord, 'id'>) }));
  items.sort((a, b) => (Number(a.order) || 0) - (Number(b.order) || 0));
  return items;
}

export async function fetchProjectById(id: string): Promise<ProjectRecord | null> {
  if (!id) return null;
  const snap = await withTimeout(getDoc(doc(db, 'projects', id)));
  if (!snap.exists()) return null;
  return { id: snap.id, ...(snap.data() as Omit<ProjectRecord, 'id'>) };
}

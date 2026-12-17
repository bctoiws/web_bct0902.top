import { useCallback, useEffect, useState } from 'react';
import type { Locale } from '../../i18n/config';
import { formatDate, getLocalizedPath, t } from '../../i18n/utils';
import {
  fetchBlogPosts,
  FirestoreTimeoutError,
  resolveBilingualText,
  type BlogPostRecord,
} from '../../lib/firestore-data';

interface Props {
  locale: Locale;
}

export default function BlogFeed({ locale }: Props) {
  const [posts, setPosts] = useState<BlogPostRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorKey, setErrorKey] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  const loadPosts = useCallback(() => {
    setLoading(true);
    setErrorKey(null);
    setAttempt((n) => n + 1);
  }, []);

  useEffect(() => {
    let active = true;
    fetchBlogPosts()
      .then((items) => {
        if (active) {
          setPosts(items);
          setErrorKey(null);
        }
      })
      .catch((err) => {
        if (active) {
          setErrorKey(err instanceof FirestoreTimeoutError ? 'blog.error_timeout' : 'blog.error_load');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [attempt]);

  if (loading) {
    return (
      <div className="bento-card flex flex-col items-center justify-center gap-3 p-10 text-center">
        <span
          className="h-8 w-8 animate-spin rounded-full border-3 border-[var(--border-subtle)] border-t-[var(--accent-primary)]"
          aria-hidden="true"
        />
        <p className="text-sm font-medium text-[var(--text-muted)]">{t(locale, 'blog.loading')}</p>
      </div>
    );
  }

  if (errorKey) {
    return (
      <div className="bento-card flex flex-col items-center justify-center gap-4 p-8 text-center" role="alert">
        <p className="text-sm font-medium text-[var(--status-danger)]">{t(locale, errorKey)}</p>
        <button type="button" onClick={loadPosts} className="btn-accent text-sm">
          {t(locale, 'blog.retry')}
        </button>
      </div>
    );
  }

  if (posts.length === 0) {
    return (
      <div className="bento-card p-8 text-center text-sm text-[var(--text-muted)]">
        {t(locale, 'blog.empty')}
      </div>
    );
  }

  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {posts.map((post) => {
        const title = resolveBilingualText(post.title, post.titleEn, locale);
        const excerpt = resolveBilingualText(post.excerpt ?? post.summary, post.excerptEn, locale);
        const image = post.thumbnail || post.coverImage;
        const dateSeconds =
          post.timestamp?.seconds
            ? post.timestamp.seconds * 1000
            : typeof post.createdAt === 'object' && post.createdAt?.seconds
              ? post.createdAt.seconds * 1000
              : typeof post.createdAt === 'string'
                ? post.createdAt
                : '';
        const formattedDate = post.date || (dateSeconds ? formatDate(locale, dateSeconds) : '');

        return (
          <article key={post.id} className="bento-card flex flex-col justify-between overflow-hidden">
            <div>
              {image && (
                <img
                  src={image}
                  alt={title}
                  className="h-44 w-full bg-[var(--bg-subtle)] object-cover"
                  loading="lazy"
                />
              )}
              <div className="p-5">
                <div className="flex items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
                  {post.category && (
                    <span className="rounded-md bg-[var(--accent-soft)] px-2 py-0.5 font-medium text-[var(--accent-primary)]">
                      {post.category}
                    </span>
                  )}
                  {formattedDate && <time>{formattedDate}</time>}
                </div>
                <h2 className="mt-3 text-lg font-bold text-[var(--text-primary)]">{title}</h2>
                {excerpt && (
                  <p className="mt-2 line-clamp-3 text-sm text-[var(--text-secondary)]">{excerpt}</p>
                )}
              </div>
            </div>
            <div className="border-t border-[var(--border-subtle)] px-5 py-3">
              <a
                href={`${getLocalizedPath(locale, '/blog/post')}?id=${encodeURIComponent(post.id)}`}
                className="inline-flex min-h-[36px] items-center text-xs font-semibold text-[var(--accent-primary)] hover:underline"
              >
                {t(locale, 'blog.read_more')} →
              </a>
            </div>
          </article>
        );
      })}
    </div>
  );
}

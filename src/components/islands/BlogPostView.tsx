import { useCallback, useEffect, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import type { Locale } from '../../i18n/config';
import { formatDate, getLocalizedPath, t } from '../../i18n/utils';
import {
  fetchBlogPostById,
  FirestoreTimeoutError,
  resolveBilingualText,
  type BlogPostRecord,
} from '../../lib/firestore-data';

interface Props {
  locale: Locale;
}

export default function BlogPostView({ locale }: Props) {
  const [post, setPost] = useState<BlogPostRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorKey, setErrorKey] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  const retryLoad = useCallback(() => {
    setLoading(true);
    setErrorKey(null);
    setAttempt((n) => n + 1);
  }, []);

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams(window.location.search);
    const id = params.get('id') || '';
    fetchBlogPostById(id)
      .then((item) => {
        if (active) {
          setPost(item);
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
        <div className="flex flex-wrap justify-center gap-3">
          <button type="button" onClick={retryLoad} className="btn-accent text-sm">
            {t(locale, 'blog.retry')}
          </button>
          <a href={getLocalizedPath(locale, '/blog')} className="btn-ghost text-sm">
            {t(locale, 'blog.back')}
          </a>
        </div>
      </div>
    );
  }

  if (!post) {
    return (
      <div className="bento-card p-8 text-center">
        <p className="text-sm text-[var(--text-muted)]">{t(locale, 'not_found.page_not_found_desc')}</p>
        <a href={getLocalizedPath(locale, '/blog')} className="btn-ghost mt-4 text-sm">
          {t(locale, 'blog.back')}
        </a>
      </div>
    );
  }

  const title = resolveBilingualText(post.title, post.titleEn, locale);
  const content = resolveBilingualText(post.content, post.contentEn, locale);
  const image = post.thumbnail || post.coverImage;
  const dateVal =
    post.timestamp?.seconds
      ? post.timestamp.seconds * 1000
      : typeof post.createdAt === 'object' && post.createdAt?.seconds
        ? post.createdAt.seconds * 1000
        : typeof post.createdAt === 'string'
          ? post.createdAt
          : '';
  const formattedDate = post.date || (dateVal ? formatDate(locale, dateVal) : '');

  return (
    <article className="bento-card p-6 sm:p-10">
      <a
        href={getLocalizedPath(locale, '/blog')}
        className="inline-flex min-h-[36px] items-center text-xs font-semibold text-[var(--accent-primary)] hover:underline"
      >
        ← {t(locale, 'blog.back')}
      </a>

      <header className="mt-4 border-b border-[var(--border-subtle)] pb-6">
        <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--text-muted)]">
          {post.category && (
            <span className="rounded-md bg-[var(--accent-soft)] px-2.5 py-1 font-semibold text-[var(--accent-primary)]">
              {post.category}
            </span>
          )}
          {formattedDate && <time>{formattedDate}</time>}
        </div>
        <h1 className="mt-3 text-2xl font-extrabold text-[var(--text-primary)] sm:text-4xl">{title}</h1>
      </header>

      {image && (
        <img
          src={image}
          alt={title}
          className="mt-6 max-h-96 w-full rounded-xl object-cover"
        />
      )}

      <div className="prose prose-slate mt-6 max-w-none text-[var(--text-secondary)]">
        <ReactMarkdown remarkPlugins={[remarkGfm]}>{content}</ReactMarkdown>
      </div>
    </article>
  );
}

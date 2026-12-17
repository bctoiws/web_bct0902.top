import { useCallback, useEffect, useState } from 'react';
import type { Locale } from '../../i18n/config';
import { formatNumber, getLocalizedPath, t } from '../../i18n/utils';
import {
  fetchShowcaseProjects,
  FirestoreTimeoutError,
  resolveBilingualText,
  type ProjectRecord,
} from '../../lib/firestore-data';

interface Props {
  locale: Locale;
}

const SKELETON_CARDS = [0, 1, 2];

export default function ShowcaseFeed({ locale }: Props) {
  const [projects, setProjects] = useState<ProjectRecord[]>([]);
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
    fetchShowcaseProjects()
      .then((items) => {
        if (active) {
          setProjects(items);
          setErrorKey(null);
        }
      })
      .catch((err) => {
        if (active) {
          setErrorKey(err instanceof FirestoreTimeoutError ? 'showcase.error_timeout' : 'showcase.error_load');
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
      <div aria-busy="true" aria-label={t(locale, 'showcase.loading')}>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {SKELETON_CARDS.map((idx) => (
            <div key={idx} className="bento-card overflow-hidden">
              <div className="h-44 w-full animate-pulse bg-[var(--bg-subtle)]" />
              <div className="space-y-3 p-5">
                <div className="h-4 w-20 animate-pulse rounded bg-[var(--bg-subtle)]" />
                <div className="h-5 w-3/4 animate-pulse rounded bg-[var(--bg-subtle)]" />
                <div className="h-4 w-full animate-pulse rounded bg-[var(--bg-subtle)]" />
                <div className="h-4 w-2/3 animate-pulse rounded bg-[var(--bg-subtle)]" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (errorKey) {
    return (
      <div className="bento-card flex flex-col items-center justify-center gap-4 p-8 text-center" role="alert">
        <p className="text-sm font-medium text-[var(--status-danger)]">{t(locale, errorKey)}</p>
        <button type="button" onClick={retryLoad} className="btn-accent text-sm">
          {t(locale, 'blog.retry')}
        </button>
      </div>
    );
  }

  if (projects.length === 0) {
    return (
      <div className="bento-card p-8 text-center text-sm text-[var(--text-muted)]">
        {t(locale, 'showcase.empty')}
      </div>
    );
  }

  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {projects.map((project) => {
        const title = resolveBilingualText(project.title, project.titleEn, locale);
        const description = resolveBilingualText(project.description, project.descriptionEn, locale);

        return (
          <article key={project.id} className="bento-card flex flex-col justify-between overflow-hidden">
            <div>
              {project.thumbnail && (
                <img
                  src={project.thumbnail}
                  alt={title}
                  className="h-44 w-full bg-[var(--bg-subtle)] object-cover"
                  loading="lazy"
                />
              )}
              <div className="p-5">
                <div className="flex items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
                  {project.category && (
                    <span className="rounded-md bg-[var(--accent-soft)] px-2 py-0.5 font-medium text-[var(--accent-primary)]">
                      {project.category}
                    </span>
                  )}
                  {typeof project.views === 'number' && (
                    <span>
                      {formatNumber(locale, project.views)} {t(locale, 'project.views')}
                    </span>
                  )}
                </div>
                <h2 className="mt-3 text-lg font-bold text-[var(--text-primary)]">{title}</h2>
                {description && (
                  <p className="mt-2 line-clamp-3 text-sm text-[var(--text-secondary)]">{description}</p>
                )}
              </div>
            </div>
            <div className="border-t border-[var(--border-subtle)] px-5 py-3">
              <a
                href={`${getLocalizedPath(locale, '/showcase/project')}?id=${encodeURIComponent(project.id)}`}
                className="inline-flex min-h-[36px] items-center text-xs font-semibold text-[var(--accent-primary)] hover:underline"
              >
                {t(locale, 'showcase.view_details')} →
              </a>
            </div>
          </article>
        );
      })}
    </div>
  );
}

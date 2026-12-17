import { useEffect, useState } from 'react';
import type { Locale } from '../../i18n/config';
import { formatNumber, getLocalizedPath, pickLocalizedField, t } from '../../i18n/utils';
import { fetchProjectById, type ProjectRecord } from '../../lib/firestore-data';

interface Props {
  locale: Locale;
}

export default function ProjectDetailView({ locale }: Props) {
  const [project, setProject] = useState<ProjectRecord | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const id = params.get('id') || '';
    fetchProjectById(id)
      .then((item) => setProject(item))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="bento-card p-8 text-center text-sm text-[var(--text-muted)]">
        {t(locale, 'showcase.loading')}
      </div>
    );
  }

  if (!project) {
    return (
      <div className="bento-card p-8 text-center">
        <p className="text-sm text-[var(--text-muted)]">{t(locale, 'not_found.page_not_found_desc')}</p>
        <a href={getLocalizedPath(locale, '/showcase')} className="btn-ghost mt-4 text-sm">
          {t(locale, 'project.back')}
        </a>
      </div>
    );
  }

  const title = pickLocalizedField(project.title, locale);
  const description = pickLocalizedField(project.description, locale);

  return (
    <article className="bento-card p-6 sm:p-10">
      <a
        href={getLocalizedPath(locale, '/showcase')}
        className="inline-flex min-h-[36px] items-center text-xs font-semibold text-[var(--accent-primary)] hover:underline"
      >
        ← {t(locale, 'project.back')}
      </a>

      <div className="mt-4 grid gap-8 md:grid-cols-12">
        <div className="md:col-span-8">
          <h1 className="text-2xl font-extrabold text-[var(--text-primary)] sm:text-4xl">{title}</h1>
          <p className="mt-4 whitespace-pre-line text-base text-[var(--text-secondary)]">{description}</p>

          {project.thumbnail && (
            <img
              src={project.thumbnail}
              alt={title}
              className="mt-6 max-h-96 w-full rounded-xl border border-[var(--border-subtle)] object-cover"
            />
          )}

          {Array.isArray(project.techStack) && project.techStack.length > 0 && (
            <div className="mt-6">
              <h2 className="text-sm font-bold uppercase tracking-wider text-[var(--text-muted)]">
                {t(locale, 'project.tech_used')}
              </h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {project.techStack.map((tech) => (
                  <span
                    key={tech}
                    className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-1 text-xs font-medium text-[var(--text-primary)]"
                  >
                    {tech}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        <aside className="flex flex-col gap-4 md:col-span-4">
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-5">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
              {t(locale, 'project.specs')}
            </h2>
            <dl className="mt-4 space-y-2 text-sm">
              {project.category && (
                <div className="flex justify-between gap-2">
                  <dt className="text-[var(--text-muted)]">{t(locale, 'project.category')}</dt>
                  <dd className="font-medium text-[var(--text-primary)]">{project.category}</dd>
                </div>
              )}
              {project.platform && (
                <div className="flex justify-between gap-2">
                  <dt className="text-[var(--text-muted)]">{t(locale, 'project.platform')}</dt>
                  <dd className="font-medium text-[var(--text-primary)]">{project.platform}</dd>
                </div>
              )}
              {project.version && (
                <div className="flex justify-between gap-2">
                  <dt className="text-[var(--text-muted)]">{t(locale, 'project.version')}</dt>
                  <dd className="font-medium text-[var(--text-primary)]">{project.version}</dd>
                </div>
              )}
              {typeof project.views === 'number' && (
                <div className="flex justify-between gap-2">
                  <dt className="text-[var(--text-muted)]">{t(locale, 'project.views')}</dt>
                  <dd className="font-medium text-[var(--text-primary)]">{formatNumber(locale, project.views)}</dd>
                </div>
              )}
            </dl>
          </div>

          <div className="flex flex-col gap-2.5">
            {project.liveUrl && (
              <a href={project.liveUrl} target="_blank" rel="noopener noreferrer" className="btn-accent w-full text-sm">
                {t(locale, 'project.live_demo')}
              </a>
            )}
            {project.downloadUrl && (
              <a href={project.downloadUrl} target="_blank" rel="noopener noreferrer" className="btn-ghost w-full text-sm">
                {t(locale, 'project.download_action')}
              </a>
            )}
            {project.githubUrl && (
              <a href={project.githubUrl} target="_blank" rel="noopener noreferrer" className="btn-ghost w-full text-sm">
                {t(locale, 'project.view_github')}
              </a>
            )}
          </div>
        </aside>
      </div>
    </article>
  );
}
